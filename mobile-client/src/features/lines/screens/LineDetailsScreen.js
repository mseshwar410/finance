import React, { useState, useEffect, useMemo, useCallback, useRef, useDeferredValue, startTransition } from 'react';
import { Text, View, FlatList, TouchableOpacity, Alert, RefreshControl, ActivityIndicator, Keyboard, Platform } from 'react-native';
import { CheckCircle, MapPin, ReceiptText, RotateCcw, XCircle } from 'lucide-react-native';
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
import { fetchLineAreasRequest, fetchStoredAreasRequest, recordCollectionRequest, updateCustomerGpsRequest, reopenLoanAccountRequest, formatApiErrorMessage, invalidateApiCache } from '../../../services/api/apiClient';
import { fetchAndMapLineCustomers } from '../utils/lineDataUtils';
import { getLocalDateString, formatDateFull, formatCurrency, getDaysSinceOpen, getCurrentWeekDays } from '../../../shared/utils/dateUtils';
import { extractGpsCoords, getHaversineDistance } from '../../../shared/utils/mapUtils';
import * as Location from 'expo-location';
import LineCustomerItem from '../components/LineCustomerItem';
import LineHeaderFilters from '../components/LineHeaderFilters';
import LoanFilterModal from '../components/LoanFilterModal';
import useTranslation from '../../../locales';

const EMPTY_ARRAY = [];

const MemoizedCustomerFlatList = React.memo(function MemoizedCustomerFlatList({
  flatListRef,
  data,
  renderItem,
  keyExtractor,
  contentContainerStyle,
  onScrollBeginDrag,
  refreshControl,
  listHeaderComponent,
  listEmptyComponent,
}) {
  return (
    <FlatList
      ref={flatListRef}
      data={data}
      renderItem={renderItem}
      keyExtractor={keyExtractor}
      style={tw`flex-1 w-full`}
      contentContainerStyle={contentContainerStyle}
      showsVerticalScrollIndicator={true}
      bounces={false}
      overScrollMode="never"
      decelerationRate="normal"
      scrollEventThrottle={16}
      onScrollBeginDrag={onScrollBeginDrag}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      initialNumToRender={8}
      maxToRenderPerBatch={8}
      updateCellsBatchingPeriod={16}
      windowSize={7}
      removeClippedSubviews={false}
      refreshControl={refreshControl}
      ListHeaderComponent={listHeaderComponent}
      ListEmptyComponent={listEmptyComponent}
    />
  );
});

const WEEK_DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const getCurrentDayName = () => WEEK_DAYS[new Date().getDay()];

const resolveWeeklyDay = (cust) => {
  const raw = String(cust?.weeklyDay || '').trim().toLowerCase();
  if (raw) {
    const matched = WEEK_DAYS.find((d) => d.toLowerCase() === raw || (raw.length >= 3 && d.toLowerCase().startsWith(raw.slice(0, 3))));
    if (matched) return matched.toLowerCase();
  }
  const dt = cust?.openDate || cust?.cleanOpenDate;
  if (dt) {
    const parsed = new Date(dt);
    if (!isNaN(parsed.getTime())) {
      return WEEK_DAYS[parsed.getDay()].toLowerCase();
    }
  }
  return '';
};

const stripGpsFromArea = (raw) =>
  String(raw || '')
    .replace(/\|?\s*GPS:?\s*[-+]?\d+(\.\d+)?\s*,\s*[-+]?\d+(\.\d+)?/gi, '')
    .replace(/^[-+]?\d+(\.\d+)?\s*,\s*[-+]?\d+(\.\d+)?$/g, '')
    .trim();

const getCleanDate = (dateVal) => {
  if (!dateVal) return null;
  if (typeof dateVal === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dateVal.trim())) {
    return dateVal.trim();
  }
  try {
    const localStr = getLocalDateString(dateVal);
    if (localStr) return localStr;
  } catch (_) { }
  const match = String(dateVal).match(/^(\d{4}-\d{2}-\d{2})/);
  return match ? match[1] : null;
};

const isDateMatch = (dateVal, targetDateStr) => {
  if (!dateVal || !targetDateStr) return false;
  const target = String(targetDateStr).trim();
  if (typeof dateVal === 'string' && dateVal.startsWith(target)) {
    return true;
  }
  const clean = getCleanDate(dateVal);
  return clean === target;
};

const EMPTY_CUSTOMERS = [];

