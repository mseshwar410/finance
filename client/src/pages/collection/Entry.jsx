import React, { useState, useEffect, useCallback, useRef } from 'react';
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
  MapPin,
  Calendar,
  Hash,
  CreditCard,
  Wallet,
  Activity,
  TrendingUp
} from 'lucide-react';
import {
  useLazySearchAccountByNumberQuery,
  useGetLinesQuery,
  useGetAccountsQuery,
  useLazyGetAccountCollectionsHistoryQuery,
  useLazyGetCollectionsByDateQuery,
  useSaveCollectionEntryMutation
} from '~services/apiSlice';

// Modular child components
import { FieldWrapper, inputClass, datePickerSx } from './components/Shared';
import { isValidAccountNo, getAccountNoRangeErrorMessage } from '../../utils/accountNoValidator';
import HistoryModal from './components/HistoryModal';
import LoanSummary from './components/LoanSummary';
import CurrentCollectionPanel from './components/CurrentCollectionPanel';
import { LineSelect } from '~components/forms';

dayjs.extend(customParseFormat);

export default function CollectionEntry() {
  const navigate = useNavigate();
  const [triggerSearch, { isFetching: isSearching }] = useLazySearchAccountByNumberQuery();
  const { data: dbLines } = useGetLinesQuery();

  const saveBtnRef = useRef(null);
  const accountInputRef = useRef(null);

  // ── form state ──
  const [lineNo, setLineNo] = useState('');
  const [accountNoSuffix, setAccountNoSuffix] = useState('');
  const [collectionDate, setCollectionDate] = useState(dayjs());
  const [collectionAmount, setCollectionAmount] = useState('');
  const [collectedAmount, setCollectedAmount] = useState('0.00');
  const [paymentMode, setPaymentMode] = useState('CASH');

  // ── read-only loan details & history ──
  const [accountDetails, setAccountDetails] = useState(null);
  const [errors, setErrors] = useState({});

  // ── panel state ──
  const [showCurColPanel, setShowCurColPanel] = useState(false);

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

  // Parse lines for dropdown
  const rawLines = dbLines?.data || dbLines;
  const lineOptions = Array.isArray(rawLines)
    ? rawLines.map((l) => ({
        value: String(l.lineNumber),
        label: `${l.lineName} (${l.lineNumber})`,
      }))
    : [];
  // Default set first line option when options load
  useEffect(() => {
    if (lineOptions.length > 0 && !lineNo) {
      setLineNo(lineOptions[0].value);
    }
  }, [lineOptions, lineNo]);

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

  // ── Fetch today's collection automatically when date changes, only if the panel is open ──
  useEffect(() => {
    if (collectionDate && showCurColPanel) {
      triggerCurCol(collectionDate.format('YYYY-MM-DD'));
    }
  }, [collectionDate, showCurColPanel, triggerCurCol]);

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

      if (res.status !== 'ACTIVE') {
        setAccountDetails(null);
        setCollectionAmount('');
        setErrors((p) => ({
          ...p,
          accountNo: 'Account is not active.',
        }));
        if (!skipToast) {
          toast.error('Account is not active.');
        }
        return null;
      }

      if (res.lineNumber !== parseInt(lineNo, 10)) {
        setAccountDetails(null);
        setCollectionAmount('');
        setErrors((p) => ({
          ...p,
          accountNo: `Account belongs to Line ${res.lineNumber}, not Line ${lineNo}.`,
        }));
        if (!skipToast) {
          toast.error(`Account belongs to Line ${res.lineNumber}, not Line ${lineNo}.`);
        }
        return null;
      }

      setAccountDetails(res);
      setCollectionAmount(String(res.dueAmount));
      setErrors((p) => ({ ...p, accountNo: undefined }));

      if (res.accountNo) {
        setAccountNoSuffix(res.accountNo);
      }
      
      // Fetch this account's collections history
      triggerHistory(res.id);

      if (!skipToast) {
        toast.success(`Account ${fullAccNo} loaded successfully!`);
      }
      return res;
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
      return null;
    }
  }, [triggerSearch, triggerHistory, lineNo]);

  // ── fetch account on blur ──
  const handleAccountSearch = useCallback(() => {
    if (!lineNo) {
      setErrors((p) => ({ ...p, lineNo: 'Select Line No first' }));
      return Promise.resolve(null);
    }
    if (!accountNoSuffix) {
      setErrors((p) => ({ ...p, accountNo: 'Required' }));
      return Promise.resolve(null);
    }

    if (!isValidAccountNo(lineNo, accountNoSuffix)) {
      setErrors((p) => ({
        ...p,
        accountNo: getAccountNoRangeErrorMessage(lineNo)
      }));
      return Promise.resolve(null);
    }

    return loadAccount(accountNoSuffix);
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
      setAccountNoSuffix(nextAccount.accountNo);
      loadAccount(nextAccount.accountNo, true);
      setTimeout(() => {
        accountInputRef.current?.focus();
        accountInputRef.current?.select();
      }, 50);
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
      setAccountNoSuffix(prevAccount.accountNo);
      loadAccount(prevAccount.accountNo, true);
      setTimeout(() => {
        accountInputRef.current?.focus();
        accountInputRef.current?.select();
      }, 50);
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
        collectedAmount: parseFloat(collectionAmount),
        paymentMode
      };

      const res = await saveCollection(payload).unwrap();
      
      // Update accountDetails metrics from response
      setAccountDetails((prev) => ({
        ...prev,
        paidAmount: res.paidAmount,
        paidDues: res.paidDues
      }));

      // Refresh account collections history and current day collections
      triggerHistory(accountDetails.id);
      triggerCurCol(collectionDate.format('YYYY-MM-DD'));

      toast.success('Collection entry saved successfully!');

      // Auto-advance to next account
      if (activeAccounts.length > 1) {
        setTimeout(() => {
          handleNext();
        }, 800);
      } else {
        setTimeout(() => {
          accountInputRef.current?.focus();
          accountInputRef.current?.select();
        }, 50);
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
              {/* ── Three-column layout ── */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
                {/* ── COLUMN 1: Input Fields (spans 5 columns if panel open, otherwise 7) ── */}
                <div className={`${showCurColPanel ? 'lg:col-span-5' : 'lg:col-span-7'} space-y-3 flex flex-col justify-between transition-all duration-300`}>
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-widest text-slate-400 border-b border-slate-100 pb-1.5">
                      Collection Input
                    </h3>
                    
                    <div className="space-y-3 mt-3">
                      {/* Line No */}
                      <FieldWrapper label="Line No" icon={Hash} required error={errors.lineNo}>
                        <LineSelect
                          value={lineNo}
                          onChange={handleLineChange}
                          error={errors.lineNo}
                          placeholder="Select Line"
                        />
                      </FieldWrapper>

                      {/* Account No */}
                      <FieldWrapper label="Account No" icon={CreditCard} required error={errors.accountNo}>
                        <div className="relative">
                          <input
                            ref={accountInputRef}
                            type="text"
                            value={accountNoSuffix}
                            placeholder={lineNo ? `e.g. suffix (1) or full (${lineNo}001)` : "Select Line first"}
                            disabled={!lineNo}
                            onChange={(e) => {
                              setAccountNoSuffix(e.target.value.replace(/\D/g, ''));
                              setErrors((p) => ({ ...p, accountNo: undefined }));
                              setAccountDetails(null);
                            }}
                            onBlur={handleAccountSearch}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                handleAccountSearch();
                              } else if (e.key === 'Tab' && !e.shiftKey) {
                                e.preventDefault();
                                handleAccountSearch().then(() => {
                                  setTimeout(() => {
                                    saveBtnRef.current?.focus();
                                  }, 100);
                                });
                              }
                            }}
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

                      {/* Payment Mode */}
                      <FieldWrapper label="Payment Mode" icon={CreditCard} required error={errors.paymentMode}>
                        <select
                          value={paymentMode}
                          onChange={(e) => {
                            setPaymentMode(e.target.value);
                            setErrors((p) => ({ ...p, paymentMode: undefined }));
                          }}
                          className={inputClass(errors.paymentMode)}
                        >
                          <option value="CASH">CASH</option>
                          <option value="UPI">UPI</option>
                          <option value="BANK">BANK</option>
                        </select>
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
                          rows={2}
                          value={accountDetails?.address || ''}
                          placeholder="Address will appear after account is loaded..."
                          className="w-full px-4 py-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-600 text-sm cursor-default resize-none"
                        />
                      </FieldWrapper>
                    </div>
                  </div>
                </div>

                {/* ── COLUMN 2: Loan Detail Summary (spans 3 columns if panel open, otherwise 5) ── */}
                <div className={`${showCurColPanel ? 'lg:col-span-3' : 'lg:col-span-5'} space-y-3 flex flex-col transition-all duration-300`}>
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-widest text-slate-400 border-b border-slate-100 pb-1.5">
                      Loan Summary
                    </h3>
                  </div>
                  <div className="flex-1 mt-3">
                    <LoanSummary
                      accountDetails={accountDetails}
                      totalLoan={totalLoan}
                      paidAmountVal={paidAmountVal}
                      balanceVal={balanceVal}
                      formatDate={formatDate}
                      closeDateStr={closeDateStr}
                      fmt={fmt}
                    />
                  </div>
                </div>

                {/* ── COLUMN 3 (RIGHT): Current Collection Inline Panel (spans 4 columns, renders only if open) ── */}
                {showCurColPanel && (
                  <div className="lg:col-span-4 space-y-3 flex flex-col animate-in slide-in-from-right duration-300">
                    <div className="flex-1">
                      <CurrentCollectionPanel
                        isFetching={isFetchingCurCol}
                        curColData={curColData}
                        collectionDate={collectionDate}
                        fmt={fmt}
                      />
                    </div>
                  </div>
                )}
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
                      className="flex items-center gap-2 px-5 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-semibold hover:bg-slate-50 transition-all text-sm disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                    >
                      <ChevronLeft size={16} />
                      Prev
                    </button>
                    <button
                      type="button"
                      onClick={handleNext}
                      disabled={!lineNo || activeAccounts.length === 0}
                      className="flex items-center gap-2 px-5 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-semibold hover:bg-slate-50 transition-all text-sm disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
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
                      className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-100 text-slate-700 font-semibold hover:bg-slate-200 transition-all text-sm disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                    >
                      <ReceiptText size={16} />
                      Pay Details
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowCurColPanel(!showCurColPanel)}
                      className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-semibold transition-all text-sm cursor-pointer border ${
                        showCurColPanel
                          ? 'bg-blue-600 text-white border-blue-600 hover:bg-blue-700 shadow-md shadow-blue-500/25'
                          : 'bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100'
                      }`}
                    >
                      <Banknote size={16} />
                      Cur Col
                    </button>
                    <button
                      ref={saveBtnRef}
                      type="button"
                      onClick={handleSave}
                      disabled={isSaving || !accountDetails}
                      className="flex items-center gap-2 px-7 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 text-white font-semibold hover:from-emerald-600 hover:to-teal-700 transition-all shadow-lg shadow-emerald-500/20 disabled:opacity-50 text-sm cursor-pointer focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 focus:scale-[1.02] active:scale-[0.98]"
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
      <HistoryModal
        isOpen={isHistoryModalOpen}
        onClose={() => setIsHistoryModalOpen(false)}
        isFetching={isFetchingHistory}
        historyList={historyList}
        accountDetails={accountDetails}
        formatDate={formatDate}
        fmt={fmt}
      />
    </LocalizationProvider>
  );
}
