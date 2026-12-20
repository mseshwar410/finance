import React, { useState, useEffect, useCallback, useRef } from 'react';
import { FlatList, Text, View, TouchableOpacity, RefreshControl, Platform } from 'react-native';
import { ChevronRight, ChevronLeft, Calendar, X } from 'lucide-react-native';
import tw from 'twrnc';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import useAppStore from '../../../store/useAppStore';
import useTranslation from '../../../locales';
import Loader from '../../../shared/components/Loader';
import { fetchLinesRequest, invalidateApiCache } from '../../../services/api/apiClient';
import { fetchAndMapLineCustomers } from '../utils/lineDataUtils';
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
  const pendingFetchDateRef = useRef(null);
  const hasHydrated = useAppStore((state) => state._hasHydrated);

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
          cashCollected: l.cashCollected || 0,
          upiCollected: l.upiCollected || 0,
        }));
        setLines(processed);
        return processed;
      }
      return [];
    } catch (err) {
      console.error('loadLines error:', err?.response?.data || err?.message || err);
      return [];
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [setLines]);

  const fetchLineCustomers = useCallback(async (lineNumber, dateToFetch = selectedDate, options = {}) => {
    if (lineNumber === undefined || lineNumber === null || lineNumber === '') return;
    const numericLine = Number(lineNumber);
    if (Number.isNaN(numericLine)) return;
    const targetDate = dateToFetch || selectedDate || todayStr;
    try {
      const customers = await fetchAndMapLineCustomers(numericLine, targetDate, options);
      setLineCustomers(numericLine, customers);
    } catch (err) {
      console.error('fetchLineCustomers error:', err?.response?.data || err?.message || err);
    }
  }, [selectedDate, todayStr, setLineCustomers]);

  // Consolidated focus effect — runs once when focused or date changes, avoiding rapid duplicate calls
  useFocusEffect(
    useCallback(() => {
      if (!hasHydrated) return;
      let isMounted = true;
      const runFetch = (targetDate) => {
        const now = Date.now();
        const hasRecentFetch =
          lastFetchedRef.current.date === targetDate &&
          now - lastFetchedRef.current.timestamp < 3000;

        if (hasRecentFetch) return;
        if (isFetchingRef.current) {
          pendingFetchDateRef.current = targetDate;
          return;
        }

        isFetchingRef.current = true;
        pendingFetchDateRef.current = null;
        if ((useAppStore.getState().lines || []).length === 0) {
          setLoading(true);
        }

        loadLines(true)
          .then(async (lineList) => {
            const currentLines = (lineList && lineList.length > 0) ? lineList : (useAppStore.getState().lines || []);
            if (currentLines.length === 0) return;
            await Promise.all(currentLines.map((line) => fetchLineCustomers(line.lineNumber, targetDate)));
            if (isMounted && lineList && lineList.length > 0) {
              lastFetchedRef.current = { date: targetDate, timestamp: Date.now() };
            }
          })
          .catch(() => {
            lastFetchedRef.current = { date: null, timestamp: 0 };
          })
          .finally(() => {
            isFetchingRef.current = false;
            if (isMounted) setLoading(false);
            if (isMounted && pendingFetchDateRef.current && pendingFetchDateRef.current !== targetDate) {
              const nextDate = pendingFetchDateRef.current;
              pendingFetchDateRef.current = null;
              runFetch(nextDate);
            }
          });
      };

      runFetch(selectedDate);

      return () => {
        isMounted = false;
      };
    }, [hasHydrated, selectedDate, loadLines, fetchLineCustomers])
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

  const renderLineCard = useCallback(({ item: line }) => {
    const lKey = Object.keys(lineCustomers || {}).find((k) => String(k) === String(line.lineNumber));
    const customers = lKey ? lineCustomers[lKey] : (lineCustomers[line.lineNumber] || null);

    const activeCustomers = customers ? customers.filter((c) => !c.isClosed && c.accountStatus !== 'CLOSED') : null;
    const liveTotal = activeCustomers ? activeCustomers.length : null;
    const livePaid = activeCustomers ? activeCustomers.filter((c) => Number(c.collectedAmount || 0) > 0 || c.status === 'PAID').length : null;
    const liveTotalDue = activeCustomers ? activeCustomers.reduce((s, c) => s + Number(c.dueAmount || 0), 0) : null;
    const liveTotalCollected = activeCustomers ? activeCustomers.reduce((s, c) => s + Number(c.collectedAmount || 0), 0) : null;
    const liveCashCollected = activeCustomers
      ? activeCustomers.reduce((s, c) => {
          const cash = Number(c.cashAmount || 0);
          const upi = Number(c.upiAmount || 0);
          if (cash > 0 || upi > 0) return s + cash;
          const total = Number(c.collectedAmount || 0);
          return (c.paymentMode || 'CASH').toUpperCase() === 'UPI' ? s : s + total;
        }, 0)
      : null;
    const liveUpiCollected = activeCustomers
      ? activeCustomers.reduce((s, c) => {
          const cash = Number(c.cashAmount || 0);
          const upi = Number(c.upiAmount || 0);
          if (cash > 0 || upi > 0) return s + upi;
          const total = Number(c.collectedAmount || 0);
          return (c.paymentMode || '').toUpperCase() === 'UPI' ? s + total : s;
        }, 0)
      : null;

    const displayTotal = liveTotal !== null ? liveTotal : (line.borrowersCount || 0);
    const displayPaid = livePaid !== null ? livePaid : (line.collectedCount || 0);
    const displayTotalDue = liveTotalDue !== null ? liveTotalDue : (line.totalDue || 0);
    const displayTotalCollected = liveTotalCollected !== null ? liveTotalCollected : (line.totalCollected || 0);
    const displayCashCollected = liveCashCollected !== null ? liveCashCollected : (line.cashCollected || 0);
    const displayUpiCollected = liveUpiCollected !== null ? liveUpiCollected : (line.upiCollected || 0);
    const displayPending = Math.max(0, displayTotalDue - displayTotalCollected);
    const lineProgress = displayTotal > 0 ? Math.round((displayPaid / displayTotal) * 100) : 0;
    const isDaily = line.lineType === 'DAILY';

    return (
      <TouchableOpacity
        style={tw`${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'} rounded-xl border p-4 mb-3 shadow-sm`}
        onPress={() => {
          navigation.navigate('LineDetails', { lineNumber: line.lineNumber, name: line.lineName, date: selectedDate, lineType: line.lineType });
        }}
      >
        <View style={tw`flex-row justify-between items-center mb-3`}>
          <View style={tw`flex-1`}>
            <Text style={tw`text-xs font-bold text-indigo-500`}>{t('openAccount.linePrefix')} #{line.lineNumber}</Text>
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
            {(displayCashCollected > 0 || displayUpiCollected > 0) && (
              <Text style={tw`text-[9px] font-bold ${isDark ? 'text-slate-400' : 'text-slate-500'} mt-0.5`}>
                Cash: {formatCurrency(displayCashCollected)} • UPI: {formatCurrency(displayUpiCollected)}
              </Text>
            )}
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
  }, [lineCustomers, isDark, navigation, selectedDate, t, todayStr, yesterdayStr]);

  return (
    <View style={tw`flex-1 ${isDark ? 'bg-slate-900' : 'bg-slate-50'}`}>
      <FlatList
        data={lines}
        keyExtractor={(item) => String(item.id || item.lineNumber)}
        renderItem={renderLineCard}
        style={tw`flex-1 w-full`}
        contentContainerStyle={[tw`${isDark ? 'bg-slate-900' : 'bg-slate-50'} p-4 pb-10`, { flexGrow: 1, width: '100%' }]}
        showsVerticalScrollIndicator={true}
        overScrollMode="never"
        decelerationRate={Platform.OS === 'ios' ? 'normal' : 0.995}
        initialNumToRender={12}
        maxToRenderPerBatch={15}
        updateCellsBatchingPeriod={16}
        windowSize={11}
        removeClippedSubviews={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            colors={['#818cf8', '#4f46e5']}
            tintColor={isDark ? '#818cf8' : '#4f46e5'}
          />
        }
        ListHeaderComponent={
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
        }
        ListEmptyComponent={
          <Text style={tw`${isDark ? 'text-slate-400' : 'text-slate-500'} text-xs text-center py-4`}>
            {t('lines.noRoutes')}
          </Text>
        }
      />

      {/* Calendar Date Picker Modal */}
      <DatePickerModal
        visible={showDatePicker}
        selectedDate={selectedDate}
        onSelectDate={setSelectedDate}
        onClose={() => setShowDatePicker(false)}
        isDark={isDark}
      />
    </View>
  );
}
