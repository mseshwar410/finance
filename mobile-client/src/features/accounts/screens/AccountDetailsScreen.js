import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Modal, Pressable, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Activity, Calendar, Check, ChevronDown, ClipboardList, CreditCard, Hash, Phone, ReceiptText, Search, User, X } from 'lucide-react-native';
import tw from 'twrnc';
import { fetchLinesRequest, formatApiErrorMessage, searchAccountDetailsRequest } from '../../../services/api/apiClient';
import PaymentHistoryModal from '../../../shared/components/PaymentHistoryModal';
import { formatCurrency, formatDateFull } from '../../../shared/utils/dateUtils';
import useAppStore from '../../../store/useAppStore';

const SEARCH_TYPES = [
  { value: 'accountNo', label: 'Account No' },
  { value: 'customerId', label: 'Customer ID' },
  { value: 'mobileNumber', label: 'Mobile Number' },
];

const calcDaysBetween = (openDate, closeDate) => {
  if (!openDate) return 0;
  const start = new Date(openDate);
  const end = closeDate ? new Date(closeDate) : new Date();
  if (isNaN(start.getTime()) || isNaN(end.getTime())) return 0;
  const diffDays = Math.floor((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
  return Math.max(0, diffDays);
};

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

const AccountDetailCard = React.memo(function AccountDetailCard({ item, index, isDark, onHistoryPress }) {
  const totalLoan = Number(item.loanAmount ?? 0) + Number(item.interestAmount ?? 0);
  const diffAmount = Number(item.paidAmount ?? 0) - totalLoan;
  const totalDays = calcDaysBetween(item.openDate, item.closeDate);
  const statusUpper = String(item.status || 'ACTIVE').toUpperCase();
  const isClosed = statusUpper === 'CLOSED';
  const isDefaulted = statusUpper === 'DEFAULTED';

  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={() => onHistoryPress(item)}
      style={tw`rounded-2xl border p-3.5 mb-2.5 ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'} shadow-sm`}
    >
      {/* Card Header */}
      <View style={tw`flex-row items-start justify-between gap-2 pb-2 border-b ${isDark ? 'border-slate-700/70' : 'border-slate-100'}`}>
        <View style={tw`flex-1 min-w-0`}>
          <View style={tw`flex-row items-center gap-2 flex-wrap`}>
            <Text style={tw`text-[11px] font-bold ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              {index + 1}.
            </Text>
            <View style={tw`flex-row items-center gap-1`}>
              <CreditCard size={13} color="#2563eb" />
              <Text style={tw`text-sm font-black ${isDark ? 'text-blue-400' : 'text-blue-700'}`}>
                #{item.accountNo}
              </Text>
            </View>
            {!!item.customerCode && (
              <Text style={tw`text-[11px] font-bold ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                {item.customerCode}
              </Text>
            )}
            <Text style={tw`text-[11px] font-semibold ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              Line {item.lineNumber}
            </Text>
          </View>
          <Text style={tw`text-xs font-bold mt-1 ${isDark ? 'text-slate-100' : 'text-slate-800'}`} numberOfLines={1}>
            {item.customerName || '—'}
          </Text>
        </View>

        <View style={tw`items-end gap-1`}>
          <View
            style={tw`flex-row items-center gap-1 px-2 py-0.5 rounded-full border ${isClosed
              ? (isDark ? 'bg-slate-900 border-slate-700' : 'bg-slate-100 border-slate-200')
              : isDefaulted
                ? (isDark ? 'bg-rose-950/60 border-rose-800' : 'bg-rose-50 border-rose-200')
                : (isDark ? 'bg-emerald-950/60 border-emerald-800' : 'bg-emerald-50 border-emerald-200')
              }`}
          >
            <Activity size={10} color={isClosed ? '#64748b' : isDefaulted ? '#e11d48' : '#059669'} />
            <Text
              style={tw`text-[9px] font-black uppercase ${isClosed
                ? (isDark ? 'text-slate-300' : 'text-slate-600')
                : isDefaulted
                  ? 'text-rose-600'
                  : 'text-emerald-600'
                }`}
            >
              {statusUpper}
            </Text>
          </View>
          <View style={tw`flex-row items-center gap-1`}>
            <ReceiptText size={11} color="#6366f1" />
            <Text style={tw`text-[10px] font-bold text-indigo-500`}>Tap for history</Text>
          </View>
        </View>
      </View>

      {/* Symmetrical 2-Column Data Grid */}
      <View style={tw`gap-2 pt-2.5`}>
        <View style={tw`flex-row`}>
          <View style={tw`w-1/2 pr-2`}>
            <Text style={tw`text-[10px] font-bold uppercase ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Open Date</Text>
            <Text style={tw`text-xs font-bold mt-0.5 ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>
              {item.openDate ? formatDateFull(item.openDate) : '—'}
            </Text>
          </View>
          <View style={tw`w-1/2 pl-2`}>
            <Text style={tw`text-[10px] font-bold uppercase ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Close Date</Text>
            <Text style={tw`text-xs font-bold mt-0.5 ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>
              {item.closeDate ? formatDateFull(item.closeDate) : '—'}
            </Text>
          </View>
        </View>

        <View style={tw`flex-row`}>
          <View style={tw`w-1/2 pr-2`}>
            <Text style={tw`text-[10px] font-bold uppercase ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Loan Amt</Text>
            <Text style={tw`text-xs font-black mt-0.5 ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>
              {formatCurrency(item.loanAmount || 0)}
            </Text>
          </View>
          <View style={tw`w-1/2 pl-2`}>
            <Text style={tw`text-[10px] font-bold uppercase ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Interest</Text>
            <Text style={tw`text-xs font-bold mt-0.5 ${isDark ? 'text-amber-300' : 'text-amber-700'}`}>
              {formatCurrency(item.interestAmount || 0)}
            </Text>
          </View>
        </View>

        <View style={tw`flex-row`}>
          <View style={tw`w-1/2 pr-2`}>
            <Text style={tw`text-[10px] font-bold uppercase ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Diff Amt</Text>
            <Text style={tw`text-xs font-black mt-0.5 ${diffAmount >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
              {formatCurrency(diffAmount)}
            </Text>
          </View>
          <View style={tw`w-1/2 pl-2`}>
            <Text style={tw`text-[10px] font-bold uppercase ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Paid Dues / Days</Text>
            <Text style={tw`text-xs font-bold mt-0.5 ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>
              {item.paidDues ?? 0} / {totalDays} days
            </Text>
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
});

export default function AccountDetailsScreen() {
  const theme = useAppStore((s) => s.theme);
  const user = useAppStore((s) => s.user);
  const isDark = theme === 'dark';
  const orgCode = user?.uniqueCode || 'RVE';

  const [lines, setLines] = useState([]);
  const [searchType, setSearchType] = useState('accountNo');
  const [lineNumber, setLineNumber] = useState('');
  const [query, setQuery] = useState('');
  const [queryError, setQueryError] = useState('');

  const [results, setResults] = useState([]);
  const [searched, setSearched] = useState(false);
  const [loading, setLoading] = useState(false);

  const [typePickerOpen, setTypePickerOpen] = useState(false);
  const [linePickerOpen, setLinePickerOpen] = useState(false);
  const [selectedHistoryCustomer, setSelectedHistoryCustomer] = useState(null);

  useEffect(() => {
    fetchLinesRequest()
      .then((res) => {
        const list = Array.isArray(res) ? res : res?.data || [];
        setLines(list);
      })
      .catch(() => setLines([]));
  }, []);

  const lineOptions = useMemo(
    () => lines.map((l) => ({ value: String(l.lineNumber), label: `Line #${l.lineNumber} — ${l.lineName || ''}` })),
    [lines]
  );

  const handleSearch = useCallback(async () => {
    const trimmed = String(query || '').trim();
    if (!trimmed) {
      setQueryError(
        searchType === 'accountNo'
          ? 'Please enter Account No.'
          : searchType === 'customerId'
            ? 'Please enter Customer ID.'
            : 'Please enter Mobile Number.'
      );
      return;
    }

    if (searchType === 'accountNo') {
      if (!lineNumber) {
        setQueryError('Please select a line number.');
        return;
      }
      const numVal = parseInt(trimmed, 10);
      if (!/^\d+$/.test(trimmed) || isNaN(numVal) || numVal < 1 || numVal > 999) {
        setQueryError('Account number must be between 1 and 999.');
        return;
      }
    } else if (searchType === 'mobileNumber') {
      if (!/^\d{10}$/.test(trimmed)) {
        setQueryError('Mobile number must be 10 digits.');
        return;
      }
    }

    setQueryError('');
    setLoading(true);
    try {
      const raw = await searchAccountDetailsRequest(
        {
          type: searchType,
          query: trimmed,
          lineNumber: searchType === 'accountNo' ? parseInt(lineNumber, 10) : undefined,
        },
        { skipCache: true }
      );
      const list = Array.isArray(raw?.data) ? raw.data : Array.isArray(raw) ? raw : [];
      setResults(list);
      setSearched(true);
    } catch (err) {
      Alert.alert('Search Failed', formatApiErrorMessage(err));
      setResults([]);
    } finally {
      setLoading(false);
    }
  }, [query, searchType, lineNumber]);

  const selectedTypeLabel = useMemo(
    () => SEARCH_TYPES.find((t) => t.value === searchType)?.label || 'Account No',
    [searchType]
  );

  const selectedLineLabel = useMemo(() => {
    const found = lineOptions.find((o) => String(o.value) === String(lineNumber));
    return found ? found.label : 'Select Line';
  }, [lineOptions, lineNumber]);

  const handleOpenHistory = useCallback((item) => {
    setSelectedHistoryCustomer({
      id: item.id,
      accountNo: item.accountNo,
      name: item.customerName || 'Customer',
      paidAmount: item.paidAmount,
      accountStatus: item.status,
      isClosed: String(item.status || '').toUpperCase() === 'CLOSED',
    });
  }, []);

  const keyExtractor = useCallback((item, idx) => `${item.id || item.accountNo}-${idx}`, []);
  const renderItem = useCallback(
    ({ item, index }) => <AccountDetailCard item={item} index={index} isDark={isDark} onHistoryPress={handleOpenHistory} />,
    [isDark, handleOpenHistory]
  );

  const listHeader = useMemo(() => (
    <View style={tw`mb-2`}>
      <View style={tw`rounded-2xl border p-4 mb-3 ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'} shadow-sm`}>
        <View style={tw`flex-row items-center gap-2 mb-3`}>
          <ClipboardList size={16} color="#6366f1" />
          <Text style={tw`text-sm font-black ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>
            Account Details Lookup
          </Text>
        </View>

        {/* Search Type & Line No */}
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

          {searchType === 'accountNo' && (
            <View style={tw`flex-1 min-w-0`}>
              <Text style={tw`text-[10px] font-bold uppercase mb-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Line No</Text>
              <TouchableOpacity
                onPress={() => setLinePickerOpen(true)}
                style={tw`flex-row items-center justify-between px-3 py-2.5 rounded-xl border ${isDark ? 'bg-slate-900 border-slate-700' : 'bg-slate-50 border-slate-200'}`}
              >
                <Text style={tw`text-xs font-bold flex-1 mr-1 ${lineNumber ? (isDark ? 'text-slate-100' : 'text-slate-800') : 'text-slate-400'}`} numberOfLines={1}>
                  {selectedLineLabel}
                </Text>
                <ChevronDown size={14} color="#64748b" />
              </TouchableOpacity>
            </View>
          )}
        </View>

        {/* Query Input & Search Button */}
        <View style={tw`flex-row gap-2.5 items-start`}>
          <View style={tw`flex-1 min-w-0`}>
            <View style={tw`flex-row items-center gap-1 mb-1`}>
              {searchType === 'mobileNumber' ? (
                <Phone size={11} color="#64748b" />
              ) : searchType === 'accountNo' ? (
                <CreditCard size={11} color="#64748b" />
              ) : (
                <User size={11} color="#64748b" />
              )}
              <Text style={tw`text-[10px] font-bold uppercase ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                {selectedTypeLabel} *
              </Text>
            </View>
            <TextInput
              value={query}
              onChangeText={(val) => {
                let sanitized = val || '';
                if (searchType === 'mobileNumber') sanitized = sanitized.replace(/\D/g, '').slice(0, 10);
                else if (searchType === 'accountNo') sanitized = sanitized.replace(/\D/g, '').slice(0, 3);
                else sanitized = sanitized.slice(0, orgCode.length + 4);
                setQuery(sanitized);
                setQueryError('');
                setSearched(false);
              }}
              onSubmitEditing={handleSearch}
              placeholder={
                searchType === 'accountNo' ? 'e.g. 7' : searchType === 'customerId' ? `e.g. ${orgCode}0001` : 'e.g. 9876543210'
              }
              placeholderTextColor="#94a3b8"
              keyboardType={searchType === 'customerId' ? 'default' : 'number-pad'}
              autoCapitalize="characters"
              style={tw`w-full px-3 py-2.5 rounded-xl border text-xs font-bold ${queryError ? 'border-rose-400 bg-rose-50/40' : (isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-800')}`}
            />
            {!!queryError && <Text style={tw`text-[11px] text-rose-500 mt-1`}>{queryError}</Text>}
          </View>

          <View style={tw`flex-1 min-w-0`}>
            <Text style={tw`text-[10px] font-bold uppercase mb-1 opacity-0`}>Search</Text>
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

      {searched && results.length > 0 && (
        <View style={tw`flex-row items-center justify-between px-1 mb-1`}>
          <Text style={tw`text-xs font-black uppercase ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
            Search Results ({results.length})
          </Text>
        </View>
      )}
    </View>
  ), [isDark, selectedTypeLabel, searchType, lineNumber, selectedLineLabel, query, queryError, orgCode, loading, handleSearch, searched, results.length]);

  return (
    <View style={tw`flex-1 ${isDark ? 'bg-slate-900' : 'bg-slate-50'}`}>
      <FlatList
        data={results}
        keyExtractor={keyExtractor}
        renderItem={renderItem}
        ListHeaderComponent={listHeader}
        contentContainerStyle={tw`p-4 pb-8`}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        initialNumToRender={12}
        maxToRenderPerBatch={15}
        ListEmptyComponent={
          !loading ? (
            <View style={tw`py-12 items-center rounded-2xl border-2 border-dashed ${isDark ? 'border-slate-700 bg-slate-800/40' : 'border-slate-200 bg-white'}`}>
              <ClipboardList size={26} color="#94a3b8" />
              <Text style={tw`text-sm font-bold mt-2 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                {searched ? 'No Data Available' : 'Query Criteria Required'}
              </Text>
            </View>
          ) : null
        }
      />

      <PickerModal
        visible={typePickerOpen}
        title="Search Type"
        options={SEARCH_TYPES}
        selectedValue={searchType}
        onSelect={(val) => {
          setSearchType(val);
          setQuery('');
          setLineNumber('');
          setQueryError('');
          setSearched(false);
          setResults([]);
          setTypePickerOpen(false);
        }}
        onClose={() => setTypePickerOpen(false)}
        isDark={isDark}
      />

      <PickerModal
        visible={linePickerOpen}
        title="Select Line"
        options={lineOptions}
        selectedValue={lineNumber}
        onSelect={(val) => {
          setLineNumber(val);
          setQueryError('');
          setSearched(false);
          setLinePickerOpen(false);
        }}
        onClose={() => setLinePickerOpen(false)}
        isDark={isDark}
      />

      <PaymentHistoryModal
        visible={selectedHistoryCustomer !== null}
        customer={selectedHistoryCustomer}
        onClose={() => setSelectedHistoryCustomer(null)}
        theme={theme}
      />
    </View>
  );
}
