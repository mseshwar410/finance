import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import dayjs from 'dayjs';
import customParseFormat from 'dayjs/plugin/customParseFormat';
import {
  Banknote,
  Search,
  Save,
  ChevronLeft,
  ChevronRight,
  ReceiptText,
  User,
  MapPin,
  TrendingUp,
  Calendar,
  Hash,
  CreditCard,
  Wallet,
  Activity,
  X,
  Clock,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import {
  useLazySearchAccountByNumberQuery,
  useGetLinesQuery,
  useGetAccountsQuery,
  useLazyGetAccountCollectionsHistoryQuery,
  useLazyGetCollectionsByDateQuery,
  useSaveCollectionEntryMutation
} from '~services/apiSlice';

dayjs.extend(customParseFormat);

// ─────────────────────────────── sub-components ───────────────────────────────

function InfoRow({ label, value, accent = false, large = false }) {
  return (
    <div className="flex items-center justify-between py-2 border-b border-slate-100 last:border-0">
      <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">{label}</span>
      <span className={`font-bold ${large ? 'text-base' : 'text-sm'} ${accent ? 'text-emerald-600' : 'text-slate-800'}`}>
        {value}
      </span>
    </div>
  );
}

function FieldWrapper({ label, icon: Icon, required, error, children }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-xs font-semibold text-slate-600 flex items-center gap-1.5">
        {Icon && <Icon className="text-slate-400" size={13} />}
        <span>{label}</span>
        {required && <span className="text-red-500">*</span>}
      </label>
      {children}
      {error && (
        <p className="text-xs text-red-500 flex items-center gap-1 mt-0.5">
          <span>⚠</span> {error}
        </p>
      )}
    </div>
  );
}

const inputClass = (error, disabled = false) =>
  `w-full px-4 py-3 rounded-xl border text-slate-800 text-sm transition-all duration-200 outline-none focus:ring-2 focus:border-transparent ${
    disabled
      ? 'border-slate-200 bg-slate-50 text-slate-400 cursor-not-allowed select-none'
      : error
      ? 'border-red-300 bg-red-50 focus:ring-red-400'
      : 'border-slate-300 bg-white focus:ring-blue-500'
  }`;

const datePickerSx = (error, disabled = false) => ({
  '& .MuiOutlinedInput-root': {
    borderRadius: '12px',
    height: '48px',
    fontFamily: 'inherit',
    backgroundColor: disabled ? '#f8fafc' : error ? '#fef2f2' : '#ffffff',
    transition: 'all 200ms ease',
    '& fieldset': {
      borderColor: error ? '#fca5a5' : '#cbd5e1',
      borderRadius: '12px',
      transition: 'all 200ms ease',
    },
    '&:hover fieldset': { borderColor: error ? '#ef4444' : '#3b82f6' },
    '&.Mui-focused': {
      boxShadow: error
        ? '0 0 0 2px rgba(239,68,68,0.4)'
        : '0 0 0 2px rgba(59,130,246,0.4)',
    },
    '&.Mui-focused fieldset': {
      borderColor: error ? '#ef4444' : 'transparent',
      borderWidth: '1px',
    },
  },
  '& .MuiInputBase-input': {
    padding: '12px 16px',
    fontSize: '0.875rem',
    color: disabled ? '#94a3b8' : '#1e293b',
    fontFamily: 'inherit',
  },
  '& .MuiInputAdornment-root .MuiIconButton-root': {
    color: '#64748b',
    padding: '4px',
    marginRight: '4px',
    '&:hover': { backgroundColor: 'transparent' },
  },
});

// ─────────────────────────────── main page ────────────────────────────────────

