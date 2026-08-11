import React, { useState, useEffect, useCallback, useRef } from 'react';
import { ScrollView, Text, View, TouchableOpacity, RefreshControl, Modal } from 'react-native';
import { ChevronRight, ChevronLeft, Calendar, X } from 'lucide-react-native';
import tw from 'twrnc';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import useAppStore from '../../../store/useAppStore';
import Loader from '../../../shared/components/Loader';
import { fetchLinesRequest, fetchAccountsByLine, fetchCollectionsByDate } from '../../../services/api/apiClient';
import { getLocalDateString, formatDateFull } from '../../../shared/utils/dateUtils';

// Interactive Calendar Picker Modal Component
const DatePickerModal = ({ visible, selectedDate, onSelectDate, onClose, isDark }) => {
  const [viewDate, setViewDate] = useState(() => new Date(selectedDate || Date.now()));

  useEffect(() => {
    if (selectedDate) setViewDate(new Date(selectedDate));
  }, [selectedDate, visible]);

  if (!visible) return null;

  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();

  const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const dayNames = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDayOfWeek = new Date(year, month, 1).getDay();

  const changeMonth = (offset) => {
    setViewDate(new Date(year, month + offset, 1));
  };

  const handleSelectDay = (dayNum) => {
    const m = String(month + 1).padStart(2, '0');
    const d = String(dayNum).padStart(2, '0');
    const dateStr = `${year}-${m}-${d}`;
    onSelectDate(dateStr);
    onClose();
  };

  const todayStr = getLocalDateString();
  const now = new Date();
  const todayYear = now.getFullYear();
  const todayMonth = now.getMonth();
  const isCurrentOrFutureMonth = year > todayYear || (year === todayYear && month >= todayMonth);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={tw`flex-1 justify-center items-center bg-black/60 px-4`}>
        <View style={tw`w-full max-w-sm ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'} rounded-3xl border p-4 shadow-2xl`}>
          {/* Header */}
          <View style={tw`flex-row justify-between items-center pb-3 border-b ${isDark ? 'border-slate-800' : 'border-slate-100'}`}>
            <View style={tw`flex-row items-center gap-2`}>
              <Calendar color="#6366f1" size={18} />
              <Text style={tw`text-sm font-black ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>
                Pick Collection Date
              </Text>
            </View>
            <TouchableOpacity onPress={onClose} style={tw`w-7 h-7 rounded-full bg-rose-500 justify-center items-center`}>
              <X color="#ffffff" size={14} />
            </TouchableOpacity>
          </View>

          {/* Month / Year Navigator */}
          <View style={tw`flex-row justify-between items-center my-3 px-2`}>
            <TouchableOpacity onPress={() => changeMonth(-1)} style={tw`p-1.5 rounded-lg ${isDark ? 'bg-slate-800' : 'bg-slate-100'}`}>
              <ChevronLeft color={isDark ? '#cbd5e1' : '#475569'} size={18} />
            </TouchableOpacity>
            <Text style={tw`text-sm font-black ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>
              {monthNames[month]} {year}
            </Text>
            <TouchableOpacity
              onPress={() => changeMonth(1)}
              disabled={isCurrentOrFutureMonth}
              style={tw`p-1.5 rounded-lg ${isDark ? 'bg-slate-800' : 'bg-slate-100'} ${isCurrentOrFutureMonth ? 'opacity-30' : ''}`}
            >
              <ChevronRight color={isDark ? '#cbd5e1' : '#475569'} size={18} />
            </TouchableOpacity>
          </View>

          {/* Days Header */}
          <View style={tw`flex-row mb-1`}>
            {dayNames.map((d, i) => (
              <Text key={i} style={tw`flex-1 text-center text-xs font-black ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                {d}
              </Text>
            ))}
          </View>

          {/* Calendar Days Grid */}
          <View style={tw`flex-row flex-wrap`}>
            {Array.from({ length: firstDayOfWeek }).map((_, i) => (
              <View key={`empty-${i}`} style={tw`w-[14.28%] h-9`} />
            ))}

            {Array.from({ length: daysInMonth }).map((_, i) => {
              const dayNum = i + 1;
              const m = String(month + 1).padStart(2, '0');
              const d = String(dayNum).padStart(2, '0');
              const dateStr = `${year}-${m}-${d}`;
              const isSelected = dateStr === selectedDate;
              const isToday = dateStr === todayStr;
              const isFuture = dateStr > todayStr;

              return (
                <TouchableOpacity
                  key={dayNum}
                  style={tw`w-[14.28%] h-9 justify-center items-center ${isFuture ? 'opacity-30' : ''}`}
                  onPress={() => !isFuture && handleSelectDay(dayNum)}
                  disabled={isFuture}
                >
                  <View style={tw`w-7 h-7 rounded-full justify-center items-center ${isSelected
                    ? 'bg-indigo-600'
                    : isToday
                      ? 'border border-indigo-500 bg-indigo-500/10'
                      : ''
                    }`}>
                    <Text style={tw`text-xs font-extrabold ${isSelected
                      ? 'text-white'
                      : isToday
                        ? 'text-indigo-500'
                        : isFuture
                          ? (isDark ? 'text-slate-600' : 'text-slate-400')
                          : isDark
                            ? 'text-slate-200'
                            : 'text-slate-800'
                      }`}>
                      {dayNum}
                    </Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Quick Select Today Button */}
          <View style={tw`mt-4 pt-3 border-t ${isDark ? 'border-slate-800' : 'border-slate-100'}`}>
            <TouchableOpacity
              style={tw`w-full py-2.5 rounded-xl bg-indigo-600 items-center shadow-sm`}
              onPress={() => {
                onSelectDate(getLocalDateString());
                onClose();
              }}
            >
              <Text style={tw`text-xs font-black text-white uppercase`}>Select Today</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

export default function LinesScreen() {
  const navigation = useNavigation();
  const lines = useAppStore((state) => state.lines);
  const setLines = useAppStore((state) => state.setLines);
  const lineCustomers = useAppStore((state) => state.lineCustomers);
  const theme = useAppStore((state) => state.theme);
  const setLineCustomers = useAppStore((state) => state.setLineCustomers);

  const todayStr = getLocalDateString();
  const yesterdayStr = getLocalDateString(new Date(Date.now() - 86400000));

  const [selectedDate, setSelectedDate] = useState(todayStr);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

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
      const res = await fetchLinesRequest();
      if (res && res.statusCode === 200) {
        const rawLines = res.data || res;
        if (Array.isArray(rawLines)) {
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

  const fetchLineCustomers = useCallback(async (lineNumber, dateToFetch = selectedDate) => {
    try {
      const [accountsRes, collectionsRes] = await Promise.all([
        fetchAccountsByLine(lineNumber),
        fetchCollectionsByDate(dateToFetch, lineNumber),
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
        const key = getCleanKey(col.accountNo || col.account_no || col.account?.accountNo || col.loanAccount?.accountNo || col.loanAccountId || col.accountId || col.id);
        if (key) paidMap[key] = col;
      });

      const customers = accounts.map((acc) => {
        const accKey = getCleanKey(acc.accountNo || acc.id);
        const paid = paidMap[accKey];

        const loanAmount = acc.totalAmount !== undefined
          ? Number(acc.totalAmount)
          : ((Number(acc.loanAmount) || 0) + (Number(acc.interestAmount || acc.interest) || 0));

        const collectedAmount = paid
          ? Number(paid.collectedAmount !== undefined ? paid.collectedAmount : (paid.collectionAmount || paid.amount || 0))
          : Number(acc.collectedAmount || 0);

        const paidAmount = acc.paidAmount !== undefined
          ? Number(acc.paidAmount)
          : (paid ? collectedAmount : 0);

        const balanceAmount = acc.balanceAmount !== undefined
          ? Number(acc.balanceAmount)
          : Math.max(0, loanAmount - paidAmount);

        let status = 'PENDING';
        if (acc.status === 'PAID' || acc.status === 'CLOSED' || acc.status === 'COMPLETED') {
          status = 'PAID';
        } else if (paid) {
          if (collectedAmount > 0) {
            status = 'PAID';
          } else {
            status = 'NOT_PAID';
          }
        } else if (acc.status) {
          status = acc.status;
        }

        const openDate = acc.openDate;

        return {
          id: acc.id,
          name: acc.customer?.name || acc.customerName || 'Unknown',
          accountNo: acc.accountNo,
          areaName: acc.customer?.address || acc.areaName || '—',
          lineId: acc.lineNumber,
          loanAmount,
          dueAmount: Number(acc.dueAmount || acc.installmentAmount || acc.due || 0),
          collectedAmount,
          status,
          phone: acc.customer?.mobileNumber || acc.customer?.phone || '',
          paymentMode: paid ? paid.paymentMode : acc.paymentMode,
          paidAmount,
          balanceAmount,
          openDate,
          customerCode: acc.customer?.customerCode || acc.customerCode || null,
          noOfDue: acc.noOfDue || 10,
          paidDuesCount: acc.paidDuesCount !== undefined ? acc.paidDuesCount : (paid ? 1 : 0),
          collections: acc.collections || acc.weeklyCollections || [],
        };
      });
      setLineCustomers(lineNumber, customers);
    } catch (err) {
      console.error('fetchLineCustomers error:', err);
    }
  }, [selectedDate, setLineCustomers]);

  // Consolidated focus effect — runs once when focused or date changes
  useFocusEffect(
    useCallback(() => {
      let isMounted = true;
      setLoading(true);
      loadLines(false).then(async (lineList) => {
        if (!isMounted) return;
        const currentLines = (lineList && lineList.length > 0) ? lineList : (useAppStore.getState().lines || []);
        await Promise.all(currentLines.map((line) => fetchLineCustomers(line.lineNumber, selectedDate)));
        if (isMounted) setLoading(false);
      }).catch(() => {
        if (isMounted) setLoading(false);
      });
      return () => {
        isMounted = false;
      };
    }, [selectedDate, loadLines, fetchLineCustomers])
  );

  const getDateLabel = () => {
    if (selectedDate === todayStr) return 'Today';
    if (selectedDate === yesterdayStr) return 'Yesterday';
    return formatDateFull(selectedDate);
  };

  if (loading && !refreshing) {
    return <Loader message={`Fetching Collections (${getDateLabel()})...`} theme={theme} />;
  }

  const isCustomDate = selectedDate !== todayStr && selectedDate !== yesterdayStr;

  return (
    <ScrollView
      contentContainerStyle={tw`${isDark ? 'bg-slate-900' : 'bg-slate-50'} p-4 pb-10 flex-grow`}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => loadLines(true)}
          colors={['#818cf8', '#4f46e5']}
          tintColor={isDark ? '#818cf8' : '#4f46e5'}
        />
      }
    >
      <View style={tw`flex-row justify-between items-center mb-3.5`}>
        <Text style={tw`text-[13px] ${isDark ? 'text-slate-400' : 'text-slate-600'} font-semibold uppercase`}>
          Route Lines / Collections
        </Text>

        <TouchableOpacity
          style={tw`flex-row items-center gap-1.5 px-3 py-1.5 rounded-xl border ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'} shadow-sm`}
          onPress={() => setShowDatePicker(true)}
        >
          <Calendar color="#6366f1" size={14} />
          <Text style={tw`text-xs font-black ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>
            {selectedDate === todayStr ? `Today (${formatDateFull(selectedDate)})` : formatDateFull(selectedDate)}
          </Text>
        </TouchableOpacity>
      </View>

      {lines.length === 0 ? (
        <Text style={tw`${isDark ? 'text-slate-400' : 'text-slate-500'} text-xs text-center py-4`}>
          No routes configured in database.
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
                navigation.navigate('LineDetails', { lineNumber: line.lineNumber, name: line.lineName, date: selectedDate });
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
                <Text style={tw`text-[10px] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Collection Progress ({getDateLabel()})</Text>
                <View style={tw`flex-row items-baseline gap-0.5`}>
                  <Text style={tw`text-xs font-extrabold text-indigo-500`}>{displayPaid}</Text>
                  <Text style={tw`text-[9px] ${isDark ? 'text-slate-400' : 'text-slate-500'} font-semibold`}>/</Text>
                  <Text style={tw`text-xs font-extrabold ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>{displayTotal}</Text>
                  <Text style={tw`text-[9px] ${isDark ? 'text-slate-400' : 'text-slate-500'} ml-0.5`}>Accounts</Text>
                </View>
              </View>

              <View style={tw`h-1.5 rounded-full ${isDark ? 'bg-slate-900' : 'bg-slate-100'} w-full mb-3`}>
                <View style={[tw`h-full rounded-full bg-indigo-500`, { width: `${lineProgress}%` }]} />
              </View>

              <View style={tw`flex-row justify-between items-end border-t ${isDark ? 'border-slate-700' : 'border-slate-100'} pt-2.5`}>
                <View>
                  <Text style={tw`text-[9px] ${isDark ? 'text-slate-400' : 'text-slate-500'} uppercase font-bold mb-0.5`}>Collected / Total Due</Text>
                  <View style={tw`flex-row items-baseline gap-1`}>
                    <Text style={tw`text-[14px] font-extrabold text-emerald-500`}>{formatCurrency(displayTotalCollected)}</Text>
                    <Text style={tw`text-[11px] font-bold ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>/</Text>
                    <Text style={tw`text-[14px] font-extrabold ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>{formatCurrency(displayTotalDue)}</Text>
                  </View>
                </View>
                <View style={tw`items-end`}>
                  <Text style={tw`text-[9px] ${isDark ? 'text-slate-400' : 'text-slate-500'} uppercase font-bold mb-0.5`}>Pending</Text>
                  <Text style={tw`text-[13px] font-extrabold text-rose-500`}>
                    {formatCurrency(displayPending)}
                  </Text>
                </View>
              </View>

              <View style={tw`flex-row justify-end items-center mt-2.5`}>
                <Text style={tw`text-xs text-indigo-500 font-bold mr-1`}>Open Sheet</Text>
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
