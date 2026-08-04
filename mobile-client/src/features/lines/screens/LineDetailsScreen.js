import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { Text, View, FlatList, TouchableOpacity, TextInput, Alert, RefreshControl, Linking, ActivityIndicator, Keyboard, TouchableWithoutFeedback } from 'react-native';
import { Search, CheckCircle, Phone, Edit, ChevronDown, XCircle, MapPin, ReceiptText, Banknote, Map } from 'lucide-react-native';
import Swipeable from 'react-native-gesture-handler/Swipeable';
import tw from 'twrnc';
import { useNavigation, useRoute, useFocusEffect } from '@react-navigation/native';
import useAppStore from '../../../store/useAppStore';
import StatusBadge from '../../../shared/components/StatusBadge';
import RecordCollectionModal from '../../../shared/components/RecordCollectionModal';
import PaymentHistoryModal from '../../../shared/components/PaymentHistoryModal';
import CurrentCollectionModal from '../../../shared/components/CurrentCollectionModal';
import CustomerMapModal from '../../../shared/components/CustomerMapModal';
import Loader from '../../../shared/components/Loader';
import { fetchAccountsByLine, fetchCollectionsByDate, recordCollectionRequest, updateCustomerGpsRequest } from '../../../services/api/apiClient';
import { getLocalDateString, formatDateFull, formatCurrency, getDaysSinceOpen, getCurrentWeekDays } from '../../../shared/utils/dateUtils';
import { extractGpsCoords, getHaversineDistance } from '../../../shared/utils/mapUtils';
import * as Location from 'expo-location';



