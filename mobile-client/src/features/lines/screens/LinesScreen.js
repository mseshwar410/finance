import React, { useState, useEffect, useCallback, useRef } from 'react';
import { ScrollView, Text, View, TouchableOpacity, RefreshControl, Modal } from 'react-native';
import { ChevronRight, ChevronLeft, Calendar, X } from 'lucide-react-native';
import tw from 'twrnc';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import useAppStore from '../../../store/useAppStore';
import useTranslation from '../../../locales';
import Loader from '../../../shared/components/Loader';
import { fetchLinesRequest, fetchAccountsByLine, fetchCollectionsByDate, invalidateApiCache } from '../../../services/api/apiClient';
import { getLocalDateString, formatDateFull } from '../../../shared/utils/dateUtils';
import DatePickerModal from '../../../shared/components/DatePickerModal';

export default function LinesScreen() {
  const navigation = useNavigation();
  const { t } = useTranslation();
  const lines = useAppStore((state) => state.lines);
  const setLines = useAppStore((state) => state.setLines);
  const lineCustomers = useAppStore((state) => state.lineCustomers);
  const theme = useAppStore((state) => state.theme);
  const setLineCustomers = useAppStore((state) => state.setLineCustomers);

  const todayStr = getLocalDateString();
  const yesterdayStr = getLocalDateString(new Date(Date.now() - 86400000));

  const storeSelectedDate = useAppStore((state) => state.selectedDate);
  const setSelectedDate = useAppStore((state) => state.setSelectedDate);
  const selectedDate = storeSelectedDate || todayStr;
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const lastFetchedRef = useRef({ date: null, timestamp: 0 });
  const isFetchingRef = useRef(false);

  const isDark = theme === 'dark';
  const formatCurrency = (val) => '₹' + Number(val || 0).toLocaleString('en-IN');

  const changeDateByDays = (offset) => {
    const d = new Date(selectedDate);
    d.setDate(d.getDate() + offset);
    const newStr = getLocalDateString(d);
    setSelectedDate(newStr);
  };

  const loadLines = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);

    try {
      const res = await fetchLinesRequest(isRefresh ? { skipCache: true } : {});
      const rawLines = Array.isArray(res) ? res : (Array.isArray(res?.data) ? res.data : (Array.isArray(res?.data?.data) ? res.data.data : []));
      if (Array.isArray(rawLines) && rawLines.length > 0) {
        const processed = rawLines.map((l) => ({
          ...l,
          borrowersCount: l.borrowersCount || 0,
          collectedCount: l.collectedCount || 0,
          totalDue: l.totalDue || 0,
          totalCollected: l.totalCollected || 0,
        }));
        setLines(processed);
        return processed;
      }
      return [];
    } catch (err) {
      console.error('loadLines error:', err);
      return [];
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [setLines]);

  const fetchLineCustomers = useCallback(async (lineNumber, dateToFetch = selectedDate, options = {}) => {
    try {
      const [accountsRes, collectionsRes] = await Promise.all([
        fetchAccountsByLine(lineNumber, 'ACTIVE', options),
        fetchCollectionsByDate(dateToFetch, lineNumber, options),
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
          const paidAmount = acc.paidAmount !== undefined
            ? Number(acc.paidAmount)
            : 0;

          const balanceAmount = acc.balanceAmount !== undefined
            ? Number(acc.balanceAmount)
            : Math.max(0, loanAmount - paidAmount);

          const openDate = acc.openDate;
          const isClosed = (acc.status || '').toUpperCase() === 'CLOSED';
          const closedDate = acc.closedDate || null;
          const cleanClosedDate = closedDate ? String(closedDate).split('T')[0] : null;
          const cleanOpenDate = openDate ? String(openDate).split('T')[0] : null;

          const histFrom = (Array.isArray(acc.renewedFromHistory) && acc.renewedFromHistory.length > 0)
            ? acc.renewedFromHistory[0]
            : null;
          const prevLoanAcc = histFrom?.previousLoanAccount;
          const previousCustomerAcNo = acc.previousCustomerAcNo || (prevLoanAcc?.accountNo ? String(prevLoanAcc.accountNo) : null);
          const prevClosedDate = prevLoanAcc?.closedDate ? String(prevLoanAcc.closedDate).split('T')[0] : null;

          const isSameDayTransition = Boolean(
            prevClosedDate && cleanOpenDate && prevClosedDate === cleanOpenDate
          );
          const isTransitioningToday = Boolean(
            !isClosed && isSameDayTransition && (cleanOpenDate === selectedDate || cleanOpenDate === todayStr)
          );
          const isNewlyOpenedToday = Boolean(
            !isClosed && !isSameDayTransition && !previousCustomerAcNo && (cleanOpenDate === selectedDate || cleanOpenDate === todayStr)
          );

          return {
            id: acc.id,
            name: acc.customer?.name || acc.customerName || 'Unknown',
            accountNo: acc.accountNo,
            areaName: acc.customer?.address || acc.areaName || '—',
            lineId: acc.lineNumber,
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
            isNewlyOpened: isNewlyOpenedToday || isTransitioningToday,
            isTransitioningToday,
            isNewlyOpenedToday,
            isSameDayTransition,
            previousCustomerAcNo,
            phone: acc.customer?.mobileNumber || acc.customer?.phone || '',
            paymentMode,
            paidAmount,
            balanceAmount,
            openDate,
            customerCode: acc.customer?.customerCode || acc.customerCode || null,
            noOfDue: acc.noOfDue || 10,
            noOfDays: acc.noOfDays !== undefined ? acc.noOfDays : undefined,
            paidDuesCount: acc.paidDuesCount !== undefined ? acc.paidDuesCount : (status === 'PAID' ? 1 : 0),
            collections: acc.collections || acc.weeklyCollections || [],
          };
        });
      setLineCustomers(lineNumber, customers);
    } catch (err) {
      console.error('fetchLineCustomers error:', err);
    }
  }, [selectedDate, setLineCustomers]);

  // Consolidated focus effect — runs once when focused or date changes, avoiding rapid duplicate calls
  useFocusEffect(
    useCallback(() => {
      let isMounted = true;
      const now = Date.now();
      const hasRecentFetch =
        lastFetchedRef.current.date === selectedDate &&
        now - lastFetchedRef.current.timestamp < 3000;

      if (hasRecentFetch || isFetchingRef.current) {
        return;
      }

      isFetchingRef.current = true;
      setLoading(true);

      loadLines(false)
        .then(async (lineList) => {
          if (!isMounted) return;
          const currentLines = (lineList && lineList.length > 0) ? lineList : (useAppStore.getState().lines || []);
          await Promise.all(currentLines.map((line) => fetchLineCustomers(line.lineNumber, selectedDate)));
          if (isMounted) {
            lastFetchedRef.current = { date: selectedDate, timestamp: Date.now() };
            setLoading(false);
          }
        })
        .catch(() => {
          if (isMounted) setLoading(false);
        })
        .finally(() => {
          isFetchingRef.current = false;
        });

      return () => {
        isMounted = false;
      };
    }, [selectedDate, loadLines, fetchLineCustomers])
  );

  const handleRefresh = useCallback(async () => {
    invalidateApiCache();
    lastFetchedRef.current = { date: null, timestamp: 0 };
    setRefreshing(true);
    try {
      const lineList = await loadLines(true);
      const currentLines = (lineList && lineList.length > 0) ? lineList : (useAppStore.getState().lines || []);
      await Promise.all(currentLines.map((line) => fetchLineCustomers(line.lineNumber, selectedDate, { skipCache: true })));
      lastFetchedRef.current = { date: selectedDate, timestamp: Date.now() };
    } finally {
      setRefreshing(false);
    }
  }, [loadLines, fetchLineCustomers, selectedDate]);

  const getDateLabel = () => {
    if (selectedDate === todayStr) return t('lines.today');
    if (selectedDate === yesterdayStr) return t('lines.yesterday');
    return formatDateFull(selectedDate);
  };

  if (loading && !refreshing) {
    return <Loader message={`${t('lines.fetchingCollections')} (${getDateLabel()})`} theme={theme} />;
  }

  const isCustomDate = selectedDate !== todayStr && selectedDate !== yesterdayStr;

  return (
    <ScrollView
      style={tw`flex-1 w-full`}
      contentContainerStyle={[tw`${isDark ? 'bg-slate-900' : 'bg-slate-50'} p-4 pb-10`, { flexGrow: 1, width: '100%' }]}
      horizontal={false}
      showsHorizontalScrollIndicator={false}
      showsVerticalScrollIndicator={true}
      directionalLockEnabled={true}
      alwaysBounceHorizontal={false}
      overScrollMode="never"
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={handleRefresh}
          colors={['#818cf8', '#4f46e5']}
          tintColor={isDark ? '#818cf8' : '#4f46e5'}
        />
      }
    >
      <View style={tw`flex-row justify-between items-center mb-3.5`}>
        <Text style={tw`text-[13px] ${isDark ? 'text-slate-400' : 'text-slate-600'} font-semibold uppercase`}>
          {t('lines.title')}
        </Text>

        <TouchableOpacity
          style={tw`flex-row items-center gap-1.5 px-3 py-1.5 rounded-xl border ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'} shadow-sm`}
          onPress={() => setShowDatePicker(true)}
        >
          <Calendar color="#6366f1" size={14} />
          <Text style={tw`text-xs font-black ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>
            {selectedDate === todayStr ? `${t('lines.today')} (${formatDateFull(selectedDate)})` : formatDateFull(selectedDate)}
          </Text>
        </TouchableOpacity>
      </View>

      {lines.length === 0 ? (
        <Text style={tw`${isDark ? 'text-slate-400' : 'text-slate-500'} text-xs text-center py-4`}>
          {t('lines.noRoutes')}
        </Text>
      ) : (
        lines.map((line) => {
          const lKey = Object.keys(lineCustomers || {}).find((k) => String(k) === String(line.lineNumber));
          const customers = lKey ? lineCustomers[lKey] : (lineCustomers[line.lineNumber] || null);

          const liveTotal = customers ? customers.length : null;
          const livePaid = customers ? customers.filter((c) => Number(c.collectedAmount || 0) > 0 || c.status === 'PAID').length : null;
          const liveTotalDue = customers ? customers.reduce((s, c) => s + Number(c.dueAmount || 0), 0) : null;
          const liveTotalCollected = customers ? customers.reduce((s, c) => s + Number(c.collectedAmount || 0), 0) : null;

          const displayTotal = liveTotal !== null ? liveTotal : (line.borrowersCount || 0);
          const displayPaid = livePaid !== null ? livePaid : (line.collectedCount || 0);
          const displayTotalDue = liveTotalDue !== null ? liveTotalDue : (line.totalDue || 0);
          const displayTotalCollected = liveTotalCollected !== null ? liveTotalCollected : (line.totalCollected || 0);
          const displayPending = Math.max(0, displayTotalDue - displayTotalCollected);
          const lineProgress = displayTotal > 0 ? Math.round((displayPaid / displayTotal) * 100) : 0;
          const isDaily = line.lineType === 'DAILY';

          return (
            <TouchableOpacity
              key={line.id || line.lineNumber}
              style={tw`${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'} rounded-xl border p-4 mb-3 shadow-sm`}
              onPress={() => {
                navigation.navigate('LineDetails', { lineNumber: line.lineNumber, name: line.lineName, date: selectedDate, lineType: line.lineType });
              }}
            >
              <View style={tw`flex-row justify-between items-center mb-3`}>
                <View style={tw`flex-1`}>
                  <Text style={tw`text-xs font-bold text-indigo-500`}>Line #{line.lineNumber}</Text>
                  <Text style={tw`text-base font-bold ${isDark ? 'text-slate-50' : 'text-slate-800'} mt-0.5`}>{line.lineName}</Text>
                </View>
                <View style={tw`px-2 py-1 rounded-md ${isDaily ? 'bg-indigo-500/10' : 'bg-pink-500/10'}`}>
                  <Text style={tw`text-[9px] font-bold ${isDaily ? 'text-indigo-500' : 'text-pink-500'}`}>{line.lineType}</Text>
                </View>
              </View>

              <View style={tw`flex-row justify-between items-center mb-1.5`}>
                <Text style={tw`text-[10px] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{t('lines.collectionProgress')} ({getDateLabel()})</Text>
                <View style={tw`flex-row items-baseline gap-0.5`}>
                  <Text style={tw`text-xs font-extrabold text-indigo-500`}>{displayPaid}</Text>
                  <Text style={tw`text-[9px] ${isDark ? 'text-slate-400' : 'text-slate-500'} font-semibold`}>/</Text>
                  <Text style={tw`text-xs font-extrabold ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>{displayTotal}</Text>
                  <Text style={tw`text-[9px] ${isDark ? 'text-slate-400' : 'text-slate-500'} ml-0.5`}>{t('lines.accounts')}</Text>
                </View>
              </View>

              <View style={tw`h-1.5 rounded-full ${isDark ? 'bg-slate-900' : 'bg-slate-100'} w-full mb-3`}>
                <View style={[tw`h-full rounded-full bg-indigo-500`, { width: `${lineProgress}%` }]} />
              </View>

              <View style={tw`flex-row justify-between items-end border-t ${isDark ? 'border-slate-700' : 'border-slate-100'} pt-2.5`}>
                <View>
                  <Text style={tw`text-[9px] ${isDark ? 'text-slate-400' : 'text-slate-500'} uppercase font-bold mb-0.5`}>{t('lines.collectedTotalDue')}</Text>
                  <View style={tw`flex-row items-baseline gap-1`}>
                    <Text style={tw`text-[14px] font-extrabold text-emerald-500`}>{formatCurrency(displayTotalCollected)}</Text>
                    <Text style={tw`text-[11px] font-bold ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>/</Text>
                    <Text style={tw`text-[14px] font-extrabold ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>{formatCurrency(displayTotalDue)}</Text>
                  </View>
                </View>
                <View style={tw`items-end`}>
                  <Text style={tw`text-[9px] ${isDark ? 'text-slate-400' : 'text-slate-500'} uppercase font-bold mb-0.5`}>{t('lines.pending')}</Text>
                  <Text style={tw`text-[13px] font-extrabold text-rose-500`}>
                    {formatCurrency(displayPending)}
                  </Text>
                </View>
              </View>

              <View style={tw`flex-row justify-end items-center mt-2.5`}>
                <Text style={tw`text-xs text-indigo-500 font-bold mr-1`}>{t('lines.openSheet')}</Text>
                <ChevronRight color={isDark ? "#818cf8" : "#4f46e5"} size={16} />
              </View>
            </TouchableOpacity>
          );
        })
      )}

      {/* Calendar Date Picker Modal */}
      <DatePickerModal
        visible={showDatePicker}
        selectedDate={selectedDate}
        onSelectDate={setSelectedDate}
        onClose={() => setShowDatePicker(false)}
        isDark={isDark}
      />
    </ScrollView>
  );
}
