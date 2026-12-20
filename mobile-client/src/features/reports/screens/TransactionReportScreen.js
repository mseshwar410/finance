import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Modal, Pressable, Text, TouchableOpacity, View } from 'react-native';
import { Calendar, Check, ChevronDown, CreditCard, RefreshCw, Wallet, X } from 'lucide-react-native';
import tw from 'twrnc';
import { fetchCollectionsByDate, fetchLinesRequest, formatApiErrorMessage } from '../../../services/api/apiClient';
import DatePickerModal from '../../../shared/components/DatePickerModal';
import { formatCurrency, formatDateFull, getLocalDateString } from '../../../shared/utils/dateUtils';
import useAppStore from '../../../store/useAppStore';

const formatTime = (dateStr) => {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return '—';
  let h = d.getHours();
  const m = String(d.getMinutes()).padStart(2, '0');
  const ampm = h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;
  return `${h}:${m} ${ampm}`;
};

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
            <Text style={tw`text-sm font-black ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>Select Line</Text>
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

const TransactionRowCard = React.memo(function TransactionRowCard({ item, isDark }) {
  const amt = Number(item.collectedAmount || item.amount || 0);
  const mode = String(item.paymentMode || 'CASH').toUpperCase();
  const isSplit = mode === 'SPLIT';
  const isUpi = mode === 'UPI' || mode === 'ONLINE' || mode === 'BANK';
  const cashPart = Number(item.cashAmount || 0);
  const upiPart = Number(item.upiAmount || 0);
  const accNo = item.accountNo || item.loanAccount?.accountNo || '—';
  const name = item.customerName || item.loanAccount?.customer?.name || 'Customer';

  return (
    <View style={tw`rounded-2xl border p-3.5 mb-2.5 ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'} shadow-sm`}>
      <View style={tw`flex-row items-center justify-between gap-2`}>
        <View style={tw`flex-1 min-w-0`}>
          <View style={tw`flex-row items-center gap-2 flex-wrap`}>
            <Text style={tw`text-sm font-black ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>#{accNo}</Text>
            {!!item.lineNumber && (
              <Text style={tw`text-[11px] font-bold ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                Line {item.lineNumber}
              </Text>
            )}
            <View
              style={tw`flex-row items-center gap-1 px-2 py-0.5 rounded-md border ${isSplit
                ? 'bg-amber-50 border-amber-200'
                : isUpi
                  ? 'bg-blue-50 border-blue-200'
                  : 'bg-emerald-50 border-emerald-200'
                }`}
            >
              {isUpi ? <CreditCard size={10} color="#2563eb" /> : <Wallet size={10} color={isSplit ? '#d97706' : '#16a34a'} />}
              <Text style={tw`text-[9px] font-extrabold ${isSplit ? 'text-amber-700' : isUpi ? 'text-blue-700' : 'text-emerald-700'}`}>
                {mode}
              </Text>
            </View>
          </View>
          <Text style={tw`text-xs font-bold mt-1 ${isDark ? 'text-slate-200' : 'text-slate-700'}`} numberOfLines={1}>
            {name}
          </Text>
          <Text style={tw`text-[10px] font-semibold mt-0.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
            {formatTime(item.createdAt || item.collectionDate || item.updatedAt)}
          </Text>
        </View>

        <View style={tw`items-end`}>
          <Text style={tw`text-sm font-black text-emerald-600`}>{formatCurrency(amt)}</Text>
          {isSplit && (cashPart > 0 || upiPart > 0) && (
            <Text style={tw`text-[10px] font-bold mt-0.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              C:{cashPart} + U:{upiPart}
            </Text>
          )}
        </View>
      </View>
    </View>
  );
});

