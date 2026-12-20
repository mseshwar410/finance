import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Modal, Pressable, Text, TouchableOpacity, View } from 'react-native';
import { Calendar, Check, ChevronDown, Receipt, RefreshCw, RotateCcw, TrendingDown, TrendingUp, X } from 'lucide-react-native';
import tw from 'twrnc';
import { fetchLinesRequest, fetchVouchersRequest, formatApiErrorMessage } from '../../../services/api/apiClient';
import DatePickerModal from '../../../shared/components/DatePickerModal';
import { formatCurrency, formatDateFull, getLocalDateString } from '../../../shared/utils/dateUtils';
import useAppStore from '../../../store/useAppStore';

const VOUCHER_TYPES = [
  { value: '', label: 'All Types' },
  { value: 'RECEIPT', label: 'Receipt' },
  { value: 'PAYMENT', label: 'Payment' },
];

const RECEIPT_CATEGORIES = [
  { value: 'LINE_INVESTMENT_VOUCHER', label: 'Line Investment' },
  { value: 'LINE_VOUCHER', label: 'Line Voucher' },
  { value: 'EMPLOYEE_VOUCHER', label: 'Employee Voucher' },
  { value: 'LINE_PLUS_VOUCHER', label: 'Line Plus' },
];

const PAYMENT_CATEGORIES = [
  { value: 'LINE_VOUCHER', label: 'Line Voucher' },
  { value: 'EMPLOYEE_VOUCHER', label: 'Employee Voucher' },
  { value: 'EXPENSE_VOUCHER', label: 'Expense Voucher' },
  { value: 'LINE_MINUS_VOUCHER', label: 'Line Minus' },
  { value: 'LINE_RETURN_VOUCHER', label: 'Line Return' },
];

