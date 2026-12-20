import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Modal, Pressable, ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Check, ChevronDown, CreditCard, MapPin, Phone, ReceiptText, Search, User, X } from 'lucide-react-native';
import tw from 'twrnc';
import { fetchCustomerDetailsRequest, fetchLinesRequest, fetchLineViewReportRequest, formatApiErrorMessage } from '../../../services/api/apiClient';
import PaymentHistoryModal from '../../../shared/components/PaymentHistoryModal';
import { formatCurrency, formatDateFull } from '../../../shared/utils/dateUtils';
import useAppStore from '../../../store/useAppStore';

const REP_TYPE_OPTIONS = [
  { value: 'ALL LIST', label: 'ALL LIST' },
  { value: 'CURRENTDUE LIST', label: 'CURRENTDUE LIST' },
  { value: 'OVERDUE LIST', label: 'OVERDUE LIST' },
  { value: 'DUE END LIST(TODAY)', label: 'DUE END LIST(TODAY)' },
  { value: 'CUSTOM LIST', label: 'CUSTOM LIST' },
  { value: 'DUE MISSED LIST', label: 'DUE MISSED LIST' },
];

const SelectPickerModal = React.memo(function SelectPickerModal({ visible, title, options, selectedValue, onSelect, onClose, isDark }) {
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

const CustomerInfoModal = React.memo(function CustomerInfoModal({ visible, row, onClose, isDark }) {
  const [details, setDetails] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!visible || !row?.customerCode) {
      setDetails(null);
      return;
    }
    let cancelled = false;
    setLoading(true);
    fetchCustomerDetailsRequest(row.customerCode)
      .then((res) => {
        if (!cancelled) setDetails(res?.data || res || null);
      })
      .catch(() => {
        if (!cancelled) setDetails(null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [visible, row?.customerCode]);

  if (!visible || !row) return null;

  const cust = details?.customer || details || {};
  const displayName = cust.name || row.customerName || '—';
  const displayPhone = cust.mobileNumber || cust.phone || row.mobileNumber || row.phone || '—';
  const displayAddress = cust.address || row.address || '—';
  const displayArea = cust.area || row.area || '—';

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onClose}>
      <Pressable onPress={onClose} style={tw`flex-1 justify-center items-center bg-black/60 px-5`}>
        <Pressable
          onPress={(e) => e.stopPropagation()}
          style={tw`w-full max-w-sm rounded-3xl border p-4 ${isDark ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-200'} shadow-2xl`}
        >
          <View style={tw`flex-row items-center justify-between pb-3 border-b ${isDark ? 'border-slate-800' : 'border-slate-100'}`}>
            <View style={tw`flex-row items-center gap-2.5 flex-1 mr-2`}>
              <View style={tw`w-9 h-9 rounded-xl ${isDark ? 'bg-blue-950/70' : 'bg-blue-50'} items-center justify-center`}>
                <User size={18} color={isDark ? '#60a5fa' : '#2563eb'} />
              </View>
              <View style={tw`flex-1`}>
                <Text style={tw`text-sm font-black ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>
                  {row.customerCode}
                </Text>
                <Text style={tw`text-[11px] font-semibold ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  A/C #{row.accountNo}
                </Text>
              </View>
            </View>
            <TouchableOpacity onPress={onClose} style={tw`w-7 h-7 rounded-full bg-rose-500 items-center justify-center`}>
              <X size={14} color="#ffffff" />
            </TouchableOpacity>
          </View>

          {loading ? (
            <View style={tw`py-8 items-center`}>
              <ActivityIndicator size="small" color="#4f46e5" />
            </View>
          ) : (
            <ScrollView style={tw`mt-3 max-h-72`} showsVerticalScrollIndicator={false}>
              <View style={tw`gap-2.5`}>
                <View style={tw`p-3 rounded-2xl border ${isDark ? 'bg-slate-800/70 border-slate-700' : 'bg-slate-50 border-slate-200'}`}>
                  <Text style={tw`text-[10px] font-bold uppercase ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Name</Text>
                  <Text style={tw`text-sm font-black mt-0.5 ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>{displayName}</Text>
                </View>

                <View style={tw`p-3 rounded-2xl border ${isDark ? 'bg-slate-800/70 border-slate-700' : 'bg-slate-50 border-slate-200'}`}>
                  <View style={tw`flex-row items-center gap-1`}>
                    <Phone size={11} color="#64748b" />
                    <Text style={tw`text-[10px] font-bold uppercase ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Mobile</Text>
                  </View>
                  <Text style={tw`text-xs font-bold mt-1 ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>{displayPhone}</Text>
                </View>

                <View style={tw`p-3 rounded-2xl border ${isDark ? 'bg-slate-800/70 border-slate-700' : 'bg-slate-50 border-slate-200'}`}>
                  <View style={tw`flex-row items-center gap-1`}>
                    <MapPin size={11} color="#64748b" />
                    <Text style={tw`text-[10px] font-bold uppercase ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Area & Address</Text>
                  </View>
                  {displayArea !== '—' && (
                    <Text style={tw`text-xs font-extrabold mt-1 ${isDark ? 'text-indigo-300' : 'text-indigo-700'}`}>{displayArea}</Text>
                  )}
                  <Text style={tw`text-xs font-semibold mt-0.5 ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>{displayAddress}</Text>
                </View>
              </View>
            </ScrollView>
          )}
        </Pressable>
      </Pressable>
    </Modal>
  );
});

const LineViewRowCard = React.memo(function LineViewRowCard({ item, index, isDark, onCustomerPress, onHistoryPress }) {
  return (
    <View style={tw`rounded-2xl border p-3.5 mb-2.5 ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'} shadow-sm`}>
      <View style={tw`flex-row items-start justify-between gap-2 pb-2 border-b ${isDark ? 'border-slate-700/70' : 'border-slate-100'}`}>
        <View style={tw`flex-1 min-w-0`}>
          <View style={tw`flex-row items-center gap-2 flex-wrap`}>
            <Text style={tw`text-[11px] font-extrabold ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              {index + 1}.
            </Text>
            <Text style={tw`text-sm font-black ${isDark ? 'text-slate-50' : 'text-slate-900'}`}>
              #{item.accountNo}
            </Text>
            {!!item.customerCode && (
              <TouchableOpacity
                onPress={() => onCustomerPress(item)}
                hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                style={tw`px-2 py-0.5 rounded-md ${isDark ? 'bg-blue-950/70 border border-blue-800/60' : 'bg-blue-50 border border-blue-200'}`}
              >
                <Text style={tw`text-[11px] font-extrabold ${isDark ? 'text-blue-300' : 'text-blue-700'}`}>
                  {item.customerCode}
                </Text>
              </TouchableOpacity>
            )}
          </View>
          <Text style={tw`text-xs font-bold mt-1 ${isDark ? 'text-slate-200' : 'text-slate-700'}`} numberOfLines={1}>
            {item.customerName || '—'}
          </Text>
        </View>

        <TouchableOpacity
          onPress={() => onHistoryPress(item)}
          style={tw`flex-row items-center gap-1 px-2.5 py-1.5 rounded-xl ${isDark ? 'bg-slate-900 border border-slate-700' : 'bg-indigo-50 border border-indigo-200'}`}
        >
          <ReceiptText size={12} color={isDark ? '#818cf8' : '#4f46e5'} />
          <Text style={tw`text-[10px] font-extrabold ${isDark ? 'text-indigo-300' : 'text-indigo-700'}`}>History</Text>
        </TouchableOpacity>
      </View>

      <View style={tw`gap-2 pt-2.5`}>
        <View style={tw`flex-row`}>
          <View style={tw`w-1/2 pr-2`}>
            <Text style={tw`text-[10px] font-bold uppercase ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Ac Open</Text>
            <Text style={tw`text-xs font-bold mt-0.5 ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>
              {item.openDate ? formatDateFull(item.openDate) : '—'}
            </Text>
          </View>
          <View style={tw`w-1/2 pl-2`}>
            <Text style={tw`text-[10px] font-bold uppercase ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>P Days / Days</Text>
            <Text style={tw`text-xs font-bold mt-0.5 ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>
              {item.paidDues ?? 0} / {item.days ?? 0}
            </Text>
          </View>
        </View>

        <View style={tw`flex-row`}>
          <View style={tw`w-1/2 pr-2`}>
            <Text style={tw`text-[10px] font-bold uppercase ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>L Amount</Text>
            <Text style={tw`text-xs font-black mt-0.5 ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>
              {formatCurrency(item.loanAmount)}
            </Text>
          </View>
          <View style={tw`w-1/2 pl-2`}>
            <Text style={tw`text-[10px] font-bold uppercase ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>I Amount</Text>
            <Text style={tw`text-xs font-bold mt-0.5 ${isDark ? 'text-amber-300' : 'text-amber-700'}`}>
              {formatCurrency(item.interestAmount)}
            </Text>
          </View>
        </View>

        <View style={tw`flex-row`}>
          <View style={tw`w-1/2 pr-2`}>
            <Text style={tw`text-[10px] font-bold uppercase ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Amt Paid</Text>
            <Text style={tw`text-xs font-black mt-0.5 ${isDark ? 'text-emerald-300' : 'text-emerald-700'}`}>
              {formatCurrency(item.amtPaid)}
            </Text>
          </View>
          <View style={tw`w-1/2 pl-2`}>
            <Text style={tw`text-[10px] font-bold uppercase ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Amt Bal</Text>
            <Text style={tw`text-xs font-black mt-0.5 ${isDark ? 'text-rose-300' : 'text-rose-600'}`}>
              {formatCurrency(item.amtBal)}
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
});

export default function LineViewScreen() {
  const theme = useAppStore((s) => s.theme);
  const isDark = theme === 'dark';

  const [lines, setLines] = useState([]);
  const [lineNo, setLineNo] = useState('');
  const [repType, setRepType] = useState('ALL LIST');
  const [fromRange, setFromRange] = useState('');
  const [toRange, setToRange] = useState('');

  const [reportData, setReportData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);

  const [linePickerOpen, setLinePickerOpen] = useState(false);
  const [repPickerOpen, setRepPickerOpen] = useState(false);

  const [selectedCustomerRow, setSelectedCustomerRow] = useState(null);
  const [historyCustomer, setHistoryCustomer] = useState(null);

  useEffect(() => {
    fetchLinesRequest()
      .then((res) => {
        const list = Array.isArray(res) ? res : res?.data || [];
        setLines(list);
        if (list.length > 0) {
          setLineNo(String(list[0].lineNumber));
        }
      })
      .catch(() => setLines([]));
  }, []);

  const lineOptions = useMemo(
    () => lines.map((l) => ({ value: String(l.lineNumber), label: `Line #${l.lineNumber} — ${l.lineName || ''}` })),
    [lines]
  );

  const needsRange = repType === 'DUE MISSED LIST' || repType === 'CUSTOM LIST';

  const handleSearch = useCallback(async () => {
    if (!lineNo) {
      Alert.alert('Validation', 'Please select a line first.');
      return;
    }
    if (needsRange) {
      if (!fromRange.trim() || !toRange.trim()) {
        Alert.alert('Validation', 'Please enter both From and To range values.');
        return;
      }
      if (parseInt(fromRange, 10) > parseInt(toRange, 10)) {
        Alert.alert('Validation', 'From value must be less than or equal to To value.');
        return;
      }
    }

    setLoading(true);
    setHasSearched(true);
    try {
      const res = await fetchLineViewReportRequest({
        lineNumber: parseInt(lineNo, 10),
        repType,
        fromRange: needsRange ? parseInt(fromRange, 10) : undefined,
        toRange: needsRange ? parseInt(toRange, 10) : undefined,
      });
      const list = Array.isArray(res) ? res : res?.data || [];
      setReportData(list);
    } catch (err) {
      Alert.alert('Error', formatApiErrorMessage(err));
      setReportData([]);
    } finally {
      setLoading(false);
    }
  }, [lineNo, repType, needsRange, fromRange, toRange]);

  const totals = useMemo(() => {
    let totalLoan = 0;
    let totalInt = 0;
    let totalPaid = 0;
    let totalBal = 0;
    for (const row of reportData) {
      totalLoan += Number(row.loanAmount || 0);
      totalInt += Number(row.interestAmount || 0);
      totalPaid += Number(row.amtPaid || 0);
      totalBal += Number(row.amtBal || 0);
    }
    return { totalLoan, totalInt, totalPaid, totalBal };
  }, [reportData]);

  const handleOpenCustomer = useCallback((row) => {
    setSelectedCustomerRow(row);
  }, []);

  const handleOpenHistory = useCallback((row) => {
    setHistoryCustomer({
      id: row.id,
      accountNo: row.accountNo,
      name: row.customerName || 'Customer',
      paidAmount: row.amtPaid,
    });
  }, []);

  const selectedLineLabel = useMemo(() => {
    const found = lineOptions.find((o) => String(o.value) === String(lineNo));
    return found ? found.label : 'Select Line';
  }, [lineOptions, lineNo]);

  const keyExtractor = useCallback((item, idx) => String(item.id || item.accountNo || idx), []);
  const renderItem = useCallback(
    ({ item, index }) => (
      <LineViewRowCard
        item={item}
        index={index}
        isDark={isDark}
        onCustomerPress={handleOpenCustomer}
        onHistoryPress={handleOpenHistory}
      />
    ),
    [isDark, handleOpenCustomer, handleOpenHistory]
  );

  const listHeader = useMemo(() => (
    <View style={tw`mb-2`}>
      {/* Filter Card */}
      <View style={tw`rounded-2xl border p-4 mb-3 ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'} shadow-sm`}>
        <View style={tw`flex-row items-center gap-2 mb-3`}>
          <CreditCard size={16} color="#10b981" />
          <Text style={tw`text-sm font-black ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>
            Line View Report
          </Text>
        </View>

        {/* Side-by-side Line No & Report Type */}
        <View style={tw`flex-row gap-2.5 mb-2.5`}>
          <View style={tw`flex-1 min-w-0`}>
            <Text style={tw`text-[10px] font-bold uppercase mb-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Line No</Text>
            <TouchableOpacity
              onPress={() => setLinePickerOpen(true)}
              style={tw`flex-row items-center justify-between px-3 py-2.5 rounded-xl border ${isDark ? 'bg-slate-900 border-slate-700' : 'bg-slate-50 border-slate-200'}`}
            >
              <Text style={tw`text-xs font-bold flex-1 mr-1 ${isDark ? 'text-slate-100' : 'text-slate-800'}`} numberOfLines={1}>
                {selectedLineLabel}
              </Text>
              <ChevronDown size={14} color="#64748b" />
            </TouchableOpacity>
          </View>

          <View style={tw`flex-1 min-w-0`}>
            <Text style={tw`text-[10px] font-bold uppercase mb-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Report Type</Text>
            <TouchableOpacity
              onPress={() => setRepPickerOpen(true)}
              style={tw`flex-row items-center justify-between px-3 py-2.5 rounded-xl border ${isDark ? 'bg-slate-900 border-slate-700' : 'bg-slate-50 border-slate-200'}`}
            >
              <Text style={tw`text-xs font-bold flex-1 mr-1 ${isDark ? 'text-slate-100' : 'text-slate-800'}`} numberOfLines={1}>
                {repType}
              </Text>
              <ChevronDown size={14} color="#64748b" />
            </TouchableOpacity>
          </View>
        </View>

        {needsRange && (
          <View style={tw`flex-row gap-2.5 mb-2.5`}>
            <View style={tw`flex-1`}>
              <Text style={tw`text-[10px] font-bold uppercase mb-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>From</Text>
              <TextInput
                value={fromRange}
                onChangeText={(val) => {
                  setFromRange((val || '').replace(/[^0-9]/g, ''));
                  setReportData([]);
                  setHasSearched(false);
                }}
                placeholder="0"
                placeholderTextColor="#94a3b8"
                keyboardType="number-pad"
                style={tw`px-3 py-2 rounded-xl border text-xs font-bold ${isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-800'}`}
              />
            </View>
            <View style={tw`flex-1`}>
              <Text style={tw`text-[10px] font-bold uppercase mb-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>To</Text>
              <TextInput
                value={toRange}
                onChangeText={(val) => {
                  setToRange((val || '').replace(/[^0-9]/g, ''));
                  setReportData([]);
                  setHasSearched(false);
                }}
                placeholder="0"
                placeholderTextColor="#94a3b8"
                keyboardType="number-pad"
                style={tw`px-3 py-2 rounded-xl border text-xs font-bold ${isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-800'}`}
              />
            </View>
          </View>
        )}

        <View style={tw`flex-row gap-2.5 pt-2.5 mt-1 border-t ${isDark ? 'border-slate-700/80' : 'border-slate-100'}`}>
          <View style={tw`flex-1 min-w-0`}>
            <View style={tw`w-full flex-row items-center justify-between px-3 py-2.5 rounded-xl border ${isDark ? 'bg-slate-900 border-slate-700' : 'bg-slate-50 border-slate-200'}`}>
              <Text style={tw`text-xs font-bold flex-1 mr-1 ${isDark ? 'text-slate-300' : 'text-slate-600'}`} numberOfLines={1}>
                Total Accounts
              </Text>
              <Text style={tw`text-xs font-black ${isDark ? 'text-indigo-300' : 'text-indigo-700'}`}>
                {hasSearched ? reportData.length : 0}
              </Text>
            </View>
          </View>

          <View style={tw`flex-1 min-w-0`}>
            <TouchableOpacity
              onPress={handleSearch}
              disabled={loading}
              style={tw`w-full py-2.5 px-3 rounded-xl border border-indigo-600 bg-indigo-600 flex-row items-center justify-center gap-1.5 ${loading ? 'opacity-60' : ''}`}
            >
              {loading ? <ActivityIndicator size="small" color="#ffffff" /> : <Search size={14} color="#ffffff" />}
              <Text style={tw`text-xs font-black text-white uppercase`}>VIEW</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* Summary Totals */}
      {hasSearched && reportData.length > 0 && (
        <View style={tw`gap-2 mb-2`}>
          <View style={tw`flex-row gap-2`}>
            <View style={tw`flex-1 rounded-xl border p-2.5 ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'}`}>
              <Text style={tw`text-[9px] font-bold uppercase text-slate-400`}>Total Loan</Text>
              <Text style={tw`text-xs font-black mt-0.5 ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>{formatCurrency(totals.totalLoan)}</Text>
            </View>
            <View style={tw`flex-1 rounded-xl border p-2.5 ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'}`}>
              <Text style={tw`text-[9px] font-bold uppercase text-amber-500`}>Total Interest</Text>
              <Text style={tw`text-xs font-black mt-0.5 ${isDark ? 'text-amber-300' : 'text-amber-700'}`}>{formatCurrency(totals.totalInt)}</Text>
            </View>
          </View>
          <View style={tw`flex-row gap-2`}>
            <View style={tw`flex-1 rounded-xl border p-2.5 ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'}`}>
              <Text style={tw`text-[9px] font-bold uppercase text-emerald-500`}>Total Paid</Text>
              <Text style={tw`text-xs font-black mt-0.5 ${isDark ? 'text-emerald-300' : 'text-emerald-700'}`}>{formatCurrency(totals.totalPaid)}</Text>
            </View>
            <View style={tw`flex-1 rounded-xl border p-2.5 ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'}`}>
              <Text style={tw`text-[9px] font-bold uppercase text-rose-500`}>Total Balance</Text>
              <Text style={tw`text-xs font-black mt-0.5 ${isDark ? 'text-rose-300' : 'text-rose-600'}`}>{formatCurrency(totals.totalBal)}</Text>
            </View>
          </View>
        </View>
      )}
    </View>
  ), [isDark, selectedLineLabel, repType, needsRange, fromRange, toRange, loading, handleSearch, hasSearched, reportData.length, totals]);

  return (
    <View style={tw`flex-1 ${isDark ? 'bg-slate-900' : 'bg-slate-50'}`}>
      <FlatList
        data={reportData}
        keyExtractor={keyExtractor}
        renderItem={renderItem}
        ListHeaderComponent={listHeader}
        contentContainerStyle={tw`p-4 pb-8`}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        initialNumToRender={12}
        maxToRenderPerBatch={15}
        ListEmptyComponent={
          hasSearched && !loading ? (
            <View style={tw`py-12 items-center rounded-2xl border ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'}`}>
              <Text style={tw`text-xs font-semibold ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                No records found for the selected criteria.
              </Text>
            </View>
          ) : null
        }
      />

      <SelectPickerModal
        visible={linePickerOpen}
        title="Select Line"
        options={lineOptions}
        selectedValue={lineNo}
        onSelect={(val) => {
          setLineNo(val);
          setReportData([]);
          setHasSearched(false);
          setLinePickerOpen(false);
        }}
        onClose={() => setLinePickerOpen(false)}
        isDark={isDark}
      />

      <SelectPickerModal
        visible={repPickerOpen}
        title="Select Report Type"
        options={REP_TYPE_OPTIONS}
        selectedValue={repType}
        onSelect={(val) => {
          setRepType(val);
          setReportData([]);
          setHasSearched(false);
          setRepPickerOpen(false);
        }}
        onClose={() => setRepPickerOpen(false)}
        isDark={isDark}
      />

      <CustomerInfoModal
        visible={selectedCustomerRow !== null}
        row={selectedCustomerRow}
        onClose={() => setSelectedCustomerRow(null)}
        isDark={isDark}
      />

      <PaymentHistoryModal
        visible={historyCustomer !== null}
        customer={historyCustomer}
        onClose={() => setHistoryCustomer(null)}
        theme={theme}
      />
    </View>
  );
}
