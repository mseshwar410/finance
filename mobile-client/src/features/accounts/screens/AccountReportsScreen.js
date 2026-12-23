import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Modal, Pressable, Share, Text, TouchableOpacity, View } from 'react-native';
import { ArrowUpDown, BookOpen, Calendar, Check, ChevronDown, Filter, Search, Share2, X } from 'lucide-react-native';
import tw from 'twrnc';
import { fetchAccountsReportRequest, fetchLinesRequest, formatApiErrorMessage } from '../../../services/api/apiClient';
import DatePickerModal from '../../../shared/components/DatePickerModal';
import { formatCurrency, formatDateFull, getLocalDateString } from '../../../shared/utils/dateUtils';
import useAppStore from '../../../store/useAppStore';

const STATUS_OPTIONS = [
  { value: 'ACTIVE', label: 'Open (Active)' },
  { value: 'CLOSED', label: 'Close (Closed)' },
  { value: 'RENEWED', label: 'Renewal Check (Renewed)' },
];

const BASE_SORT_OPTIONS = [
  { key: 'accountNo', label: 'A/C No' },
  { key: 'openDate', label: 'Open Date' },
  { key: 'loanAmount', label: 'Loan' },
  { key: 'dueAmount', label: 'Due' },
];

const RENEWAL_SORT_OPTIONS = [
  { key: 'accountNo', label: 'A/C No' },
  { key: 'openDate', label: 'Open Date' },
  { key: 'loanAmount', label: 'Loan' },
  { key: 'status', label: 'Status' },
];

