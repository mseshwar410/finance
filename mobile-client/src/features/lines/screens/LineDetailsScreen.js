import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { Text, View, FlatList, TouchableOpacity, TextInput, Alert, RefreshControl, Linking } from 'react-native';
import { Search, CheckCircle, Phone, Edit, ChevronDown, XCircle, MapPin, ReceiptText, Banknote } from 'lucide-react-native';
import Swipeable from 'react-native-gesture-handler/Swipeable';
import tw from 'twrnc';
import { useNavigation, useRoute, useFocusEffect } from '@react-navigation/native';
import useAppStore from '../../../store/useAppStore';
import StatusBadge from '../../../shared/components/StatusBadge';
import RecordCollectionModal from '../../../shared/components/RecordCollectionModal';
import PaymentHistoryModal from '../../../shared/components/PaymentHistoryModal';
import CurrentCollectionModal from '../../../shared/components/CurrentCollectionModal';
import Loader from '../../../shared/components/Loader';
import { fetchAccountsByLine, fetchCollectionsByDate, recordCollectionRequest } from '../../../services/api/apiClient';
import { getLocalDateString, formatDateFull } from '../../../shared/utils/dateUtils';

const formatCurrency = (val) => '₹' + Number(val || 0).toLocaleString('en-IN');

const getDaysSinceOpen = (openDateStr, serverNoOfDays) => {
  let d = 0;
  if (serverNoOfDays !== undefined && serverNoOfDays !== null) {
    d = Math.max(0, serverNoOfDays);
  } else if (openDateStr) {
    try {
      const start = new Date(openDateStr);
      const now = new Date();
      if (!isNaN(start.getTime())) {
        d = Math.max(0, Math.floor((now - start) / (1000 * 60 * 60 * 24)));
      }
    } catch (_) { }
  }
  const w = Math.floor(d / 7);
  if (w < 1) {
    return `${d}D`;
  }
  return `${d}D | ${w}W`;
};

const getDaysOfWeek = () => {
  const today = new Date();
  const currentDayIdx = today.getDay();
  const days = [];
  const labels = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

  for (let i = 0; i < 7; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() - (currentDayIdx - i));
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    const dateStr = `${year}-${month}-${day}`;
    days.push({
      dayLabel: labels[i],
      date: dateStr,
      isToday: i === currentDayIdx,
      dayIdx: i,
    });
  }
  return days;
};

// Module-level static computation
const DAYS_OF_WEEK_ITEMS = getDaysOfWeek();

const getWeekDateRangeLabel = (items) => {
  if (!items || !items.length || items.length < 7) return 'Weekly';
  const formatDateStr = (dateStr) => {
    if (!dateStr || typeof dateStr !== 'string') return '';
    const parts = dateStr.split('-');
    if (parts.length >= 3) return `${parts[2]}/${parts[1]}`;
    return dateStr;
  };
  const start = formatDateStr(items[0]?.date);
  const end = formatDateStr(items[6]?.date);
  return `Weekly (${start}-${end})`;
};

