import React, { useState, useCallback } from 'react';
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
  Activity
} from 'lucide-react';
import { useLazySearchAccountByNumberQuery, useGetLinesQuery } from '~services/apiSlice';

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

const inputClass = (error) =>
  `w-full px-4 py-3 rounded-xl border text-slate-800 text-sm transition-all duration-200 outline-none focus:ring-2 focus:border-transparent ${
    error
      ? 'border-red-300 bg-red-50 focus:ring-red-400'
      : 'border-slate-300 bg-white focus:ring-blue-500'
  }`;

const readonlyInputClass =
  'w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 text-slate-600 text-sm cursor-not-allowed select-none';

const datePickerSx = (error) => ({
  '& .MuiOutlinedInput-root': {
    borderRadius: '12px',
    height: '48px',
    fontFamily: 'inherit',
    backgroundColor: error ? '#fef2f2' : '#ffffff',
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
    color: '#1e293b',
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
  const [triggerSearch, { isFetching }] = useLazySearchAccountByNumberQuery();
  const { data: dbLines } = useGetLinesQuery();

  // ── form state ──
  const [lineNo, setLineNo] = useState('');
  const [accountNo, setAccountNo] = useState('');
  const [collectionDate, setCollectionDate] = useState(dayjs());
  const [collectionAmount, setCollectionAmount] = useState('');
  const [collectedAmount, setCollectedAmount] = useState('');

  // ── read-only loan details from API ──
  const [accountDetails, setAccountDetails] = useState(null);
  const [errors, setErrors] = useState({});

  // Build line select options
  const rawLines = dbLines?.data || dbLines;
  const lineOptions = Array.isArray(rawLines)
    ? rawLines.map((l) => ({
        value: String(l.lineNumber),
        label: `${l.lineName} (Line ${l.lineNumber})`,
      }))
    : [];

  // ── fetch account on blur ──
  const handleAccountSearch = useCallback(async () => {
    if (!accountNo || accountNo.length < 4) {
      if (accountNo) {
        setErrors((p) => ({ ...p, accountNo: 'Must be at least 4 digits' }));
      }
      return;
    }
    try {
      const raw = await triggerSearch(accountNo).unwrap();
      const res = raw?.data || raw;
      setAccountDetails(res);
      // auto-fill line
      if (res.lineNumber) setLineNo(String(res.lineNumber));
      setErrors((p) => ({ ...p, accountNo: undefined }));
      toast.success('Account loaded successfully!');
    } catch (err) {
      setAccountDetails(null);
      setErrors((p) => ({
        ...p,
        accountNo: err?.data?.message || 'Account not found.',
      }));
      toast.error('Account not found.');
    }
  }, [accountNo, triggerSearch]);

  // ── validate & save ──
  const handleSave = () => {
    const newErrors = {};
    if (!lineNo) newErrors.lineNo = 'Required';
    if (!accountNo) newErrors.accountNo = 'Required';
    if (!collectionDate) newErrors.collectionDate = 'Required';
    if (!collectionAmount || Number(collectionAmount) <= 0)
      newErrors.collectionAmount = 'Enter a valid amount';
    if (!accountDetails) newErrors.accountNo = 'Load account first';

    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return;

    toast.success('Collection entry saved!');
    // TODO: wire to mutation
  };

  // ── helpers ──
  const fmt = (v) => (v !== undefined && v !== null ? Number(v).toLocaleString('en-IN') : '—');
  const balance = accountDetails
    ? (accountDetails.loanAmount ?? 0) +
      (accountDetails.interestAmount ?? 0) -
      (accountDetails.paidAmount ?? 0)
    : null;

  const totalLoan = accountDetails
    ? (accountDetails.loanAmount ?? 0) + (accountDetails.interestAmount ?? 0)
    : null;

  return (
    <LocalizationProvider dateAdapter={AdapterDayjs}>
      <div className="bg-gradient-to-br from-slate-50 to-slate-100 p-3 sm:p-4">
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
                      onChange={(e) => {
                        setLineNo(e.target.value);
                        setErrors((p) => ({ ...p, lineNo: undefined }));
                      }}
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
                        value={accountNo}
                        placeholder="e.g. 1025"
                        onChange={(e) => {
                          setAccountNo(e.target.value.replace(/\D/g, ''));
                          setErrors((p) => ({ ...p, accountNo: undefined }));
                          setAccountDetails(null);
                        }}
                        onBlur={handleAccountSearch}
                        onKeyDown={(e) => e.key === 'Enter' && handleAccountSearch()}
                        className={`${inputClass(errors.accountNo)} pr-12`}
                      />
                      <button
                        type="button"
                        onClick={handleAccountSearch}
                        disabled={isFetching}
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

                  {/* Collection Amount */}
                  <FieldWrapper label="Collection Amount" icon={Wallet} required error={errors.collectionAmount}>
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

                  {/* Collected Amount (running total) */}
                  <FieldWrapper label="Collected Amount" icon={TrendingUp}>
                    <input
                      type="number"
                      value={collectedAmount}
                      placeholder="0.00"
                      step="0.01"
                      min="0"
                      onChange={(e) => setCollectedAmount(e.target.value)}
                      onKeyDown={(e) => ['e', 'E', '+', '-'].includes(e.key) && e.preventDefault()}
                      onWheel={(e) => e.target.blur()}
                      className={inputClass(false)}
                    />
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
                      {/* Total Loan Amount banner */}
                      <div className="bg-gradient-to-r from-blue-600 to-indigo-600 rounded-xl p-3.5 text-white">
                        <p className="text-xs font-semibold uppercase tracking-widest text-blue-100">Total Loan Amount</p>
                        <p className="text-2xl font-extrabold mt-0.5">₹{fmt(totalLoan)}</p>
                      </div>

                      {/* Detail grid */}
                      <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-0.5">
                        <InfoRow label="Loan Amount" value={`₹${fmt(accountDetails.loanAmount)}`} />
                        <InfoRow label="Interest Amount" value={`₹${fmt(accountDetails.interestAmount)}`} />

                        {/* Dates row */}
                        <div className="grid grid-cols-2 gap-4 py-2 border-b border-slate-100">
                          <div>
                            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Open Date</p>
                            <p className="text-sm font-bold text-slate-800 mt-0.5">{accountDetails.openDate || '—'}</p>
                          </div>
                          <div>
                            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Close Date</p>
                            <p className="text-sm font-bold text-slate-800 mt-0.5">{accountDetails.closeDate || '—'}</p>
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

                        <InfoRow label="Paid Amount" value={`₹${fmt(accountDetails.paidAmount)}`} />
                        <InfoRow label="Balance Amount" value={`₹${fmt(balance)}`} accent />

                        {/* Col Prev/Next */}
                        <div className="grid grid-cols-2 gap-4 pt-2">
                          <div>
                            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">COL Prev</p>
                            <p className="text-sm font-bold text-slate-800 mt-0.5">{accountDetails.colPrev ?? '—'}</p>
                          </div>
                          <div>
                            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">COL Next</p>
                            <p className="text-sm font-bold text-slate-800 mt-0.5">{accountDetails.collectionOrderNo ?? '—'}</p>
                          </div>
                        </div>
                      </div>

                      {/* Customer Info */}
                      <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3">
                        <p className="text-xs font-bold text-emerald-700 uppercase tracking-wide flex items-center gap-1.5 mb-1.5">
                          <User size={12} /> Customer
                        </p>
                        <p className="font-bold text-slate-800 text-sm">{accountDetails.customerName || accountDetails.customerCode}</p>
                        {accountDetails.phone && (
                          <p className="text-xs text-slate-500 mt-0.5">{accountDetails.phone}</p>
                        )}
                      </div>
                    </div>
                  ) : (
                    /* Empty state */
                    <div className="flex flex-col items-center justify-center h-48 rounded-xl border-2 border-dashed border-slate-200 text-center p-5">
                      <div className="w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center mb-3">
                        <Search className="text-slate-400" size={22} />
                      </div>
                      <p className="font-semibold text-slate-600 text-sm">No Account Loaded</p>
                      <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                        Enter Account No and press Enter or click <Search size={10} className="inline" /> to fetch loan details.
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {/* ── Action Buttons ── */}
              <div className="mt-4 border-t border-slate-100 pt-4">
                <div className="flex flex-wrap justify-between gap-3">
                  {/* Navigation */}
                  <div className="flex gap-2">
                    <button
                      type="button"
                      className="flex items-center gap-2 px-5 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-semibold hover:bg-slate-50 transition-all text-sm"
                    >
                      <ChevronLeft size={16} />
                      Prev
                    </button>
                    <button
                      type="button"
                      className="flex items-center gap-2 px-5 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-semibold hover:bg-slate-50 transition-all text-sm"
                    >
                      Next
                      <ChevronRight size={16} />
                    </button>
                  </div>

                  {/* Primary actions */}
                  <div className="flex gap-2 flex-wrap">
                    <button
                      type="button"
                      className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-100 text-slate-700 font-semibold hover:bg-slate-200 transition-all text-sm"
                    >
                      <ReceiptText size={16} />
                      Pay Details
                    </button>
                    <button
                      type="button"
                      className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-50 text-blue-700 border border-blue-200 font-semibold hover:bg-blue-100 transition-all text-sm"
                    >
                      <Banknote size={16} />
                      Cur Col
                    </button>
                    <button
                      type="button"
                      onClick={handleSave}
                      disabled={isFetching}
                      className="flex items-center gap-2 px-7 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 text-white font-semibold hover:from-emerald-600 hover:to-teal-700 transition-all shadow-lg shadow-emerald-500/20 disabled:opacity-50 text-sm"
                    >
                      <Save size={16} />
                      Save
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </LocalizationProvider>
  );
}