const LineSelectionModal = React.memo(function LineSelectionModal({ visible, lines, selectedLine, onSelectLine, onClose, isDark }) {
  const modalData = useMemo(() => [{ lineNumber: 'all', lineName: 'All Lines' }, ...lines], [lines]);
  const keyExtractor = useCallback((item) => String(item.lineNumber), []);
  const renderLineItem = useCallback(({ item }) => {
    const val = String(item.lineNumber);
    const selected = String(selectedLine) === val;
    return (
      <TouchableOpacity
        onPress={() => onSelectLine(val)}
        style={tw`flex-row items-center justify-between px-3 py-3 rounded-xl mb-1 ${selected ? (isDark ? 'bg-indigo-950/60' : 'bg-indigo-50') : ''}`}
      >
        <Text style={tw`text-xs font-bold ${selected ? (isDark ? 'text-indigo-300' : 'text-indigo-700') : (isDark ? 'text-slate-200' : 'text-slate-700')}`}>
          {val === 'all' ? 'All Lines' : `Line #${item.lineNumber} — ${item.lineName || ''}`}
        </Text>
        {selected && <Check size={16} color={isDark ? '#818cf8' : '#4f46e5'} />}
      </TouchableOpacity>
    );
  }, [selectedLine, isDark, onSelectLine]);

  if (!visible) return null;

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onClose}>
      <View style={tw`flex-1 justify-center items-center bg-black/60 px-5`}>
        <View style={tw`w-full max-w-sm rounded-3xl border p-4 max-h-[70%] ${isDark ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-200'}`}>
          <View style={tw`flex-row items-center justify-between pb-3 mb-2 border-b ${isDark ? 'border-slate-800' : 'border-slate-100'}`}>
            <Text style={tw`text-sm font-black ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>Select Line</Text>
            <TouchableOpacity onPress={onClose} style={tw`w-7 h-7 rounded-full bg-rose-500 items-center justify-center`}>
              <X size={14} color="#ffffff" />
            </TouchableOpacity>
          </View>
          <FlatList
            data={modalData}
            keyExtractor={keyExtractor}
            renderItem={renderLineItem}
          />
        </View>
      </View>
    </Modal>
  );
});

const ReportAccountCard = React.memo(function ReportAccountCard({ item, showClosedDate, isRenewalCheck, isDark }) {
  const statusUpper = String(item.status || 'ACTIVE').toUpperCase();
  const isActive = statusUpper === 'ACTIVE';
  const isRenewed = statusUpper === 'RENEWED';
  const statusLabel = isRenewalCheck ? (isActive ? 'Active' : 'Closed') : statusUpper;

  return (
    <View
      style={tw`rounded-2xl border p-3.5 mb-2.5 ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'} shadow-sm`}
    >
      <View style={tw`flex-row items-start justify-between gap-2 pb-2 border-b ${isDark ? 'border-slate-700/70' : 'border-slate-100'}`}>
        <View style={tw`flex-1 min-w-0`}>
          <View style={tw`flex-row items-center gap-2 flex-wrap`}>
            <Text style={tw`text-sm font-black ${isDark ? 'text-slate-50' : 'text-slate-900'}`}>
              #{item.accountNo}
            </Text>
            {!!item.customerCode && (
              <Text style={tw`text-[11px] font-bold ${isDark ? 'text-blue-400' : 'text-blue-600'}`}>
                {item.customerCode}
              </Text>
            )}
            <Text style={tw`text-[11px] font-semibold ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              Line {item.lineNumber}
            </Text>
          </View>
          <Text style={tw`text-xs font-bold mt-0.5 ${isDark ? 'text-slate-200' : 'text-slate-700'}`} numberOfLines={1}>
            {item.customer?.name || '—'}
          </Text>
        </View>

        <View
          style={tw`px-2.5 py-1 rounded-full border ${isActive
            ? (isDark ? 'bg-emerald-950/60 border-emerald-700/60' : 'bg-emerald-50 border-emerald-200')
            : isRenewed
              ? (isDark ? 'bg-indigo-950/60 border-indigo-700/60' : 'bg-indigo-50 border-indigo-200')
              : (isDark ? 'bg-rose-950/60 border-rose-700/60' : 'bg-red-50 border-red-200')
            }`}
        >
          <Text style={tw`text-[10px] font-black ${isActive
            ? (isDark ? 'text-emerald-300' : 'text-emerald-700')
            : isRenewed
              ? (isDark ? 'text-indigo-300' : 'text-indigo-700')
              : (isDark ? 'text-rose-300' : 'text-red-700')
            }`}>
            {statusLabel}
          </Text>
        </View>
      </View>

      <View style={tw`gap-3 pt-3`}>
        {showClosedDate ? (
          <>
            <View style={tw`flex-row`}>
              <View style={tw`w-1/2 pr-2`}>
                <Text style={tw`text-[10px] font-bold uppercase tracking-wider ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Open Date</Text>
                <Text numberOfLines={1} style={tw`text-xs font-bold mt-0.5 ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>
                  {formatDateFull(item.openDate)}
                </Text>
              </View>
              <View style={tw`w-1/2 pl-2`}>
                <Text style={tw`text-[10px] font-bold uppercase tracking-wider ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Closed Date</Text>
                <Text numberOfLines={1} style={tw`text-xs font-bold mt-0.5 ${isDark ? 'text-rose-300' : 'text-rose-600'}`}>
                  {item.closedDate ? formatDateFull(item.closedDate) : '—'}
                </Text>
              </View>
            </View>

            <View style={tw`flex-row`}>
              <View style={tw`w-1/2 pr-2`}>
                <Text style={tw`text-[10px] font-bold uppercase tracking-wider ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Loan</Text>
                <Text numberOfLines={1} style={tw`text-xs font-black mt-0.5 ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>
                  {formatCurrency(item.loanAmount)}
                </Text>
              </View>
              <View style={tw`w-1/2 pl-2`}>
                <Text style={tw`text-[10px] font-bold uppercase tracking-wider ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Interest</Text>
                <Text numberOfLines={1} style={tw`text-xs font-bold mt-0.5 ${isDark ? 'text-amber-300' : 'text-amber-700'}`}>
                  {formatCurrency(item.interestAmount)}
                </Text>
              </View>
            </View>

            <View style={tw`flex-row`}>
              <View style={tw`w-1/2 pr-2`}>
                <Text style={tw`text-[10px] font-bold uppercase tracking-wider ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Processing</Text>
                <Text numberOfLines={1} style={tw`text-xs font-bold mt-0.5 ${isDark ? 'text-indigo-300' : 'text-indigo-600'}`}>
                  {formatCurrency(item.processingAmount)}
                </Text>
              </View>
              <View style={tw`w-1/2 pl-2`}>
                <Text style={tw`text-[10px] font-bold uppercase tracking-wider ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Dues</Text>
                <Text numberOfLines={1} style={tw`text-xs font-bold mt-0.5 ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>
                  {item.noOfDue ?? '—'}
                </Text>
              </View>
            </View>

            {!isRenewalCheck && (
              <View style={tw`flex-row`}>
                <View style={tw`w-1/2 pr-2`}>
                  <Text style={tw`text-[10px] font-bold uppercase tracking-wider ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Due Amount</Text>
                  <Text numberOfLines={1} style={tw`text-xs font-black mt-0.5 ${isDark ? 'text-emerald-300' : 'text-emerald-700'}`}>
                    {formatCurrency(item.dueAmount)}
                  </Text>
                </View>
                <View style={tw`w-1/2 pl-2`} />
              </View>
            )}
          </>
        ) : (
          <>
            <View style={tw`flex-row`}>
              <View style={tw`w-1/2 pr-2`}>
                <Text style={tw`text-[10px] font-bold uppercase tracking-wider ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Open Date</Text>
                <Text numberOfLines={1} style={tw`text-xs font-bold mt-0.5 ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>
                  {formatDateFull(item.openDate)}
                </Text>
              </View>
              <View style={tw`w-1/2 pl-2`}>
                <Text style={tw`text-[10px] font-bold uppercase tracking-wider ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Loan</Text>
                <Text numberOfLines={1} style={tw`text-xs font-black mt-0.5 ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>
                  {formatCurrency(item.loanAmount)}
                </Text>
              </View>
            </View>

            <View style={tw`flex-row`}>
              <View style={tw`w-1/2 pr-2`}>
                <Text style={tw`text-[10px] font-bold uppercase tracking-wider ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Interest</Text>
                <Text numberOfLines={1} style={tw`text-xs font-bold mt-0.5 ${isDark ? 'text-amber-300' : 'text-amber-700'}`}>
                  {formatCurrency(item.interestAmount)}
                </Text>
              </View>
              <View style={tw`w-1/2 pl-2`}>
                <Text style={tw`text-[10px] font-bold uppercase tracking-wider ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Processing</Text>
                <Text numberOfLines={1} style={tw`text-xs font-bold mt-0.5 ${isDark ? 'text-indigo-300' : 'text-indigo-600'}`}>
                  {formatCurrency(item.processingAmount)}
                </Text>
              </View>
            </View>

            <View style={tw`flex-row`}>
              <View style={tw`w-1/2 pr-2`}>
                <Text style={tw`text-[10px] font-bold uppercase tracking-wider ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Dues</Text>
                <Text numberOfLines={1} style={tw`text-xs font-bold mt-0.5 ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>
                  {item.noOfDue ?? '—'}
                </Text>
              </View>
              <View style={tw`w-1/2 pl-2`}>
                <Text style={tw`text-[10px] font-bold uppercase tracking-wider ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Due Amount</Text>
                <Text numberOfLines={1} style={tw`text-xs font-black mt-0.5 ${isDark ? 'text-emerald-300' : 'text-emerald-700'}`}>
                  {formatCurrency(item.dueAmount)}
                </Text>
              </View>
            </View>
          </>
        )}
      </View>
    </View>
  );
});

export default function AccountReportsScreen() {
  const theme = useAppStore((s) => s.theme);
  const isDark = theme === 'dark';
  const todayStr = getLocalDateString();

  const [status, setStatus] = useState('ACTIVE');
  const [selectedLine, setSelectedLine] = useState('all');
  const [fromDate, setFromDate] = useState(todayStr);
  const [toDate, setToDate] = useState(todayStr);
  const [appliedStatus, setAppliedStatus] = useState('ACTIVE');

  const [lines, setLines] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [hasSearched, setHasSearched] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const [lineModalVisible, setLineModalVisible] = useState(false);
  const [pickerField, setPickerField] = useState(null);
  const [sortKey, setSortKey] = useState('accountNo');
  const [sortDir, setSortDir] = useState('asc');
  const [renewalStatusFilter, setRenewalStatusFilter] = useState('ALL');

  useEffect(() => {
    fetchLinesRequest()
      .then((res) => {
        const list = Array.isArray(res) ? res : (res?.data || []);
        setLines(list);
      })
      .catch(() => {});
  }, []);

  const handleSearch = useCallback(async () => {
    try {
      setLoading(true);
      setErrorMsg('');
      const res = await fetchAccountsReportRequest(
        {
          status,
          lineNumber: selectedLine === 'all' ? undefined : selectedLine,
          fromDate,
          toDate,
        },
        { skipCache: true }
      );
      const list = Array.isArray(res) ? res : (res?.data || []);
      setAccounts(list);
      setAppliedStatus(status);
      setRenewalStatusFilter('ALL');
      if (status === 'RENEWED' && sortKey === 'dueAmount') {
        setSortKey('status');
      } else if (status !== 'RENEWED' && sortKey === 'status') {
        setSortKey('accountNo');
      }
      setHasSearched(true);
    } catch (err) {
      setErrorMsg(formatApiErrorMessage(err));
      setAccounts([]);
      setHasSearched(true);
    } finally {
      setLoading(false);
    }
  }, [status, selectedLine, fromDate, toDate, sortKey]);

  const isRenewalCheck = appliedStatus === 'RENEWED';

  const renewalCounts = useMemo(() => {
    if (!hasSearched || !isRenewalCheck) return { all: 0, active: 0, closed: 0 };
    let active = 0;
    let closed = 0;
    for (const item of accounts) {
      if (item.status === 'ACTIVE') active += 1;
      else closed += 1;
    }
    return { all: accounts.length, active, closed };
  }, [accounts, hasSearched, isRenewalCheck]);

  const sortedAccounts = useMemo(() => {
    if (!hasSearched) return [];
    const base = isRenewalCheck && renewalStatusFilter !== 'ALL'
      ? accounts.filter((item) => (renewalStatusFilter === 'ACTIVE' ? item.status === 'ACTIVE' : item.status !== 'ACTIVE'))
      : accounts;
    const copy = [...base];
    copy.sort((a, b) => {
      let valA;
      let valB;
      if (sortKey === 'openDate') {
        valA = new Date(a.openDate || 0).getTime();
        valB = new Date(b.openDate || 0).getTime();
      } else if (sortKey === 'status') {
        valA = a.status === 'ACTIVE' ? 0 : 1;
        valB = b.status === 'ACTIVE' ? 0 : 1;
      } else if (sortKey === 'loanAmount' || sortKey === 'dueAmount') {
        valA = Number(a[sortKey] || 0);
        valB = Number(b[sortKey] || 0);
      } else {
        valA = Number(a.accountNo || 0);
        valB = Number(b.accountNo || 0);
      }
      if (valA === valB) return 0;
      return sortDir === 'asc' ? (valA > valB ? 1 : -1) : (valA < valB ? 1 : -1);
    });
    return copy;
  }, [accounts, hasSearched, isRenewalCheck, renewalStatusFilter, sortKey, sortDir]);

  const totals = useMemo(() => {
    let totalLoan = 0;
    let totalInterest = 0;
    let totalProcessing = 0;
    let activeCount = 0;
    let closedCount = 0;
    for (const item of sortedAccounts) {
      totalLoan += Number(item.loanAmount || 0);
      totalInterest += Number(item.interestAmount || 0);
      totalProcessing += Number(item.processingAmount || 0);
      if (item.status === 'ACTIVE') activeCount += 1;
      else if (item.status === 'CLOSED' || item.status === 'RENEWED') closedCount += 1;
    }
    return { totalLoan, totalInterest, totalProcessing, activeCount, closedCount };
  }, [sortedAccounts]);

  const handleSortToggle = useCallback((key) => {
    if (sortKey === key) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir('asc');
    }
  }, [sortKey]);

  const handleShareReport = useCallback(async () => {
    if (sortedAccounts.length === 0) return;
    const header = 'AccountNo,CustomerCode,Name,LineNo,OpenDate,ClosedDate,Loan,Interest,Processing,Dues,DueAmount,Status';
    const rows = sortedAccounts.map((item) =>
      [
        item.accountNo,
        item.customerCode || '',
        `"${String(item.customer?.name || '').replace(/"/g, '""')}"`,
        item.lineNumber,
        formatDateFull(item.openDate),
        item.closedDate ? formatDateFull(item.closedDate) : '-',
        item.loanAmount || 0,
        item.interestAmount || 0,
        item.processingAmount || 0,
        item.noOfDue || 0,
        item.dueAmount || 0,
        item.status || '',
      ].join(',')
    );
    try {
      await Share.share({
        title: `Account Report (${appliedStatus})`,
        message: [header, ...rows].join('\n'),
      });
    } catch (_) {}
  }, [sortedAccounts, appliedStatus]);

  const selectedLineLabel = useMemo(() => {
    if (selectedLine === 'all') return 'All Lines';
    const found = lines.find((l) => String(l.lineNumber) === String(selectedLine));
    return found ? `Line #${found.lineNumber} — ${found.lineName || ''}` : `Line #${selectedLine}`;
  }, [selectedLine, lines]);

  const showClosedDate = appliedStatus !== 'ACTIVE';

  const renderItem = useCallback(
    ({ item }) => <ReportAccountCard item={item} showClosedDate={showClosedDate} isRenewalCheck={appliedStatus === 'RENEWED'} isDark={isDark} />,
    [showClosedDate, appliedStatus, isDark]
  );

  const keyExtractor = useCallback((item) => String(item.id || item.accountNo), []);

  const listHeader = useMemo(() => (
    <View style={tw`mb-2`}>
      {/* Filter Card */}
      <View style={tw`rounded-2xl border p-3.5 mb-3 ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'} shadow-sm`}>
        <View style={tw`flex-row items-center justify-between mb-3 pb-2 border-b ${isDark ? 'border-slate-700' : 'border-slate-100'}`}>
          <View style={tw`flex-row items-center gap-1.5`}>
            <Filter size={15} color={isDark ? '#818cf8' : '#4f46e5'} />
            <Text style={tw`text-xs font-black uppercase tracking-wider ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>
              Filter Criteria
            </Text>
          </View>
          <View style={tw`px-2.5 py-0.5 rounded-full ${isDark ? 'bg-indigo-950/60 border border-indigo-700' : 'bg-blue-50 border border-blue-200'}`}>
            <Text style={tw`text-[11px] font-black ${isDark ? 'text-indigo-300' : 'text-blue-700'}`}>
              {sortedAccounts.length} Accounts
            </Text>
          </View>
        </View>

        {/* Status Selector */}
        <Text style={tw`text-[11px] font-bold uppercase mb-1.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
          Account Status / Type
        </Text>
        <View style={tw`flex-row gap-1.5 mb-3`}>
          {STATUS_OPTIONS.map((opt) => {
            const active = status === opt.value;
            return (
              <Pressable
                key={opt.value}
                onPress={() => {
                  setStatus(opt.value);
                  setHasSearched(false);
                }}
                style={tw`flex-1 py-2 px-2 rounded-xl border items-center justify-center ${active
                  ? 'bg-indigo-600 border-indigo-600'
                  : (isDark ? 'bg-slate-900 border-slate-700' : 'bg-slate-50 border-slate-200')
                  }`}
              >
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.8}
                  style={tw`text-[11px] font-extrabold ${active ? 'text-white' : (isDark ? 'text-slate-300' : 'text-slate-700')}`}
                >
                  {opt.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* Line Selector */}
        <Text style={tw`text-[11px] font-bold uppercase mb-1.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
          Line Number
        </Text>
        <TouchableOpacity
          onPress={() => setLineModalVisible(true)}
          style={tw`flex-row items-center justify-between px-3 py-2.5 rounded-xl border mb-3 ${isDark ? 'bg-slate-900 border-slate-700' : 'bg-slate-50 border-slate-200'}`}
        >
          <Text style={tw`text-xs font-bold ${isDark ? 'text-slate-100' : 'text-slate-800'}`} numberOfLines={1}>
            {selectedLineLabel}
          </Text>
          <ChevronDown size={16} color={isDark ? '#94a3b8' : '#64748b'} />
        </TouchableOpacity>

        {/* From & To Date */}
        <View style={tw`flex-row gap-2.5 mb-3`}>
          <View style={tw`flex-1`}>
            <Text style={tw`text-[11px] font-bold uppercase mb-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>From Date</Text>
            <TouchableOpacity
              onPress={() => setPickerField('from')}
              style={tw`flex-row items-center justify-between px-3 py-2.5 rounded-xl border ${isDark ? 'bg-slate-900 border-slate-700' : 'bg-slate-50 border-slate-200'}`}
            >
              <Text style={tw`text-xs font-bold ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>
                {formatDateFull(fromDate)}
              </Text>
              <Calendar size={15} color={isDark ? '#818cf8' : '#4f46e5'} />
            </TouchableOpacity>
          </View>

          <View style={tw`flex-1`}>
            <Text style={tw`text-[11px] font-bold uppercase mb-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>To Date</Text>
            <TouchableOpacity
              onPress={() => setPickerField('to')}
              style={tw`flex-row items-center justify-between px-3 py-2.5 rounded-xl border ${isDark ? 'bg-slate-900 border-slate-700' : 'bg-slate-50 border-slate-200'}`}
            >
              <Text style={tw`text-xs font-bold ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>
                {formatDateFull(toDate)}
              </Text>
              <Calendar size={15} color={isDark ? '#818cf8' : '#4f46e5'} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Action Buttons */}
        <View style={tw`flex-row gap-2`}>
          <TouchableOpacity
            onPress={handleSearch}
            disabled={loading}
            style={tw`flex-1 h-11 rounded-xl bg-indigo-600 flex-row items-center justify-center gap-2 ${loading ? 'opacity-60' : ''}`}
          >
            {loading ? <ActivityIndicator size="small" color="#ffffff" /> : <Search size={16} color="#ffffff" />}
            <Text style={tw`text-white text-xs font-black uppercase tracking-wider`}>
              Search Report
            </Text>
          </TouchableOpacity>

          {hasSearched && sortedAccounts.length > 0 && (
            <TouchableOpacity
              onPress={handleShareReport}
              style={tw`px-3.5 h-11 rounded-xl border flex-row items-center justify-center gap-1.5 ${isDark ? 'bg-slate-900 border-slate-700' : 'bg-slate-100 border-slate-300'}`}
            >
              <Share2 size={15} color={isDark ? '#cbd5e1' : '#334155'} />
              <Text style={tw`text-xs font-extrabold ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>CSV</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Summary & Sort Bar */}
      {hasSearched && sortedAccounts.length > 0 && (
        <>
          <View style={tw`flex-row gap-2 mb-2.5`}>
            <View style={tw`flex-1 rounded-xl border p-2.5 ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'}`}>
              <Text style={tw`text-[10px] font-bold uppercase ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Total Loan</Text>
              <Text style={tw`text-xs font-black mt-0.5 ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>
                {formatCurrency(totals.totalLoan)}
              </Text>
            </View>
            <View style={tw`flex-1 rounded-xl border p-2.5 ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'}`}>
              <Text style={tw`text-[10px] font-bold uppercase ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Interest</Text>
              <Text style={tw`text-xs font-black mt-0.5 ${isDark ? 'text-amber-300' : 'text-amber-700'}`}>
                {formatCurrency(totals.totalInterest)}
              </Text>
            </View>
            <View style={tw`flex-1 rounded-xl border p-2.5 ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'}`}>
              <Text style={tw`text-[10px] font-bold uppercase ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Processing</Text>
              <Text style={tw`text-xs font-black mt-0.5 ${isDark ? 'text-indigo-300' : 'text-indigo-600'}`}>
                {formatCurrency(totals.totalProcessing)}
              </Text>
            </View>
          </View>

          <View style={tw`flex-row items-center gap-1.5 mb-1`}>
            <ArrowUpDown size={13} color={isDark ? '#94a3b8' : '#64748b'} />
            {(isRenewalCheck ? RENEWAL_SORT_OPTIONS : BASE_SORT_OPTIONS).map((s) => {
              const active = sortKey === s.key;
              return (
                <TouchableOpacity
                  key={s.key}
                  onPress={() => handleSortToggle(s.key)}
                  style={tw`px-2.5 py-1 rounded-lg border ${active
                    ? (isDark ? 'bg-indigo-950/60 border-indigo-600' : 'bg-indigo-50 border-indigo-300')
                    : (isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200')
                    }`}
                >
                  <Text style={tw`text-[10px] font-bold ${active ? (isDark ? 'text-indigo-300' : 'text-indigo-700') : (isDark ? 'text-slate-400' : 'text-slate-600')}`}>
                    {s.label}{active ? (sortDir === 'asc' ? ' ▲' : ' ▼') : ''}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {isRenewalCheck && (
            <View style={tw`flex-row items-center gap-1.5 mt-1.5 mb-1`}>
              {[
                { key: 'ALL', label: `All (${renewalCounts.all})` },
                { key: 'ACTIVE', label: `Active (${renewalCounts.active})` },
                { key: 'CLOSED', label: `Closed (${renewalCounts.closed})` },
              ].map((opt) => {
                const active = renewalStatusFilter === opt.key;
                return (
                  <TouchableOpacity
                    key={opt.key}
                    onPress={() => setRenewalStatusFilter(opt.key)}
                    style={tw`px-2.5 py-1 rounded-lg border ${active
                      ? (opt.key === 'ACTIVE'
                        ? (isDark ? 'bg-emerald-950/70 border-emerald-600' : 'bg-emerald-50 border-emerald-300')
                        : opt.key === 'CLOSED'
                          ? (isDark ? 'bg-rose-950/70 border-rose-600' : 'bg-rose-50 border-rose-300')
                          : (isDark ? 'bg-indigo-950/60 border-indigo-600' : 'bg-indigo-50 border-indigo-300'))
                      : (isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200')
                      }`}
                  >
                    <Text style={tw`text-[10px] font-bold ${active
                      ? (opt.key === 'ACTIVE'
                        ? (isDark ? 'text-emerald-300' : 'text-emerald-700')
                        : opt.key === 'CLOSED'
                          ? (isDark ? 'text-rose-300' : 'text-rose-700')
                          : (isDark ? 'text-indigo-300' : 'text-indigo-700'))
                      : (isDark ? 'text-slate-400' : 'text-slate-600')
                      }`}>
                      {opt.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          )}
        </>
      )}
    </View>
  ), [isDark, status, selectedLineLabel, fromDate, toDate, loading, hasSearched, sortedAccounts.length, totals, sortKey, sortDir, isRenewalCheck, renewalStatusFilter, renewalCounts, handleSearch, handleShareReport, handleSortToggle]);

  const listEmpty = useMemo(() => {
    if (loading) return null;
    if (errorMsg) {
      return (
        <View style={tw`rounded-2xl border p-5 items-center ${isDark ? 'bg-rose-950/30 border-rose-800/60' : 'bg-red-50 border-red-200'}`}>
          <Text style={tw`text-xs font-bold text-center ${isDark ? 'text-rose-300' : 'text-red-700'}`}>{errorMsg}</Text>
        </View>
      );
    }
    if (!hasSearched) {
      return (
        <View style={tw`rounded-2xl border border-dashed p-8 items-center ${isDark ? 'bg-slate-800/40 border-slate-700' : 'bg-white border-slate-300'}`}>
          <BookOpen size={28} color={isDark ? '#64748b' : '#94a3b8'} />
          <Text style={tw`text-sm font-extrabold mt-3 ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>
            Ready to Generate Report
          </Text>
          <Text style={tw`text-xs text-center mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
            Select status, line, and date range, then tap Search Report.
          </Text>
        </View>
      );
    }
    return (
      <View style={tw`rounded-2xl border p-6 items-center ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'}`}>
        <Text style={tw`text-xs font-bold ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
          No account records found for the selected criteria.
        </Text>
      </View>
    );
  }, [loading, errorMsg, hasSearched, isDark]);

  return (
    <View style={tw`flex-1 ${isDark ? 'bg-slate-900' : 'bg-slate-50'}`}>
      <FlatList
        data={sortedAccounts}
        renderItem={renderItem}
        keyExtractor={keyExtractor}
        ListHeaderComponent={listHeader}
        ListEmptyComponent={listEmpty}
        contentContainerStyle={tw`p-3.5 pb-8`}
        showsVerticalScrollIndicator={false}
        initialNumToRender={12}
        maxToRenderPerBatch={15}
      />

      {/* Line Selection Modal */}
      <LineSelectionModal
        visible={lineModalVisible}
        lines={lines}
        selectedLine={selectedLine}
        onSelectLine={(val) => {
          setSelectedLine(val);
          setHasSearched(false);
          setLineModalVisible(false);
        }}
        onClose={() => setLineModalVisible(false)}
        isDark={isDark}
      />

      <DatePickerModal
        visible={pickerField !== null}
        selectedDate={pickerField === 'from' ? fromDate : toDate}
        maxDate={todayStr}
        allowFuture={false}
        onSelectDate={(isoDate) => {
          if (pickerField === 'from') {
            setFromDate(isoDate);
            if (isoDate > toDate) setToDate(isoDate);
          } else {
            setToDate(isoDate);
            if (isoDate < fromDate) setFromDate(isoDate);
          }
          setHasSearched(false);
        }}
        onClose={() => setPickerField(null)}
        isDark={isDark}
      />
    </View>
  );
}