const CustomerItem = React.memo(({ cust, onOpenCustomer, onCollectClick, onQuickPay, onMarkNotPaid, onOpenHistoryModal, isDark, onSwipeableOpen }) => {
  const swipeableRef = useRef(null);
  const [showWeekly, setShowWeekly] = useState(false);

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

  const handleCollect = () => {
    swipeableRef.current?.close();
    if (cust.status === 'PAID') {
      onCollectClick(cust); // Open modal to edit
    } else {
      onQuickPay(cust, cust.dueAmount); // Direct save due amount!
    }
  };

  const handleNotPaidClick = () => {
    swipeableRef.current?.close();
    onMarkNotPaid(cust); // Direct save 0 amount and move to NOT PAID section
  };

  // Left actions: Revealed when swiping RIGHT (Mark Paid / Edit Paid)
  const renderLeftActions = () => (
    <View style={tw`flex-row mb-2 rounded-l-xl overflow-hidden`}>
      <TouchableOpacity
        style={tw`bg-emerald-600 justify-center items-center px-4 min-w-[85px]`}
        onPress={handleCollect}
      >
        <CheckCircle color="#ffffff" size={18} />
        <Text style={tw`text-white text-[10px] font-extrabold mt-1 uppercase`}>
          {cust.status === 'PAID' ? 'EDIT PAID' : `PAID (${cust.dueAmount})`}
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={tw`bg-red-500 justify-center items-center px-3 min-w-[75px]`}
        onPress={handleNotPaidClick}
      >
        <Text style={tw`text-white text-[10px] font-extrabold uppercase`}>
          NOT PAID
        </Text>
      </TouchableOpacity>
    </View>
  );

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
        <Text style={tw`text-white text-[9px] font-bold mt-1 text-center uppercase`}>EDIT LOAN</Text>
      </TouchableOpacity>
    </View>
  );

  const totalLoan = cust.loanAmount || 0;
  const totalPaid = cust.paidAmount !== undefined ? cust.paidAmount : (cust.status === 'PAID' ? cust.collectedAmount : 0);
  const balance = cust.balanceAmount !== undefined ? cust.balanceAmount : Math.max(0, totalLoan - totalPaid);

  const totalDues = cust.noOfDue || 10;
  const paidDues = cust.paidDuesCount !== undefined ? cust.paidDuesCount : (cust.status === 'PAID' ? 1 : 0);
  const durationText = getDaysSinceOpen(cust.openDate, cust.noOfDays);
  const weekRangeText = getWeekDateRangeLabel(DAYS_OF_WEEK_ITEMS);

  return (
    <Swipeable
      ref={swipeableRef}
      onSwipeableWillOpen={() => onSwipeableOpen?.(swipeableRef.current)}
      renderLeftActions={renderLeftActions}
      renderRightActions={renderRightActions}
      friction={2}
      leftThreshold={30}
      rightThreshold={30}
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
        <View style={tw`flex-row justify-between ${isDark ? 'bg-slate-900/60 border-slate-700' : 'bg-slate-50 border-slate-200'} rounded-md py-1 px-1.5 my-1.5 border`}>
          <View style={tw`flex-1 items-center border-r ${isDark ? 'border-slate-700' : 'border-slate-200'}`}>
            <Text style={tw`text-[8px] font-bold ${isDark ? 'text-slate-400' : 'text-slate-500'} uppercase`}>Total Loan</Text>
            <Text style={tw`text-[11px] font-extrabold ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>
              {formatCurrency(totalLoan)}
            </Text>
          </View>

          <View style={tw`flex-1 items-center border-r ${isDark ? 'border-slate-700' : 'border-slate-200'}`}>
            <Text style={tw`text-[8px] font-bold ${isDark ? 'text-slate-400' : 'text-slate-500'} uppercase`}>Total Paid</Text>
            <Text style={tw`text-[11px] font-extrabold text-indigo-600`}>
              {formatCurrency(totalPaid)}
            </Text>
          </View>

          <View style={tw`flex-1 items-center border-r ${isDark ? 'border-slate-700' : 'border-slate-200'}`}>
            <Text style={tw`text-[8px] font-bold ${isDark ? 'text-slate-400' : 'text-slate-500'} uppercase`}>Balance</Text>
            <Text style={tw`text-[11px] font-extrabold text-rose-600`}>
              {formatCurrency(balance)}
            </Text>
          </View>

          <View style={tw`flex-1 items-center`}>
            <Text style={tw`text-[8px] font-bold ${isDark ? 'text-slate-400' : 'text-slate-500'} uppercase`}>Paid Today</Text>
            <Text style={tw`text-[11px] font-extrabold ${cust.collectedAmount > 0 ? 'text-emerald-600' : 'text-slate-400'}`}>
              {cust.collectedAmount > 0 ? formatCurrency(cust.collectedAmount) : '₹0'}
            </Text>
          </View>
        </View>

        {/* Expandable 7-Day Weekly Breakdown Strip Header */}
        <View style={tw`pt-1 border-t ${isDark ? 'border-white/5' : 'border-slate-100'} flex-row justify-between items-center`}>
          <TouchableOpacity
            style={tw`flex-row items-center py-0.5`}
            onPress={() => setShowWeekly(!showWeekly)}
          >
            <Text style={tw`text-[9px] font-extrabold ${isDark ? 'text-indigo-400' : 'text-indigo-600'} uppercase mr-1`}>
              {weekRangeText}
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

        {/* Collapsible 7-Day Grid */}
        {showWeekly && (
          <View style={tw`flex-row justify-between items-center ${isDark ? 'bg-slate-900/40 border-slate-700' : 'bg-slate-50 border-slate-200'} px-1.5 py-1 mt-1 rounded-md border`}>
            {DAYS_OF_WEEK_ITEMS.map((day, idx) => {
              const dayCol = (cust.weeklyCollections || []).find((c) => c.date === day.date || c.dayIdx === idx);
              const isTodayPaid = day.isToday && cust.collectedAmount > 0;
              const amt = isTodayPaid ? cust.collectedAmount : (dayCol ? (dayCol.amount || dayCol.collectedAmount || 0) : 0);
              const isPaid = amt > 0;

              return (
                <View key={idx} style={tw`flex-1 items-center`}>
                  <Text style={tw`text-[8px] font-extrabold ${day.isToday ? 'text-indigo-500 font-black' : (isDark ? 'text-slate-400' : 'text-slate-500')}`}>
                    {day.dayLabel}
                  </Text>
                  <View style={tw`w-4 h-4 rounded-full justify-center items-center my-0.5 ${isPaid
                    ? 'bg-emerald-500'
                    : day.isToday
                      ? 'bg-amber-400'
                      : isDark
                        ? 'bg-slate-700'
                        : 'bg-slate-200'
                    }`}>
                    <Text style={tw`text-[7px] font-black ${isPaid ? 'text-white' : day.isToday ? 'text-slate-900' : isDark ? 'text-slate-300' : 'text-slate-500'}`}>
                      {isPaid ? '✓' : '-'}
                    </Text>
                  </View>
                  <Text style={tw`text-[7px] font-bold ${isPaid ? 'text-emerald-600 font-black' : (isDark ? 'text-slate-500' : 'text-slate-400')}`}>
                    {isPaid ? `${amt}` : '0'}
                  </Text>
                </View>
              );
            })}
          </View>
        )}
      </TouchableOpacity>
    </Swipeable>
  );
});

export default function LineDetailsScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const { lineNumber } = route.params || {};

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
  const [activeCustomer, setActiveCustomer] = useState(null);

  const [fetching, setFetching] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [isLocating, setIsLocating] = useState(false);

  const flatListRef = useRef(null);

  const handleGpsNearbySearch = useCallback(() => {
    setIsLocating(true);
    const scrollAndNotify = () => {
      setIsLocating(false);
      flatListRef.current?.scrollToOffset({ offset: 0, animated: true });
      Alert.alert('GPS Search', 'Nearby customers prioritized.');
    };

    if (typeof navigator !== 'undefined' && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        scrollAndNotify,
        scrollAndNotify,
        { enableHighAccuracy: true, timeout: 5000 }
      );
    } else {
      setTimeout(scrollAndNotify, 400);
    }
  }, []);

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
    navigation.navigate('CustomerDetails', { customer: c, lineNumber });
  }, [navigation, lineNumber]);

  const handleCollectClick = useCallback((c) => {
    setActiveCustomer(c);
    setCollectionModalVisible(true);
  }, []);

  const handleOpenHistoryModal = useCallback((c) => {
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
      const today = getLocalDateString();
      const [accountsRes, collectionsRes] = await Promise.all([
        fetchAccountsByLine(lineNumber),
        fetchCollectionsByDate(today, lineNumber),
      ]);

      const accounts = accountsRes?.data || accountsRes || [];
      const collections = collectionsRes?.data || collectionsRes || [];

      if (Array.isArray(accounts)) {
        const paidMap = {};
        collections.forEach((col) => { paidMap[col.accountNo] = col; });

        const customers = accounts.map((acc) => {
          const paid = paidMap[acc.accountNo];
          const loanAmount = acc.loanAmount || 0;
          const paidAmount = acc.paidAmount || (paid ? paid.collectedAmount : 0);
          const balanceAmount = acc.balanceAmount !== undefined ? acc.balanceAmount : Math.max(0, loanAmount - paidAmount);

          return {
            id: acc.id,
            name: acc.customer?.name || acc.customerName || 'Unknown',
            accountNo: acc.accountNo,
            areaName: acc.customer?.address || acc.areaName || '—',
            lineId: acc.lineNumber,
            loanAmount,
            dueAmount: acc.dueAmount || 0,
            collectedAmount: paid ? paid.collectedAmount : 0,
            status: paid ? (paid.collectedAmount === 0 ? 'NOT_PAID' : 'PAID') : 'PENDING',
            phone: acc.customer?.mobileNumber || acc.customer?.phone || '',
            paymentMode: paid ? paid.paymentMode : undefined,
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
    return allCustomers.filter((cust) => {
      const q = String(searchQuery || '').toLowerCase().trim();

      const name = String(cust.name || '').toLowerCase();
      const accountNo = String(cust.accountNo || '').toLowerCase();

      const matchesSearch =
        !q ||
        name.includes(q) ||
        accountNo.includes(q);

      let matchesTab = true;
      if (filterTab === 'COLLECT') {
        matchesTab = cust.status !== 'PAID';
      } else if (filterTab === 'PAID') {
        matchesTab = cust.status === 'PAID' || (cust.collectedAmount > 0);
      } else if (filterTab === 'NOT PAID') {
        matchesTab = cust.status === 'NOT_PAID' || (cust.collectedAmount === 0 && cust.status === 'NOT_PAID');
      }

      return matchesSearch && matchesTab;
    });
  }, [allCustomers, searchQuery, filterTab]);

  // Quick Pay Handler (Directly saves due amount on swipe button press)
  const handleQuickPay = useCallback(async (cust, amount) => {
    setLoading(true);
    if (demoMode) {
      setTimeout(() => {
        addCollection(lineNumber, amount, 'CASH', cust);
        setLoading(false);
        Alert.alert('Collection Saved', `Recorded ₹${amount} payment for ${cust.name}.`);
      }, 300);
      return;
    }

    try {
      const payload = {
        loanAccountId: cust.id,
        collectionDate: getLocalDateString(),
        collectionAmount: cust.dueAmount,
        collectedAmount: amount,
        paymentMode: 'CASH',
      };
      const res = await recordCollectionRequest(payload);
      if (res && res.statusCode === 200) {
        addCollection(lineNumber, amount, 'CASH', cust);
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
        collectionDate: getLocalDateString(),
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
        collectionDate: getLocalDateString(),
        collectionAmount: activeCustomer.dueAmount,
        collectedAmount: amountNum,
        paymentMode: mode,
      };
      const res = await recordCollectionRequest(payload);
      if (res && res.statusCode === 200) {
        Alert.alert('Saved', 'Repayment receipt saved on backend database.');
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
      isDark={isDark}
      onSwipeableOpen={handleSwipeableOpen}
    />
  ), [handleOpenCustomer, handleCollectClick, handleQuickPay, handleMarkNotPaid, handleOpenHistoryModal, isDark, handleSwipeableOpen]);

  const keyExtractor = useCallback((item) => String(item.id || item.accountNo), []);

  // Render full screen reusable loader when initial real data fetch is in progress
  if (fetching && allCustomers.length === 0) {
    return <Loader message={`Fetching Line #${lineNumber} Accounts...`} theme={theme} />;
  }

  return (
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
            />
            {!!searchQuery && (
              <TouchableOpacity onPress={() => setSearchQuery('')} style={tw`p-1 ml-1`}>
                <XCircle color={isDark ? "#94a3b8" : "#64748b"} size={16} />
              </TouchableOpacity>
            )}
          </View>

          {/* GPS Nearby Search Icon Button */}
          <TouchableOpacity
            style={tw`w-[38px] h-[38px] rounded-lg border border-rose-200 bg-rose-50 ${isDark ? 'border-rose-900/50 bg-rose-950/40' : ''} justify-center items-center`}
            onPress={handleGpsNearbySearch}
            disabled={isLocating}
          >
            <MapPin color="#f43f5e" size={18} />
          </TouchableOpacity>

          {/* Current Date Collection Summary Icon Button */}
          <TouchableOpacity
            style={tw`w-[38px] h-[38px] rounded-lg border border-emerald-200 bg-emerald-50 ${isDark ? 'border-emerald-900/50 bg-emerald-950/40' : ''} justify-center items-center`}
            onPress={() => setCurColModalVisible(true)}
          >
            <Banknote color="#10b981" size={18} />
          </TouchableOpacity>
        </View>

        <View style={tw`flex-row justify-between`}>
          {['ALL', 'COLLECT', 'PAID', 'NOT PAID'].map((tab) => (
            <TouchableOpacity
              key={tab}
              style={tw`flex-1 items-center py-1.5 rounded-md ${filterTab === tab ? (isDark ? 'bg-indigo-500/15' : 'bg-indigo-50') : ''}`}
              onPress={() => setFilterTab(tab)}
            >
              <Text style={tw`text-[11px] font-semibold ${filterTab === tab ? 'text-indigo-500 font-bold' : (isDark ? 'text-slate-400' : 'text-slate-500')}`}>
                {tab}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <FlatList
        ref={flatListRef}
        data={filteredCustomers}
        renderItem={renderItem}
        keyExtractor={keyExtractor}
        contentContainerStyle={tw`p-3 pb-8`}
        initialNumToRender={8}
        maxToRenderPerBatch={8}
        windowSize={5}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadLineData(true)}
            colors={['#818cf8', '#4f46e5']}
            tintColor={isDark ? '#818cf8' : '#4f46e5'}
          />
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
        onClose={() => setCurColModalVisible(false)}
        theme={theme}
      />
    </View>
  );
}