export default function TransactionReportScreen() {
  const theme = useAppStore((s) => s.theme);
  const isDark = theme === 'dark';
  const todayStr = getLocalDateString();

  const [lines, setLines] = useState([]);
  const [lineNo, setLineNo] = useState('all');
  const [date, setDate] = useState(todayStr);
  const [modeFilter, setModeFilter] = useState('ALL'); // 'ALL' | 'CASH' | 'UPI' | 'SPLIT'

  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [linePickerOpen, setLinePickerOpen] = useState(false);
  const [datePickerOpen, setDatePickerOpen] = useState(false);

  useEffect(() => {
    fetchLinesRequest()
      .then((res) => setLines(Array.isArray(res) ? res : res?.data || []))
      .catch(() => setLines([]));
  }, []);

  const loadTransactions = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetchCollectionsByDate(date, lineNo === 'all' ? undefined : lineNo, { skipCache: true });
      const list = Array.isArray(res) ? res : res?.data || [];
      setTransactions(list.filter((c) => Number(c.collectedAmount || c.amount || 0) > 0));
    } catch (err) {
      Alert.alert('Error', formatApiErrorMessage(err));
      setTransactions([]);
    } finally {
      setLoading(false);
    }
  }, [date, lineNo]);

  useEffect(() => {
    loadTransactions();
  }, [loadTransactions]);

  const filteredTransactions = useMemo(() => {
    if (modeFilter === 'ALL') return transactions;
    return transactions.filter((c) => String(c.paymentMode || 'CASH').toUpperCase() === modeFilter);
  }, [transactions, modeFilter]);

  const totals = useMemo(() => {
    return filteredTransactions.reduce(
      (acc, col) => {
        const amt = Number(col.collectedAmount || col.amount || 0);
        acc.total += amt;
        const cash = Number(col.cashAmount || 0);
        const upi = Number(col.upiAmount || 0);
        if (cash > 0 || upi > 0) {
          acc.cash += cash;
          acc.upi += upi;
        } else if (String(col.paymentMode || 'CASH').toUpperCase() === 'UPI') {
          acc.upi += amt;
        } else {
          acc.cash += amt;
        }
        return acc;
      },
      { total: 0, cash: 0, upi: 0 }
    );
  }, [filteredTransactions]);

  const lineOptions = useMemo(
    () => [
      { value: 'all', label: 'All Lines' },
      ...lines.map((l) => ({ value: String(l.lineNumber), label: `Line #${l.lineNumber} — ${l.lineName || ''}` })),
    ],
    [lines]
  );

  const selectedLineLabel = useMemo(
    () => lineOptions.find((o) => String(o.value) === String(lineNo))?.label || 'All Lines',
    [lineOptions, lineNo]
  );

  const keyExtractor = useCallback((item, idx) => String(item.id || idx), []);
  const renderItem = useCallback(({ item }) => <TransactionRowCard item={item} isDark={isDark} />, [isDark]);

  const listHeader = useMemo(() => (
    <View style={tw`mb-2.5 gap-2.5`}>
      <View style={tw`rounded-2xl border p-4 ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'}`}>
        <View style={tw`flex-row items-center justify-between mb-3`}>
          <Text style={tw`text-sm font-black ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>Transaction Report</Text>
          <TouchableOpacity onPress={loadTransactions} style={tw`p-1`}>
            <RefreshCw size={15} color="#6366f1" />
          </TouchableOpacity>
        </View>

        <View style={tw`flex-row gap-2.5 mb-2.5`}>
          <View style={tw`flex-1 min-w-0`}>
            <Text style={tw`text-[10px] font-bold uppercase mb-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Line</Text>
            <TouchableOpacity
              onPress={() => setLinePickerOpen(true)}
              style={tw`flex-row items-center justify-between px-3 py-2 rounded-xl border ${isDark ? 'bg-slate-900 border-slate-700' : 'bg-slate-50 border-slate-200'}`}
            >
              <Text style={tw`text-xs font-bold flex-1 mr-1 ${isDark ? 'text-slate-100' : 'text-slate-800'}`} numberOfLines={1}>
                {selectedLineLabel}
              </Text>
              <ChevronDown size={14} color="#64748b" />
            </TouchableOpacity>
          </View>

          <View style={tw`flex-1 min-w-0`}>
            <Text style={tw`text-[10px] font-bold uppercase mb-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Date</Text>
            <TouchableOpacity
              onPress={() => setDatePickerOpen(true)}
              style={tw`flex-row items-center justify-between px-3 py-2 rounded-xl border ${isDark ? 'bg-slate-900 border-slate-700' : 'bg-slate-50 border-slate-200'}`}
            >
              <Text style={tw`text-xs font-bold ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>{formatDateFull(date)}</Text>
              <Calendar size={13} color="#6366f1" />
            </TouchableOpacity>
          </View>
        </View>

        <View style={tw`flex-row gap-1.5`}>
          {['ALL', 'CASH', 'UPI', 'SPLIT'].map((m) => {
            const active = modeFilter === m;
            return (
              <TouchableOpacity
                key={m}
                onPress={() => setModeFilter(m)}
                style={tw`flex-1 py-1.5 rounded-lg border items-center ${active ? 'bg-indigo-600 border-indigo-600' : (isDark ? 'bg-slate-900 border-slate-700' : 'bg-slate-50 border-slate-200')}`}
              >
                <Text style={tw`text-[10px] font-black ${active ? 'text-white' : (isDark ? 'text-slate-300' : 'text-slate-700')}`}>{m}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      <View style={tw`flex-row gap-2`}>
        <View style={tw`flex-1 rounded-xl border p-2.5 ${isDark ? 'bg-emerald-950/40 border-emerald-800/60' : 'bg-emerald-50 border-emerald-200'}`}>
          <Text style={tw`text-[9px] font-bold uppercase text-emerald-600`}>Total ({filteredTransactions.length})</Text>
          <Text style={tw`text-xs font-black mt-0.5 ${isDark ? 'text-emerald-300' : 'text-emerald-700'}`}>{formatCurrency(totals.total)}</Text>
        </View>
        <View style={tw`flex-1 rounded-xl border p-2.5 ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'}`}>
          <Text style={tw`text-[9px] font-bold uppercase text-slate-400`}>Cash</Text>
          <Text style={tw`text-xs font-black mt-0.5 ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>{formatCurrency(totals.cash)}</Text>
        </View>
        <View style={tw`flex-1 rounded-xl border p-2.5 ${isDark ? 'bg-blue-950/40 border-blue-800/60' : 'bg-blue-50 border-blue-200'}`}>
          <Text style={tw`text-[9px] font-bold uppercase text-blue-600`}>UPI</Text>
          <Text style={tw`text-xs font-black mt-0.5 ${isDark ? 'text-blue-300' : 'text-blue-700'}`}>{formatCurrency(totals.upi)}</Text>
        </View>
      </View>
    </View>
  ), [isDark, selectedLineLabel, date, modeFilter, filteredTransactions.length, totals, loadTransactions]);

  return (
    <View style={tw`flex-1 ${isDark ? 'bg-slate-900' : 'bg-slate-50'}`}>
      <FlatList
        data={filteredTransactions}
        keyExtractor={keyExtractor}
        renderItem={renderItem}
        ListHeaderComponent={listHeader}
        contentContainerStyle={tw`p-4 pb-8`}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          loading ? (
            <View style={tw`py-12 items-center`}>
              <ActivityIndicator size="small" color="#6366f1" />
            </View>
          ) : (
            <View style={tw`py-12 items-center rounded-2xl border ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'}`}>
              <Text style={tw`text-xs font-semibold ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                No transactions found for this date.
              </Text>
            </View>
          )
        }
      />

      <LinePickerModal
        visible={linePickerOpen}
        options={lineOptions}
        selectedValue={lineNo}
        onSelect={(val) => {
          setLineNo(val);
          setLinePickerOpen(false);
        }}
        onClose={() => setLinePickerOpen(false)}
        isDark={isDark}
      />

      <DatePickerModal
        visible={datePickerOpen}
        selectedDate={date}
        maxDate={todayStr}
        allowFuture={false}
        onSelectDate={(d) => setDate(d)}
        onClose={() => setDatePickerOpen(false)}
        isDark={isDark}
      />
    </View>
  );
}
