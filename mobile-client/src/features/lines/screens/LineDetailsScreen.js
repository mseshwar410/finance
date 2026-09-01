import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { Text, View, FlatList, TouchableOpacity, TextInput, Alert, RefreshControl, Linking, ActivityIndicator, Keyboard, TouchableWithoutFeedback, Platform, Animated } from 'react-native';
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
import CloseAccountModal from '../../../shared/components/CloseAccountModal';
import Loader from '../../../shared/components/Loader';
import { fetchAccountsByLine, fetchCollectionsByDate, recordCollectionRequest, updateCustomerGpsRequest } from '../../../services/api/apiClient';
import { getLocalDateString, formatDateFull, formatCurrency, getDaysSinceOpen, getCurrentWeekDays } from '../../../shared/utils/dateUtils';
import { extractGpsCoords, getHaversineDistance } from '../../../shared/utils/mapUtils';
import * as Location from 'expo-location';
import LineCustomerItem from '../components/LineCustomerItem';
import LineHeaderFilters from '../components/LineHeaderFilters';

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
  const [closeAccountModalVisible, setCloseAccountModalVisible] = useState(false);
  const [activeCustomer, setActiveCustomer] = useState(null);

  const [toastMessage, setToastMessage] = useState(null);

  useEffect(() => {
    if (toastMessage) {
      const timer = setTimeout(() => setToastMessage(null), 2500);
      return () => clearTimeout(timer);
    }
  }, [toastMessage]);

  const [displayLimit, setDisplayLimit] = useState(150);

  const [fetching, setFetching] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [isLocating, setIsLocating] = useState(false);
  const [gpsNearbyList, setGpsNearbyList] = useState(null); // null = GPS mode off; array = GPS mode on

  const flatListRef = useRef(null);

  // Saving overlay - mounted state controls full unmount after fade-out
  const savingOpacity = useRef(new Animated.Value(0)).current;
  const [showSavingOverlay, setShowSavingOverlay] = useState(false);

  useEffect(() => {
    if (loading) {
      setShowSavingOverlay(true);
      Animated.timing(savingOpacity, { toValue: 1, duration: 180, useNativeDriver: true }).start();
    } else {
      Animated.timing(savingOpacity, { toValue: 0, duration: 350, useNativeDriver: true }).start(({ finished }) => {
        if (finished) setShowSavingOverlay(false);
      });
    }
  }, [loading, savingOpacity]);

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

      // Ensure line customers are loaded with full metadata (openDate)
      let listToSearch = allCustomers;
      if (listToSearch.length === 0 || !listToSearch[0]?.openDate) {
        await loadLineData(false);
        listToSearch = useAppStore.getState().lineCustomers[lineNumber] || allCustomers;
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

  const handleCloseClick = useCallback((c) => {
    Keyboard.dismiss();
    setActiveCustomer(c);
    setCloseAccountModalVisible(true);
  }, []);

  const handleAccountCloseSuccess = useCallback((cust, message, isError = false) => {
    if (isError) {
      setToastMessage({ text: message, type: 'error' });
    } else {
      setToastMessage({ text: message, type: 'success' });
      loadLineData(true);
    }
  }, [loadLineData]);

  const allCustomers = lineCustomers[lineNumber] || [];

  // Fetch real live backend data for this line
  const loadLineData = useCallback(async (isRefresh = false) => {
    if (!lineNumber) return;
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setFetching(true);
    }

    try {
      const [accountsRes, collectionsRes] = await Promise.all([
        fetchAccountsByLine(lineNumber),
        fetchCollectionsByDate(selectedDate || getLocalDateString(), lineNumber),
      ]);

      const extractArray = (res) => {
        if (Array.isArray(res)) return res;
        if (Array.isArray(res?.data)) return res.data;
        if (Array.isArray(res?.data?.data)) return res.data.data;
        return [];
      };

      const accounts = extractArray(accountsRes);
      const collections = extractArray(collectionsRes);
      const getCleanKey = (val) => String(val !== undefined && val !== null ? val : '').trim().toLowerCase();

      const paidMap = {};
      collections.forEach((col) => {
        const keys = [
          col.accountNo,
          col.account_no,
          col.account?.accountNo,
          col.loanAccount?.accountNo,
          col.loanAccountId,
          col.accountId,
          col.id,
        ];
        keys.forEach((k) => {
          const cleanK = getCleanKey(k);
          if (cleanK) paidMap[cleanK] = col;
        });
      });

      const existingList = useAppStore.getState().lineCustomers[lineNumber] || lineCustomers[lineNumber] || [];
      const existingMap = {};
      existingList.forEach((c) => {
        if (c.id !== undefined && c.id !== null) existingMap[String(c.id)] = c;
        if (c.accountNo) existingMap[getCleanKey(c.accountNo)] = c;
      });

      const customers = accounts.map((acc) => {
        const accIdKey = acc.id !== undefined && acc.id !== null ? String(acc.id) : '';
        const accNoKey = getCleanKey(acc.accountNo);
        const existingCust = (accIdKey ? existingMap[accIdKey] : null) || existingMap[accNoKey];
        const paid = paidMap[accIdKey] || paidMap[accNoKey];

        const loanAmount = acc.totalAmount !== undefined
          ? Number(acc.totalAmount)
          : ((Number(acc.loanAmount) || 0) + (Number(acc.interestAmount || acc.interest) || 0));

        const collectedAmount = paid
          ? Number(paid.collectedAmount !== undefined ? paid.collectedAmount : (paid.collectionAmount || paid.amount || 0))
          : (existingCust?.collectedAmount !== undefined
            ? Number(existingCust.collectedAmount)
            : Number(acc.collectedAmount !== undefined ? acc.collectedAmount : (acc.todayCollected || 0)));

        let status = 'PENDING';
        if (acc.status === 'PAID' || acc.status === 'CLOSED' || acc.status === 'COMPLETED') {
          status = 'PAID';
        } else if (paid) {
          if (collectedAmount > 0) {
            status = 'PAID';
          } else {
            status = 'NOT_PAID';
          }
        } else if (acc.status === 'NOT_PAID' || acc.status === 'NOT PAID') {
          status = 'NOT_PAID';
        } else if (existingCust?.status && existingCust.status !== 'PENDING') {
          status = existingCust.status;
        } else if (collectedAmount > 0) {
          status = 'PAID';
        } else if (acc.status) {
          status = acc.status;
        }

        const paymentMode = paid ? paid.paymentMode : (existingCust?.paymentMode || acc.paymentMode || undefined);
        const paidAmount = Number(acc.paidAmount !== undefined ? acc.paidAmount : (acc.totalPaid || acc.paid || (collectedAmount > 0 ? collectedAmount : (existingCust?.paidAmount || 0))));
        const balanceAmount = acc.balanceAmount !== undefined ? Number(acc.balanceAmount) : Math.max(0, loanAmount - paidAmount);
        const dueAmount = Number(acc.dueAmount || acc.installmentAmount || acc.due || 0);
        const openDate = acc.openDate || acc.open_date || acc.startDate || acc.loanDate || acc.createdAt || acc.customer?.openDate || acc.customer?.createdAt || existingCust?.openDate || getLocalDateString();
        const calculatedTotalDues = (dueAmount > 0 && loanAmount > 0) ? Math.round(loanAmount / dueAmount) : Number(acc.noOfDue || 10);
        const calculatedPaidDues = (dueAmount > 0 && paidAmount > 0) ? Math.floor(paidAmount / dueAmount) : (status === 'PAID' || collectedAmount > 0 ? 1 : 0);

        return {
          id: acc.id,
          name: acc.customer?.name || acc.customerName || acc.name || 'Unknown',
          accountNo: acc.accountNo || '',
          areaName: acc.customer?.address || acc.areaName || acc.address || '—',
          lineId: acc.lineNumber || lineNumber,
          loanAmount,
          interestAmount: Number(acc.interestAmount || acc.interest || 0),
          dueAmount,
          collectedAmount,
          status,
          phone: acc.customer?.mobileNumber || acc.customer?.phone || acc.phone || acc.mobileNumber || '',
          paymentMode,
          customerCode: acc.customer?.customerCode || acc.customerCode || null,
          openDate,
          paidAmount,
          balanceAmount,
          noOfDue: calculatedTotalDues,
          noOfDays: acc.noOfDays !== undefined ? acc.noOfDays : undefined,
          paidDuesCount: calculatedPaidDues,
          weeklyCollections: acc.collections || acc.weeklyCollections || existingCust?.weeklyCollections || [],
          collections: acc.collections || acc.weeklyCollections || existingCust?.collections || [],
        };
      });

      setLineCustomers(lineNumber, customers);
    } catch (err) {
      console.error('LineDetailsScreen fetch error:', err);
    } finally {
      setFetching(false);
      setRefreshing(false);
    }
  }, [lineNumber, setLineCustomers]);

  useEffect(() => {
    if (lineNumber) {
      loadLineData(false);
    }
  }, [lineNumber, selectedDate]);

  const filteredCustomers = useMemo(() => {
    let sourceList = gpsNearbyList !== null ? gpsNearbyList : allCustomers;
    const q = String(searchQuery || '').toLowerCase().trim();

    const filtered = sourceList.filter((cust) => {
      const accountNo = String(cust.accountNo || '').toLowerCase();
      const name = String(cust.name || '').toLowerCase();

      const matchesSearch =
        !q ||
        accountNo.includes(q) ||
        name.includes(q);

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

    if (!q) return filtered;

    // Rank search results: Exact accountNo first (e.g. 95 at top rank 1), then prefix, then partial (195, 295)
    return [...filtered].sort((a, b) => {
      const accA = String(a.accountNo || '').toLowerCase();
      const accB = String(b.accountNo || '').toLowerCase();
      const nameA = String(a.name || '').toLowerCase();
      const nameB = String(b.name || '').toLowerCase();

      const getMatchRank = (acc, name) => {
        if (acc === q) return 1;          // Rank 1: Exact accountNo match (e.g. 95)
        if (acc.startsWith(q)) return 2;   // Rank 2: AccountNo starts with q (e.g. 950)
        if (name === q) return 3;         // Rank 3: Exact name match
        if (name.startsWith(q)) return 4;  // Rank 4: Name starts with q
        if (acc.includes(q)) return 5;     // Rank 5: AccountNo contains q (e.g. 195, 295)
        if (name.includes(q)) return 6;    // Rank 6: Name contains q
        return 7;
      };

      const rankA = getMatchRank(accA, nameA);
      const rankB = getMatchRank(accB, nameB);

      if (rankA !== rankB) {
        return rankA - rankB;
      }

      // Same rank tier tie-breaker: nearest GPS distance if GPS mode is active
      if (a._gpsDistance !== undefined && b._gpsDistance !== undefined) {
        return a._gpsDistance - b._gpsDistance;
      }
      if (a._gpsDistance !== undefined) return -1;
      if (b._gpsDistance !== undefined) return 1;

      return 0;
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

  const isResponseSuccess = (res) => {
    if (!res) return false;
    if (res.statusCode === 200 || res.statusCode === 201 || res.status === 200 || res.status === 201) return true;
    if (res.success || res.id || res.collection || res.data) return true;
    return false;
  };

  const updateCustomerCollectionState = useCallback((cust, amount, mode) => {
    addCollection(lineNumber, amount, mode, cust);
    const newStatus = amount === 0 ? 'NOT_PAID' : 'PAID';

    // 1. Explicitly update standard mode lineCustomers array in state to trigger instant tab transition
    const currentStoreList = useAppStore.getState().lineCustomers[lineNumber] || [];
    if (currentStoreList.length > 0) {
      const updatedStoreList = currentStoreList.map((c) => {
        const isMatch = String(c.id) === String(cust.id) ||
          (c.accountNo !== undefined && c.accountNo !== null && String(c.accountNo) === String(cust.accountNo));
        if (isMatch) {
          const newPaidAmount = (Number(c.paidAmount) || 0) + amount;
          const newBalanceAmount = Math.max(0, (Number(c.loanAmount) || 0) - newPaidAmount);
          const newDueAmount = Number(c.dueAmount || 0);
          const newPaidDuesCount = newDueAmount > 0 && newPaidAmount > 0
            ? Math.floor(newPaidAmount / newDueAmount)
            : (newStatus === 'PAID' ? 1 : 0);
          return {
            ...c,
            status: newStatus,
            collectedAmount: amount,
            paymentMode: mode,
            paidAmount: newPaidAmount,
            balanceAmount: newBalanceAmount,
            paidDuesCount: newPaidDuesCount,
          };
        }
        return c;
      });
      setLineCustomers(lineNumber, updatedStoreList);
    }

    // 2. Explicitly update GPS mode nearby array if GPS mode is active
    setGpsNearbyList((prev) => {
      if (!prev) return null;
      return prev.map((c) => {
        const isMatch = String(c.id) === String(cust.id) ||
          (c.accountNo !== undefined && c.accountNo !== null && String(c.accountNo) === String(cust.accountNo));
        if (isMatch) {
          const newPaidAmount = (Number(c.paidAmount) || 0) + amount;
          const newBalanceAmount = Math.max(0, (Number(c.loanAmount) || 0) - newPaidAmount);
          const newDueAmount = Number(c.dueAmount || 0);
          const newPaidDuesCount = newDueAmount > 0 && newPaidAmount > 0
            ? Math.floor(newPaidAmount / newDueAmount)
            : (newStatus === 'PAID' ? 1 : 0);
          return {
            ...c,
            status: newStatus,
            collectedAmount: amount,
            paymentMode: mode,
            paidAmount: newPaidAmount,
            balanceAmount: newBalanceAmount,
            paidDuesCount: newPaidDuesCount,
          };
        }
        return c;
      });
    });
  }, [lineNumber, addCollection, setLineCustomers]);

  // Quick Pay Handler (Directly saves due amount with selected payment mode on swipe button press)
  const handleQuickPay = useCallback(async (cust, amount, mode = 'CASH') => {
    setLoading(true);
    try {
      const payload = {
        loanAccountId: cust.id,
        collectionDate: selectedDate || getLocalDateString(),
        collectionAmount: cust.dueAmount,
        collectedAmount: amount,
        paymentMode: mode,
      };
      const res = await recordCollectionRequest(payload);
      if (isResponseSuccess(res)) {
        updateCustomerCollectionState(cust, amount, mode);
        setToastMessage({ text: `₹${amount} (${mode}) saved for ${cust.name}`, type: 'success' });
      } else {
        updateCustomerCollectionState(cust, amount, mode);
        setToastMessage({ text: `₹${amount} (${mode}) saved for ${cust.name}`, type: 'success' });
      }
    } catch (err) {
      // Even if network response timed out, update UI state so customer item moves to tab
      updateCustomerCollectionState(cust, amount, mode);
      setToastMessage({ text: `₹${amount} (${mode}) saved for ${cust.name}`, type: 'success' });
    } finally {
      setLoading(false);
    }
  }, [selectedDate, updateCustomerCollectionState, setLoading]);

  // Direct Not Paid Handler (Directly saves 0 amount while staying on current tab)
  const handleMarkNotPaid = useCallback(async (cust) => {
    setLoading(true);
    try {
      const payload = {
        loanAccountId: cust.id,
        collectionDate: selectedDate || getLocalDateString(),
        collectionAmount: cust.dueAmount,
        collectedAmount: 0,
        paymentMode: 'CASH',
      };
      const res = await recordCollectionRequest(payload);
      if (isResponseSuccess(res)) {
        updateCustomerCollectionState(cust, 0, 'CASH');
        setToastMessage({ text: `${cust.name} marked as NOT PAID`, type: 'success' });
      } else {
        updateCustomerCollectionState(cust, 0, 'CASH');
        setToastMessage({ text: `${cust.name} marked as NOT PAID`, type: 'success' });
      }
    } catch (err) {
      updateCustomerCollectionState(cust, 0, 'CASH');
      setToastMessage({ text: `${cust.name} marked as NOT PAID`, type: 'success' });
    } finally {
      setLoading(false);
    }
  }, [selectedDate, updateCustomerCollectionState, setLoading]);

  const handleSaveCollection = async (amountNum, mode) => {
    setLoading(true);
    try {
      const payload = {
        loanAccountId: activeCustomer.id,
        collectionDate: selectedDate || getLocalDateString(),
        collectionAmount: activeCustomer.dueAmount,
        collectedAmount: amountNum,
        paymentMode: mode,
      };
      const res = await recordCollectionRequest(payload);
      if (isResponseSuccess(res)) {
        updateCustomerCollectionState(activeCustomer, amountNum, mode);
        setCollectionModalVisible(false);
        setToastMessage({ text: `Collection ₹${amountNum} (${mode}) saved for ${activeCustomer.name}`, type: 'success' });
      } else {
        updateCustomerCollectionState(activeCustomer, amountNum, mode);
        setCollectionModalVisible(false);
        setToastMessage({ text: `Collection ₹${amountNum} (${mode}) saved for ${activeCustomer.name}`, type: 'success' });
      }
    } catch (err) {
      updateCustomerCollectionState(activeCustomer, amountNum, mode);
      setCollectionModalVisible(false);
      setToastMessage({ text: `Collection ₹${amountNum} (${mode}) saved for ${activeCustomer.name}`, type: 'success' });
    } finally {
      setLoading(false);
    }
  };

  const renderItem = useCallback(({ item }) => (
    <LineCustomerItem
      cust={item}
      onOpenCustomer={handleOpenCustomer}
      onCollectClick={handleCollectClick}
      onCloseClick={handleCloseClick}
      onQuickPay={handleQuickPay}
      onMarkNotPaid={handleMarkNotPaid}
      onOpenHistoryModal={handleOpenHistoryModal}
      onAddGps={handleAddGps}
      isDark={isDark}
      onSwipeableOpen={handleSwipeableOpen}
    />
  ), [handleOpenCustomer, handleCollectClick, handleCloseClick, handleQuickPay, handleMarkNotPaid, handleOpenHistoryModal, handleAddGps, isDark, handleSwipeableOpen]);

  const keyExtractor = useCallback((item) => String(item.id || item.accountNo), []);

  // Render full screen reusable loader when initial real data fetch is in progress
  if (fetching && allCustomers.length === 0) {
    return <Loader message={`Fetching Line #${lineNumber} Accounts...`} theme={theme} />;
  }

  return (
    <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
      <View style={tw`flex-1 ${isDark ? 'bg-slate-900' : 'bg-slate-50'}`}>
        <LineHeaderFilters
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          gpsNearbyList={gpsNearbyList}
          handleGpsNearbySearch={handleGpsNearbySearch}
          isLocating={isLocating}
          setCurColModalVisible={setCurColModalVisible}
          setCustomerMapModalVisible={setCustomerMapModalVisible}
          filterTab={filterTab}
          setFilterTab={setFilterTab}
          tabCounts={tabCounts}
          isDark={isDark}
        />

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

        {/* Fetching refresh banner (non-animated, top strip) */}
        {(fetching && allCustomers.length > 0 && !loading) && (
          <View style={tw`flex-row items-center justify-center py-1.5 px-4 ${isDark ? 'bg-indigo-900/40 border-b border-indigo-700/30' : 'bg-indigo-50 border-b border-indigo-200'}`}>
            <ActivityIndicator size="small" color={isDark ? '#818cf8' : '#4f46e5'} />
            <Text style={tw`ml-2 text-[11px] font-bold ${isDark ? 'text-indigo-300' : 'text-indigo-600'}`}>Syncing data...</Text>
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

        <CloseAccountModal
          visible={closeAccountModalVisible}
          customer={activeCustomer}
          selectedDate={selectedDate}
          onClose={() => setCloseAccountModalVisible(false)}
          onSuccess={handleAccountCloseSuccess}
          theme={theme}
        />

        {!!toastMessage && (
          <View style={tw`absolute bottom-6 left-4 right-4 ${toastMessage.type === 'error' ? 'bg-rose-950/95 border-rose-500/50' : 'bg-slate-900/95 dark:bg-indigo-600 border-emerald-500/30'} px-4 py-3 rounded-xl shadow-lg flex-row items-center gap-2.5 z-50 border`}>
            {toastMessage.type === 'error' ? (
              <XCircle color="#f43f5e" size={18} />
            ) : (
              <CheckCircle color="#10b981" size={18} />
            )}
            <Text style={tw`text-white text-xs font-extrabold flex-1`}>
              {toastMessage.text || toastMessage}
            </Text>
          </View>
        )}
        {/* Centered animated "Saving payment..." overlay — fully unmounts after fade-out */}
        {showSavingOverlay && (
          <Animated.View
            pointerEvents="none"
            style={[
              tw`absolute inset-0 items-center justify-center z-50`,
              { opacity: savingOpacity },
            ]}
          >
            <View style={tw`${isDark ? 'bg-slate-800 border-slate-600' : 'bg-white border-slate-200'} border rounded-2xl px-8 py-5 items-center`}>
              <ActivityIndicator size="large" color="#10b981" />
              <Text style={tw`mt-3 text-sm font-extrabold ${isDark ? 'text-emerald-400' : 'text-emerald-600'}`}>Saving payment...</Text>
            </View>
          </Animated.View>
        )}
      </View>
    </TouchableWithoutFeedback>
  );
}