const PickerModal = React.memo(function PickerModal({ visible, title, options, selectedValue, onSelect, onClose, isDark }) {
  const keyExtractor = useCallback((item, idx) => `${item.value}-${idx}`, []);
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
            <Text style={tw`text-sm font-black ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>{title}</Text>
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

const VoucherRowCard = React.memo(function VoucherRowCard({ item, isDark }) {
  const isReceipt = item.voucherType === 'RECEIPT';
  const catLabel = String(item.category || '').replace(/_/g, ' ');

  return (
    <View style={tw`rounded-2xl border p-3.5 mb-2.5 ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'} shadow-sm`}>
      <View style={tw`flex-row items-start justify-between gap-2`}>
        <View style={tw`flex-1 min-w-0`}>
          <View style={tw`flex-row items-center gap-2 flex-wrap`}>
            <View style={tw`px-2 py-0.5 rounded-md ${isReceipt ? 'bg-emerald-500/15' : 'bg-rose-500/15'}`}>
              <Text style={tw`text-[10px] font-black ${isReceipt ? 'text-emerald-600' : 'text-rose-600'}`}>
                {item.voucherType}
              </Text>
            </View>
            <Text style={tw`text-xs font-extrabold ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>
              {catLabel}
            </Text>
          </View>
          <View style={tw`flex-row items-center gap-2 mt-1 flex-wrap`}>
            <Text style={tw`text-[11px] font-semibold ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              {item.voucherDate ? formatDateFull(String(item.voucherDate).slice(0, 10)) : '—'}
            </Text>
            {!!item.lineNumber && (
              <Text style={tw`text-[11px] font-semibold ${isDark ? 'text-indigo-300' : 'text-indigo-600'}`}>
                • Line #{item.lineNumber}
              </Text>
            )}
          </View>
          {!!item.remarks && (
            <Text style={tw`text-[11px] mt-1 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
              {item.remarks}
            </Text>
          )}
        </View>
        <Text style={tw`text-sm font-black ${isReceipt ? 'text-emerald-600' : 'text-rose-600'}`}>
          {formatCurrency(item.amount)}
        </Text>
      </View>
    </View>
  );
});

export default function VoucherReportScreen() {
  const theme = useAppStore((s) => s.theme);
  const isDark = theme === 'dark';
  const todayStr = getLocalDateString();

  const [lines, setLines] = useState([]);
  const [dateFrom, setDateFrom] = useState(todayStr);
  const [dateTo, setDateTo] = useState(todayStr);
  const [lineNumber, setLineNumber] = useState('');
  const [voucherType, setVoucherType] = useState('');
  const [category, setCategory] = useState('');

  const [vouchers, setVouchers] = useState([]);
  const [loading, setLoading] = useState(false);

  const [pickerField, setPickerField] = useState(null); // 'from' | 'to'
  const [dropdownModal, setDropdownModal] = useState(null); // 'line' | 'type' | 'category'

  useEffect(() => {
    fetchLinesRequest()
      .then((res) => setLines(Array.isArray(res) ? res : res?.data || []))
      .catch(() => setLines([]));
  }, []);

  const loadVouchers = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (dateFrom) params.dateFrom = dateFrom;
      if (dateTo) params.dateTo = dateTo;
      if (lineNumber) params.lineNumber = lineNumber;
      if (voucherType) params.voucherType = voucherType;
      if (category) params.category = category;
      const res = await fetchVouchersRequest(params, { skipCache: true });
      const list = Array.isArray(res) ? res : res?.data || [];
      setVouchers(list);
    } catch (err) {
      Alert.alert('Error', formatApiErrorMessage(err));
      setVouchers([]);
    } finally {
      setLoading(false);
    }
  }, [dateFrom, dateTo, lineNumber, voucherType, category]);

  useEffect(() => {
    loadVouchers();
  }, [loadVouchers]);

  const { totalReceipts, totalPayments, netFlow } = useMemo(() => {
    let receipts = 0;
    let payments = 0;
    vouchers.forEach((v) => {
      const amt = Number(v.amount || 0);
      if (v.voucherType === 'RECEIPT') receipts += amt;
      else payments += amt;
    });
    return { totalReceipts: receipts, totalPayments: payments, netFlow: receipts - payments };
  }, [vouchers]);

  const lineOptions = useMemo(
    () => [
      { value: '', label: 'All Lines' },
      ...lines.map((l) => ({ value: String(l.lineNumber), label: `Line #${l.lineNumber} — ${l.lineName || ''}` })),
    ],
    [lines]
  );

  const availableCategories = useMemo(() => {
    const base =
      voucherType === 'RECEIPT'
        ? RECEIPT_CATEGORIES
        : voucherType === 'PAYMENT'
          ? PAYMENT_CATEGORIES
          : [...RECEIPT_CATEGORIES, ...PAYMENT_CATEGORIES].filter(
              (v, i, a) => a.findIndex((t) => t.value === v.value) === i
            );
    return [{ value: '', label: 'All Categories' }, ...base];
  }, [voucherType]);

  const handleClear = useCallback(() => {
    setDateFrom(todayStr);
    setDateTo(todayStr);
    setLineNumber('');
    setVoucherType('');
    setCategory('');
  }, [todayStr]);

  const getLabel = (opts, val, fallback) => opts.find((o) => String(o.value) === String(val))?.label || fallback;

  const keyExtractor = useCallback((item, idx) => String(item.id || idx), []);
  const renderItem = useCallback(({ item }) => <VoucherRowCard item={item} isDark={isDark} />, [isDark]);

  const listHeader = useMemo(() => (
    <View style={tw`mb-2`}>
      {/* Filter Card */}
      <View style={tw`rounded-2xl border p-4 mb-3 ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'} shadow-sm`}>
        <View style={tw`flex-row items-center justify-between mb-3`}>
          <View style={tw`flex-row items-center gap-2`}>
            <Receipt size={16} color="#d97706" />
            <Text style={tw`text-sm font-black ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>Voucher Report</Text>
          </View>
          <View style={tw`flex-row items-center gap-2`}>
            <TouchableOpacity onPress={handleClear} style={tw`px-2.5 py-1 rounded-lg ${isDark ? 'bg-slate-700' : 'bg-slate-100'}`}>
              <Text style={tw`text-[10px] font-bold ${isDark ? 'text-slate-200' : 'text-slate-600'}`}>Reset</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={loadVouchers} style={tw`p-1`}>
              <RefreshCw size={15} color="#6366f1" />
            </TouchableOpacity>
          </View>
        </View>

        <View style={tw`flex-row gap-2.5 mb-2.5`}>
          <View style={tw`flex-1`}>
            <Text style={tw`text-[10px] font-bold uppercase mb-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>From Date</Text>
            <TouchableOpacity
              onPress={() => setPickerField('from')}
              style={tw`flex-row items-center justify-between px-3 py-2 rounded-xl border ${isDark ? 'bg-slate-900 border-slate-700' : 'bg-slate-50 border-slate-200'}`}
            >
              <Text style={tw`text-xs font-bold ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>{formatDateFull(dateFrom)}</Text>
              <Calendar size={13} color="#6366f1" />
            </TouchableOpacity>
          </View>
          <View style={tw`flex-1`}>
            <Text style={tw`text-[10px] font-bold uppercase mb-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>To Date</Text>
            <TouchableOpacity
              onPress={() => setPickerField('to')}
              style={tw`flex-row items-center justify-between px-3 py-2 rounded-xl border ${isDark ? 'bg-slate-900 border-slate-700' : 'bg-slate-50 border-slate-200'}`}
            >
              <Text style={tw`text-xs font-bold ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>{formatDateFull(dateTo)}</Text>
              <Calendar size={13} color="#6366f1" />
            </TouchableOpacity>
          </View>
        </View>

        <View style={tw`flex-row gap-2.5 mb-2.5`}>
          <View style={tw`flex-1 min-w-0`}>
            <Text style={tw`text-[10px] font-bold uppercase mb-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Line</Text>
            <TouchableOpacity
              onPress={() => setDropdownModal('line')}
              style={tw`flex-row items-center justify-between px-3 py-2 rounded-xl border ${isDark ? 'bg-slate-900 border-slate-700' : 'bg-slate-50 border-slate-200'}`}
            >
              <Text style={tw`text-xs font-bold flex-1 mr-1 ${isDark ? 'text-slate-100' : 'text-slate-800'}`} numberOfLines={1}>
                {getLabel(lineOptions, lineNumber, 'All Lines')}
              </Text>
              <ChevronDown size={14} color="#64748b" />
            </TouchableOpacity>
          </View>

          <View style={tw`flex-1 min-w-0`}>
            <Text style={tw`text-[10px] font-bold uppercase mb-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Type</Text>
            <TouchableOpacity
              onPress={() => setDropdownModal('type')}
              style={tw`flex-row items-center justify-between px-3 py-2 rounded-xl border ${isDark ? 'bg-slate-900 border-slate-700' : 'bg-slate-50 border-slate-200'}`}
            >
              <Text style={tw`text-xs font-bold flex-1 mr-1 ${isDark ? 'text-slate-100' : 'text-slate-800'}`} numberOfLines={1}>
                {getLabel(VOUCHER_TYPES, voucherType, 'All Types')}
              </Text>
              <ChevronDown size={14} color="#64748b" />
            </TouchableOpacity>
          </View>
        </View>

        <Text style={tw`text-[10px] font-bold uppercase mb-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Category</Text>
        <TouchableOpacity
          onPress={() => setDropdownModal('category')}
          style={tw`flex-row items-center justify-between px-3 py-2 rounded-xl border ${isDark ? 'bg-slate-900 border-slate-700' : 'bg-slate-50 border-slate-200'}`}
        >
          <Text style={tw`text-xs font-bold flex-1 mr-1 ${isDark ? 'text-slate-100' : 'text-slate-800'}`} numberOfLines={1}>
            {getLabel(availableCategories, category, 'All Categories')}
          </Text>
          <ChevronDown size={14} color="#64748b" />
        </TouchableOpacity>
      </View>

      {/* Aggregates */}
      <View style={tw`flex-row gap-2 mb-2`}>
        <View style={tw`flex-1 rounded-xl border p-2.5 ${isDark ? 'bg-emerald-950/40 border-emerald-800/60' : 'bg-emerald-50 border-emerald-200'}`}>
          <Text style={tw`text-[9px] font-bold uppercase text-emerald-600`}>Receipts</Text>
          <Text style={tw`text-xs font-black mt-0.5 ${isDark ? 'text-emerald-300' : 'text-emerald-700'}`}>{formatCurrency(totalReceipts)}</Text>
        </View>
        <View style={tw`flex-1 rounded-xl border p-2.5 ${isDark ? 'bg-rose-950/40 border-rose-800/60' : 'bg-rose-50 border-rose-200'}`}>
          <Text style={tw`text-[9px] font-bold uppercase text-rose-600`}>Payments</Text>
          <Text style={tw`text-xs font-black mt-0.5 ${isDark ? 'text-rose-300' : 'text-rose-700'}`}>{formatCurrency(totalPayments)}</Text>
        </View>
        <View style={tw`flex-1 rounded-xl border p-2.5 ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'}`}>
          <Text style={tw`text-[9px] font-bold uppercase text-slate-400`}>Net Flow</Text>
          <Text style={tw`text-xs font-black mt-0.5 ${netFlow >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>{formatCurrency(netFlow)}</Text>
        </View>
      </View>
    </View>
  ), [isDark, dateFrom, dateTo, lineOptions, lineNumber, voucherType, availableCategories, category, totalReceipts, totalPayments, netFlow, handleClear, loadVouchers]);

  const activePickerOptions =
    dropdownModal === 'line' ? lineOptions : dropdownModal === 'type' ? VOUCHER_TYPES : availableCategories;
  const activePickerValue =
    dropdownModal === 'line' ? lineNumber : dropdownModal === 'type' ? voucherType : category;

  return (
    <View style={tw`flex-1 ${isDark ? 'bg-slate-900' : 'bg-slate-50'}`}>
      <FlatList
        data={vouchers}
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
                No vouchers found for selected filters.
              </Text>
            </View>
          )
        }
      />

      <PickerModal
        visible={dropdownModal !== null}
        title={dropdownModal === 'line' ? 'Select Line' : dropdownModal === 'type' ? 'Voucher Type' : 'Select Category'}
        options={activePickerOptions}
        selectedValue={activePickerValue}
        onSelect={(val) => {
          if (dropdownModal === 'line') setLineNumber(val);
          else if (dropdownModal === 'type') {
            setVoucherType(val);
            setCategory('');
          } else setCategory(val);
          setDropdownModal(null);
        }}
        onClose={() => setDropdownModal(null)}
        isDark={isDark}
      />

      <DatePickerModal
        visible={pickerField !== null}
        selectedDate={pickerField === 'from' ? dateFrom : dateTo}
        maxDate={todayStr}
        allowFuture={false}
        onSelectDate={(iso) => {
          if (pickerField === 'from') {
            setDateFrom(iso);
            if (iso > dateTo) setDateTo(iso);
          } else {
            setDateTo(iso);
            if (iso < dateFrom) setDateFrom(iso);
          }
        }}
        onClose={() => setPickerField(null)}
        isDark={isDark}
      />
    </View>
  );
}
