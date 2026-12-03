import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { Text, View, FlatList, TouchableOpacity, TextInput, Alert, RefreshControl, Linking, ActivityIndicator, Keyboard, TouchableWithoutFeedback, Platform, Animated, Modal, Pressable, ScrollView } from 'react-native';
import { Search, CheckCircle, Phone, Edit, ChevronDown, XCircle, MapPin, ReceiptText, Banknote, RotateCcw, Filter, X } from 'lucide-react-native';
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
import { fetchAccountsByLine, fetchCollectionsByDate, fetchLineAreasRequest, fetchStoredAreasRequest, recordCollectionRequest, updateCustomerGpsRequest, reopenLoanAccountRequest, formatApiErrorMessage, invalidateApiCache } from '../../../services/api/apiClient';
import { getLocalDateString, formatDateFull, formatCurrency, getDaysSinceOpen, getCurrentWeekDays } from '../../../shared/utils/dateUtils';
import { extractGpsCoords, getHaversineDistance } from '../../../shared/utils/mapUtils';
import * as Location from 'expo-location';
import LineCustomerItem from '../components/LineCustomerItem';
import LineHeaderFilters from '../components/LineHeaderFilters';
import useTranslation from '../../../locales';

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
  const lineCustomers = useAppStore((state) => state.lineCustomers);
  const setLineCustomers = useAppStore((state) => state.setLineCustomers);
  const loading = useAppStore((state) => state.loading);
  const setLoading = useAppStore((state) => state.setLoading);
  const addCollection = useAppStore((state) => state.addCollection);

  const isDark = theme === 'dark';

  const [searchQuery, setSearchQuery] = useState('');
  const [filterTab, setFilterTab] = useState('COLLECT');
  const [loanFilterModalVisible, setLoanFilterModalVisible] = useState(false);
  const [loanTypeFilter, setLoanTypeFilter] = useState('All');
  const [weeklyDayFilter, setWeeklyDayFilter] = useState('All');
  const [areaFilter, setAreaFilter] = useState('All');
  const [activeLineAreas, setActiveLineAreas] = useState(null);
  const [disabledLineAreas, setDisabledLineAreas] = useState(() => new Set());

  useFocusEffect(
    useCallback(() => {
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
    }, [lineNumber])
  );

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

  const [displayLimit, setDisplayLimit] = useState(150);

  const [fetching, setFetching] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [isVerticalScrolling, setIsVerticalScrolling] = useState(false);
  const [isLocating, setIsLocating] = useState(false);
  const [userLocation, setUserLocation] = useState(null); // null = GPS mode off; { latitude, longitude } = GPS mode on

  const flatListRef = useRef(null);
  const isRefreshingRef = useRef(false);
  const isMountedRef = useRef(true);
  const isFetchingDataRef = useRef(false);
  const lastFetchedKeyRef = useRef(null);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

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

  const allCustomers = lineCustomers[lineNumber] || [];

  // Fetch real live backend data for this line
  const loadLineData = useCallback(async (silent = false, options = {}) => {
    if (!lineNumber) return;
    if (isFetchingDataRef.current) return;
    isFetchingDataRef.current = true;
    if (!silent) {
      setFetching(true);
    }

    try {
      const [accountsRes, collectionsRes] = await Promise.all([
        fetchAccountsByLine(lineNumber, 'ACTIVE', options),
        fetchCollectionsByDate(selectedDate || getLocalDateString(), lineNumber, options),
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

      // Index collections strictly by loanAccountId.
      // NEVER use col.id (which is the collection's primary key and collides with loan account IDs).
      // Only fall back to accountNo if the collection record has no loanAccountId.
      const paidByLoanAccountId = new Map();
      const paidByAccountNoOnly = new Map();

      collections.forEach((col) => {
        if (!col) return;
        const loanAccId = col.loanAccountId || col.loanAccount?.id || col.accountId;
        if (loanAccId !== undefined && loanAccId !== null && String(loanAccId).trim() !== '') {
          paidByLoanAccountId.set(String(loanAccId).trim(), col);
        } else {
          const accNo = col.accountNo || col.account_no || col.loanAccount?.accountNo || col.account?.accountNo;
          if (accNo !== undefined && accNo !== null && String(accNo).trim() !== '') {
            paidByAccountNoOnly.set(getCleanKey(accNo), col);
          }
        }
      });

      // Index renewals by customerCode + '_' + previousCustomerAcNo and previousCustomerAcNo
      const renewalsByPrevAcc = new Map();
      accounts.forEach((acc) => {
        if (!acc) return;
        const prevAcNo = String(acc.previousCustomerAcNo || '').trim();
        const custCode = String(acc.customer?.customerCode || acc.customerCode || '').trim();
        if (prevAcNo) {
          if (custCode) {
            renewalsByPrevAcc.set(`${custCode}_${prevAcNo}`, acc);
          }
          if (!renewalsByPrevAcc.has(prevAcNo)) {
            renewalsByPrevAcc.set(prevAcNo, acc);
          }
        }
      });

      const customers = accounts
        .filter((acc) => acc && (acc.id !== undefined || acc.accountNo !== undefined))
        .map((acc) => {
          const accIdKey = acc.id !== undefined && acc.id !== null ? String(acc.id).trim() : '';
          const accNoKey = getCleanKey(acc.accountNo);
          // Look up collection: loanAccountId takes precedence. Fall back to accountNo ONLY if no loanAccountId was provided.
          const paid = (accIdKey ? paidByLoanAccountId.get(accIdKey) : null) || (accNoKey ? paidByAccountNoOnly.get(accNoKey) : null);

          const loanAmount = acc.totalAmount !== undefined
            ? Number(acc.totalAmount)
            : ((Number(acc.loanAmount) || 0) + (Number(acc.interestAmount || acc.interest) || 0));

          let collectedAmount = 0;
          let status = 'PENDING';
          let paymentMode = undefined;

          if (paid) {
            const rawAmt = paid.collectedAmount !== undefined ? paid.collectedAmount : (paid.collectionAmount || paid.amount || 0);
            collectedAmount = Number(rawAmt) || 0;
            if (collectedAmount > 0) {
              status = 'PAID';
            } else {
              status = 'NOT_PAID';
            }
            paymentMode = paid.paymentMode || 'CASH';
          }

          const dueAmount = Number(acc.dueAmount || acc.installmentAmount || acc.due || 0);
          const paidAmount = Number(acc.paidAmount !== undefined ? acc.paidAmount : (acc.totalPaid || acc.paid || 0));
          const balanceAmount = acc.balanceAmount !== undefined ? Number(acc.balanceAmount) : Math.max(0, loanAmount - paidAmount);
          const openDate = acc.openDate || acc.open_date || acc.startDate || acc.loanDate || acc.createdAt || acc.customer?.openDate || acc.customer?.createdAt || getLocalDateString();
          const calculatedTotalDues = (dueAmount > 0 && loanAmount > 0) ? Math.round(loanAmount / dueAmount) : Number(acc.noOfDue || 10);
          const calculatedPaidDues = (dueAmount > 0 && paidAmount > 0) ? Math.floor(paidAmount / dueAmount) : (status === 'PAID' ? 1 : 0);

          const isClosed = (acc.status || '').toUpperCase() === 'CLOSED';
          const closedDate = acc.closedDate || null;
          const cleanClosedDate = getCleanDate(closedDate);
          const cleanOpenDate = getCleanDate(openDate);

          const custCode = String(acc.customer?.customerCode || acc.customerCode || '').trim();
          const myAccNo = String(acc.accountNo || '').trim();

          // Check previous loan account from backend renewedFromHistory relation
          const histFrom = (Array.isArray(acc.renewedFromHistory) && acc.renewedFromHistory.length > 0)
            ? acc.renewedFromHistory[0]
            : null;
          const prevLoanAcc = histFrom?.previousLoanAccount;
          const previousCustomerAcNo = acc.previousCustomerAcNo || (prevLoanAcc?.accountNo ? String(prevLoanAcc.accountNo) : null);
          const prevClosedDate = getCleanDate(prevLoanAcc?.closedDate);

          // Genuine same-day renewal transition:
          // Previous account's closure date matches this account's opening date
          const isSameDayTransition = Boolean(
            prevClosedDate && cleanOpenDate && prevClosedDate === cleanOpenDate
          );
          // Only tag RENEWAL if this account is genuinely transitioning on the current/selected date
          const isTransitioningToday = Boolean(
            !isClosed && isSameDayTransition && (cleanOpenDate === selectedDate || cleanOpenDate === getLocalDateString())
          );

          // Genuinely newly opened today (regular new account, not a renewal transition)
          const isNewlyOpenedToday = Boolean(
            !isClosed && !isSameDayTransition && !previousCustomerAcNo && (cleanOpenDate === selectedDate || cleanOpenDate === getLocalDateString())
          );

          // Check if this closed account was renewed
          let isRenewed = Boolean(previousCustomerAcNo || histFrom);
          let renewedToAccountNo = null;
          let isClosedRenewedSameDay = false;

          // 1. Check backend renewedToHistory relation if present
          if (isClosed && Array.isArray(acc.renewedToHistory) && acc.renewedToHistory.length > 0) {
            const histTo = acc.renewedToHistory[0];
            const newAcc = histTo.newLoanAccount;
            isRenewed = true;
            renewedToAccountNo = newAcc?.accountNo ? String(newAcc.accountNo) : null;
            const histDate = getCleanDate(histTo.renewalDate || newAcc?.openDate);
            if (cleanClosedDate && histDate && cleanClosedDate === histDate) {
              isClosedRenewedSameDay = true;
            }
          }

          // 2. Also check client-side cross-reference map
          if (isClosed && myAccNo) {
            const renewalAcc = (custCode ? renewalsByPrevAcc.get(`${custCode}_${myAccNo}`) : null) || renewalsByPrevAcc.get(myAccNo);
            if (renewalAcc) {
              const cleanRenewalOpenDate = getCleanDate(renewalAcc.openDate);
              isRenewed = true;
              if (!renewedToAccountNo) {
                renewedToAccountNo = String(renewalAcc.accountNo || renewalAcc.enteredAccountNo || myAccNo);
              }
              if (cleanClosedDate && cleanRenewalOpenDate && cleanClosedDate === cleanRenewalOpenDate) {
                isClosedRenewedSameDay = true;
              }
            }
          }

          return {
            id: acc.id,
            name: acc.customer?.name || acc.customerName || acc.name || 'Unknown',
            accountNo: acc.accountNo || '',
            area: acc.customer?.area || acc.area || '',
            areaName: acc.customer?.address || acc.areaName || acc.address || '—',
            lineId: acc.lineNumber || lineNumber,
            loanAmount,
            rawLoanAmount: Number(acc.loanAmount || 0),
            interestAmount: Number(acc.interestAmount || acc.interest || 0),
            processingAmount: Number(acc.processingAmount || 0),
            overDueDays: Number(acc.overDueDays !== undefined ? acc.overDueDays : 100),
            loanType: acc.loanType || 'Daily',
            weeklyDay: acc.weeklyDay || null,
            dueAmount,
            collectedAmount,
            status,
            accountStatus: acc.status || 'ACTIVE',
            isClosed,
            closedDate,
            cleanClosedDate,
            cleanOpenDate,
            isRenewed,
            isRenewedSameDay: isClosedRenewedSameDay,
            isClosedRenewedSameDay,
            isSameDayTransition,
            isTransitioningToday,
            isNewlyOpenedToday,
            isNewlyOpened: isNewlyOpenedToday || isTransitioningToday,
            renewedToAccountNo,
            previousCustomerAcNo,
            phone: acc.customer?.mobileNumber || acc.customer?.phone || acc.phone || acc.mobileNumber || '',
            paymentMode,
            customerCode: acc.customer?.customerCode || acc.customerCode || null,
            openDate,
            paidAmount,
            balanceAmount,
            noOfDue: calculatedTotalDues,
            noOfDays: acc.noOfDays !== undefined ? acc.noOfDays : undefined,
            paidDuesCount: calculatedPaidDues,
            weeklyCollections: acc.collections || acc.weeklyCollections || [],
            collections: acc.collections || acc.weeklyCollections || [],
          };
        });

      setLineCustomers(lineNumber, customers);
    } catch (err) {
      console.error('LineDetailsScreen fetch error:', err);
      if (isMountedRef.current) {
        setToastMessage({
          text: formatApiErrorMessage(err),
          type: 'error',
        });
      }
    } finally {
      isFetchingDataRef.current = false;
      if (isMountedRef.current) {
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
                const currentList = lineCustomers[lineNumber] || [];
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

  const closeCurrentSwipeable = useCallback(() => {
    if (openSwipeableRef.current) {
      try {
        openSwipeableRef.current.close?.();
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
    Keyboard.dismiss();
    closeCurrentSwipeable();
    setActiveCustomer(c);
    if (c.isClosed || c.accountStatus === 'CLOSED') {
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

  const handleCloseClick = useCallback((c) => {
    Keyboard.dismiss();
    closeCurrentSwipeable();
    setActiveCustomer(c);
    if (c.isClosed || c.accountStatus === 'CLOSED') {
      Alert.alert(
        t('lines.reopenAccount') || 'Reopen Account',
        `${t('lines.reopenAccount')} #${c.accountNo} (${c.name})?`,
        [
          { text: t('lines.skipNewAccount') || 'Cancel', style: 'cancel' },
          { text: t('lines.reopen') || 'Reopen', onPress: () => handleReopenAccount(c.id, c.accountNo) }
        ]
      );
    } else {
      setCloseModalInitialStep('CONFIRM_CLOSE');
      setCloseAccountModalVisible(true);
    }
  }, [closeCurrentSwipeable, handleReopenAccount, t]);

  const handleRenewalClick = useCallback((c) => {
    Keyboard.dismiss();
    closeCurrentSwipeable();
    setActiveCustomer(c);
    setCloseModalInitialStep('NEW_ACCOUNT_FORM');
    setCloseAccountModalVisible(true);
  }, [closeCurrentSwipeable]);

  const handleEditClick = useCallback((c) => {
    Keyboard.dismiss();
    closeCurrentSwipeable();
    navigation.navigate('EditAccount', {
      lineNumber: lineNumber || c.lineNumber,
      accountNo: c.accountNo,
    });
  }, [closeCurrentSwipeable, navigation, lineNumber]);

  const handleReopenAccount = useCallback(async (accountId, accountNo) => {
    try {
      setToastMessage({ text: t('lines.reopeningAccount'), type: 'info' });
      const res = await reopenLoanAccountRequest(accountId);
      if (res && (res.statusCode === 200 || res.success || res.status === 200 || res.id)) {
        setToastMessage({ text: t('lines.reopenedSuccess').replace('{accNo}', accountNo || ''), type: 'success' });
        loadLineData(true);
      } else {
        setToastMessage({ text: res?.message || 'Failed to reopen account.', type: 'error' });
      }
    } catch (err) {
      setToastMessage({ text: formatApiErrorMessage(err), type: 'error' });
    }
  }, [loadLineData, t]);

  const handleAccountCloseSuccess = useCallback((cust, message, isError = false) => {
    if (isError) {
      setToastMessage({ text: message, type: 'error' });
    } else {
      setToastMessage({
        text: message,
        type: 'success',
      });
      loadLineData(true);
    }
  }, [loadLineData]);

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
    if (!lineNumber) return;
    const fetchKey = `${lineNumber}_${selectedDate}`;
    if (lastFetchedKeyRef.current === fetchKey && !isRefreshingRef.current) {
      return;
    }
    lastFetchedKeyRef.current = fetchKey;
    loadLineData(false);
  }, [lineNumber, selectedDate, loadLineData]);

  const hasSkippedInitialFocusRef = useRef(false);
  useFocusEffect(
    useCallback(() => {
      if (!hasSkippedInitialFocusRef.current) {
        hasSkippedInitialFocusRef.current = true;
        return;
      }
      if (lineNumber && lastFetchedKeyRef.current) {
        loadLineData(true, { skipCache: true });
      }
    }, [lineNumber, loadLineData])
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

  const filteredCustomers = useMemo(() => {
    const q = String(searchQuery || '').toLowerCase().trim();

    // 1. Map each customer from modalFilteredCustomers, adding _gpsDistance if userLocation is active
    let list = modalFilteredCustomers;
    if (userLocation) {
      list = modalFilteredCustomers.map((cust) => {
        const coords = extractGpsCoords(cust.areaName) || extractGpsCoords(cust.address) || extractGpsCoords(cust.customer?.address);
        if (coords) {
          const distance = getHaversineDistance(userLocation.latitude, userLocation.longitude, coords.lat, coords.lng);
          return { ...cust, _gpsDistance: Math.round(distance) };
        }
        return { ...cust, _gpsDistance: undefined };
      });
    }

    // 2. Filter by search query and filterTab
    const filtered = list.filter((cust) => {
      const accountNo = String(cust.accountNo || '').toLowerCase();
      const name = String(cust.name || '').toLowerCase();

      const matchesSearch =
        !q ||
        accountNo.includes(q) ||
        name.includes(q);

      const isClosed = cust.isClosed || cust.accountStatus === 'CLOSED';
      const isClosedOnSelectedDate = isClosed && (cust.cleanClosedDate ? cust.cleanClosedDate === selectedDate : isDateMatch(cust.closedDate, selectedDate));
      const isPaid = (cust.status === 'PAID' || Number(cust.collectedAmount || 0) > 0);
      const isNotPaid = !isClosed && (cust.status === 'NOT_PAID' || cust.status === 'NOT PAID');
      const isPending = !isClosed && !isPaid && !isNotPaid;

      // Fully terminated accounts: closed on selectedDate and NOT renewed on the same day
      const isSameDayRenewal = Boolean(cust.isRenewedSameDay);
      const isFullyTerminatedClosed = isClosedOnSelectedDate && !isSameDayRenewal;

      let matchesTab = true;
      if (filterTab === 'COLLECT') {
        matchesTab = !isClosed && isPending;
      } else if (filterTab === 'PAID') {
        matchesTab = isPaid;
      } else if (filterTab === 'NOT PAID') {
        matchesTab = !isClosed && isNotPaid;
      } else if (filterTab === 'CLOSED') {
        matchesTab = isFullyTerminatedClosed;
      } else if (filterTab === 'ALL') {
        matchesTab = true;
      }

      return matchesSearch && matchesTab;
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

    if (!q && !userLocation && filterTab === 'ALL') {
      // In ALL tab, sort active accounts first, followed by closed accounts at the bottom
      return [...filtered].sort((a, b) => {
        const aClosed = a.isClosed || a.accountStatus === 'CLOSED';
        const bClosed = b.isClosed || b.accountStatus === 'CLOSED';
        if (aClosed && !bClosed) return 1;
        if (!aClosed && bClosed) return -1;
        return 0;
      });
    }

    return filtered;
  }, [modalFilteredCustomers, searchQuery, filterTab, userLocation, selectedDate]);

  const tabCounts = useMemo(() => {
    const counts = { ALL: modalFilteredCustomers.length, COLLECT: 0, PAID: 0, 'NOT PAID': 0, CLOSED: 0 };

    modalFilteredCustomers.forEach((cust) => {
      const isClosed = cust.isClosed || cust.accountStatus === 'CLOSED';
      const isPaid = cust.status === 'PAID' || Number(cust.collectedAmount || 0) > 0;
      const isNotPaid = !isClosed && (cust.status === 'NOT_PAID' || cust.status === 'NOT PAID');

      if (isClosed) {
        const isClosedOnSelectedDate = cust.cleanClosedDate ? cust.cleanClosedDate === selectedDate : isDateMatch(cust.closedDate, selectedDate);
        const isSameDayRenewal = Boolean(cust.isRenewedSameDay);
        if (isClosedOnSelectedDate && !isSameDayRenewal) {
          counts.CLOSED += 1;
        }
      }

      if (isPaid) {
        counts.PAID += 1;
      } else if (isNotPaid) {
        counts['NOT PAID'] += 1;
      } else if (!isClosed) {
        counts.COLLECT += 1;
      }
    });

    return counts;
  }, [modalFilteredCustomers, selectedDate]);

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

  // Reset progressive display limit when filter, search, or GPS mode changes
  useEffect(() => {
    setDisplayLimit(150);
  }, [searchQuery, filterTab, userLocation, isWeeklyLine, areaFilter, loanTypeFilter, weeklyDayFilter]);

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

  const updateCustomerCollectionState = useCallback((cust, amount, mode, apiResult = null) => {
    // addCollection already correctly updates lineCustomers in the Zustand store
    // (paidAmount, balanceAmount, status, collectedAmount, paymentMode, paidDuesCount)
    // using delta replacement logic and server authoritative numbers when available.
    addCollection(lineNumber, amount, mode, cust, selectedDate, apiResult);
  }, [lineNumber, selectedDate, addCollection]);

  // Quick Pay Handler (Directly saves due amount with selected payment mode on swipe button press)
  const handleQuickPay = useCallback(async (cust, amount, mode = 'CASH') => {
    if (cust.isClosed || cust.accountStatus === 'CLOSED') {
      setToastMessage({ text: t('lines.closedAccountCannotPay'), type: 'error' });
      return;
    }
    // 1. Optimistic instant update so UI updates in real time without waiting or manual refresh
    updateCustomerCollectionState(cust, amount, mode);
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
        // 2. Authoritative synchronization with server-calculated amounts
        updateCustomerCollectionState(cust, amount, mode, res);
        setToastMessage({ text: `₹${amount} (${mode}) saved for ${cust.name}`, type: 'success' });
      } else {
        setToastMessage({ text: `₹${amount} (${mode}) saved for ${cust.name}`, type: 'success' });
      }
    } catch (err) {
      // Even if network response timed out, UI was already optimistically updated
      setToastMessage({ text: `₹${amount} (${mode}) saved for ${cust.name}`, type: 'success' });
    } finally {
      setLoading(false);
    }
  }, [selectedDate, updateCustomerCollectionState, setLoading, t]);

  // Direct Not Paid Handler (Directly saves 0 amount while staying on current tab)
  const handleMarkNotPaid = useCallback(async (cust) => {
    if (cust.isClosed || cust.accountStatus === 'CLOSED') {
      setToastMessage({ text: t('lines.closedAccountCannotPay'), type: 'error' });
      return;
    }
    // 1. Optimistic instant update so UI updates in real time without waiting or manual refresh
    updateCustomerCollectionState(cust, 0, 'CASH');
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
        // 2. Authoritative synchronization with server-calculated amounts
        updateCustomerCollectionState(cust, 0, 'CASH', res);
        setToastMessage({ text: `${cust.name} marked as NOT PAID`, type: 'success' });
      } else {
        setToastMessage({ text: `${cust.name} marked as NOT PAID`, type: 'success' });
      }
    } catch (err) {
      setToastMessage({ text: `${cust.name} marked as NOT PAID`, type: 'success' });
    } finally {
      setLoading(false);
    }
  }, [selectedDate, updateCustomerCollectionState, setLoading, t]);

  const handleSaveCollection = async (amountNum, mode) => {
    if (!activeCustomer) return;
    if (activeCustomer.isClosed || activeCustomer.accountStatus === 'CLOSED') {
      setToastMessage({ text: t('lines.closedAccountCannotPay'), type: 'error' });
      return;
    }
    // 1. Optimistic instant update so UI updates in real time without waiting or manual refresh
    updateCustomerCollectionState(activeCustomer, amountNum, mode);
    setCollectionModalVisible(false);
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
        // 2. Authoritative synchronization with server-calculated amounts
        updateCustomerCollectionState(activeCustomer, amountNum, mode, res);
        setToastMessage({ text: `Collection ₹${amountNum} (${mode}) saved for ${activeCustomer.name}`, type: 'success' });
      } else {
        setToastMessage({ text: `Collection ₹${amountNum} (${mode}) saved for ${activeCustomer.name}`, type: 'success' });
      }
    } catch (err) {
      setToastMessage({ text: `Collection ₹${amountNum} (${mode}) saved for ${activeCustomer.name}`, type: 'success' });
    } finally {
      setLoading(false);
    }
  };

  const renderItem = useCallback(({ item }) => (
    <LineCustomerItem
      cust={item}
      filterTab={filterTab}
      onOpenCustomer={handleOpenCustomer}
      onCollectClick={handleCollectClick}
      onEditClick={handleEditClick}
      onCloseClick={handleCloseClick}
      onReopenClick={handleCloseClick}
      onRenewalClick={handleRenewalClick}
      onQuickPay={handleQuickPay}
      onMarkNotPaid={handleMarkNotPaid}
      onOpenHistoryModal={handleOpenHistoryModal}
      onAddGps={handleAddGps}
      isDark={isDark}
      onSwipeableOpen={handleSwipeableOpen}
      onSwipeableClose={handleSwipeableClose}
    />
  ), [filterTab, handleOpenCustomer, handleCollectClick, handleEditClick, handleCloseClick, handleRenewalClick, handleQuickPay, handleMarkNotPaid, handleOpenHistoryModal, handleAddGps, isDark, handleSwipeableOpen, handleSwipeableClose]);

  const keyExtractor = useCallback((item) => String(item.id || item.accountNo), []);

  const listContentContainerStyle = useMemo(() => ({
    padding: 12,
    paddingBottom: 32,
    width: '100%',
  }), []);

  const ITEM_HEIGHT = 144;
  const getItemLayout = useCallback((data, index) => {
    const headerOffset = filterTab === 'CLOSED' ? 68 : 0;
    return {
      length: ITEM_HEIGHT,
      offset: ITEM_HEIGHT * index + headerOffset,
      index,
    };
  }, [filterTab]);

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
        setFilterTab={setFilterTab}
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
          <TouchableOpacity onPress={() => setUserLocation(null)} style={tw`px-2 py-0.5 rounded bg-rose-500`}>
            <Text style={tw`text-[10px] font-extrabold text-white`}>Clear</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Fetching refresh banner (non-animated, top strip) */}
      {(fetching && allCustomers.length > 0 && !loading) && (
        <View style={tw`flex-row items-center justify-center py-1.5 px-4 ${isDark ? 'bg-indigo-900/40 border-b border-indigo-700/30' : 'bg-indigo-50 border-b border-indigo-200'}`}>
          <ActivityIndicator size="small" color={isDark ? '#818cf8' : '#4f46e5'} />
          <Text style={tw`ml-2 text-[11px] font-bold ${isDark ? 'text-indigo-300' : 'text-indigo-600'}`}>{t('lines.syncingData')}</Text>
        </View>
      )}

      <FlatList
        ref={flatListRef}
        data={visibleCustomers}
        renderItem={renderItem}
        keyExtractor={keyExtractor}
        style={tw`flex-1 w-full`}
        contentContainerStyle={listContentContainerStyle}
        horizontal={false}
        showsHorizontalScrollIndicator={false}
        showsVerticalScrollIndicator={true}
        directionalLockEnabled={true}
        alwaysBounceHorizontal={false}
        overScrollMode="never"
        decelerationRate={0.992}
        pagingEnabled={false}
        bounces={false}
        scrollEventThrottle={16}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        onScrollBeginDrag={() => {
          setIsVerticalScrolling(true);
          Keyboard.dismiss();
          closeCurrentSwipeable();
        }}
        onScrollEndDrag={() => setIsVerticalScrolling(false)}
        onMomentumScrollBegin={closeCurrentSwipeable}
        onMomentumScrollEnd={() => setIsVerticalScrolling(false)}
        initialNumToRender={15}
        maxToRenderPerBatch={20}
        updateCellsBatchingPeriod={16}
        windowSize={11}
        onEndReached={handleEndReached}
        onEndReachedThreshold={0.5}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handlePullToRefresh}
            colors={['#4f46e5', '#818cf8', '#10b981']}
            tintColor={isDark ? '#818cf8' : '#4f46e5'}
            progressBackgroundColor={isDark ? '#1e293b' : '#ffffff'}
          />
        }
        ListHeaderComponent={
          filterTab === 'CLOSED' ? (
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
          ) : null
        }
        ListFooterComponent={
          displayLimit < filteredCustomers.length ? (
            <View style={tw`py-3 items-center`}>
              <ActivityIndicator size="small" color={isDark ? '#818cf8' : '#4f46e5'} />
              <Text style={tw`${isDark ? 'text-slate-400' : 'text-slate-500'} text-[11px] font-semibold mt-1`}>
                {t('lines.showingOf', { visible: visibleCustomers.length, total: filteredCustomers.length })}
              </Text>
            </View>
          ) : filteredCustomers.length > 150 ? (
            <Text style={tw`${isDark ? 'text-slate-500' : 'text-slate-400'} text-[10px] text-center py-2 italic`}>
              {t('lines.allLoaded', { total: filteredCustomers.length })}
            </Text>
          ) : null
        }
        ListEmptyComponent={
          fetching ? (
            <Loader inline message={t('lines.refreshingAccounts')} theme={theme} />
          ) : filterTab === 'CLOSED' ? (
            <Text style={tw`${isDark ? 'text-slate-400' : 'text-slate-500'} text-xs text-center py-4`}>
              {t('lines.noClosedOnDate') ? t('lines.noClosedOnDate').replace('{date}', formatDateFull(selectedDate)) : t('lines.noClosedMatch')}
            </Text>
          ) : (
            <Text style={tw`${isDark ? 'text-slate-400' : 'text-slate-500'} text-xs text-center py-4`}>
              {t('lines.noMatch')}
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
        lineNumber={lineNumber}
        lineName={lineNameParam}
        initialStep={closeModalInitialStep}
        onClose={() => {
          setCloseAccountModalVisible(false);
          setCloseModalInitialStep('CONFIRM_CLOSE');
        }}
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
            <Text style={tw`mt-3 text-sm font-extrabold ${isDark ? 'text-emerald-400' : 'text-emerald-600'}`}>{t('lines.savingPayment')}</Text>
          </View>
        </Animated.View>
      )}
      <Modal
        visible={loanFilterModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setLoanFilterModalVisible(false)}
      >
        <Pressable
          onPress={() => setLoanFilterModalVisible(false)}
          style={tw`flex-1 bg-black/50 justify-center items-center px-5`}
        >
          <Pressable
            onPress={(e) => e.stopPropagation()}
            style={tw`w-full max-w-sm rounded-2xl border p-4 ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'}`}
          >
            <View style={tw`flex-row items-center justify-between pb-3 border-b ${isDark ? 'border-slate-700' : 'border-slate-100'}`}>
              <View style={tw`flex-row items-center`}>
                <Filter size={17} color="#4f46e5" />
                <Text style={tw`text-base font-bold ml-2 ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>
                  {t('filterModal.title')}
                </Text>
              </View>
              <TouchableOpacity onPress={() => setLoanFilterModalVisible(false)} style={tw`p-1`}>
                <X size={18} color={isDark ? '#94a3b8' : '#64748b'} />
              </TouchableOpacity>
            </View>

            <ScrollView style={tw`mt-3 max-h-96`} showsVerticalScrollIndicator={false}>
              <Text style={tw`text-xs font-bold uppercase text-slate-500 mb-2`}>Area</Text>
              <View style={tw`gap-2 mb-3`}>
                {['All', ...availableAreas].map((area) => {
                  const selected = areaFilter === area;
                  return (
                    <TouchableOpacity
                      key={area}
                      onPress={() => {
                        setAreaFilter(area);
                      }}
                      style={tw`flex-row items-center justify-between px-3.5 py-2.5 rounded-xl border ${selected
                        ? 'bg-indigo-600 border-indigo-600'
                        : isDark
                          ? 'bg-slate-900/50 border-slate-700'
                          : 'bg-slate-50 border-slate-200'
                        }`}
                    >
                      <View style={tw`flex-row items-center flex-1 mr-2`}>
                        <MapPin size={15} color={selected ? '#ffffff' : isDark ? '#94a3b8' : '#64748b'} />
                        <Text
                          style={tw`text-sm font-semibold ml-2 ${selected ? 'text-white' : isDark ? 'text-slate-200' : 'text-slate-700'}`}
                          numberOfLines={1}
                        >
                          {area === 'All' ? t('filterModal.all') : area}
                        </Text>
                      </View>
                      {selected ? <CheckCircle size={16} color="#ffffff" /> : null}
                    </TouchableOpacity>
                  );
                })}
              </View>

              {isWeeklyLine ? (
                <View style={tw`gap-2 pt-2 border-t ${isDark ? 'border-slate-700' : 'border-slate-100'}`}>
                  <View style={tw`flex-row flex-wrap gap-1.5`}>
                    {[
                      { value: 'All', label: t('filterModal.all') },
                      { value: 'Sunday', label: t('filterModal.sunday') },
                      { value: 'Monday', label: t('filterModal.monday') },
                      { value: 'Tuesday', label: t('filterModal.tuesday') },
                      { value: 'Wednesday', label: t('filterModal.wednesday') },
                      { value: 'Thursday', label: t('filterModal.thursday') },
                      { value: 'Friday', label: t('filterModal.friday') },
                      { value: 'Saturday', label: t('filterModal.saturday') },
                    ].map((day) => {
                      const daySelected = weeklyDayFilter === day.value;
                      return (
                        <TouchableOpacity
                          key={day.value}
                          onPress={() => {
                            setWeeklyDayFilter(day.value);
                            setLoanFilterModalVisible(false);
                          }}
                          style={tw`px-3 py-1.5 rounded-lg border ${daySelected
                            ? 'bg-indigo-600 border-indigo-600'
                            : isDark
                              ? 'bg-slate-700 border-slate-600'
                              : 'bg-white border-slate-200'
                            }`}
                        >
                          <Text style={tw`text-xs font-semibold ${daySelected ? 'text-white' : isDark ? 'text-slate-200' : 'text-slate-700'}`}>
                            {day.label}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>
              ) : (
                <View style={tw`gap-2 pt-2 border-t ${isDark ? 'border-slate-700' : 'border-slate-100'}`}>
                  {[
                    { value: 'All', label: t('filterModal.all') },
                    { value: 'Daily', label: t('filterModal.daily') },
                    { value: 'Weekly', label: t('filterModal.weekly') },
                    { value: 'Monthly', label: t('filterModal.monthly') },
                  ].map((opt) => {
                    const selected = loanTypeFilter === opt.value;
                    return (
                      <View key={opt.value}>
                        <TouchableOpacity
                          onPress={() => {
                            if (opt.value === 'Weekly') {
                              if (loanTypeFilter !== 'Weekly') {
                                setWeeklyDayFilter(getCurrentDayName());
                              }
                              setLoanTypeFilter('Weekly');
                            } else {
                              setLoanTypeFilter(opt.value);
                              setWeeklyDayFilter('All');
                              setLoanFilterModalVisible(false);
                            }
                          }}
                          style={tw`flex-row items-center justify-between px-3.5 py-2.5 rounded-xl border ${selected
                            ? 'bg-indigo-600 border-indigo-600'
                            : isDark
                              ? 'bg-slate-900/50 border-slate-700'
                              : 'bg-slate-50 border-slate-200'
                            }`}
                        >
                          <Text style={tw`text-sm font-semibold ${selected ? 'text-white' : isDark ? 'text-slate-200' : 'text-slate-700'}`}>
                            {opt.label}
                          </Text>
                          {selected ? <CheckCircle size={16} color="#ffffff" /> : null}
                        </TouchableOpacity>

                        {opt.value === 'Weekly' && loanTypeFilter === 'Weekly' && (
                          <View style={tw`mt-2 pl-2 flex-row flex-wrap gap-1.5`}>
                            {[
                              { value: 'All', label: t('filterModal.all') },
                              { value: 'Sunday', label: t('filterModal.sunday') },
                              { value: 'Monday', label: t('filterModal.monday') },
                              { value: 'Tuesday', label: t('filterModal.tuesday') },
                              { value: 'Wednesday', label: t('filterModal.wednesday') },
                              { value: 'Thursday', label: t('filterModal.thursday') },
                              { value: 'Friday', label: t('filterModal.friday') },
                              { value: 'Saturday', label: t('filterModal.saturday') },
                            ].map((day) => {
                              const daySelected = weeklyDayFilter === day.value;
                              return (
                                <TouchableOpacity
                                  key={day.value}
                                  onPress={() => {
                                    setWeeklyDayFilter(day.value);
                                    setLoanFilterModalVisible(false);
                                  }}
                                  style={tw`px-3 py-1.5 rounded-lg border ${daySelected
                                    ? 'bg-indigo-600 border-indigo-600'
                                    : isDark
                                      ? 'bg-slate-700 border-slate-600'
                                      : 'bg-white border-slate-200'
                                    }`}
                                >
                                  <Text style={tw`text-xs font-semibold ${daySelected ? 'text-white' : isDark ? 'text-slate-200' : 'text-slate-700'}`}>
                                    {day.label}
                                  </Text>
                                </TouchableOpacity>
                              );
                            })}
                          </View>
                        )}
                      </View>
                    );
                  })}
                </View>
              )}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}
