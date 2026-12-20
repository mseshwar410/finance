import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Modal, Pressable, Text, TouchableOpacity, View } from 'react-native';
import { ArrowUpDown, Calendar, Check, ChevronDown, FileSearch, ReceiptText, Search, X } from 'lucide-react-native';
import tw from 'twrnc';
import { fetchAccountsReportRequest, fetchCollectionsByDate, fetchLinesRequest, formatApiErrorMessage } from '../../../services/api/apiClient';
import DatePickerModal from '../../../shared/components/DatePickerModal';
import PaymentHistoryModal from '../../../shared/components/PaymentHistoryModal';
import { formatCurrency, formatDateFull, getLocalDateString } from '../../../shared/utils/dateUtils';
import useAppStore from '../../../store/useAppStore';

const SEARCH_TYPE_OPTIONS = [
  { value: 'PAID', label: 'Paid List' },
  { value: 'UNPAID', label: 'Unpaid List' },
];

const SORT_OPTIONS = [
  { key: 'accountNo', label: 'A/C No' },
  { key: 'lineNumber', label: 'Line' },
  { key: 'customerName', label: 'Name' },
  { key: 'collectionAmt', label: 'Amount' },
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

const EnquiryRowCard = React.memo(function EnquiryRowCard({ item, index, isDark, onHistoryPress }) {
  const isPaid = Number(item.collectionAmt || 0) > 0;
  const isActive = String(item.status || 'ACTIVE').toUpperCase() === 'ACTIVE';

  return (
    <View style={tw`rounded-2xl border p-3.5 mb-2.5 ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'} shadow-sm`}>
      <View style={tw`flex-row items-center justify-between gap-2`}>
        <View style={tw`flex-1 min-w-0`}>
          <View style={tw`flex-row items-center gap-2 flex-wrap`}>
            <Text style={tw`text-[11px] font-bold ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              {index + 1}.
            </Text>
            <Text style={tw`text-sm font-black ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>
              #{item.accountNo}
            </Text>
            <View style={tw`px-2 py-0.5 rounded-md ${isDark ? 'bg-slate-900 border border-slate-700' : 'bg-slate-100'}`}>
              <Text style={tw`text-[10px] font-bold ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                Line {item.lineNumber}
              </Text>
            </View>
            <View style={tw`px-2 py-0.5 rounded-full ${isActive ? 'bg-emerald-500/15' : 'bg-rose-500/15'}`}>
              <Text style={tw`text-[9px] font-black uppercase ${isActive ? 'text-emerald-600' : 'text-rose-600'}`}>
                {item.status || 'ACTIVE'}
              </Text>
            </View>
          </View>
          <Text style={tw`text-xs font-bold mt-1 ${isDark ? 'text-slate-200' : 'text-slate-700'}`} numberOfLines={1}>
            {item.customerName || '—'}
          </Text>
        </View>

        <View style={tw`items-end gap-1.5`}>
          <Text style={tw`text-sm font-black ${isPaid ? 'text-emerald-600' : 'text-rose-600'}`}>
            {formatCurrency(item.collectionAmt)}
          </Text>
          {!!item.id && (
            <TouchableOpacity
              onPress={() => onHistoryPress(item)}
              style={tw`flex-row items-center gap-1 px-2 py-1 rounded-lg ${isDark ? 'bg-slate-900 border border-slate-700' : 'bg-indigo-50 border border-indigo-200'}`}
            >
              <ReceiptText size={11} color={isDark ? '#818cf8' : '#4f46e5'} />
              <Text style={tw`text-[10px] font-extrabold ${isDark ? 'text-indigo-300' : 'text-indigo-700'}`}>History</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </View>
  );
});

export default function CollectionEnquiryScreen() {
  const theme = useAppStore((s) => s.theme);
  const isDark = theme === 'dark';
  const todayStr = getLocalDateString();

  const [lines, setLines] = useState([]);
  const [searchType, setSearchType] = useState('PAID');
  const [lineNo, setLineNo] = useState('all');
  const [date, setDate] = useState(todayStr);

  const [results, setResults] = useState([]);
  const [hasSearched, setHasSearched] = useState(false);
  const [loading, setLoading] = useState(false);
  const [sortConfig, setSortConfig] = useState({ key: 'accountNo', direction: 'asc' });

  const [typePickerOpen, setTypePickerOpen] = useState(false);
  const [linePickerOpen, setLinePickerOpen] = useState(false);
  const [datePickerOpen, setDatePickerOpen] = useState(false);
  const [historyCustomer, setHistoryCustomer] = useState(null);

  useEffect(() => {
    fetchLinesRequest()
      .then((res) => {
        const list = Array.isArray(res) ? res : res?.data || [];
        setLines(list);
      })
      .catch(() => setLines([]));
  }, []);

  const lineOptions = useMemo(
    () => [
      { value: 'all', label: 'All Lines' },
      ...lines.map((l) => ({ value: String(l.lineNumber), label: `Line #${l.lineNumber} — ${l.lineName || ''}` })),
    ],
    [lines]
  );

  const handleSortToggle = useCallback((key) => {
    setSortConfig((prev) => ({
      key,
      direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc',
    }));
  }, []);

  const handleSearch = useCallback(async () => {
    if (!lineNo) {
      Alert.alert('Validation', 'Please select a line number.');
      return;
    }

    setLoading(true);
    try {
      const [accountsRaw, collectionsRaw] = await Promise.all([
        fetchAccountsReportRequest(
          lineNo === 'all' ? { status: 'ACTIVE' } : { lineNumber: parseInt(lineNo, 10), status: 'ACTIVE' },
          { skipCache: true }
        ),
        fetchCollectionsByDate(date, lineNo === 'all' ? undefined : lineNo, { skipCache: true }),
      ]);

      const accounts = Array.isArray(accountsRaw) ? accountsRaw : accountsRaw?.data || [];
      const collections = Array.isArray(collectionsRaw) ? collectionsRaw : collectionsRaw?.data || [];

      if (searchType === 'PAID') {
        const paidCollections = collections.filter(
          (c) => (lineNo === 'all' || String(c.lineNumber) === String(lineNo)) && Number(c.collectedAmount || 0) > 0
        );
        setResults(
          paidCollections.map((c) => ({
            id: c.loanAccountId || c.loanAccount?.id || null,
            accountNo: c.accountNo,
            customerName: c.customerName || c.loanAccount?.customer?.name || 'Customer',
            lineNumber: c.lineNumber,
            collectionAmt: Number(c.collectedAmount || 0),
            status: c.status || c.loanAccount?.status || 'ACTIVE',
          }))
        );
      } else {
        const activeAccounts = accounts.filter((a) => String(a.status || '').toUpperCase() === 'ACTIVE');
        const unpaidAccounts = activeAccounts.filter((acc) => {
          const hasPaid = collections.some(
            (c) =>
              String(c.accountNo) === String(acc.accountNo) &&
              (lineNo !== 'all' || String(c.lineNumber) === String(acc.lineNumber)) &&
              Number(c.collectedAmount || 0) > 0
          );
          return !hasPaid;
        });

        setResults(
          unpaidAccounts.map((acc) => ({
            id: acc.id,
            accountNo: acc.accountNo,
            customerName: acc.customer?.name || acc.customerName || 'N/A',
            lineNumber: acc.lineNumber,
            collectionAmt: 0,
            status: acc.status,
          }))
        );
      }
      setHasSearched(true);
    } catch (err) {
      Alert.alert('Search Failed', formatApiErrorMessage(err));
      setResults([]);
    } finally {
      setLoading(false);
    }
  }, [lineNo, date, searchType]);

  const sortedResults = useMemo(() => {
    const copy = [...results];
    copy.sort((a, b) => {
      let aVal = a[sortConfig.key];
      let bVal = b[sortConfig.key];
      if (sortConfig.key === 'collectionAmt' || sortConfig.key === 'lineNumber' || sortConfig.key === 'accountNo') {
        aVal = Number(aVal) || 0;
        bVal = Number(bVal) || 0;
      } else {
        aVal = String(aVal || '').toLowerCase();
        bVal = String(bVal || '').toLowerCase();
      }
      if (aVal === bVal) return 0;
      return sortConfig.direction === 'asc' ? (aVal > bVal ? 1 : -1) : (aVal < bVal ? 1 : -1);
    });
    return copy;
  }, [results, sortConfig]);

  const totalCollected = useMemo(
    () => results.reduce((sum, r) => sum + Number(r.collectionAmt || 0), 0),
    [results]
  );

  const selectedTypeLabel = searchType === 'PAID' ? 'Paid List' : 'Unpaid List';
  const selectedLineLabel = useMemo(() => {
    const found = lineOptions.find((o) => String(o.value) === String(lineNo));
    return found ? found.label : 'All Lines';
  }, [lineOptions, lineNo]);

  const handleOpenHistory = useCallback((item) => {
    setHistoryCustomer({
      id: item.id,
      accountNo: item.accountNo,
      name: item.customerName || 'Customer',
      paidAmount: item.collectionAmt,
    });
  }, []);

  const keyExtractor = useCallback((item, idx) => `${item.lineNumber}-${item.accountNo}-${idx}`, []);
  const renderItem = useCallback(
    ({ item, index }) => <EnquiryRowCard item={item} index={index} isDark={isDark} onHistoryPress={handleOpenHistory} />,
    [isDark, handleOpenHistory]
  );

  const listHeader = useMemo(() => (
    <View style={tw`mb-2`}>
      {/* Filter Card */}
      <View style={tw`rounded-2xl border p-4 mb-3 ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'} shadow-sm`}>
        <View style={tw`flex-row items-center gap-2 mb-3`}>
          <FileSearch size={16} color="#4f46e5" />
          <Text style={tw`text-sm font-black ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>
            Collection Enquiry
          </Text>
        </View>

        <View style={tw`flex-row gap-2.5 mb-2.5`}>
          <View style={tw`flex-1 min-w-0`}>
            <Text style={tw`text-[10px] font-bold uppercase mb-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Search Type</Text>
            <TouchableOpacity
              onPress={() => setTypePickerOpen(true)}
              style={tw`flex-row items-center justify-between px-3 py-2.5 rounded-xl border ${isDark ? 'bg-slate-900 border-slate-700' : 'bg-slate-50 border-slate-200'}`}
            >
              <Text style={tw`text-xs font-bold flex-1 mr-1 ${isDark ? 'text-slate-100' : 'text-slate-800'}`} numberOfLines={1}>
                {selectedTypeLabel}
              </Text>
              <ChevronDown size={14} color="#64748b" />
            </TouchableOpacity>
          </View>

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
        </View>

        <View style={tw`flex-row gap-2.5 items-end`}>
          <View style={tw`flex-1 min-w-0`}>
            <Text style={tw`text-[10px] font-bold uppercase mb-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Select Date</Text>
            <TouchableOpacity
              onPress={() => setDatePickerOpen(true)}
              style={tw`flex-row items-center justify-between px-3 py-2.5 rounded-xl border ${isDark ? 'bg-slate-900 border-slate-700' : 'bg-slate-50 border-slate-200'}`}
            >
              <Text style={tw`text-xs font-bold ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>
                {formatDateFull(date)}
              </Text>
              <Calendar size={14} color="#6366f1" />
            </TouchableOpacity>
          </View>

          <View style={tw`flex-1 min-w-0`}>
            <TouchableOpacity
              onPress={handleSearch}
              disabled={loading}
              style={tw`w-full py-2.5 px-3 rounded-xl border border-indigo-600 bg-indigo-600 flex-row items-center justify-center gap-1.5 ${loading ? 'opacity-60' : ''}`}
            >
              {loading ? <ActivityIndicator size="small" color="#ffffff" /> : <Search size={14} color="#ffffff" />}
              <Text style={tw`text-xs font-black text-white uppercase`}>Search</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* Summary & Sort Bar */}
      {hasSearched && (
        <View style={tw`gap-2.5 mb-2`}>
          <View style={tw`flex-row gap-2.5`}>
            <View style={tw`flex-1 rounded-xl border p-3 ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'}`}>
              <Text style={tw`text-[10px] font-bold uppercase text-slate-400`}>Total Accounts</Text>
              <Text style={tw`text-sm font-black mt-0.5 ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>{results.length}</Text>
            </View>
            <View style={tw`flex-1 rounded-xl border p-3 ${isDark ? 'bg-emerald-950/40 border-emerald-800/60' : 'bg-emerald-50 border-emerald-200'}`}>
              <Text style={tw`text-[10px] font-bold uppercase text-emerald-600`}>Total Collected</Text>
              <Text style={tw`text-sm font-black mt-0.5 ${isDark ? 'text-emerald-300' : 'text-emerald-700'}`}>{formatCurrency(totalCollected)}</Text>
            </View>
          </View>

          {results.length > 0 && (
            <View style={tw`flex-row items-center gap-1.5 flex-wrap`}>
              <ArrowUpDown size={13} color="#64748b" />
              {SORT_OPTIONS.map((s) => {
                const active = sortConfig.key === s.key;
                return (
                  <TouchableOpacity
                    key={s.key}
                    onPress={() => handleSortToggle(s.key)}
                    style={tw`px-2.5 py-1 rounded-lg border ${active ? 'bg-indigo-600 border-indigo-600' : (isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200')}`}
                  >
                    <Text style={tw`text-[10px] font-extrabold ${active ? 'text-white' : (isDark ? 'text-slate-300' : 'text-slate-700')}`}>
                      {s.label}{active ? (sortConfig.direction === 'asc' ? ' ▲' : ' ▼') : ''}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          )}
        </View>
      )}
    </View>
  ), [isDark, selectedTypeLabel, selectedLineLabel, date, loading, handleSearch, hasSearched, results.length, totalCollected, sortConfig, handleSortToggle]);

  return (
    <View style={tw`flex-1 ${isDark ? 'bg-slate-900' : 'bg-slate-50'}`}>
      <FlatList
        data={sortedResults}
        keyExtractor={keyExtractor}
        renderItem={renderItem}
        ListHeaderComponent={listHeader}
        contentContainerStyle={tw`p-4 pb-8`}
        showsVerticalScrollIndicator={false}
        initialNumToRender={14}
        maxToRenderPerBatch={18}
        ListEmptyComponent={
          hasSearched && !loading ? (
            <View style={tw`py-12 items-center rounded-2xl border ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'}`}>
              <Text style={tw`text-xs font-semibold ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                No {searchType === 'PAID' ? 'paid' : 'unpaid'} records found for this date.
              </Text>
            </View>
          ) : null
        }
      />

      <PickerModal
        visible={typePickerOpen}
        title="Search Type"
        options={SEARCH_TYPE_OPTIONS}
        selectedValue={searchType}
        onSelect={(val) => {
          setSearchType(val);
          setTypePickerOpen(false);
        }}
        onClose={() => setTypePickerOpen(false)}
        isDark={isDark}
      />

      <PickerModal
        visible={linePickerOpen}
        title="Select Line"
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

      <PaymentHistoryModal
        visible={historyCustomer !== null}
        customer={historyCustomer}
        onClose={() => setHistoryCustomer(null)}
        theme={theme}
      />
    </View>
  );
}
