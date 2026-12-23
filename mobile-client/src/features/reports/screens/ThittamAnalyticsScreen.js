import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Modal, Pressable, RefreshControl, Text, TouchableOpacity, View } from 'react-native';
import { Calendar, Check, ChevronDown, Layers, RefreshCw, X } from 'lucide-react-native';
import tw from 'twrnc';
import { fetchDailyThittamMonthlyRequest, fetchLinesRequest, formatApiErrorMessage } from '../../../services/api/apiClient';
import DatePickerModal from '../../../shared/components/DatePickerModal';
import { formatCurrency, formatDateFull, getLocalDateString } from '../../../shared/utils/dateUtils';
import useAppStore from '../../../store/useAppStore';

const LinePickerModal = React.memo(function LinePickerModal({ visible, options, selectedValue, onSelect, onClose, isDark }) {
  const keyExtractor = useCallback((item) => String(item.value), []);
  const renderItem = useCallback(({ item }) => {
    const active = String(selectedValue) === String(item.value);
    return (
      <TouchableOpacity
        onPress={() => onSelect(item.value)}
        style={tw`flex-row items-center justify-between px-3.5 py-3 rounded-xl mb-1 ${active ? (isDark ? 'bg-indigo-950/60' : 'bg-indigo-50') : ''}`}
      >
        <Text style={tw`text-xs font-bold flex-1 mr-2 ${active ? (isDark ? 'text-indigo-300' : 'text-indigo-700') : (isDark ? 'text-slate-200' : 'text-slate-700')}`}>
          {item.label}
        </Text>
        {active && <Check size={16} color={isDark ? '#818cf8' : '#4f46e5'} />}
      </TouchableOpacity>
    );
  }, [selectedValue, isDark, onSelect]);

  if (!visible) return null;

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onClose}>
      <Pressable onPress={onClose} style={tw`flex-1 justify-center items-center bg-black/60 px-5`}>
        <Pressable
          onPress={(e) => e.stopPropagation()}
          style={tw`w-full max-w-sm rounded-3xl border p-4 max-h-[70%] ${isDark ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-200'}`}
        >
          <View style={tw`flex-row items-center justify-between pb-3 mb-2 border-b ${isDark ? 'border-slate-800' : 'border-slate-100'}`}>
            <Text style={tw`text-sm font-black ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>Select Line No</Text>
            <TouchableOpacity onPress={onClose} style={tw`w-7 h-7 rounded-full bg-rose-500 items-center justify-center`}>
              <X size={14} color="#ffffff" />
            </TouchableOpacity>
          </View>
          <FlatList data={options} keyExtractor={keyExtractor} renderItem={renderItem} />
        </Pressable>
      </Pressable>
    </Modal>
  );
});

const ThittamDayCard = React.memo(function ThittamDayCard({ item, isDark }) {
  const restPositive = Number(item.restAmt || 0) >= 0;

  return (
    <View style={tw`rounded-2xl border p-3.5 mb-3 ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'} shadow-sm`}>
      {/* Card Header: Date & Rest Amt */}
      <View style={tw`flex-row items-center justify-between pb-2.5 mb-2.5 border-b ${isDark ? 'border-slate-700/80' : 'border-slate-100'}`}>
        <View style={tw`flex-row items-center gap-2`}>
          <View style={tw`w-8 h-8 rounded-xl ${isDark ? 'bg-indigo-950/70' : 'bg-indigo-50'} items-center justify-center`}>
            <Calendar size={14} color="#6366f1" />
          </View>
          <View>
            <Text style={tw`text-[9px] font-bold uppercase ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Date</Text>
            <Text style={tw`text-xs font-black ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>
              {formatDateFull(item.date)}
            </Text>
          </View>
        </View>

        <View
          style={tw`px-2.5 py-1 rounded-xl border ${restPositive
            ? (isDark ? 'bg-indigo-950/60 border-indigo-700/70' : 'bg-indigo-50 border-indigo-200')
            : (isDark ? 'bg-rose-950/60 border-rose-700/70' : 'bg-rose-50 border-rose-200')
            }`}
        >
          <Text style={tw`text-[10px] font-bold uppercase ${restPositive ? 'text-indigo-500' : 'text-rose-500'} text-right`}>
            Rest Amt
          </Text>
          <Text numberOfLines={1} style={tw`text-sm font-black ${restPositive ? (isDark ? 'text-indigo-300' : 'text-indigo-700') : 'text-rose-600'} text-right`}>
            {formatCurrency(item.restAmt)}
          </Text>
        </View>
      </View>

      {/* Metrics Grid */}
      <View style={tw`gap-3`}>
        {/* Row 1: Collections */}
        <View style={tw`flex-row`}>
          <View style={tw`w-1/3 pr-1`}>
            <Text style={tw`text-[10px] font-bold uppercase ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Total Collection</Text>
            <Text numberOfLines={1} style={tw`text-sm font-black text-emerald-600 mt-0.5`}>{formatCurrency(item.totalCollection)}</Text>
          </View>
          <View style={tw`w-1/3 px-1`}>
            <Text style={tw`text-[10px] font-bold uppercase ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Current Coll.</Text>
            <Text numberOfLines={1} style={tw`text-sm font-extrabold ${isDark ? 'text-slate-100' : 'text-slate-800'} mt-0.5`}>{formatCurrency(item.currentCollection)}</Text>
          </View>
          <View style={tw`w-1/3 pl-1`}>
            <Text style={tw`text-[10px] font-bold uppercase ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Overdue Coll.</Text>
            <Text numberOfLines={1} style={tw`text-sm font-extrabold text-amber-600 mt-0.5`}>{formatCurrency(item.overdueCollection)}</Text>
          </View>
        </View>

        {/* Row 2: Loan, Interest, Proc. Fees */}
        <View style={tw`flex-row`}>
          <View style={tw`w-1/3 pr-1`}>
            <Text style={tw`text-[10px] font-bold uppercase ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Loan Amount</Text>
            <Text numberOfLines={1} style={tw`text-sm font-black text-rose-600 mt-0.5`}>{formatCurrency(item.loanAmount)}</Text>
          </View>
          <View style={tw`w-1/3 px-1`}>
            <Text style={tw`text-[10px] font-bold uppercase ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Interest Amount</Text>
            <Text numberOfLines={1} style={tw`text-sm font-extrabold ${isDark ? 'text-indigo-300' : 'text-indigo-700'} mt-0.5`}>{formatCurrency(item.interestAmount)}</Text>
          </View>
          <View style={tw`w-1/3 pl-1`}>
            <Text style={tw`text-[10px] font-bold uppercase ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Proc. Fees</Text>
            <Text numberOfLines={1} style={tw`text-sm font-extrabold text-teal-600 mt-0.5`}>{formatCurrency(item.processingFees)}</Text>
          </View>
        </View>

        {/* Row 3: Expense, Line Plus, Line Minus */}
        <View style={tw`flex-row`}>
          <View style={tw`w-1/3 pr-1`}>
            <Text style={tw`text-[10px] font-bold uppercase ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Expense Amount</Text>
            <Text numberOfLines={1} style={tw`text-sm font-extrabold text-rose-500 mt-0.5`}>{formatCurrency(item.expenseAmount)}</Text>
          </View>
          <View style={tw`w-1/3 px-1`}>
            <Text style={tw`text-[10px] font-bold uppercase ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Line Plus</Text>
            <Text numberOfLines={1} style={tw`text-sm font-extrabold text-emerald-600 mt-0.5`}>{formatCurrency(item.linePlus)}</Text>
          </View>
          <View style={tw`w-1/3 pl-1`}>
            <Text style={tw`text-[10px] font-bold uppercase ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Line Minus</Text>
            <Text numberOfLines={1} style={tw`text-sm font-extrabold text-orange-600 mt-0.5`}>{formatCurrency(item.lineMinus)}</Text>
          </View>
        </View>

        {/* Row 4: Chit Fund & Rest Amt */}
        <View style={tw`flex-row pt-2 border-t ${isDark ? 'border-slate-700/60' : 'border-slate-100'}`}>
          <View style={tw`w-1/2 pr-2`}>
            <Text style={tw`text-[10px] font-bold uppercase ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Chit Fund</Text>
            <Text numberOfLines={1} style={tw`text-sm font-extrabold text-purple-600 mt-0.5`}>{formatCurrency(item.chitFund)}</Text>
          </View>
          <View style={tw`w-1/2 pl-2`}>
            <Text style={tw`text-[10px] font-bold uppercase ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Rest Amt</Text>
            <Text numberOfLines={1} style={tw`text-sm font-black ${restPositive ? (isDark ? 'text-indigo-300' : 'text-indigo-700') : 'text-rose-600'} mt-0.5`}>
              {formatCurrency(item.restAmt)}
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
});

export default function ThittamAnalyticsScreen() {
  const theme = useAppStore((s) => s.theme);
  const isDark = theme === 'dark';
  const todayStr = getLocalDateString();
  const monthStartStr = `${todayStr.slice(0, 7)}-01`;

  const [selectedLine, setSelectedLine] = useState('all');
  const [fromDate, setFromDate] = useState(monthStartStr);
  const [toDate, setToDate] = useState(todayStr);
  const [pickerField, setPickerField] = useState(null);
  const [linePickerOpen, setLinePickerOpen] = useState(false);

  const [lines, setLines] = useState([]);
  const [days, setDays] = useState([]);
  const [totals, setTotals] = useState({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchLinesRequest()
      .then((res) => {
        const list = (Array.isArray(res) ? res : res?.data || []).filter((l) => (l.status || 'ACTIVE') === 'ACTIVE');
        setLines(list);
      })
      .catch(() => setLines([]));
  }, []);

  const loadAnalytics = useCallback(async () => {
    if (!fromDate || !toDate || fromDate > toDate) return;
    setLoading(true);
    try {
      const res = await fetchDailyThittamMonthlyRequest(
        { fromDate, toDate, lineNumber: selectedLine },
        { skipCache: true }
      );
      const payload = res?.data || res || {};
      setDays(Array.isArray(payload.days) ? payload.days : []);
      setTotals(payload.totals || {});
    } catch (err) {
      Alert.alert('Error', formatApiErrorMessage(err));
      setDays([]);
      setTotals({});
    } finally {
      setLoading(false);
    }
  }, [fromDate, toDate, selectedLine]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  const lineOptions = useMemo(
    () => [
      { value: 'all', label: 'All Lines' },
      ...lines.map((l) => ({ value: String(l.lineNumber), label: `Line #${l.lineNumber} — ${l.lineName || ''}` })),
    ],
    [lines]
  );

  const selectedLineLabel = useMemo(
    () => lineOptions.find((o) => String(o.value) === String(selectedLine))?.label || 'All Lines',
    [lineOptions, selectedLine]
  );

  const totalDayCount = useMemo(() => {
    if (!fromDate || !toDate || fromDate > toDate) return 0;
    const start = new Date(`${fromDate}T00:00:00.000Z`).getTime();
    const end = new Date(`${toDate}T00:00:00.000Z`).getTime();
    if (isNaN(start) || isNaN(end)) return 0;
    return Math.max(0, Math.round((end - start) / (24 * 60 * 60 * 1000)) + 1);
  }, [fromDate, toDate]);

  const keyExtractor = useCallback((item) => String(item.date), []);
  const renderItem = useCallback(({ item }) => <ThittamDayCard item={item} isDark={isDark} />, [isDark]);

  const listHeader = useMemo(() => (
    <View style={tw`mb-2`}>
      {/* Header & Filter Bar */}
      <View style={tw`rounded-2xl border p-4 mb-3 ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'} shadow-sm`}>
        <View style={tw`flex-row items-center justify-between pb-3 mb-3 border-b ${isDark ? 'border-slate-700' : 'border-slate-100'}`}>
          <View style={tw`flex-row items-center gap-2.5 flex-1 mr-2`}>
            <View style={tw`w-9 h-9 rounded-xl bg-indigo-600/15 items-center justify-center`}>
              <Layers size={18} color="#6366f1" />
            </View>
            <View style={tw`flex-1`}>
              <Text style={tw`text-sm font-black ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>
                Thittam Analytics
              </Text>
              <Text style={tw`text-[11px] ${isDark ? 'text-slate-400' : 'text-slate-500'}`} numberOfLines={1}>
                {selectedLineLabel} • {formatDateFull(fromDate)} – {formatDateFull(toDate)}
              </Text>
            </View>
          </View>
          <TouchableOpacity onPress={loadAnalytics} style={tw`p-1.5 rounded-lg ${isDark ? 'bg-slate-900' : 'bg-slate-100'}`}>
            <RefreshCw size={15} color="#6366f1" />
          </TouchableOpacity>
        </View>

        {/* Row 1: Line No & Total Days */}
        <View style={tw`flex-row gap-2.5 mb-2.5`}>
          <View style={tw`flex-1 min-w-0`}>
            <Text style={tw`text-[10px] font-bold uppercase mb-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>LINE NO</Text>
            <TouchableOpacity
              onPress={() => setLinePickerOpen(true)}
              style={tw`w-full flex-row items-center justify-between px-3 py-2.5 rounded-xl border ${isDark ? 'bg-slate-900 border-slate-700' : 'bg-slate-50 border-slate-200'}`}
            >
              <Text style={tw`text-xs font-bold flex-1 mr-1 ${isDark ? 'text-slate-100' : 'text-slate-800'}`} numberOfLines={1}>
                {selectedLineLabel}
              </Text>
              <ChevronDown size={14} color="#64748b" />
            </TouchableOpacity>
          </View>

          <View style={tw`flex-1 min-w-0`}>
            <Text style={tw`text-[10px] font-bold uppercase mb-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>TOTAL DAYS</Text>
            <View style={tw`w-full flex-row items-center justify-between px-3 py-2.5 rounded-xl border ${isDark ? 'bg-slate-900 border-slate-700' : 'bg-indigo-50/70 border-indigo-200'}`}>
              <Text style={tw`text-xs font-bold ${isDark ? 'text-slate-300' : 'text-slate-600'}`} numberOfLines={1}>
                Range Days
              </Text>
              <Text style={tw`text-xs font-black ${isDark ? 'text-indigo-300' : 'text-indigo-700'}`}>
                {totalDayCount}
              </Text>
            </View>
          </View>
        </View>

        {/* Row 2: From Date & To Date */}
        <View style={tw`flex-row gap-2.5`}>
          <View style={tw`flex-1 min-w-0`}>
            <Text style={tw`text-[10px] font-bold uppercase mb-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>FROM DATE</Text>
            <TouchableOpacity
              onPress={() => setPickerField('from')}
              style={tw`w-full flex-row items-center justify-between px-3 py-2.5 rounded-xl border ${isDark ? 'bg-slate-900 border-slate-700' : 'bg-slate-50 border-slate-200'}`}
            >
              <Text style={tw`text-xs font-bold ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>
                {formatDateFull(fromDate)}
              </Text>
              <Calendar size={13} color="#6366f1" />
            </TouchableOpacity>
          </View>

          <View style={tw`flex-1 min-w-0`}>
            <Text style={tw`text-[10px] font-bold uppercase mb-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>TO DATE</Text>
            <TouchableOpacity
              onPress={() => setPickerField('to')}
              style={tw`w-full flex-row items-center justify-between px-3 py-2.5 rounded-xl border ${isDark ? 'bg-slate-900 border-slate-700' : 'bg-slate-50 border-slate-200'}`}
            >
              <Text style={tw`text-xs font-bold ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>
                {formatDateFull(toDate)}
              </Text>
              <Calendar size={13} color="#6366f1" />
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* Period Totals Summary Card */}
      {days.length > 0 && (
        <View style={tw`rounded-2xl border p-3.5 mb-2 ${isDark ? 'bg-indigo-950/35 border-indigo-800/60' : 'bg-indigo-50/80 border-indigo-200'}`}>
          <View style={tw`flex-row mb-2.5`}>
            <View style={tw`w-1/3 pr-1`}>
              <Text style={tw`text-[10px] font-bold uppercase text-slate-500`}>Total Coll.</Text>
              <Text numberOfLines={1} style={tw`text-base font-black text-emerald-600 mt-0.5`}>{formatCurrency(totals.totalCollection)}</Text>
            </View>
            <View style={tw`w-1/3 px-1`}>
              <Text style={tw`text-[10px] font-bold uppercase text-slate-500`}>Loan Amt</Text>
              <Text numberOfLines={1} style={tw`text-base font-black text-rose-600 mt-0.5`}>{formatCurrency(totals.loanAmount)}</Text>
            </View>
            <View style={tw`w-1/3 pl-1`}>
              <Text style={tw`text-[10px] font-bold uppercase text-slate-500`}>Rest Amt</Text>
              <Text numberOfLines={1} style={tw`text-base font-black ${(totals.restAmt || 0) >= 0 ? 'text-indigo-600' : 'text-rose-600'} mt-0.5`}>
                {formatCurrency(totals.restAmt)}
              </Text>
            </View>
          </View>
          <View style={tw`flex-row pt-2 border-t ${isDark ? 'border-indigo-800/50' : 'border-indigo-200/70'}`}>
            <View style={tw`w-1/3 pr-1`}>
              <Text style={tw`text-[10px] font-bold uppercase text-slate-500`}>Expense</Text>
              <Text numberOfLines={1} style={tw`text-sm font-extrabold text-rose-500 mt-0.5`}>{formatCurrency(totals.expenseAmount)}</Text>
            </View>
            <View style={tw`w-1/3 px-1`}>
              <Text style={tw`text-[10px] font-bold uppercase text-slate-500`}>Proc. Fees</Text>
              <Text numberOfLines={1} style={tw`text-sm font-extrabold text-teal-600 mt-0.5`}>{formatCurrency(totals.processingFees)}</Text>
            </View>
            <View style={tw`w-1/3 pl-1`}>
              <Text style={tw`text-[10px] font-bold uppercase text-slate-500`}>Chit Fund</Text>
              <Text numberOfLines={1} style={tw`text-sm font-extrabold text-purple-600 mt-0.5`}>{formatCurrency(totals.chitFund)}</Text>
            </View>
          </View>
        </View>
      )}
    </View>
  ), [isDark, selectedLineLabel, fromDate, toDate, totalDayCount, loadAnalytics, days.length, totals]);

  return (
    <View style={tw`flex-1 ${isDark ? 'bg-slate-900' : 'bg-slate-50'}`}>
      <FlatList
        data={days}
        keyExtractor={keyExtractor}
        renderItem={renderItem}
        ListHeaderComponent={listHeader}
        contentContainerStyle={tw`p-4 pb-8`}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={loadAnalytics} />}
        initialNumToRender={10}
        maxToRenderPerBatch={14}
        ListEmptyComponent={
          loading ? (
            <View style={tw`py-12 items-center`}>
              <ActivityIndicator size="small" color="#6366f1" />
            </View>
          ) : (
            <View style={tw`py-12 items-center rounded-2xl border ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'}`}>
              <Text style={tw`text-xs font-semibold ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                No records found for selected range.
              </Text>
            </View>
          )
        }
      />

      <LinePickerModal
        visible={linePickerOpen}
        options={lineOptions}
        selectedValue={selectedLine}
        onSelect={(val) => {
          setSelectedLine(val);
          setLinePickerOpen(false);
        }}
        onClose={() => setLinePickerOpen(false)}
        isDark={isDark}
      />

      <DatePickerModal
        visible={pickerField !== null}
        selectedDate={pickerField === 'from' ? fromDate : toDate}
        maxDate={pickerField === 'from' ? toDate : todayStr}
        minDate={pickerField === 'to' ? fromDate : null}
        allowFuture={false}
        onSelectDate={(iso) => {
          if (pickerField === 'from') {
            setFromDate(iso);
            if (iso > toDate) setToDate(iso);
          } else {
            setToDate(iso);
            if (iso < fromDate) setFromDate(iso);
          }
        }}
        onClose={() => setPickerField(null)}
        isDark={isDark}
      />
    </View>
  );
}