const CustomerItem = React.memo(({ cust, onOpenCustomer, onCollectClick, onQuickPay, onMarkNotPaid, onOpenHistoryModal, onAddGps, isDark, onSwipeableOpen }) => {
  const swipeableRef = useRef(null);
  const [showWeekly, setShowWeekly] = useState(false);
  const [isActionLoading, setIsActionLoading] = useState(false);
  const [isGpsLoading, setIsGpsLoading] = useState(false);

  const handleCall = (phone) => {
    swipeableRef.current?.close();
    if (phone) {
      Linking.openURL(`tel:${phone}`).catch(() => {
        Alert.alert('Call Customer', `Calling ${phone}`);
      });
    } else {
      Alert.alert('No Phone', 'No phone number available for this customer.');
    }
  };

  const handleCollect = async (mode = 'CASH') => {
    swipeableRef.current?.close();
    setIsActionLoading(true);
    try {
      await onQuickPay(cust, cust.dueAmount, mode); // Direct save due amount with selected payment mode!
    } finally {
      setIsActionLoading(false);
    }
  };

  const handleNotPaidClick = async () => {
    swipeableRef.current?.close();
    setIsActionLoading(true);
    try {
      await onMarkNotPaid(cust); // Direct save 0 amount and move to NOT PAID section
    } finally {
      setIsActionLoading(false);
    }
  };

  // Left actions: Revealed when swiping RIGHT (Vertically split TOP: CASH / BOTTOM: UPI | RIGHT: NOT PAID)
  const renderLeftActions = () => {
    const isCashPaid = cust.status === 'PAID' && (cust.paymentMode || 'CASH').toUpperCase() === 'CASH';
    const isUpiPaid = cust.status === 'PAID' && ((cust.paymentMode || '').toUpperCase() === 'UPI' || (cust.paymentMode || '').toUpperCase() === 'ONLINE');

    return (
      <View style={tw`flex-row mb-2 rounded-l-xl overflow-hidden`}>
        {/* Vertically split PAID column: Top = CASH, Bottom = UPI */}
        <View style={tw`flex-col min-w-[100px]`}>
          {/* Top: CASH Paid Button */}
          <TouchableOpacity
            style={tw`flex-1 ${isCashPaid ? 'bg-slate-400 opacity-60' : 'bg-emerald-600'} justify-center items-center px-2.5 border-b border-emerald-700/60`}
            onPress={() => handleCollect('CASH')}
            disabled={isActionLoading || isCashPaid}
          >
            {isActionLoading ? (
              <ActivityIndicator color="#ffffff" size="small" />
            ) : (
              <Text style={tw`text-white text-[9px] font-extrabold uppercase`}>
                {isCashPaid ? 'CASH (PAID)' : `CASH (${cust.dueAmount})`}
              </Text>
            )}
          </TouchableOpacity>

          {/* Bottom: UPI Paid Button */}
          <TouchableOpacity
            style={tw`flex-1 ${isUpiPaid ? 'bg-slate-400 opacity-60' : 'bg-indigo-600'} justify-center items-center px-2.5`}
            onPress={() => handleCollect('UPI')}
            disabled={isActionLoading || isUpiPaid}
          >
            {isActionLoading ? (
              <ActivityIndicator color="#ffffff" size="small" />
            ) : (
              <Text style={tw`text-white text-[9px] font-extrabold uppercase`}>
                {isUpiPaid ? 'UPI (PAID)' : `UPI (${cust.dueAmount})`}
              </Text>
            )}
          </TouchableOpacity>
        </View>

        {/* NOT PAID Button */}
        <TouchableOpacity
          style={tw`bg-red-500 justify-center items-center px-3 min-w-[75px]`}
          onPress={handleNotPaidClick}
          disabled={isActionLoading}
        >
          {isActionLoading ? (
            <ActivityIndicator color="#ffffff" size="small" />
          ) : (
            <Text style={tw`text-white text-[9px] font-extrabold uppercase`}>
              NOT PAID
            </Text>
          )}
        </TouchableOpacity>
      </View>
    );
  };

  // Right actions: Revealed when swiping LEFT (Call / Edit Loan)
  const renderRightActions = () => (
    <View style={tw`flex-row mb-2 rounded-r-xl overflow-hidden`}>
      <TouchableOpacity
        style={tw`bg-sky-600 justify-center items-center px-3 min-w-[65px]`}
        onPress={() => handleCall(cust.phone)}
      >
        <Phone color="#ffffff" size={16} />
        <Text style={tw`text-white text-[9px] font-bold mt-1 uppercase`}>CALL</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={tw`bg-emerald-800 justify-center items-center px-3 min-w-[70px]`}
        onPress={() => {
          swipeableRef.current?.close();
          onCollectClick(cust);
        }}
      >
        <Edit color="#ffffff" size={15} />
        <Text style={tw`text-white text-[9px] font-bold mt-1 text-center uppercase`}>EDIT</Text>
      </TouchableOpacity>
    </View>
  );

  const totalLoan = (cust.loanAmount || 0);
  const totalPaid = cust.paidAmount !== undefined ? cust.paidAmount : (cust.status === 'PAID' ? cust.collectedAmount : 0);
  const balance = cust.balanceAmount !== undefined ? cust.balanceAmount : Math.max(0, totalLoan - totalPaid);

  const totalDues = cust.noOfDue || 10;
  const paidDues = cust.paidDuesCount !== undefined ? cust.paidDuesCount : (cust.status === 'PAID' ? 1 : 0);
  const durationText = getDaysSinceOpen(cust.openDate);

  const currentWeekDays = useMemo(() => getCurrentWeekDays(), []);
  const currentWeekRangeLabel = useMemo(() => {
    const fmt = (ds) => { const p = ds.split('-'); return `${p[2]}/${p[1]}`; };
    return `Weekly (${fmt(currentWeekDays[0].date)} - ${fmt(currentWeekDays[6].date)})`;
  }, [currentWeekDays]);

  // Build a date→amount lookup from weeklyCollections
  const collectionMap = useMemo(() => {
    const map = {};
    (cust.weeklyCollections || []).forEach((c) => {
      if (c.date) map[c.date] = c.amount || c.collectedAmount || 0;
    });
    return map;
  }, [cust.weeklyCollections]);

  return (
    <Swipeable
      ref={swipeableRef}
      onSwipeableWillOpen={() => onSwipeableOpen?.(swipeableRef.current)}
      renderLeftActions={renderLeftActions}
      renderRightActions={renderRightActions}
      friction={3}
      leftThreshold={10}
      rightThreshold={10}
      activeOffsetX={[-25, 25]}
      failOffsetY={[-15, 15]}
      overshootLeft={false}
      overshootRight={false}
    >
      <TouchableOpacity
        activeOpacity={0.9}
        style={tw`${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'} rounded-xl border p-3 mb-2.5 shadow-sm`}
        onPress={() => onCollectClick(cust)}
      >
        {/* Spacious Header Row: AccNo - Name, Full Open Date, Age & Installment Badge */}
        <View style={tw`flex-row justify-between items-start mb-2`}>
          <View style={tw`flex-1 mr-2`}>
            <Text style={tw`text-[15px] font-extrabold ${isDark ? 'text-slate-100' : 'text-slate-900'}`} numberOfLines={1}>
              {cust.accountNo} - {cust.name}
            </Text>

            <View style={tw`flex-row items-center mt-1 flex-wrap gap-x-3 gap-y-0.5`}>
              <Text style={tw`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                Open: {formatDateFull(cust.openDate)}
              </Text>
              <Text style={tw`text-xs font-semibold text-amber-600`}>
                Age: {durationText}
              </Text>
              {cust._gpsDistance !== undefined && (
                <View style={tw`flex-row items-center bg-rose-500/10 px-1.5 py-0.5 rounded border border-rose-500/20`}>
                  <MapPin color="#f43f5e" size={10} style={tw`mr-0.5`} />
                  <Text style={tw`text-[10px] font-extrabold text-rose-500`}>
                    {cust._gpsDistance >= 1000 ? `${(cust._gpsDistance / 1000).toFixed(1)} km` : `${cust._gpsDistance}m`} away
                  </Text>
                </View>
              )}
            </View>
          </View>

          <View style={tw`items-end`}>
            <View style={tw`flex-row items-center gap-1.5 mb-1`}>
              {/* History Button */}
              <TouchableOpacity
                style={tw`w-8 h-8 rounded-full bg-amber-500 justify-center items-center shadow-sm`}
                onPress={() => onOpenHistoryModal(cust)}
              >
                <ReceiptText color="#ffffff" size={14} />
              </TouchableOpacity>

              {/* GPS Add/Update Button */}
              <TouchableOpacity
                style={tw`w-8 h-8 rounded-full justify-center items-center shadow-sm ${extractGpsCoords(cust.areaName || cust.address) ? 'bg-emerald-500' : 'bg-rose-400'
                  } ${isGpsLoading ? 'opacity-80' : ''}`}
                disabled={isGpsLoading}
                onPress={() => {
                  setIsGpsLoading(true);
                  onAddGps(cust, () => setIsGpsLoading(false));
                }}
              >
                {isGpsLoading
                  ? <ActivityIndicator size="small" color="#ffffff" />
                  : <MapPin color="#ffffff" size={14} />}
              </TouchableOpacity>

              {/* CALL Symbol Button */}
              <TouchableOpacity
                style={tw`w-8 h-8 rounded-full bg-sky-500 justify-center items-center shadow-sm`}
                onPress={() => handleCall(cust.phone)}
              >
                <Phone color="#ffffff" size={14} />
              </TouchableOpacity>
            </View>
            <Text style={tw`text-[11px] font-extrabold text-indigo-600`}>
              Install: ₹{cust.dueAmount} ({paidDues}/{totalDues})
            </Text>
          </View>
        </View>

        {/* Compact Financial Formula Strip: Total Loan - Total Paid = Balance (+ Paid Today) */}
        <View style={tw`flex-row justify-between ${isDark ? 'bg-slate-900/60 border-slate-700' : 'bg-slate-50 border-slate-200'} rounded-md py-1.5 px-1.5 my-1.5 border`}>

          <View style={tw`flex-1 items-center border-r ${isDark ? 'border-slate-700' : 'border-slate-200'}`}>
            <Text style={tw`text-[10px] font-extrabold ${isDark ? 'text-slate-400' : 'text-slate-500'} uppercase`}>Balance</Text>
            <Text style={tw`text-xs font-black text-rose-600`}>
              {formatCurrency(balance)}
            </Text>
          </View>

          <View style={tw`flex-1 items-center border-r ${isDark ? 'border-slate-700' : 'border-slate-200'}`}>
            <Text style={tw`text-[10px] font-extrabold ${isDark ? 'text-slate-400' : 'text-slate-500'} uppercase`}>Total Paid</Text>
            <Text style={tw`text-xs font-black text-indigo-600`}>
              {formatCurrency(totalPaid)}
            </Text>
          </View>

          <View style={tw`flex-1 items-center border-r ${isDark ? 'border-slate-700' : 'border-slate-200'}`}>
            <Text style={tw`text-[10px] font-extrabold ${isDark ? 'text-slate-400' : 'text-slate-500'} uppercase`}>Total Loan</Text>
            <Text style={tw`text-xs font-black ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>
              {formatCurrency(totalLoan)}
            </Text>
          </View>

          <View style={tw`flex-1 items-center`}>
            <Text style={tw`text-[10px] font-extrabold ${isDark ? 'text-slate-400' : 'text-slate-500'} uppercase`}>Paid Today</Text>
            <Text style={tw`text-xs font-black ${cust.collectedAmount > 0 ? 'text-emerald-600' : 'text-slate-400'}`}>
              {cust.collectedAmount > 0 ? formatCurrency(cust.collectedAmount) : '₹0'}
            </Text>
          </View>
        </View>

        {/* Expandable Weekly History Strip Header (Matches MobileCollectionCard.jsx) */}
        <View style={tw`pt-1 border-t ${isDark ? 'border-white/5' : 'border-slate-100'} flex-row justify-between items-center`}>
          <TouchableOpacity
            style={tw`flex-row items-center py-0.5`}
            onPress={() => setShowWeekly(!showWeekly)}
          >
            <Text style={tw`text-[9px] font-extrabold ${isDark ? 'text-indigo-400' : 'text-indigo-600'} uppercase mr-1`}>
              {currentWeekRangeLabel}
            </Text>
            <ChevronDown
              color={isDark ? "#818cf8" : "#4f46e5"}
              size={12}
              style={{ transform: [{ rotate: showWeekly ? '180deg' : '0deg' }] }}
            />
          </TouchableOpacity>

          <StatusBadge
            status={cust.status}
            label={cust.status === 'PAID' ? `PAID (${cust.paymentMode || 'CASH'})` : 'PENDING'}
          />
        </View>

        {/* Collapsible 7-Day Current Week Grid (Matches MobileCollectionCard.jsx) */}
        {showWeekly && (
          <View style={tw`mt-1.5 p-2 ${isDark ? 'bg-slate-900/40 border-slate-700' : 'bg-slate-50 border-slate-200'} rounded-lg border`}>
            <View style={tw`flex-row justify-between items-center`}>
              {currentWeekDays.map((day, idx) => {
                const isTodayPaid = day.isToday && cust.collectedAmount > 0;
                const mapAmt = collectionMap[day.date] || 0;
                const amt = isTodayPaid ? cust.collectedAmount : mapAmt;
                const isPaid = amt > 0;

                return (
                  <View key={idx} style={tw`flex-1 items-center gap-1`}>
                    <Text style={tw`text-[9px] font-extrabold uppercase ${day.isToday ? 'text-indigo-600 font-black' : (isDark ? 'text-slate-400' : 'text-slate-500')}`}>
                      {day.dayLabel}
                    </Text>
                    <View style={tw`w-6 h-6 rounded-full justify-center items-center ${day.isFuture
                      ? (isDark ? 'bg-slate-800' : 'bg-slate-100')
                      : isPaid
                        ? 'bg-indigo-600'
                        : (isDark ? 'bg-slate-800 border border-rose-900/40' : 'bg-white border border-rose-200')
                      }`}>
                      <Text style={tw`text-[8px] font-black ${day.isFuture ? (isDark ? 'text-slate-600' : 'text-slate-300') :
                        isPaid ? 'text-white' : 'text-rose-500'
                        }`}>
                        {day.isFuture ? '-' : isPaid ? `${amt}` : '0'}
                      </Text>
                    </View>
                  </View>
                );
              })}
            </View>
          </View>
        )}
      </TouchableOpacity>
    </Swipeable>
  );
});

export default function LineDetailsScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const { lineNumber, name: lineNameParam, date: routeDate } = route.params || {};
  const selectedDate = routeDate || getLocalDateString();

  useEffect(() => {
    if (lineNumber) {
      const formattedDate = formatDateFull(selectedDate);
      const dateTag = selectedDate === getLocalDateString() ? 'Today' : formattedDate;
      navigation.setOptions({
        title: lineNameParam ? `${lineNameParam} (${dateTag})` : `Line #${lineNumber} (${dateTag})`,
      });
    }
  }, [navigation, lineNumber, lineNameParam, selectedDate]);

  const theme = useAppStore((state) => state.theme);
  const lineCustomers = useAppStore((state) => state.lineCustomers);
  const setLineCustomers = useAppStore((state) => state.setLineCustomers);
  const demoMode = useAppStore((state) => state.demoMode);
  const loading = useAppStore((state) => state.loading);
  const setLoading = useAppStore((state) => state.setLoading);
  const addCollection = useAppStore((state) => state.addCollection);

  const isDark = theme === 'dark';

  const [searchQuery, setSearchQuery] = useState('');
  const [filterTab, setFilterTab] = useState('COLLECT');
  const [collectionModalVisible, setCollectionModalVisible] = useState(false);
  const [historyModalVisible, setHistoryModalVisible] = useState(false);
  const [curColModalVisible, setCurColModalVisible] = useState(false);
  const [customerMapModalVisible, setCustomerMapModalVisible] = useState(false);
  const [activeCustomer, setActiveCustomer] = useState(null);

  const [displayLimit, setDisplayLimit] = useState(150);

  const [fetching, setFetching] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [isLocating, setIsLocating] = useState(false);
  const [gpsNearbyList, setGpsNearbyList] = useState(null); // null = GPS mode off; array = GPS mode on

  const flatListRef = useRef(null);

  const handleGpsNearbySearch = useCallback(async () => {
    // If GPS mode is already on, clear it (toggle)
    if (gpsNearbyList !== null) {
      setGpsNearbyList(null);
      return;
    }
    setIsLocating(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(
          'Location Permission Denied',
          'Please enable location access for Vasool Note in Settings → Apps → Vasool Note → Permissions → Location.',
          [{ text: 'OK' }]
        );
        return;
      }
      const pos = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });
      const { latitude, longitude } = pos.coords;

      // Ensure line customers are loaded (if initial fetch is still in progress)
      let listToSearch = allCustomers;
      if (listToSearch.length === 0) {
        await loadLineData(false);
        listToSearch = useAppStore.getState().lineCustomers[lineNumber] || [];
      }

      // Extract all customers with saved GPS coords from any address field
      const gpsCustomers = [];
      const nonGpsCustomers = [];

      listToSearch.forEach((cust) => {
        const coords = extractGpsCoords(cust.areaName) || extractGpsCoords(cust.address) || extractGpsCoords(cust.customer?.address);
        if (coords) {
          const distance = getHaversineDistance(latitude, longitude, coords.lat, coords.lng);
          gpsCustomers.push({ ...cust, _gpsDistance: Math.round(distance) });
        } else {
          nonGpsCustomers.push({ ...cust, _gpsDistance: undefined });
        }
      });

      // Sort GPS customers by distance ascending (nearest first)
      gpsCustomers.sort((a, b) => a._gpsDistance - b._gpsDistance);

      // Combine: First GPS customers (nearest first), followed by Non-GPS customers
      const combinedList = [...gpsCustomers, ...nonGpsCustomers];
      setGpsNearbyList(combinedList);

      // Scroll to top to show nearest match
      setTimeout(() => flatListRef.current?.scrollToOffset({ offset: 0, animated: true }), 100);
    } catch (err) {
      Alert.alert('GPS Error', 'Could not fetch location. Please try again.');
    } finally {
      setIsLocating(false);
    }
  }, [allCustomers, loadLineData, lineNumber]);

  // onDone() is called by CustomerItem to stop the GPS button spinner once position is obtained
  const handleAddGps = useCallback(async (cust, onDone) => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        onDone?.();
        Alert.alert('Permission Denied', 'Enable location access in Settings to add GPS to this customer.');
        return;
      }
      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
      const { latitude, longitude } = pos.coords;

      // Position obtained — stop the button spinner before showing the alert
      onDone?.();

      const customerCode = cust.customerCode;
      if (!customerCode) {
        Alert.alert('Missing Info', 'Customer code not found. Cannot save GPS.');
        return;
      }

      // Strip any existing GPS tag or URL then append new coords
      let baseAddress = [cust.areaName, cust.address].filter(Boolean).join(' ');
      baseAddress = baseAddress.replace(/GPS:?.*/gi, '').replace(/(?:q=|@)-?\d+\.\d+,-?\d+\.\d+/gi, '').trim();
      const newAddress = `${baseAddress}\nGPS: ${latitude.toFixed(6)}, ${longitude.toFixed(6)}`;

      Alert.alert(
        extractGpsCoords(cust.areaName || cust.address) ? 'Update GPS Location' : 'Add GPS Location',
        `Save current location for ${cust.name}?\nLat: ${latitude.toFixed(6)}, Lng: ${longitude.toFixed(6)}`,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Save',
            onPress: async () => {
              try {
                await updateCustomerGpsRequest(customerCode, newAddress);

                // Immediately update local store so UI and GPS nearby search see the new coords instantly
                const currentList = lineCustomers[lineNumber] || [];
                const updatedList = currentList.map((c) => {
                  if (c.id === cust.id || (customerCode && c.customerCode === customerCode)) {
                    return { ...c, areaName: newAddress, address: newAddress };
                  }
                  return c;
                });
                setLineCustomers(lineNumber, updatedList);
                setGpsNearbyList(null); // Reset nearby list view to force re-render

                // Also trigger background load to sync with backend
                loadLineData(true);
                Alert.alert('GPS Saved', `Location saved for ${cust.name}.`);
              } catch (err) {
                Alert.alert('Save Failed', err.response?.data?.message || err.message || 'Failed to save GPS.');
              }
            },
          },
        ]
      );
    } catch (err) {
      onDone?.();
      Alert.alert('GPS Error', 'Could not get location. Please try again.');
    }
  }, [loadLineData]);

  // Single active swipeable ref management
  const openSwipeableRef = useRef(null);

  const handleSwipeableOpen = useCallback((ref) => {
    if (openSwipeableRef.current && openSwipeableRef.current !== ref) {
      openSwipeableRef.current.close();
    }
    openSwipeableRef.current = ref;
  }, []);

  const closeCurrentSwipeable = useCallback(() => {
    if (openSwipeableRef.current) {
      openSwipeableRef.current.close();
      openSwipeableRef.current = null;
    }
  }, []);

  // Close open swipeable when navigating away or switching tabs
  useFocusEffect(
    useCallback(() => {
      return () => {
        closeCurrentSwipeable();
      };
    }, [closeCurrentSwipeable])
  );

  // Close open swipeable when changing filter tab or searching
  useEffect(() => {
    closeCurrentSwipeable();
  }, [filterTab, searchQuery, closeCurrentSwipeable]);

  const handleOpenCustomer = useCallback((c) => {
    Keyboard.dismiss();
    navigation.navigate('CustomerDetails', { customer: c, lineNumber });
  }, [navigation, lineNumber]);

  const handleCollectClick = useCallback((c) => {
    Keyboard.dismiss();
    setActiveCustomer(c);
    setCollectionModalVisible(true);
  }, []);

  const handleOpenHistoryModal = useCallback((c) => {
    Keyboard.dismiss();
    setActiveCustomer(c);
    setHistoryModalVisible(true);
  }, []);

  const allCustomers = lineCustomers[lineNumber] || [];

  // Fetch real live backend data for this line
  const loadLineData = useCallback(async (isRefresh = false) => {
    if (demoMode || !lineNumber) return;
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setFetching(true);
    }

    try {
      const targetDate = selectedDate || getLocalDateString();
      const [accountsRes, collectionsRes] = await Promise.all([
        fetchAccountsByLine(lineNumber),
        fetchCollectionsByDate(targetDate, lineNumber),
      ]);

      const accounts = accountsRes?.data || accountsRes || [];
      const collections = collectionsRes?.data || collectionsRes || [];

      if (Array.isArray(accounts)) {
        const paidMap = {};
        collections.forEach((col) => { paidMap[col.accountNo] = col; });

        const customers = accounts.map((acc) => {
          const paid = paidMap[acc.accountNo];
          const loanAmount = (acc.loanAmount || 0) + (acc.interestAmount || 0);
          const paidAmount = acc.paidAmount || (paid ? paid.collectedAmount : 0);
          const balanceAmount = acc.balanceAmount !== undefined ? acc.balanceAmount : Math.max(0, loanAmount - paidAmount);

          return {
            id: acc.id,
            name: acc.customer?.name || acc.customerName || 'Unknown',
            accountNo: acc.accountNo,
            areaName: acc.customer?.address || acc.areaName || '—',
            lineId: acc.lineNumber,
            loanAmount,
            interestAmount: acc.interestAmount || 0,
            dueAmount: acc.dueAmount || 0,
            collectedAmount: paid ? paid.collectedAmount : 0,
            status: paid ? (paid.collectedAmount === 0 ? 'NOT_PAID' : 'PAID') : 'PENDING',
            phone: acc.customer?.mobileNumber || acc.customer?.phone || '',
            paymentMode: paid ? paid.paymentMode : undefined,
            customerCode: acc.customer?.customerCode || acc.customerCode || null,
            openDate: acc.openDate || acc.createdAt || getLocalDateString(),
            paidAmount,
            balanceAmount,
            noOfDue: acc.noOfDue || 10,
            noOfDays: acc.noOfDays !== undefined ? acc.noOfDays : undefined,
            paidDuesCount: acc.paidDuesCount || (acc.dueAmount > 0 ? Math.floor(paidAmount / acc.dueAmount) : (paid ? 1 : 0)),
            weeklyCollections: acc.weeklyCollections || [],
          };
        });
        setLineCustomers(lineNumber, customers);
      }
    } catch (err) {
      console.error('LineDetailsScreen fetch error:', err);
    } finally {
      setFetching(false);
      setRefreshing(false);
    }
  }, [demoMode, lineNumber, setLineCustomers]);

  useEffect(() => {
    loadLineData(false);
  }, [loadLineData]);

  const filteredCustomers = useMemo(() => {
    let sourceList = gpsNearbyList !== null ? gpsNearbyList : allCustomers;

    return sourceList.filter((cust) => {
      const q = String(searchQuery || '').toLowerCase().trim();

      const name = String(cust.name || '').toLowerCase();
      const accountNo = String(cust.accountNo || '').toLowerCase();

      const matchesSearch =
        !q ||
        name.includes(q) ||
        accountNo.includes(q);

      const isPaid = cust.status === 'PAID' || Number(cust.collectedAmount || 0) > 0;
      const isNotPaid = cust.status === 'NOT_PAID' || cust.status === 'NOT PAID';
      const isPending = !isPaid && !isNotPaid;

      let matchesTab = true;
      if (filterTab === 'COLLECT') {
        matchesTab = isPending;
      } else if (filterTab === 'PAID') {
        matchesTab = isPaid;
      } else if (filterTab === 'NOT PAID') {
        matchesTab = isNotPaid;
      }

      return matchesSearch && matchesTab;
    });
  }, [allCustomers, searchQuery, filterTab, gpsNearbyList]);

  const tabCounts = useMemo(() => {
    const sourceList = gpsNearbyList !== null ? gpsNearbyList : allCustomers;
    const counts = { ALL: sourceList.length, COLLECT: 0, PAID: 0, 'NOT PAID': 0 };

    sourceList.forEach((cust) => {
      const isPaid = cust.status === 'PAID' || Number(cust.collectedAmount || 0) > 0;
      const isNotPaid = cust.status === 'NOT_PAID' || cust.status === 'NOT PAID';

      if (isPaid) {
        counts.PAID += 1;
      } else if (isNotPaid) {
        counts['NOT PAID'] += 1;
      } else {
        counts.COLLECT += 1;
      }
    });

    return counts;
  }, [allCustomers, gpsNearbyList]);

  const gpsCounts = useMemo(() => {
    if (!gpsNearbyList) return { gps: 0, nonGps: 0 };
    let gps = 0;
    let nonGps = 0;
    gpsNearbyList.forEach((c) => {
      if (c._gpsDistance !== undefined) gps += 1;
      else nonGps += 1;
    });
    return { gps, nonGps };
  }, [gpsNearbyList]);

  // Reset progressive display limit when filter, search, or GPS mode changes
  useEffect(() => {
    setDisplayLimit(150);
  }, [searchQuery, filterTab, gpsNearbyList]);

  const visibleCustomers = useMemo(() => {
    return filteredCustomers.slice(0, displayLimit);
  }, [filteredCustomers, displayLimit]);

  const handleEndReached = useCallback(() => {
    if (displayLimit < filteredCustomers.length) {
      setDisplayLimit((prev) => Math.min(prev + 150, filteredCustomers.length));
    }
  }, [displayLimit, filteredCustomers.length]);

  // Quick Pay Handler (Directly saves due amount with selected payment mode on swipe button press)
  const handleQuickPay = useCallback(async (cust, amount, mode = 'CASH') => {
    setLoading(true);
    if (demoMode) {
      setTimeout(() => {
        addCollection(lineNumber, amount, mode, cust);
        setLoading(false);
        Alert.alert('Collection Saved', `Recorded ₹${amount} (${mode}) payment for ${cust.name}.`);
      }, 300);
      return;
    }

    try {
      const payload = {
        loanAccountId: cust.id,
        collectionDate: selectedDate || getLocalDateString(),
        collectionAmount: cust.dueAmount,
        collectedAmount: amount,
        paymentMode: mode,
      };
      const res = await recordCollectionRequest(payload);
      if (res && res.statusCode === 200) {
        addCollection(lineNumber, amount, mode, cust);
        // Alert.alert('Saved', `₹${amount} recorded for ${cust.name}.`);
        loadLineData(true);
      } else {
        Alert.alert('Error', res?.message || 'Save failed');
      }
    } catch (err) {
      Alert.alert('Save Failed', err.response?.data?.message || err.message || 'API error');
    } finally {
      setLoading(false);
    }
  }, [demoMode, lineNumber, addCollection, loadLineData, setLoading]);

  // Direct Not Paid Handler (Directly saves 0 amount while staying on current tab)
  const handleMarkNotPaid = useCallback(async (cust) => {
    setLoading(true);
    if (demoMode) {
      setTimeout(() => {
        addCollection(lineNumber, 0, 'CASH', cust);
        setLoading(false);
        Alert.alert('Not Paid Entry', `${cust.name} marked as NOT PAID (₹0).`);
      }, 300);
      return;
    }

    try {
      const payload = {
        loanAccountId: cust.id,
        collectionDate: selectedDate || getLocalDateString(),
        collectionAmount: cust.dueAmount,
        collectedAmount: 0,
        paymentMode: 'CASH',
      };
      const res = await recordCollectionRequest(payload);
      if (res && res.statusCode === 200) {
        addCollection(lineNumber, 0, 'CASH', cust);
        loadLineData(true);
      } else {
        Alert.alert('Error', res?.message || 'Save failed');
      }
    } catch (err) {
      Alert.alert('Save Failed', err.response?.data?.message || err.message || 'API error');
    } finally {
      setLoading(false);
    }
  }, [demoMode, lineNumber, addCollection, loadLineData, setLoading]);

  const handleSaveCollection = async (amountNum, mode) => {
    setLoading(true);
    if (demoMode) {
      setTimeout(() => {
        addCollection(lineNumber, amountNum, mode, activeCustomer);
        setLoading(false);
        setCollectionModalVisible(false);
        Alert.alert('Collection Saved', 'Receipt logged offline successfully!');
      }, 500);
      return;
    }

    try {
      const payload = {
        loanAccountId: activeCustomer.id,
        collectionDate: selectedDate || getLocalDateString(),
        collectionAmount: activeCustomer.dueAmount,
        collectedAmount: amountNum,
        paymentMode: mode,
      };
      const res = await recordCollectionRequest(payload);
      if (res && res.statusCode === 200) {
        addCollection(lineNumber, amountNum, mode, activeCustomer);
        setCollectionModalVisible(false);
        loadLineData(true);
      } else {
        Alert.alert('Error', res.message || 'Post failed');
      }
    } catch (err) {
      Alert.alert('Save Collection Failed', err.response?.data?.message || err.message || 'API error.');
    } finally {
      setLoading(false);
    }
  };

  const renderItem = useCallback(({ item }) => (
    <CustomerItem
      cust={item}
      onOpenCustomer={handleOpenCustomer}
      onCollectClick={handleCollectClick}
      onQuickPay={handleQuickPay}
      onMarkNotPaid={handleMarkNotPaid}
      onOpenHistoryModal={handleOpenHistoryModal}
      onAddGps={handleAddGps}
      isDark={isDark}
      onSwipeableOpen={handleSwipeableOpen}
    />
  ), [handleOpenCustomer, handleCollectClick, handleQuickPay, handleMarkNotPaid, handleOpenHistoryModal, handleAddGps, isDark, handleSwipeableOpen]);

  const keyExtractor = useCallback((item) => String(item.id || item.accountNo), []);

  // Render full screen reusable loader when initial real data fetch is in progress
  if (fetching && allCustomers.length === 0) {
    return <Loader message={`Fetching Line #${lineNumber} Accounts...`} theme={theme} />;
  }

  return (
    <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
      <View style={tw`flex-1 ${isDark ? 'bg-slate-900' : 'bg-slate-50'}`}>
        {/* Search & Filters */}
        <View style={tw`${isDark ? 'bg-slate-800 border-b border-slate-700' : 'bg-white border-b border-slate-200'} p-3`}>
          <View style={tw`flex-row items-center gap-2 mb-2.5`}>
            <View style={tw`flex-1 flex-row items-center ${isDark ? 'bg-slate-900/40 border-slate-700' : 'bg-slate-100 border-slate-200'} rounded-lg border px-2.5 h-[38px]`}>
              <Search color={isDark ? "#94a3b8" : "#64748b"} size={18} style={tw`mr-1.5`} />
              <TextInput
                style={tw`flex-1 ${isDark ? 'text-slate-50' : 'text-slate-800'} text-[13px]`}
                placeholder="Search by name or A/C no..."
                placeholderTextColor={isDark ? "#94a3b8" : "#64748b"}
                value={searchQuery}
                onChangeText={setSearchQuery}
                returnKeyType="done"
                onSubmitEditing={Keyboard.dismiss}
              />
              {!!searchQuery && (
                <TouchableOpacity onPress={() => { setSearchQuery(''); Keyboard.dismiss(); }} style={tw`p-1 ml-1`}>
                  <XCircle color={isDark ? "#94a3b8" : "#64748b"} size={16} />
                </TouchableOpacity>
              )}
            </View>



            {/* GPS Nearby Search Icon Button */}
            <TouchableOpacity
              style={tw`w-[38px] h-[38px] rounded-lg border justify-center items-center ${gpsNearbyList !== null
                ? 'border-rose-500 bg-rose-500'
                : (isDark ? 'border-rose-900/50 bg-rose-950/40' : 'border-rose-200 bg-rose-50')
                }`}
              onPress={() => { Keyboard.dismiss(); handleGpsNearbySearch(); }}
              disabled={isLocating}
            >
              {isLocating
                ? <ActivityIndicator size="small" color={gpsNearbyList !== null ? '#fff' : '#f43f5e'} />
                : <MapPin color={gpsNearbyList !== null ? '#fff' : '#f43f5e'} size={18} />}
            </TouchableOpacity>

            {/* Current Date Collection Summary Icon Button */}
            <TouchableOpacity
              style={tw`w-[38px] h-[38px] rounded-lg border border-emerald-200 bg-emerald-50 ${isDark ? 'border-emerald-900/50 bg-emerald-950/40' : ''} justify-center items-center`}
              onPress={() => { Keyboard.dismiss(); setCurColModalVisible(true); }}
            >
              <Banknote color="#10b981" size={18} />
            </TouchableOpacity>


            {/* Customer Map View Icon Button */}
            <TouchableOpacity
              style={tw`w-[38px] h-[38px] rounded-lg border border-indigo-200 bg-indigo-50 ${isDark ? 'border-indigo-900/50 bg-indigo-950/40' : ''} justify-center items-center`}
              onPress={() => { Keyboard.dismiss(); setCustomerMapModalVisible(true); }}
            >
              <Map color="#6366f1" size={18} />
            </TouchableOpacity>
          </View>

          <View style={tw`flex-row justify-between`}>
            {['ALL', 'COLLECT', 'PAID', 'NOT PAID'].map((tab) => {
              const isSelected = filterTab === tab;
              const count = tabCounts[tab] || 0;

              return (
                <TouchableOpacity
                  key={tab}
                  style={tw`flex-1 items-center py-1.5 rounded-md ${isSelected ? (isDark ? 'bg-indigo-500/15' : 'bg-indigo-50') : ''}`}
                  onPress={() => { Keyboard.dismiss(); setFilterTab(tab); }}
                >
                  <Text style={tw`text-[11px] ${isSelected ? 'text-indigo-500 font-bold' : (isDark ? 'text-slate-400' : 'text-slate-500')} font-semibold`}>
                    {tab} <Text style={tw`text-[10px] ${isSelected ? 'text-indigo-600 font-extrabold' : (isDark ? 'text-slate-500' : 'text-slate-400')}`}>({count})</Text>
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* ── GPS Mode Banner ── */}
        {gpsNearbyList !== null && (
          <View style={tw`flex-row items-center justify-between px-3 py-1.5 ${isDark ? 'bg-rose-900/40 border-b border-rose-700/40' : 'bg-rose-50 border-b border-rose-200'}`}>
            <View style={tw`flex-row items-center gap-1.5`}>
              <MapPin color="#f43f5e" size={12} />
              <Text style={tw`text-[11px] font-bold text-rose-500`}>
                GPS Mode — {gpsCounts.gps} GPS + {gpsCounts.nonGps} Non-GPS
              </Text>
            </View>
            <TouchableOpacity onPress={() => setGpsNearbyList(null)} style={tw`px-2 py-0.5 rounded bg-rose-500`}>
              <Text style={tw`text-[10px] font-extrabold text-white`}>Clear</Text>
            </TouchableOpacity>
          </View>
        )}

        {(loading || (fetching && allCustomers.length > 0)) && (
          <View style={tw`flex-row items-center justify-center py-1.5 px-4 ${loading
            ? (isDark ? 'bg-emerald-900/60 border-b border-emerald-700/40' : 'bg-emerald-50 border-b border-emerald-200')
            : (isDark ? 'bg-indigo-900/40 border-b border-indigo-700/30' : 'bg-indigo-50 border-b border-indigo-200')
            }`}>
            <ActivityIndicator
              size="small"
              color={loading ? '#10b981' : (isDark ? '#818cf8' : '#4f46e5')}
            />
            <Text style={tw`ml-2 text-[11px] font-bold ${loading
              ? (isDark ? 'text-emerald-300' : 'text-emerald-700')
              : (isDark ? 'text-indigo-300' : 'text-indigo-600')
              }`}>
              {loading ? 'Saving payment...' : 'Syncing data...'}
            </Text>
          </View>
        )}

        <FlatList
          ref={flatListRef}
          data={visibleCustomers}
          renderItem={renderItem}
          keyExtractor={keyExtractor}
          contentContainerStyle={tw`p-3 pb-8`}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          onScrollBeginDrag={Keyboard.dismiss}
          initialNumToRender={10}
          maxToRenderPerBatch={10}
          updateCellsBatchingPeriod={40}
          windowSize={11}
          removeClippedSubviews={true}
          onEndReached={handleEndReached}
          onEndReachedThreshold={0.8}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadLineData(true)}
              colors={['#818cf8', '#4f46e5']}
              tintColor={isDark ? '#818cf8' : '#4f46e5'}
            />
          }
          ListFooterComponent={
            displayLimit < filteredCustomers.length ? (
              <View style={tw`py-3 items-center`}>
                <ActivityIndicator size="small" color={isDark ? '#818cf8' : '#4f46e5'} />
                <Text style={tw`${isDark ? 'text-slate-400' : 'text-slate-500'} text-[11px] font-semibold mt-1`}>
                  Showing {visibleCustomers.length} of {filteredCustomers.length} customers...
                </Text>
              </View>
            ) : filteredCustomers.length > 150 ? (
              <Text style={tw`${isDark ? 'text-slate-500' : 'text-slate-400'} text-[10px] text-center py-2 italic`}>
                All {filteredCustomers.length} customers loaded.
              </Text>
            ) : null
          }
          ListEmptyComponent={
            fetching ? (
              <Loader inline message="Refreshing accounts..." theme={theme} />
            ) : (
              <Text style={tw`${isDark ? 'text-slate-400' : 'text-slate-500'} text-xs text-center py-4`}>
                No customers match this filter.
              </Text>
            )
          }
        />

        <RecordCollectionModal
          visible={collectionModalVisible}
          customer={activeCustomer}
          onClose={() => setCollectionModalVisible(false)}
          onSave={handleSaveCollection}
          loading={loading}
          theme={theme}
        />

        <PaymentHistoryModal
          visible={historyModalVisible}
          customer={activeCustomer}
          onClose={() => setHistoryModalVisible(false)}
          theme={theme}
        />

        <CurrentCollectionModal
          visible={curColModalVisible}
          lineNumber={lineNumber}
          selectedDate={selectedDate}
          onClose={() => setCurColModalVisible(false)}
          theme={theme}
        />

        <CustomerMapModal
          visible={customerMapModalVisible}
          customers={filteredCustomers.length > 0 ? filteredCustomers : allCustomers}
          onClose={() => setCustomerMapModalVisible(false)}
          onCollectClick={handleCollectClick}
          title={`Line #${lineNumber} Customer Map`}
          isDark={isDark}
        />
      </View>
    </TouchableWithoutFeedback>
  );
}