export default function LineDetailsScreen() {
  const { t } = useTranslation();
  const navigation = useNavigation();
  const route = useRoute();
  const { lineNumber, name: lineNameParam, date: routeDate } = route.params || {};
  const globalSelectedDate = useAppStore((state) => state.selectedDate);
  const selectedDate = globalSelectedDate || routeDate || getLocalDateString();

  useEffect(() => {
    if (routeDate && routeDate !== useAppStore.getState().selectedDate) {
      useAppStore.getState().setSelectedDate(routeDate);
    }
  }, [routeDate]);

  useEffect(() => {
    if (lineNumber) {
      const formattedDate = formatDateFull(selectedDate);
      const dateTag = selectedDate === getLocalDateString() ? t('lines.today') : formattedDate;
      navigation.setOptions({
        title: lineNameParam ? `${lineNameParam} (${dateTag})` : `Line #${lineNumber} (${dateTag})`,
      });
    }
  }, [navigation, lineNumber, lineNameParam, selectedDate, t]);

  const theme = useAppStore((state) => state.theme);
  const allCustomers = useAppStore((state) => (lineNumber ? state.lineCustomers[lineNumber] : null) || EMPTY_CUSTOMERS);
  const setLineCustomers = useAppStore((state) => state.setLineCustomers);
  const addCollection = useAppStore((state) => state.addCollection);

  const isDark = theme === 'dark';

  const [searchQuery, setSearchQuery] = useState('');
  const [filterTab, setFilterTab] = useState('COLLECT');
  const deferredSearchQuery = useDeferredValue(searchQuery);

  const handleTabSelect = useCallback(
    (nextTab) => {
      closeCurrentSwipeable();
      flatListRef.current?.scrollToOffset({ offset: 0, animated: false });
      setFilterTab((prev) => (prev === nextTab ? prev : nextTab));
    },
    [closeCurrentSwipeable]
  );
  const [loanFilterModalVisible, setLoanFilterModalVisible] = useState(false);

  const closeFilterModal = useCallback(() => {
    setLoanFilterModalVisible(false);
  }, []);

  const handleSelectLoanTypeFilter = useCallback((nextLoanType, nextWeeklyDay) => {
    startTransition(() => {
      setLoanTypeFilter(nextLoanType);
      setWeeklyDayFilter(nextWeeklyDay);
    });
  }, []);

  const handleSelectWeeklyDayFilter = useCallback((nextWeeklyDay) => {
    startTransition(() => {
      setWeeklyDayFilter(nextWeeklyDay);
    });
  }, []);

  const handleSelectAreaFilter = useCallback((nextArea) => {
    startTransition(() => {
      setAreaFilter(nextArea);
    });
  }, []);
  const [loanTypeFilter, setLoanTypeFilter] = useState('All');
  const [weeklyDayFilter, setWeeklyDayFilter] = useState('All');
  const [areaFilter, setAreaFilter] = useState('All');
  const [activeLineAreas, setActiveLineAreas] = useState(null);
  const [disabledLineAreas, setDisabledLineAreas] = useState(() => new Set());

  useEffect(() => {
    let active = true;
    Promise.all([
      fetchStoredAreasRequest().catch(() => []),
      fetchLineAreasRequest({ headers: { 'x-skip-cache': 'true' } }).catch(() => []),
    ]).then(([storedRes, lineAreasRes]) => {
      if (!active) return;
      const storedList = storedRes?.data || storedRes || [];
      const lineAreasList = lineAreasRes?.data || lineAreasRes || [];

      const disabledSet = new Set();
      const activeSet = new Set(
        Array.isArray(storedList)
          ? storedList.map((a) => String(a || '').trim().toLowerCase()).filter(Boolean)
          : []
      );

      if (Array.isArray(lineAreasList)) {
        lineAreasList.forEach((item) => {
          const nameLower = String(item?.name || '').trim().toLowerCase();
          if (!nameLower) return;
          const matchesLine = !item.lineNumber || Number(item.lineNumber) === Number(lineNumber);
          if (!matchesLine) return;
          if (item.isActive === false) {
            disabledSet.add(nameLower);
            activeSet.delete(nameLower);
          } else {
            activeSet.add(nameLower);
          }
        });
      }

      setDisabledLineAreas(disabledSet);
      setActiveLineAreas(activeSet);
    });
    return () => {
      active = false;
    };
  }, [lineNumber]);

  const linesFromStore = useAppStore((state) => state.lines);
  const isWeeklyLine = useMemo(() => {
    const paramType = route.params?.lineType;
    if (paramType) {
      return String(paramType).toUpperCase() === 'WEEKLY';
    }
    const matched = (linesFromStore || []).find((l) => Number(l.lineNumber) === Number(lineNumber));
    return String(matched?.lineType || '').toUpperCase() === 'WEEKLY';
  }, [route.params?.lineType, linesFromStore, lineNumber]);

  useEffect(() => {
    if (route.params?.openFilterTick) {
      setLoanFilterModalVisible(true);
    }
  }, [route.params?.openFilterTick]);

  useEffect(() => {
    const active = areaFilter !== 'All' || (isWeeklyLine ? weeklyDayFilter !== 'All' : loanTypeFilter !== 'All');
    if (Boolean(route.params?.isLoanFilterActive) !== active) {
      navigation.setParams({ isLoanFilterActive: active });
    }
  }, [isWeeklyLine, areaFilter, loanTypeFilter, weeklyDayFilter, navigation, route.params?.isLoanFilterActive]);
  const [collectionModalVisible, setCollectionModalVisible] = useState(false);
  const [historyModalVisible, setHistoryModalVisible] = useState(false);
  const [curColModalVisible, setCurColModalVisible] = useState(false);
  const [customerMapModalVisible, setCustomerMapModalVisible] = useState(false);
  const [closeAccountModalVisible, setCloseAccountModalVisible] = useState(false);
  const [closeModalInitialStep, setCloseModalInitialStep] = useState('CONFIRM_CLOSE');
  const [activeCustomer, setActiveCustomer] = useState(null);

  const [toastMessage, setToastMessage] = useState(null);

  useEffect(() => {
    if (toastMessage) {
      const timer = setTimeout(() => setToastMessage(null), 2500);
      return () => clearTimeout(timer);
    }
  }, [toastMessage]);

  const [fetching, setFetching] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [isLocating, setIsLocating] = useState(false);
  const [userLocation, setUserLocation] = useState(null); // null = GPS mode off; { latitude, longitude } = GPS mode on

  const flatListRef = useRef(null);
  const isRefreshingRef = useRef(false);
  const isMountedRef = useRef(true);
  const isFetchingDataRef = useRef(false);
  const lastFetchedKeyRef = useRef(null);
  const skipNextFocusRefreshRef = useRef(false);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      isFetchingDataRef.current = false;
      lastFetchedKeyRef.current = null;
    };
  }, []);

  const activeLineRef = useRef(lineNumber);
  activeLineRef.current = lineNumber;

  // Fetch real live backend data for this line
  const loadLineData = useCallback(async (silent = false, options = {}) => {
    if (!lineNumber) return;
    const fetchKey = `${lineNumber}_${selectedDate}`;
    if (isFetchingDataRef.current === fetchKey) return;
    isFetchingDataRef.current = fetchKey;
    if (!silent) {
      setFetching(true);
    }

    try {
      const customers = await fetchAndMapLineCustomers(lineNumber, selectedDate || getLocalDateString(), options);
      requestAnimationFrame(() => {
        if (isMountedRef.current && activeLineRef.current === lineNumber) {
          setLineCustomers(lineNumber, customers);
        }
      });
    } catch (err) {
      console.error('LineDetailsScreen fetch error:', err);
      if (isMountedRef.current && activeLineRef.current === lineNumber) {
        setToastMessage({
          text: formatApiErrorMessage(err),
          type: 'error',
        });
      }
    } finally {
      if (isFetchingDataRef.current === fetchKey) {
        isFetchingDataRef.current = false;
      }
      if (isMountedRef.current && activeLineRef.current === lineNumber) {
        setFetching(false);
      }
    }
  }, [lineNumber, selectedDate, setLineCustomers]);

  const handleGpsNearbySearch = useCallback(async () => {
    // If GPS mode is already on, clear it (toggle off)
    if (userLocation !== null) {
      setUserLocation(null);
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

      // Ensure line customers are loaded
      if (allCustomers.length === 0 || !allCustomers[0]?.openDate) {
        await loadLineData(false);
      }

      setUserLocation({ latitude, longitude });

      // Scroll to top to show nearest match
      setTimeout(() => flatListRef.current?.scrollToOffset({ offset: 0, animated: true }), 100);
    } catch (err) {
      Alert.alert('GPS Error', 'Could not fetch location. Please try again.');
    } finally {
      setIsLocating(false);
    }
  }, [userLocation, allCustomers, loadLineData]);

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
                const currentList = useAppStore.getState().lineCustomers[lineNumber] || [];
                const updatedList = currentList.map((c) => {
                  if (c.id === cust.id || (customerCode && c.customerCode === customerCode)) {
                    return { ...c, areaName: newAddress, address: newAddress };
                  }
                  return c;
                });
                setLineCustomers(lineNumber, updatedList);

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
      try {
        openSwipeableRef.current.close?.();
      } catch (e) {
        // Safe catch for recycled / unmounted items
      }
    }
    openSwipeableRef.current = ref;
  }, []);

  const handleSwipeableClose = useCallback((ref) => {
    if (openSwipeableRef.current === ref) {
      openSwipeableRef.current = null;
    }
  }, []);

  const closeCurrentSwipeable = useCallback((immediate = false) => {
    if (openSwipeableRef.current) {
      try {
        if (immediate && openSwipeableRef.current.reset) {
          openSwipeableRef.current.reset();
        } else {
          openSwipeableRef.current.close?.();
        }
      } catch (e) {
        // Safe catch for recycled / unmounted items
      }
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
    closeCurrentSwipeable();
    navigation.navigate('CustomerDetails', { customer: c, lineNumber });
  }, [navigation, lineNumber, closeCurrentSwipeable]);

  const handleCollectClick = useCallback((c) => {
    closeCurrentSwipeable();
    setActiveCustomer(c);
    if (c.isClosed || c.accountStatus === 'CLOSED') {
      Keyboard.dismiss();
      setHistoryModalVisible(true);
      setToastMessage({ text: t('lines.closedAccountReadOnly'), type: 'info' });
      return;
    }
    setCollectionModalVisible(true);
  }, [closeCurrentSwipeable, t]);

  const handleOpenHistoryModal = useCallback((c) => {
    Keyboard.dismiss();
    closeCurrentSwipeable();
    setActiveCustomer(c);
    setHistoryModalVisible(true);
  }, [closeCurrentSwipeable]);

  const reopeningAccountIdsRef = useRef(new Set());

  const handleCloseClick = useCallback((c) => {
    Keyboard.dismiss();
    closeCurrentSwipeable();
    if (!c || c.isClosed || c.accountStatus === 'CLOSED') {
      return;
    }
    setActiveCustomer(c);
    setCloseModalInitialStep('CONFIRM_CLOSE');
    setCloseAccountModalVisible(true);
  }, [closeCurrentSwipeable]);

  const handleReopenAccount = useCallback(async (accountId, accountNo) => {
    if (!accountId || reopeningAccountIdsRef.current.has(accountId)) return;

    const currentList = useAppStore.getState().lineCustomers[lineNumber] || [];
    const targetAcc = currentList.find((item) => item.id === accountId);
    if (targetAcc && !(targetAcc.isClosed || targetAcc.accountStatus === 'CLOSED')) {
      setToastMessage({ text: 'Account is already active.', type: 'info' });
      return;
    }
    const targetAccKey = String(accountNo || targetAcc?.accountNo || '').trim().toLowerCase();
    const hasActiveDuplicate = targetAccKey && currentList.some(
      (other) => other.id !== accountId && !(other.isClosed || other.accountStatus === 'CLOSED') && String(other.accountNo || '').trim().toLowerCase() === targetAccKey
    );
    if (hasActiveDuplicate) {
      setToastMessage({ text: 'Cannot reopen: an active account already exists for this account number.', type: 'error' });
      return;
    }

    reopeningAccountIdsRef.current.add(accountId);
    try {
      setToastMessage({ text: t('lines.reopeningAccount'), type: 'info' });
      const res = await reopenLoanAccountRequest(accountId);
      if (res && (res.statusCode === 200 || res.success || res.status === 200 || res.id)) {
        const latestList = useAppStore.getState().lineCustomers[lineNumber] || [];
        setLineCustomers(
          lineNumber,
          latestList.map((item) =>
            item.id === accountId
              ? { ...item, isClosed: false, accountStatus: 'ACTIVE', closedDate: null, cleanClosedDate: null }
              : item
          )
        );
        invalidateApiCache();
        setToastMessage({ text: t('lines.reopenedSuccess').replace('{accNo}', accountNo || ''), type: 'success' });
        loadLineData(true, { skipCache: true });
      } else {
        setToastMessage({ text: res?.message || 'Failed to reopen account.', type: 'error' });
      }
    } catch (err) {
      setToastMessage({ text: formatApiErrorMessage(err), type: 'error' });
    } finally {
      reopeningAccountIdsRef.current.delete(accountId);
    }
  }, [lineNumber, setLineCustomers, loadLineData, t]);

  const handleReopenClick = useCallback((c) => {
    Keyboard.dismiss();
    closeCurrentSwipeable();
    if (filterTab !== 'CLOSED') return;
    if (!c || !(c.isClosed || c.accountStatus === 'CLOSED')) {
      setToastMessage({ text: 'Account is already active.', type: 'info' });
      return;
    }

    const currentList = useAppStore.getState().lineCustomers[lineNumber] || [];
    const targetAccKey = String(c.accountNo || '').trim().toLowerCase();
    const hasActiveDuplicate = targetAccKey && currentList.some(
      (other) => other.id !== c.id && !(other.isClosed || other.accountStatus === 'CLOSED') && String(other.accountNo || '').trim().toLowerCase() === targetAccKey
    );
    if (hasActiveDuplicate) {
      setToastMessage({ text: 'Cannot reopen: an active account already exists for this account number.', type: 'error' });
      return;
    }

    setActiveCustomer(c);
    Alert.alert(
      t('lines.reopenAccount') || 'Reopen Account',
      `${t('lines.reopenAccount')} #${c.accountNo} (${c.name})?`,
      [
        { text: t('lines.skipNewAccount') || 'Cancel', style: 'cancel' },
        { text: t('lines.reopen') || 'Reopen', onPress: () => handleReopenAccount(c.id, c.accountNo) }
      ]
    );
  }, [filterTab, lineNumber, closeCurrentSwipeable, handleReopenAccount, t]);

  const handleRenewalClick = useCallback((c) => {
    Keyboard.dismiss();
    closeCurrentSwipeable();
    if (filterTab !== 'CLOSED') return;
    if (!c || !(c.isClosed || c.accountStatus === 'CLOSED')) return;
    navigation.navigate('OpenAccount', {
      accountType: 'RENEWAL',
      lineNumber: lineNumber || c.lineNumber,
      accountNo: c.accountNo,
      customerCode: c.customerCode || c.customer?.customerCode,
      customerDetails: {
        customerCode: c.customerCode || c.customer?.customerCode || '',
        name: c.name || c.customerName || c.customer?.name || '',
        phone: c.phone || c.customer?.phone || '',
        address: c.address || c.areaName || c.customer?.address || '',
        creditLimit: c.creditLimit ?? c.customer?.creditLimit ?? null,
      },
      renewalAccount: {
        accountNo: c.accountNo,
        lineNumber: lineNumber || c.lineNumber,
        loanAmount: c.loanAmount,
        interestAmount: c.interestAmount,
        processingAmount: c.processingAmount,
        overDueDays: c.overDueDays,
        noOfDue: c.noOfDue,
        dueAmount: c.dueAmount,
        loanType: c.loanType,
        weeklyDay: c.weeklyDay,
        closedDate: c.cleanClosedDate || (c.closedDate ? String(c.closedDate).split('T')[0] : null),
      },
    });
  }, [filterTab, closeCurrentSwipeable, navigation, lineNumber]);

  const handleEditClick = useCallback((c) => {
    Keyboard.dismiss();
    closeCurrentSwipeable();
    navigation.navigate('EditAccount', {
      lineNumber: lineNumber || c.lineNumber,
      accountNo: c.accountNo,
    });
  }, [closeCurrentSwipeable, navigation, lineNumber]);

  const handleAccountCloseSuccess = useCallback((cust, message, isError = false) => {
    if (isError) {
      setToastMessage({ text: message, type: 'error' });
    } else {
      if (cust?.id) {
        const latestList = useAppStore.getState().lineCustomers[lineNumber] || [];
        const closeDateStr = selectedDate || getLocalDateString();
        setLineCustomers(
          lineNumber,
          latestList.map((item) =>
            item.id === cust.id
              ? { ...item, isClosed: true, accountStatus: 'CLOSED', closedDate: closeDateStr, cleanClosedDate: closeDateStr }
              : item
          )
        );
      }
      invalidateApiCache();
      setToastMessage({
        text: message,
        type: 'success',
      });
      loadLineData(true, { skipCache: true });
    }
  }, [lineNumber, selectedDate, setLineCustomers, loadLineData]);

  // Pull-to-refresh handler: immediately reset refreshing on completion or error
  const handlePullToRefresh = useCallback(async () => {
    if (isRefreshingRef.current) return;
    isRefreshingRef.current = true;
    closeCurrentSwipeable();
    setRefreshing(true);

    try {
      invalidateApiCache();
      lastFetchedKeyRef.current = null;
      await loadLineData(true, { skipCache: true });
    } finally {
      isRefreshingRef.current = false;
      setRefreshing(false);
    }
  }, [closeCurrentSwipeable, loadLineData]);

  useEffect(() => {
    setSearchQuery('');
    setFilterTab('COLLECT');
    setLoanTypeFilter('All');
    setWeeklyDayFilter('All');
    setAreaFilter('All');
    setUserLocation(null);
    closeCurrentSwipeable();
  }, [lineNumber, closeCurrentSwipeable]);

  useEffect(() => {
    if (!lineNumber) return;
    const fetchKey = `${lineNumber}_${selectedDate}`;
    if (lastFetchedKeyRef.current === fetchKey && !isRefreshingRef.current) {
      return;
    }
    const hasCachedCustomers = (useAppStore.getState().lineCustomers[lineNumber] || []).length > 0;
    loadLineData(hasCachedCustomers)
      .then(() => {
        lastFetchedKeyRef.current = fetchKey;
      })
      .catch(() => {
        lastFetchedKeyRef.current = null;
      });
  }, [lineNumber, selectedDate, loadLineData]);

  const hasSkippedInitialFocusRef = useRef(false);
  useFocusEffect(
    useCallback(() => {
      let timerId = null;
      if (!hasSkippedInitialFocusRef.current) {
        hasSkippedInitialFocusRef.current = true;
      } else if (skipNextFocusRefreshRef.current) {
        skipNextFocusRefreshRef.current = false;
      } else if (lineNumber && lastFetchedKeyRef.current) {
        timerId = setTimeout(() => {
          loadLineData(true, { skipCache: true });
        }, 120);
      }
      return () => {
        if (timerId) clearTimeout(timerId);
        closeCurrentSwipeable();
        setToastMessage((prev) => (prev ? null : prev));
      };
    }, [lineNumber, loadLineData, closeCurrentSwipeable])
  );

  const availableAreas = useMemo(() => {
    const areaSet = new Set();
    const configuredList = activeLineAreas ? Array.from(activeLineAreas) : [];

    allCustomers.forEach((cust) => {
      const isClosed = cust.isClosed || cust.accountStatus === 'CLOSED';
      if (isClosed) return;

      const explicitArea = String(cust.area || '').trim();
      if (explicitArea && !['—', '-', 'null', 'undefined', 'n/a'].includes(explicitArea.toLowerCase())) {
        if (!disabledLineAreas.has(explicitArea.toLowerCase())) {
          areaSet.add(explicitArea);
        }
        return;
      }

      const cleanAddr = stripGpsFromArea(cust.areaName);
      if (!cleanAddr || ['—', '-', 'null', 'undefined', 'n/a'].includes(cleanAddr.toLowerCase())) return;

      const lowerAddr = cleanAddr.toLowerCase();
      configuredList.forEach((cfg) => {
        if (cfg && !disabledLineAreas.has(cfg.toLowerCase()) && lowerAddr.includes(cfg.toLowerCase())) {
          areaSet.add(cfg);
        }
      });
    });
    return Array.from(areaSet).sort((a, b) => a.localeCompare(b));
  }, [allCustomers, activeLineAreas, disabledLineAreas]);

  useEffect(() => {
    if (areaFilter !== 'All' && !availableAreas.some((a) => a.toLowerCase() === areaFilter.toLowerCase())) {
      setAreaFilter('All');
    }
  }, [areaFilter, availableAreas]);

  const modalFilteredCustomers = useMemo(() => {
    return allCustomers.filter((cust) => {
      if (areaFilter !== 'All') {
        const target = areaFilter.toLowerCase();
        const explicitArea = String(cust.area || '').trim().toLowerCase();
        const cleanAddr = stripGpsFromArea(cust.areaName).toLowerCase();
        if (explicitArea !== target && !cleanAddr.includes(target)) {
          return false;
        }
      }
      if (isWeeklyLine) {
        if (weeklyDayFilter !== 'All') {
          return resolveWeeklyDay(cust) === weeklyDayFilter.toLowerCase();
        }
        return true;
      }
      if (loanTypeFilter !== 'All') {
        const custLoanType = String(cust.loanType || 'Daily').toLowerCase();
        if (loanTypeFilter === 'Weekly') {
          if (custLoanType !== 'weekly') return false;
          if (weeklyDayFilter !== 'All') {
            return resolveWeeklyDay(cust) === weeklyDayFilter.toLowerCase();
          }
          return true;
        }
        return custLoanType === loanTypeFilter.toLowerCase();
      }
      return true;
    });
  }, [allCustomers, isWeeklyLine, areaFilter, loanTypeFilter, weeklyDayFilter]);

  const { tabBuckets, tabCounts } = useMemo(() => {
    const buckets = { ALL: [], COLLECT: [], PAID: [], 'NOT PAID': [], CLOSED: [] };
    const counts = { ALL: 0, COLLECT: 0, PAID: 0, 'NOT PAID': 0, CLOSED: 0 };

    modalFilteredCustomers.forEach((cust) => {
      const upperStatus = String(cust.accountStatus || '').toUpperCase();
      const isClosed = cust.isClosed || upperStatus === 'CLOSED';
      const isRenewedStatus = upperStatus === 'RENEWED';
      const isInactive = isClosed || isRenewedStatus;
      const isClosedOnSelectedDate = isClosed && (cust.cleanClosedDate ? cust.cleanClosedDate === selectedDate : isDateMatch(cust.closedDate, selectedDate));
      const isPaidAny = (cust.status === 'PAID' || Number(cust.collectedAmount || 0) > 0);
      const isPaid = !isInactive && isPaidAny;
      const isNotPaid = !isInactive && (cust.status === 'NOT_PAID' || cust.status === 'NOT PAID');
      const isPending = !isInactive && !isPaidAny && !isNotPaid;

      const isRenewedOut = Boolean(
        cust.isRenewedOut ||
        cust.isRenewedSameDay ||
        cust.renewedToAccountNo ||
        isRenewedStatus
      );
      const isFullyTerminatedClosed = isClosedOnSelectedDate && !isRenewedOut;

      if (!isInactive) {
        buckets.ALL.push(cust);
        counts.ALL += 1;
      }

      if (isFullyTerminatedClosed) {
        buckets.CLOSED.push(cust);
        counts.CLOSED += 1;
      }

      if (isPaid) {
        buckets.PAID.push(cust);
        counts.PAID += 1;
      } else if (isNotPaid) {
        buckets['NOT PAID'].push(cust);
        counts['NOT PAID'] += 1;
      } else if (isPending) {
        buckets.COLLECT.push(cust);
        counts.COLLECT += 1;
      }
    });

    return { tabBuckets: buckets, tabCounts: counts };
  }, [modalFilteredCustomers, selectedDate]);

  const filteredCustomers = useMemo(() => {
    const q = String(deferredSearchQuery || '').toLowerCase().trim();
    const activeTab = filterTab;

    // Fast O(1) path when neither search nor GPS sorting is active
    if (!q && !userLocation) {
      return tabBuckets[activeTab] || [];
    }

    // Map each customer from tabBuckets[activeTab], adding _gpsDistance if userLocation is active
    let baseList = tabBuckets[activeTab] || [];
    if (userLocation) {
      baseList = baseList.map((cust) => {
        const coords = extractGpsCoords(cust.areaName) || extractGpsCoords(cust.address) || extractGpsCoords(cust.customer?.address);
        if (coords) {
          const distance = getHaversineDistance(userLocation.latitude, userLocation.longitude, coords.lat, coords.lng);
          return { ...cust, _gpsDistance: Math.round(distance) };
        }
        return { ...cust, _gpsDistance: undefined };
      });
    }

    const filtered = !q
      ? baseList
      : baseList.filter((cust) => {
        const accountNo = String(cust.accountNo || '').toLowerCase();
        const name = String(cust.name || '').toLowerCase();
        return accountNo.includes(q) || name.includes(q);
      });

    if (q) {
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
    }

    if (userLocation) {
      // GPS mode active without search: Sort GPS customers nearest-first, followed by Non-GPS
      return [...filtered].sort((a, b) => {
        if (a._gpsDistance !== undefined && b._gpsDistance !== undefined) {
          return a._gpsDistance - b._gpsDistance;
        }
        if (a._gpsDistance !== undefined) return -1;
        if (b._gpsDistance !== undefined) return 1;
        return 0;
      });
    }

    return filtered;
  }, [tabBuckets, deferredSearchQuery, filterTab, userLocation]);

  const gpsCounts = useMemo(() => {
    let gps = 0;
    let nonGps = 0;
    allCustomers.forEach((c) => {
      const coords = extractGpsCoords(c.areaName) || extractGpsCoords(c.address) || extractGpsCoords(c.customer?.address);
      if (coords) gps += 1;
      else nonGps += 1;
    });
    return { gps, nonGps };
  }, [allCustomers]);

  const isResponseSuccess = (res) => {
    if (!res) return false;
    if (res.statusCode === 200 || res.statusCode === 201 || res.status === 200 || res.status === 201) return true;
    if (res.success || res.id || res.collection || res.data) return true;
    return false;
  };

  const updateCustomerCollectionState = useCallback((cust, amount, mode, apiResult = null, splitAmounts = null) => {
    // addCollection already correctly updates lineCustomers in the Zustand store
    // (paidAmount, balanceAmount, status, collectedAmount, cashAmount, upiAmount, paymentMode, paidDuesCount)
    // using delta replacement logic and server authoritative numbers when available.
    addCollection(lineNumber, amount, mode, cust, selectedDate, apiResult, splitAmounts);
  }, [lineNumber, selectedDate, addCollection]);

  // Quick Pay Handler (Directly saves due amount with selected payment mode on swipe button press)
  const handleQuickPay = useCallback((cust, amount, mode = 'CASH') => {
    if (cust.isClosed || cust.accountStatus === 'CLOSED') {
      setToastMessage({ text: t('lines.closedAccountCannotPay'), type: 'error' });
      return;
    }
    const splitAmounts = {
      cashAmount: mode === 'CASH' ? amount : 0,
      upiAmount: mode === 'UPI' ? amount : 0,
    };
    // 1. Optimistic instant update after swipeable closes cleanly
    updateCustomerCollectionState(cust, amount, mode, null, splitAmounts);

    const payload = {
      loanAccountId: cust.id,
      collectionDate: selectedDate || getLocalDateString(),
      collectionAmount: cust.dueAmount,
      cashAmount: splitAmounts.cashAmount,
      upiAmount: splitAmounts.upiAmount,
      collectedAmount: amount,
    };
    // 2. Background synchronization without blocking UI
    recordCollectionRequest(payload)
      .then((res) => {
        if (isResponseSuccess(res)) {
          updateCustomerCollectionState(cust, amount, mode, res, splitAmounts);
        } else {
          setToastMessage({ text: res?.message || 'Failed to save collection.', type: 'error' });
        }
      })
      .catch((err) => {
        setToastMessage({ text: formatApiErrorMessage(err), type: 'error' });
      });
  }, [selectedDate, updateCustomerCollectionState, closeCurrentSwipeable, t]);

  // Direct Not Paid Handler (Directly saves 0 amount while staying on current tab)
  const handleMarkNotPaid = useCallback((cust) => {
    if (cust.isClosed || cust.accountStatus === 'CLOSED') {
      setToastMessage({ text: t('lines.closedAccountCannotPay'), type: 'error' });
      return;
    }
    const zeroSplit = { cashAmount: 0, upiAmount: 0 };
    // 1. Optimistic instant update after swipeable closes cleanly
    updateCustomerCollectionState(cust, 0, 'CASH', null, zeroSplit);

    const payload = {
      loanAccountId: cust.id,
      collectionDate: selectedDate || getLocalDateString(),
      collectionAmount: cust.dueAmount,
      cashAmount: 0,
      upiAmount: 0,
      collectedAmount: 0,
    };
    recordCollectionRequest(payload)
      .then((res) => {
        if (isResponseSuccess(res)) {
          updateCustomerCollectionState(cust, 0, 'CASH', res, zeroSplit);
        } else {
          setToastMessage({ text: res?.message || 'Failed to save collection.', type: 'error' });
        }
      })
      .catch((err) => {
        setToastMessage({ text: formatApiErrorMessage(err), type: 'error' });
      });
  }, [selectedDate, updateCustomerCollectionState, closeCurrentSwipeable, t]);

  const handleSaveCollection = useCallback((paymentData, legacyMode) => {
    if (!activeCustomer) return;
    if (activeCustomer.isClosed || activeCustomer.accountStatus === 'CLOSED') {
      setToastMessage({ text: t('lines.closedAccountCannotPay'), type: 'error' });
      return;
    }
    const isSplitObj = typeof paymentData === 'object' && paymentData !== null;
    const cashNum = isSplitObj
      ? (Number(paymentData.cashAmount) || 0)
      : (legacyMode === 'UPI' ? 0 : (Number(paymentData) || 0));
    const upiNum = isSplitObj
      ? (Number(paymentData.upiAmount) || 0)
      : (legacyMode === 'UPI' ? (Number(paymentData) || 0) : 0);
    const amountNum = isSplitObj ? (Number(paymentData.totalAmount) || (cashNum + upiNum)) : (cashNum + upiNum);
    const mode = isSplitObj
      ? (paymentData.paymentMode || (cashNum > 0 && upiNum > 0 ? 'SPLIT' : (upiNum > 0 ? 'UPI' : 'CASH')))
      : (legacyMode || 'CASH');
    const splitAmounts = { cashAmount: cashNum, upiAmount: upiNum };

    const targetCustomer = activeCustomer;
    closeCurrentSwipeable(false);
    updateCustomerCollectionState(targetCustomer, amountNum, mode, null, splitAmounts);
    setCollectionModalVisible(false);

    const payload = {
      loanAccountId: targetCustomer.id,
      collectionDate: selectedDate || getLocalDateString(),
      collectionAmount: targetCustomer.dueAmount,
      cashAmount: cashNum,
      upiAmount: upiNum,
      collectedAmount: amountNum,
    };
    recordCollectionRequest(payload)
      .then((res) => {
        if (isResponseSuccess(res)) {
          updateCustomerCollectionState(targetCustomer, amountNum, mode, res, splitAmounts);
        } else {
          setToastMessage({ text: res?.message || 'Failed to save collection.', type: 'error' });
        }
      })
      .catch((err) => {
        setToastMessage({ text: formatApiErrorMessage(err), type: 'error' });
      });
  }, [activeCustomer, selectedDate, closeCurrentSwipeable, updateCustomerCollectionState, t]);

  const handleClearGps = useCallback(() => setUserLocation(null), []);
  const handleCloseCollectionModal = useCallback(() => setCollectionModalVisible(false), []);
  const handleCloseHistoryModal = useCallback(() => setHistoryModalVisible(false), []);
  const handleCloseCurColModal = useCallback(() => setCurColModalVisible(false), []);
  const handleCloseMapModal = useCallback(() => setCustomerMapModalVisible(false), []);
  const handleCloseAccountModal = useCallback(() => {
    setCloseAccountModalVisible(false);
    setCloseModalInitialStep('CONFIRM_CLOSE');
  }, []);

  const mapCustomers = useMemo(
    () => (customerMapModalVisible ? (filteredCustomers.length > 0 ? filteredCustomers : allCustomers) : EMPTY_ARRAY),
    [customerMapModalVisible, filteredCustomers, allCustomers]
  );

  const isClosedTab = filterTab === 'CLOSED';

  const renderItem = useCallback(({ item }) => (
    <LineCustomerItem
      cust={item}
      filterTab={isClosedTab ? 'CLOSED' : 'ACTIVE'}
      onOpenCustomer={handleOpenCustomer}
      onCollectClick={handleCollectClick}
      onEditClick={handleEditClick}
      onCloseClick={handleCloseClick}
      onReopenClick={handleReopenClick}
      onRenewalClick={handleRenewalClick}
      onQuickPay={handleQuickPay}
      onMarkNotPaid={handleMarkNotPaid}
      onOpenHistoryModal={handleOpenHistoryModal}
      onAddGps={handleAddGps}
      isDark={isDark}
      onSwipeableOpen={handleSwipeableOpen}
      onSwipeableClose={handleSwipeableClose}
    />
  ), [isClosedTab, handleOpenCustomer, handleCollectClick, handleEditClick, handleCloseClick, handleReopenClick, handleRenewalClick, handleQuickPay, handleMarkNotPaid, handleOpenHistoryModal, handleAddGps, isDark, handleSwipeableOpen, handleSwipeableClose]);

  const keyExtractor = useCallback((item) => String(item.id || item.accountNo), []);

  const listContentContainerStyle = useMemo(() => ({
    padding: 12,
    paddingBottom: 32,
    width: '100%',
  }), []);

  const handleScrollBeginDrag = useCallback(() => {
    closeCurrentSwipeable();
  }, [closeCurrentSwipeable]);

  const refreshControlElement = useMemo(
    () => (
      <RefreshControl
        refreshing={refreshing}
        onRefresh={handlePullToRefresh}
        colors={['#4f46e5', '#818cf8', '#10b981']}
        tintColor={isDark ? '#818cf8' : '#4f46e5'}
        progressBackgroundColor={isDark ? '#1e293b' : '#ffffff'}
      />
    ),
    [refreshing, handlePullToRefresh, isDark]
  );

  const listHeaderComponent = useMemo(() => {
    if (filterTab !== 'CLOSED') return null;
    return (
      <View style={tw`mb-3 p-3.5 rounded-2xl border ${isDark ? 'bg-slate-800/90 border-slate-700' : 'bg-slate-100 border-slate-300'} shadow-sm`}>
        <View style={tw`flex-row items-center justify-between`}>
          <View style={tw`flex-row items-center gap-2.5 flex-1 mr-2`}>
            <View style={tw`w-8 h-8 rounded-xl ${isDark ? 'bg-slate-700' : 'bg-slate-200'} justify-center items-center`}>
              <ReceiptText size={16} color={isDark ? '#94a3b8' : '#64748b'} />
            </View>
            <View style={tw`flex-1`}>
              <Text style={tw`text-xs font-black ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>
                {t('lines.closedAccountsSection')} ({tabCounts.CLOSED}) • {formatDateFull(selectedDate)}
              </Text>
              <Text style={tw`text-[10px] font-semibold ${isDark ? 'text-slate-400' : 'text-slate-500'} mt-0.5`} numberOfLines={1}>
                {t('lines.closedSectionSubtitle')}
              </Text>
            </View>
          </View>
          <View style={tw`px-2.5 py-1 rounded-lg ${isDark ? 'bg-slate-700/80 border border-slate-600' : 'bg-slate-200 border border-slate-300'}`}>
            <Text style={tw`text-[9px] font-black ${isDark ? 'text-slate-300' : 'text-slate-700'} uppercase`}>
              {t('lines.closedBadge')}
            </Text>
          </View>
        </View>
      </View>
    );
  }, [filterTab, isDark, t, tabCounts.CLOSED, selectedDate]);

  const listEmptyComponent = useMemo(() => {
    if (fetching) {
      return <Loader inline message={t('lines.refreshingAccounts')} theme={theme} />;
    }
    if (filterTab === 'CLOSED') {
      return (
        <Text style={tw`${isDark ? 'text-slate-400' : 'text-slate-500'} text-xs text-center py-4`}>
          {t('lines.noClosedOnDate') ? t('lines.noClosedOnDate').replace('{date}', formatDateFull(selectedDate)) : t('lines.noClosedMatch')}
        </Text>
      );
    }
    return (
      <Text style={tw`${isDark ? 'text-slate-400' : 'text-slate-500'} text-xs text-center py-4`}>
        {t('lines.noMatch')}
      </Text>
    );
  }, [fetching, filterTab, isDark, t, selectedDate, theme]);

  // Render full screen reusable loader when initial real data fetch is in progress
  if (fetching && allCustomers.length === 0) {
    return <Loader message={`Fetching Line #${lineNumber} Accounts...`} theme={theme} />;
  }

  return (
    <View style={tw`flex-1 ${isDark ? 'bg-slate-900' : 'bg-slate-50'}`}>
      <LineHeaderFilters
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        gpsNearbyList={userLocation}
        isGpsActive={userLocation !== null}
        handleGpsNearbySearch={handleGpsNearbySearch}
        isLocating={isLocating}
        setCurColModalVisible={setCurColModalVisible}
        setCustomerMapModalVisible={setCustomerMapModalVisible}
        filterTab={filterTab}
        setFilterTab={handleTabSelect}
        tabCounts={tabCounts}
        isDark={isDark}
      />

      {/* ── GPS Mode Banner ── */}
      {userLocation !== null && (
        <View style={tw`flex-row items-center justify-between px-3 py-1.5 ${isDark ? 'bg-rose-900/40 border-b border-rose-700/40' : 'bg-rose-50 border-b border-rose-200'}`}>
          <View style={tw`flex-row items-center gap-1.5`}>
            <MapPin color="#f43f5e" size={12} />
            <Text style={tw`text-[11px] font-bold text-rose-500`}>
              GPS Mode — {gpsCounts.gps} GPS + {gpsCounts.nonGps} Non-GPS
            </Text>
          </View>
          <TouchableOpacity onPress={handleClearGps} style={tw`px-2 py-0.5 rounded bg-rose-500`}>
            <Text style={tw`text-[10px] font-extrabold text-white`}>Clear</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Fetching refresh banner (non-animated, top strip) */}
      {(fetching && allCustomers.length > 0) && (
        <View style={tw`flex-row items-center justify-center py-1.5 px-4 ${isDark ? 'bg-indigo-900/40 border-b border-indigo-700/30' : 'bg-indigo-50 border-b border-indigo-200'}`}>
          <ActivityIndicator size="small" color={isDark ? '#818cf8' : '#4f46e5'} />
          <Text style={tw`ml-2 text-[11px] font-bold ${isDark ? 'text-indigo-300' : 'text-indigo-600'}`}>{t('lines.syncingData')}</Text>
        </View>
      )}

      <MemoizedCustomerFlatList
        flatListRef={flatListRef}
        data={filteredCustomers}
        renderItem={renderItem}
        keyExtractor={keyExtractor}
        contentContainerStyle={listContentContainerStyle}
        onScrollBeginDrag={handleScrollBeginDrag}
        refreshControl={refreshControlElement}
        listHeaderComponent={listHeaderComponent}
        listEmptyComponent={listEmptyComponent}
      />

      <RecordCollectionModal
        visible={collectionModalVisible}
        customer={activeCustomer}
        onClose={handleCloseCollectionModal}
        onSave={handleSaveCollection}
        loading={false}
        theme={theme}
      />

      <PaymentHistoryModal
        visible={historyModalVisible}
        customer={activeCustomer}
        onClose={handleCloseHistoryModal}
        theme={theme}
      />

      <CurrentCollectionModal
        visible={curColModalVisible}
        lineNumber={lineNumber}
        selectedDate={selectedDate}
        onClose={handleCloseCurColModal}
        theme={theme}
      />

      <CustomerMapModal
        visible={customerMapModalVisible}
        customers={mapCustomers}
        onClose={handleCloseMapModal}
        onCollectClick={handleCollectClick}
        title={`Line #${lineNumber} Customer Map`}
        isDark={isDark}
      />

      <CloseAccountModal
        visible={closeAccountModalVisible}
        customer={activeCustomer}
        selectedDate={selectedDate}
        lineNumber={lineNumber}
        lineName={lineNameParam}
        initialStep={closeModalInitialStep}
        onClose={handleCloseAccountModal}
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
          {!!toastMessage.onReopen && (
            <TouchableOpacity
              onPress={toastMessage.onReopen}
              style={tw`bg-amber-500 px-2.5 py-1.5 rounded-lg flex-row items-center gap-1 shadow-sm`}
              activeOpacity={0.8}
            >
              <RotateCcw color="#ffffff" size={12} />
              <Text style={tw`text-white font-black text-[11px] uppercase`}>{t('lines.reopen')}</Text>
            </TouchableOpacity>
          )}
        </View>
      )}
      <LoanFilterModal
        visible={loanFilterModalVisible}
        onClose={closeFilterModal}
        isDark={isDark}
        isWeeklyLine={isWeeklyLine}
        loanTypeFilter={loanTypeFilter}
        weeklyDayFilter={weeklyDayFilter}
        areaFilter={areaFilter}
        availableAreas={availableAreas}
        getCurrentDayName={getCurrentDayName}
        onSelectLoanType={handleSelectLoanTypeFilter}
        onSelectWeeklyDay={handleSelectWeeklyDayFilter}
        onSelectArea={handleSelectAreaFilter}
      />
    </View>
  );
}