export default function CollectionEntry() {
  const navigate = useNavigate();
  const [triggerSearch, { isFetching: isSearching }] = useLazySearchAccountByNumberQuery();
  const { data: dbLines } = useGetLinesQuery();

  // ── form state ──
  const [lineNo, setLineNo] = useState('');
  const [accountNoSuffix, setAccountNoSuffix] = useState('');
  const [collectionDate, setCollectionDate] = useState(dayjs());
  const [collectionAmount, setCollectionAmount] = useState('');
  const [collectedAmount, setCollectedAmount] = useState('0.00');

  // ── read-only loan details & history ──
  const [accountDetails, setAccountDetails] = useState(null);
  const [errors, setErrors] = useState({});

  // ── queries for navigation and history ──
  const { data: activeAccountsData } = useGetAccountsQuery(
    { status: 'ACTIVE', lineNumber: lineNo ? parseInt(lineNo, 10) : undefined },
    { skip: !lineNo }
  );

  const [triggerHistory, { data: historyData, isFetching: isFetchingHistory }] = useLazyGetAccountCollectionsHistoryQuery();
  const historyList = Array.isArray(historyData)
    ? historyData
    : Array.isArray(historyData?.data)
    ? historyData.data
    : [];

  const [triggerCurCol, { data: curColData, isFetching: isFetchingCurCol }] = useLazyGetCollectionsByDateQuery();
  const [saveCollection, { isLoading: isSaving }] = useSaveCollectionEntryMutation();

  // ── modals state ──
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);
  const [isCurColModalOpen, setIsCurColModalOpen] = useState(false);

  // Parse lines for dropdown
  const rawLines = dbLines?.data || dbLines;
  const lineOptions = Array.isArray(rawLines)
    ? rawLines.map((l) => ({
        value: String(l.lineNumber),
        label: `${l.lineName} (Line ${l.lineNumber})`,
      }))
    : [];

  // Parse active accounts for line
  const activeAccounts = Array.isArray(activeAccountsData?.data || activeAccountsData)
    ? [...(activeAccountsData?.data || activeAccountsData)].sort((a, b) => {
        const orderA = a.collectionOrderNo ? parseInt(a.collectionOrderNo, 10) : 99999;
        const orderB = b.collectionOrderNo ? parseInt(b.collectionOrderNo, 10) : 99999;
        if (orderA !== orderB) return orderA - orderB;
        return a.accountNo.localeCompare(b.accountNo);
      })
    : [];

  // Find index of currently loaded account
  const currentIdx = activeAccounts.findIndex((acc) => acc.id === accountDetails?.id);

  // ── Date formats helper ──
  const formatDate = (dateStr) => {
    if (!dateStr) return '—';
    return dayjs(dateStr).format('DD/MM/YYYY');
  };

  // ── Look up collection on selected date ──
  const updateCollectedAmountForSelectedDate = useCallback((list, selectedDate) => {
    if (!list || list.length === 0) {
      setCollectedAmount('0.00');
      return;
    }
    const formattedDate = selectedDate.format('YYYY-MM-DD');
    const match = list.find(
      (col) => dayjs(col.collectionDate).format('YYYY-MM-DD') === formattedDate
    );
    if (match) {
      setCollectedAmount(Number(match.collectedAmount).toFixed(2));
    } else {
      setCollectedAmount('0.00');
    }
  }, []);

  // Update collectedAmount when history data or selectedDate changes
  useEffect(() => {
    if (accountDetails) {
      updateCollectedAmountForSelectedDate(historyList, collectionDate);
    } else {
      setCollectedAmount('0.00');
    }
  }, [historyList, collectionDate, accountDetails, updateCollectedAmountForSelectedDate]);

  // ── Load Account details ──
  const loadAccount = useCallback(async (fullAccNo, skipToast = false) => {
    try {
      const raw = await triggerSearch(fullAccNo).unwrap();
      const res = raw?.data || raw;
      setAccountDetails(res);
      setCollectionAmount(String(res.dueAmount));
      setErrors((p) => ({ ...p, accountNo: undefined }));

      if (res.accountNo && lineNo) {
        const suffix = res.accountNo.substring(lineNo.length);
        setAccountNoSuffix(suffix);
      }
      
      // Fetch this account's collections history
      triggerHistory(res.id);

      if (!skipToast) {
        toast.success(`Account ${fullAccNo} loaded successfully!`);
      }
    } catch (err) {
      setAccountDetails(null);
      setCollectionAmount('');
      setErrors((p) => ({
        ...p,
        accountNo: err?.data?.message || 'Account not found.',
      }));
      if (!skipToast) {
        toast.error('Account not found.');
      }
    }
  }, [triggerSearch, triggerHistory, lineNo]);

  // ── fetch account on blur ──
  const handleAccountSearch = useCallback(() => {
    if (!lineNo) {
      setErrors((p) => ({ ...p, lineNo: 'Select Line No first' }));
      return;
    }
    if (!accountNoSuffix) {
      if (accountNoSuffix === '') {
        setErrors((p) => ({ ...p, accountNo: 'Required' }));
      }
      return;
    }
    // format search code prefix (lineNo + 3-digit padded suffix)
    const fullAccNo = `${lineNo}${accountNoSuffix.padStart(3, '0')}`;
    loadAccount(fullAccNo);
  }, [lineNo, accountNoSuffix, loadAccount]);

  // ── handle Line Change ──
  const handleLineChange = (e) => {
    const selected = e.target.value;
    setLineNo(selected);
    setAccountNoSuffix('');
    setAccountDetails(null);
    setCollectionAmount('');
    setCollectedAmount('0.00');
    setErrors({});
  };

  // ── Navigate Next/Prev ──
  const handleNext = () => {
    if (!lineNo) {
      toast.error('Please select a line first.');
      return;
    }
    if (activeAccounts.length === 0) {
      toast.error('No accounts available on this line.');
      return;
    }
    let nextIdx = 0;
    if (accountDetails && currentIdx !== -1) {
      nextIdx = (currentIdx + 1) % activeAccounts.length;
    }
    const nextAccount = activeAccounts[nextIdx];
    if (nextAccount) {
      setAccountNoSuffix(nextAccount.accountNo.substring(lineNo.length).replace(/^0+/, '') || '0');
      loadAccount(nextAccount.accountNo, true);
    }
  };

  const handlePrev = () => {
    if (!lineNo) {
      toast.error('Please select a line first.');
      return;
    }
    if (activeAccounts.length === 0) {
      toast.error('No accounts available on this line.');
      return;
    }
    let prevIdx = activeAccounts.length - 1;
    if (accountDetails && currentIdx !== -1) {
      prevIdx = (currentIdx - 1 + activeAccounts.length) % activeAccounts.length;
    }
    const prevAccount = activeAccounts[prevIdx];
    if (prevAccount) {
      setAccountNoSuffix(prevAccount.accountNo.substring(lineNo.length).replace(/^0+/, '') || '0');
      loadAccount(prevAccount.accountNo, true);
    }
  };

  // ── Save collection entry ──
  const handleSave = async () => {
    const newErrors = {};
    if (!lineNo) newErrors.lineNo = 'Required';
    if (!accountNoSuffix) newErrors.accountNo = 'Required';
    if (!collectionDate) newErrors.collectionDate = 'Required';
    if (!collectionAmount || Number(collectionAmount) < 0) {
      newErrors.collectionAmount = 'Enter a valid amount';
    }
    if (!accountDetails) newErrors.accountNo = 'Load account first';

    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return;

    try {
      const payload = {
        loanAccountId: accountDetails.id,
        collectionDate: collectionDate.format('YYYY-MM-DD'),
        collectionAmount: accountDetails.dueAmount,
        collectedAmount: parseFloat(collectionAmount)
      };

      const res = await saveCollection(payload).unwrap();
      
      // Update accountDetails metrics from response
      setAccountDetails((prev) => ({
        ...prev,
        paidAmount: res.paidAmount,
        paidDues: res.paidDues
      }));

      // Refresh account collections history
      triggerHistory(accountDetails.id);

      toast.success('Collection entry saved successfully!');

      // Auto-advance to next account
      if (activeAccounts.length > 1) {
        setTimeout(() => {
          handleNext();
        }, 800);
      }
    } catch (err) {
      toast.error(err?.data?.message || 'Failed to save collection.');
    }
  };

  // ── Modals Triggers ──
  const handleOpenHistory = () => {
    if (!accountDetails) {
      toast.error('Please load an account first.');
      return;
    }
    setIsHistoryModalOpen(true);
  };

  const handleOpenCurCol = () => {
    if (!collectionDate) {
      toast.error('Please select a collection date.');
      return;
    }
    triggerCurCol(collectionDate.format('YYYY-MM-DD'));
    setIsCurColModalOpen(true);
  };

  // ── formatting helpers ──
  const fmt = (v) => (v !== undefined && v !== null ? Number(v).toLocaleString('en-IN') : '—');

  const totalLoan = accountDetails
    ? (accountDetails.loanAmount ?? 0) + (accountDetails.interestAmount ?? 0)
    : 0;

  const paidAmountVal = accountDetails?.paidAmount ?? 0;
  const balanceVal = accountDetails ? totalLoan - paidAmountVal : 0;

  // close date: openDate + noOfDue days
  const closeDateStr = accountDetails?.openDate
    ? dayjs(accountDetails.openDate).add(accountDetails.noOfDue, 'day').format('DD/MM/YYYY')
    : '—';

  return (
    <LocalizationProvider dateAdapter={AdapterDayjs}>
      <div className="bg-gradient-to-br from-slate-50 to-slate-100 p-3 sm:p-4 min-h-screen">
        <div className="max-w-7xl mx-auto">
          {/* ── Body ── */}
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
            {/* Sub-header */}
            <div className="flex items-center justify-between px-5 py-3 border-b border-slate-100 bg-slate-50/60">
              <div className="flex items-center gap-2.5">
                <div className="bg-gradient-to-r from-emerald-500 to-teal-500 p-2 rounded-xl text-white">
                  <ReceiptText size={16} />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-slate-800">Collection Entry</h2>
                  <p className="text-slate-400 text-xs">Search account to load loan details</p>
                </div>
              </div>
              {accountDetails && (
                <span className="text-xs font-bold px-3 py-1.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1.5">
                  <Activity size={12} />
                  Account Loaded
                </span>
              )}
            </div>

            <div className="p-4 sm:p-5">
              {/* ── Two-column layout ── */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {/* ── LEFT: Input Fields ── */}
                <div className="space-y-3">
                  <h3 className="text-xs font-bold uppercase tracking-widest text-slate-400 border-b border-slate-100 pb-1.5">
                    Collection Input
                  </h3>
                  
                  {/* Line No */}
                  <FieldWrapper label="Line No" icon={Hash} required error={errors.lineNo}>
                    <select
                      value={lineNo}
                      onChange={handleLineChange}
                      className={inputClass(errors.lineNo)}
                    >
                      <option value="">Select Line</option>
                      {lineOptions.map((o) => (
                        <option key={o.value} value={o.value}>{o.label}</option>
                      ))}
                    </select>
                  </FieldWrapper>

                  {/* Account No */}
                  <FieldWrapper label="Account No" icon={CreditCard} required error={errors.accountNo}>
                    <div className="relative">
                      <input
                        type="text"
                        value={accountNoSuffix}
                        placeholder={lineNo ? `Line ${lineNo} suffix (e.g. 19)` : "Select Line No first"}
                        disabled={!lineNo}
                        onChange={(e) => {
                          setAccountNoSuffix(e.target.value.replace(/\D/g, ''));
                          setErrors((p) => ({ ...p, accountNo: undefined }));
                          setAccountDetails(null);
                        }}
                        onBlur={handleAccountSearch}
                        onKeyDown={(e) => e.key === 'Enter' && handleAccountSearch()}
                        className={`${inputClass(errors.accountNo, !lineNo)} pr-12`}
                      />
                      <button
                        type="button"
                        onClick={handleAccountSearch}
                        disabled={isSearching || !lineNo}
                        className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-600 transition-colors disabled:opacity-50"
                      >
                        <Search size={15} />
                      </button>
                    </div>
                  </FieldWrapper>

                  {/* Collection Date */}
                  <FieldWrapper label="Collection Date" icon={Calendar} required error={errors.collectionDate}>
                    <DatePicker
                      value={collectionDate}
                      format="DD/MM/YYYY"
                      onChange={(v) => {
                        setCollectionDate(v);
                        setErrors((p) => ({ ...p, collectionDate: undefined }));
                      }}
                      slotProps={{
                        textField: {
                          size: 'small',
                          fullWidth: true,
                          error: !!errors.collectionDate,
                          sx: datePickerSx(errors.collectionDate),
                        },
                      }}
                    />
                  </FieldWrapper>

                  {/* Collection Amount (actual money collected, pre-filled with dueAmount, editable) */}
                  <FieldWrapper label="Collection Amount (User can edit)" icon={Wallet} required error={errors.collectionAmount}>
                    <input
                      type="number"
                      value={collectionAmount}
                      placeholder="0.00"
                      step="0.01"
                      min="0"
                      onChange={(e) => {
                        setCollectionAmount(e.target.value);
                        setErrors((p) => ({ ...p, collectionAmount: undefined }));
                      }}
                      onKeyDown={(e) => ['e', 'E', '+', '-'].includes(e.key) && e.preventDefault()}
                      onWheel={(e) => e.target.blur()}
                      className={inputClass(errors.collectionAmount)}
                    />
                  </FieldWrapper>

                  {/* Collected Amount (Read-only status for that date) */}
                  <FieldWrapper label="Collected Amount (Existing on this Date)" icon={TrendingUp}>
                    <div className="relative">
                      <input
                        type="text"
                        readOnly
                        value={collectedAmount > 0 ? `₹${fmt(collectedAmount)}` : 'No entry for this date'}
                        className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 text-slate-600 text-sm cursor-default font-semibold"
                      />
                      {collectedAmount > 0 && (
                        <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-bold px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800">
                          Paid
                        </span>
                      )}
                    </div>
                  </FieldWrapper>

                  {/* Address (read-only) */}
                  <FieldWrapper label="Address" icon={MapPin}>
                    <textarea
                      readOnly
                      rows={3}
                      value={accountDetails?.address || ''}
                      placeholder="Address will appear after account is loaded..."
                      className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 text-slate-600 text-sm cursor-default resize-none"
                    />
                  </FieldWrapper>
                </div>

                {/* ── RIGHT: Loan Detail Summary ── */}
                <div className="space-y-3">
                  <h3 className="text-xs font-bold uppercase tracking-widest text-slate-400 border-b border-slate-100 pb-1.5">
                    Loan Summary
                  </h3>

                  {accountDetails ? (
                    <div className="space-y-2.5">
                      {/* Total Loan, Paid Amount & Balance Amount banner */}
                      <div className="bg-gradient-to-r flex justify-between from-blue-600 to-indigo-600 rounded-xl p-4 text-white shadow-sm space-y-3">
                        <div>
                          <p className="text-xs font-semibold uppercase tracking-widest text-blue-100">Total Loan Amount</p>
                          <p className="text-2xl font-extrabold mt-0.5">₹{fmt(totalLoan)}</p>
                        </div>
                        {/* <div className="grid grid-cols-2 gap-4 pt-2.5 border-t border-blue-500/40"> */}
                          <div>
                            <p className="text-[10px] font-bold uppercase tracking-wider text-blue-200">Paid Amount</p>
                            <p className="text-base font-extrabold mt-0.5">₹{fmt(paidAmountVal)}</p>
                          </div>
                          <div>
                            <p className="text-[10px] font-bold uppercase tracking-wider text-blue-200">Balance Amount</p>
                            <p className="text-base font-extrabold mt-0.5">₹{fmt(balanceVal)}</p>
                          </div>
                      
                      </div>

                      {/* Detail grid */}
                      <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-0.5">
                        <InfoRow label="Loan Amount" value={`₹${fmt(accountDetails.loanAmount)}`} />
                        <InfoRow label="Interest Amount" value={`₹${fmt(accountDetails.interestAmount)}`} />

                        {/* Dates row */}
                        <div className="grid grid-cols-2 gap-4 py-2 border-b border-slate-100">
                          <div>
                            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Open Date</p>
                            <p className="text-sm font-bold text-slate-800 mt-0.5">{formatDate(accountDetails.openDate)}</p>
                          </div>
                          <div>
                            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Close Date</p>
                            <p className="text-sm font-bold text-slate-800 mt-0.5">{closeDateStr}</p>
                          </div>
                        </div>

                        {/* Dues Paid row */}
                        <div className="py-2 border-b border-slate-100">
                          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1.5">No of Dues Paid</p>
                          <div className="flex items-center gap-3">
                            <div className="flex-1 bg-slate-200 rounded-full h-2 overflow-hidden">
                              <div
                                className="h-2 bg-gradient-to-r from-emerald-400 to-teal-400 rounded-full transition-all"
                                style={{
                                  width: `${Math.min(
                                    100,
                                    ((accountDetails.paidDues ?? 0) / (accountDetails.noOfDue ?? 1)) * 100
                                  )}%`,
                                }}
                              />
                            </div>
                            <span className="text-sm font-bold text-slate-700 whitespace-nowrap">
                              {accountDetails.paidDues ?? 0} / {accountDetails.noOfDue ?? 0}
                            </span>
                          </div>
                        </div>

                        {/* Col Prev/Next */}
                        <div className="grid grid-cols-2 gap-4 pt-2">
                          <div>
                            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">COL Order</p>
                            <p className="text-sm font-bold text-slate-800 mt-0.5">{accountDetails.collectionOrderNo ?? '—'}</p>
                          </div>
                          <div>
                            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Prev Acct</p>
                            <p className="text-sm font-bold text-slate-800 mt-0.5">{accountDetails.previousCustomerAcNo ?? '—'}</p>
                          </div>
                        </div>
                      </div>

                      {/* Customer Info */}
                      <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3">
                        <p className="text-xs font-bold text-emerald-700 uppercase tracking-wide flex items-center gap-1.5 mb-1.5">
                          <User size={12} /> Customer
                        </p>
                        <p className="font-bold text-slate-800 text-sm">{accountDetails.customerName}</p>
                        <p className="text-xs font-semibold text-emerald-800 mt-0.5">Customer ID: {accountDetails.customerCode}</p>
                        {accountDetails.phone && (
                          <p className="text-xs text-slate-500 mt-0.5">{accountDetails.phone}</p>
                        )}
                      </div>
                    </div>
                  ) : (
                    /* Empty state */
                    <div className="flex flex-col items-center justify-center h-80 rounded-xl border-2 border-dashed border-slate-200 text-center p-5">
                      <div className="w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center mb-3">
                        <Search className="text-slate-400" size={22} />
                      </div>
                      <p className="font-semibold text-slate-600 text-sm">No Account Loaded</p>
                      <p className="text-xs text-slate-400 mt-1 leading-relaxed max-w-sm">
                        Select a Line No, enter the Account No suffix (e.g. 1) and press Enter or click the search button to load details.
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {/* ── Action Buttons ── */}
              <div className="mt-6 border-t border-slate-100 pt-4">
                <div className="flex flex-wrap justify-between gap-3">
                  {/* Navigation */}
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={handlePrev}
                      disabled={!lineNo || activeAccounts.length === 0}
                      className="flex items-center gap-2 px-5 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-semibold hover:bg-slate-50 transition-all text-sm disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      <ChevronLeft size={16} />
                      Prev
                    </button>
                    <button
                      type="button"
                      onClick={handleNext}
                      disabled={!lineNo || activeAccounts.length === 0}
                      className="flex items-center gap-2 px-5 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-semibold hover:bg-slate-50 transition-all text-sm disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      Next
                      <ChevronRight size={16} />
                    </button>
                  </div>

                  {/* Primary actions */}
                  <div className="flex gap-2 flex-wrap">
                    <button
                      type="button"
                      onClick={handleOpenHistory}
                      disabled={!accountDetails}
                      className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-100 text-slate-700 font-semibold hover:bg-slate-200 transition-all text-sm disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      <ReceiptText size={16} />
                      Pay Details
                    </button>
                    <button
                      type="button"
                      onClick={handleOpenCurCol}
                      className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-50 text-blue-700 border border-blue-200 font-semibold hover:bg-blue-100 transition-all text-sm"
                    >
                      <Banknote size={16} />
                      Cur Col
                    </button>
                    <button
                      type="button"
                      onClick={handleSave}
                      disabled={isSaving || !accountDetails}
                      className="flex items-center gap-2 px-7 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 text-white font-semibold hover:from-emerald-600 hover:to-teal-700 transition-all shadow-lg shadow-emerald-500/20 disabled:opacity-50 text-sm"
                    >
                      <Save size={16} />
                      {isSaving ? 'Saving...' : 'Save'}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ─────────────────────────────── PAY DETAILS HISTORY MODAL ─────────────────────────────── */}
      {isHistoryModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-2xl max-h-[85vh] flex flex-col overflow-hidden animate-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50">
              <div className="flex items-center gap-2.5">
                <div className="bg-slate-200 p-2 rounded-xl text-slate-700">
                  <ReceiptText size={18} />
                </div>
                <div>
                  <h3 className="font-bold text-slate-800 text-base">Payment Details</h3>
                  <p className="text-slate-500 text-xs">History for Account: {accountDetails?.accountNo} ({accountDetails?.customerName})</p>
                </div>
              </div>
              <button
                onClick={() => setIsHistoryModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
              >
                <X size={20} />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto flex-1">
              {isFetchingHistory ? (
                <div className="flex flex-col items-center justify-center py-12 text-slate-400">
                  <div className="w-8 h-8 border-4 border-slate-200 border-t-blue-500 rounded-full animate-spin mb-3"></div>
                  <p className="text-sm font-medium">Loading history...</p>
                </div>
              ) : !historyList || historyList.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-slate-400 border border-dashed border-slate-200 rounded-xl">
                  <Clock className="mb-2" size={32} />
                  <p className="text-sm font-medium">No payments received yet</p>
                  <p className="text-xs text-slate-400 mt-0.5">This customer has not made any collection entries.</p>
                </div>
              ) : (
                <div className="border border-slate-200 rounded-xl overflow-hidden">
                  <table className="w-full text-left text-sm border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                        <th className="px-4 py-3 text-xs uppercase tracking-wide">Sl No</th>
                        <th className="px-4 py-3 text-xs uppercase tracking-wide">Paid Date</th>
                        <th className="px-4 py-3 text-xs uppercase tracking-wide text-right">Expected</th>
                        <th className="px-4 py-3 text-xs uppercase tracking-wide text-right">Collected</th>
                        <th className="px-4 py-3 text-xs uppercase tracking-wide text-center">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {historyList.map((col, i) => {
                        const isFull = col.collectedAmount >= col.collectionAmount;
                        const isZero = col.collectedAmount <= 0;
                        return (
                          <tr key={col.id} className="hover:bg-slate-50/50 text-slate-700">
                            <td className="px-4 py-3.5 font-medium text-slate-400">{i + 1}</td>
                            <td className="px-4 py-3.5 font-semibold text-slate-600">{formatDate(col.collectionDate)}</td>
                            <td className="px-4 py-3.5 text-right font-medium text-slate-500">₹{fmt(col.collectionAmount)}</td>
                            <td className="px-4 py-3.5 text-right font-bold text-slate-800">₹{fmt(col.collectedAmount)}</td>
                            <td className="px-4 py-3.5 text-center">
                              <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold border ${
                                isFull
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                  : isZero
                                  ? 'bg-red-50 text-red-700 border-red-200'
                                  : 'bg-amber-50 text-amber-700 border-amber-200'
                              }`}>
                                {isFull ? (
                                  <>
                                    <CheckCircle2 size={12} />
                                    Paid
                                  </>
                                ) : isZero ? (
                                  <>
                                    <AlertCircle size={12} />
                                    Unpaid
                                  </>
                                ) : (
                                  <>
                                    <AlertCircle size={12} />
                                    Partial
                                  </>
                                )}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="flex justify-end px-6 py-4 border-t border-slate-100 bg-slate-50/50">
              <button
                type="button"
                onClick={() => setIsHistoryModalOpen(false)}
                className="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-semibold hover:bg-slate-50 text-sm transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ─────────────────────────────── CURRENT COLLECTION MODAL ─────────────────────────────── */}
      {isCurColModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-3xl max-h-[85vh] flex flex-col overflow-hidden animate-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50">
              <div className="flex items-center gap-2.5">
                <div className="bg-blue-100 p-2 rounded-xl text-blue-700">
                  <Banknote size={18} />
                </div>
                <div>
                  <h3 className="font-bold text-slate-800 text-base">Current Date Collection</h3>
                  <p className="text-slate-500 text-xs">Payments on Date: {collectionDate?.format('DD/MM/YYYY')}</p>
                </div>
              </div>
              <button
                onClick={() => setIsCurColModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
              >
                <X size={20} />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto flex-1 space-y-5">
              {isFetchingCurCol ? (
                <div className="flex flex-col items-center justify-center py-12 text-slate-400">
                  <div className="w-8 h-8 border-4 border-slate-200 border-t-blue-500 rounded-full animate-spin mb-3"></div>
                  <p className="text-sm font-medium">Loading collections...</p>
                </div>
              ) : !curColData || curColData.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-slate-400 border border-dashed border-slate-200 rounded-xl">
                  <Clock className="mb-2" size={32} />
                  <p className="text-sm font-medium">No collections recorded on this date</p>
                  <p className="text-xs text-slate-400 mt-0.5">Use the collection entry form to record payments for this date.</p>
                </div>
              ) : (
                <>
                  {/* Summary Cards */}
                  <div className="grid grid-cols-2 gap-4">
                    <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
                      <span className="text-xs font-semibold text-slate-500 uppercase block tracking-wider">Accounts Paid</span>
                      <span className="text-2xl font-black text-slate-800 mt-1 block">
                        {curColData.filter(c => c.collectedAmount > 0).length} / {curColData.length}
                      </span>
                    </div>
                    <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-4">
                      <span className="text-xs font-semibold text-emerald-700 uppercase block tracking-wider">Total Collected</span>
                      <span className="text-2xl font-black text-emerald-600 mt-1 block">
                        ₹{fmt(curColData.reduce((sum, col) => sum + col.collectedAmount, 0))}
                      </span>
                    </div>
                  </div>

                  {/* Collections Table */}
                  <div className="border border-slate-200 rounded-xl overflow-hidden">
                    <table className="w-full text-left text-sm border-collapse">
                      <thead>
                        <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                          <th className="px-4 py-3 text-xs uppercase tracking-wide">Sl No</th>
                          <th className="px-4 py-3 text-xs uppercase tracking-wide">Account No</th>
                          <th className="px-4 py-3 text-xs uppercase tracking-wide">Customer Name</th>
                          <th className="px-4 py-3 text-xs uppercase tracking-wide">Line No</th>
                          <th className="px-4 py-3 text-xs uppercase tracking-wide text-right">Expected</th>
                          <th className="px-4 py-3 text-xs uppercase tracking-wide text-right">Collected</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {curColData.map((col, i) => (
                          <tr key={col.id} className="hover:bg-slate-50/50 text-slate-700">
                            <td className="px-4 py-3 font-medium text-slate-400">{i + 1}</td>
                            <td className="px-4 py-3 font-bold text-slate-800">{col.accountNo}</td>
                            <td className="px-4 py-3 font-semibold text-slate-600">{col.customerName}</td>
                            <td className="px-4 py-3 font-medium text-slate-500">Line {col.lineNumber}</td>
                            <td className="px-4 py-3 text-right font-medium text-slate-500">₹{fmt(col.collectionAmount)}</td>
                            <td className="px-4 py-3 text-right font-extrabold text-emerald-600">₹{fmt(col.collectedAmount)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </div>

            {/* Modal Footer */}
            <div className="flex justify-end px-6 py-4 border-t border-slate-100 bg-slate-50/50">
              <button
                type="button"
                onClick={() => setIsCurColModalOpen(false)}
                className="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-semibold hover:bg-slate-50 text-sm transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </LocalizationProvider>
  );
}
