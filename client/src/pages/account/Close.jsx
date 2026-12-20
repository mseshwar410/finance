import React, { useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import dayjs from 'dayjs';
import customParseFormat from 'dayjs/plugin/customParseFormat';
dayjs.extend(customParseFormat);

import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { Search, Lock, Calendar, Hash, CreditCard, User, Activity, AlertTriangle, CheckCircle, CheckCircle2, HelpCircle, X, Loader2, RotateCcw, PlusCircle } from 'lucide-react';
import { useLazySearchAccountByNumberQuery, useCloseLoanAccountMutation, useReopenLoanAccountMutation } from '~services/apiSlice';
import { LineSelect } from '~components/forms';
import { isValidAccountNo, getAccountNoRangeErrorMessage } from '../../utils/accountNoValidator';

// ─────────────────────────────── helper component ─────────────────────────────
function SummaryRow({ label, value, highlight = false, alert = false }) {
  return (
    <div className="flex items-center justify-between py-2.5 border-b border-slate-100 last:border-0">
      <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">{label}</span>
      <span className={`font-bold text-sm ${alert ? 'text-rose-600' : highlight ? 'text-emerald-600' : 'text-slate-800'
        }`}>
        {value}
      </span>
    </div>
  );
}

export default function AccountClose() {
  const navigate = useNavigate();
  const [triggerSearch, { isFetching: isSearching }] = useLazySearchAccountByNumberQuery();
  const [closeAccount, { isLoading: isClosing }] = useCloseLoanAccountMutation();
  const [reopenAccount, { isLoading: isReopening }] = useReopenLoanAccountMutation();

  // ── Form State ──
  const [lineNo, setLineNo] = useState('');
  const [accountNoSuffix, setAccountNoSuffix] = useState('');
  const [accountDetails, setAccountDetails] = useState(null);
  const [errors, setErrors] = useState({});
  const [adjType, setAdjType] = useState('discount');
  const [adjAmount, setAdjAmount] = useState('');
  const [closeDate, setCloseDate] = useState(dayjs().format('DD-MM-YYYY'));

  // ── Modal State ('CONFIRM' | 'POST_CLOSE' | null) ──
  const [modalStep, setModalStep] = useState(null);
  const [closedAccountSnapshot, setClosedAccountSnapshot] = useState(null);

  const resetForm = useCallback(() => {
    setLineNo('');
    setAccountNoSuffix('');
    setAccountDetails(null);
    setErrors({});
    setAdjType('discount');
    setAdjAmount('');
    setCloseDate(dayjs().format('DD-MM-YYYY'));
  }, []);

  const handleLineChange = (e) => {
    setLineNo(e.target.value);
    setAccountNoSuffix('');
    setAccountDetails(null);
    setErrors({});
    setAdjType('discount');
    setAdjAmount('');
    setCloseDate(dayjs().format('DD-MM-YYYY'));
  };

  const handleSearch = useCallback(async () => {
    if (!lineNo) {
      setErrors((p) => ({ ...p, lineNo: 'Select Line No first' }));
      return;
    }
    if (!accountNoSuffix) {
      setErrors((p) => ({ ...p, accountNo: 'Required' }));
      return;
    }

    if (!isValidAccountNo(null, accountNoSuffix)) {
      setErrors({ accountNo: getAccountNoRangeErrorMessage() });
      return;
    }

    try {
      const raw = await triggerSearch({ accountNo: accountNoSuffix, lineNumber: lineNo }).unwrap();
      const res = raw?.data || raw;
      if (!res || String(res.status || '').toUpperCase() !== 'ACTIVE') {
        setAccountDetails(null);
        setErrors({ accountNo: 'Account not active' });
        toast.error('Account not active');
        setAdjType('discount');
        setAdjAmount('');
        return;
      }
      setAccountDetails(res);
      if (res.accountNo) {
        setAccountNoSuffix(String(res.accountNo));
      }
      setErrors({});
      setAdjType('discount');
      setAdjAmount('');
      toast.success(`Account ${accountNoSuffix} loaded successfully!`);
    } catch (err) {
      setAccountDetails(null);
      setErrors({ accountNo: err?.data?.message || 'Account not found.' });
      toast.error('Account not found.');
      setAdjType('discount');
      setAdjAmount('');
    }
  }, [lineNo, accountNoSuffix, triggerSearch]);

  const handleCloseTrigger = () => {
    if (!accountDetails) return;
    setModalStep('CONFIRM');
  };

  const adjAmountNum = parseInt(adjAmount, 10) || 0;

  const handleConfirmClose = async () => {
    try {
      const formattedDate = dayjs(closeDate, 'DD-MM-YYYY').format('YYYY-MM-DD');
      const payload = { id: accountDetails.id, closedDate: formattedDate };
      if (adjAmountNum > 0) {
        if (adjType === 'discount') {
          payload.discount = adjAmountNum;
        } else {
          payload.penalty = adjAmountNum;
        }
      }
      await closeAccount(payload).unwrap();
      const snapshot = { ...accountDetails };
      setClosedAccountSnapshot(snapshot);
      setModalStep('POST_CLOSE');
      toast.success(`Account ${snapshot.accountNo} closed successfully!`);
    } catch (err) {
      toast.error(err?.data?.message || 'Failed to close account.');
    }
  };

  const handleReopenFromModal = async () => {
    if (!closedAccountSnapshot?.id) return;
    try {
      await reopenAccount(closedAccountSnapshot.id).unwrap();
      toast.success(`Account ${closedAccountSnapshot.accountNo} reopened successfully!`);
      setModalStep(null);
      setClosedAccountSnapshot(null);
      resetForm();
    } catch (reopenErr) {
      toast.error(reopenErr?.data?.message || 'Failed to reopen account.');
    }
  };

  const handleNewFromModal = () => {
    const snap = closedAccountSnapshot;
    setModalStep(null);
    setClosedAccountSnapshot(null);
    resetForm();
    navigate('/account/open', {
      state: {
        formData: {
          accountType: 'RENEWAL',
          customerId: snap.customerCode || snap.customerId || snap.customer?.customerCode || '',
          lineNo: String(snap.lineNumber || snap.lineNo || ''),
          accountNo: String(snap.accountNo || ''),
          loanAmount: snap.loanAmount || '',
          interestAmount: snap.interestAmount || '',
          processingAmount: snap.processingAmount || 0,
          dueAmount: snap.dueAmount || '',
          noOfDue: snap.noOfDue || '',
          loanType: snap.loanType || 'Daily',
          weeklyDay: snap.weeklyDay || '',
          previousCustomerAcNo: String(snap.accountNo || ''),
          openDate: dayjs().format('DD-MM-YYYY'),
          closedDate: dayjs(closeDate, 'DD-MM-YYYY').format('YYYY-MM-DD'),
          overDueDays: snap.overDueDays || 100,
        }
      }
    });
  };

  const handleFinishClose = () => {
    setModalStep(null);
    setClosedAccountSnapshot(null);
    resetForm();
  };

  // ── calculations ──
  const fmt = (v) => (v !== undefined && v !== null ? Number(v).toLocaleString('en-IN') : '0');

  const totalLoan = accountDetails
    ? (accountDetails.loanAmount ?? 0) + (accountDetails.interestAmount ?? 0)
    : 0;

  const paidAmountVal = accountDetails?.paidAmount ?? 0;
  const balanceVal = accountDetails ? totalLoan - paidAmountVal : 0;
  const adjustedBalance = adjType === 'discount'
    ? Math.max(0, balanceVal - adjAmountNum)
    : balanceVal + adjAmountNum;

  const openDateStr = accountDetails?.openDate ? dayjs(accountDetails.openDate).format('DD-MM-YYYY') : '—';
  const closeDateStr = accountDetails?.openDate
    ? dayjs(accountDetails.openDate).add(accountDetails.noOfDue, 'day').format('DD-MM-YYYY')
    : '—';

  return (
    <LocalizationProvider dateAdapter={AdapterDayjs}>
      <div className="bg-gradient-to-br from-slate-50 to-slate-100 p-3 sm:p-4 min-h-screen">
        <div className="max-w-3xl mx-auto bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
          {/* Header banner */}
          <div className="flex items-center gap-3 px-5 py-4 border-b border-slate-100 bg-slate-50">
            <div className="bg-gradient-to-r from-rose-500 to-red-500 p-2.5 rounded-xl text-white">
              <Lock size={18} />
            </div>
            <div>
              <h1 className="text-base font-bold text-slate-800">Close Account</h1>
              <p className="text-slate-500 text-xs">Verify balance and permanently close the active loan account</p>
            </div>
          </div>

          <div className="p-5 space-y-5">
            {/* Inputs Section */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Line No */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-slate-600 flex items-center gap-1.5">
                  <Hash className="text-slate-400" size={13} />
                  <span>Line No</span>
                  <span className="text-red-500">*</span>
                </label>
                <LineSelect
                  value={lineNo}
                  onChange={handleLineChange}
                  error={errors.lineNo}
                  placeholder="Select Line"
                />
              </div>

              {/* Close Date */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-slate-600 flex items-center gap-1.5">
                  <Calendar className="text-slate-400" size={13} />
                  <span>Close Date</span>
                  <span className="text-red-500">*</span>
                </label>
                <DatePicker
                  value={closeDate ? dayjs(closeDate, 'DD-MM-YYYY') : null}
                  format="DD/MM/YYYY"
                  onChange={(v) => {
                    setCloseDate(v ? v.format('DD-MM-YYYY') : '');
                  }}
                  slotProps={{
                    textField: {
                      size: 'small',
                      fullWidth: true,
                      sx: {
                        '& .MuiOutlinedInput-root': {
                          borderRadius: '12px',
                          height: '48px',
                          backgroundColor: 'white',
                          fontFamily: 'inherit',
                          fontSize: '0.875rem',
                          '& fieldset': {
                            borderColor: '#cbd5e1',
                          },
                          '&:hover fieldset': {
                            borderColor: '#3b82f6',
                          },
                          '&.Mui-focused fieldset': {
                            borderColor: '#3b82f6',
                            borderWidth: '1px',
                          },
                        },
                        '& .MuiInputBase-input': {
                          padding: '12px 16px',
                          color: '#1e293b',
                          fontWeight: 600,
                          fontFamily: 'inherit',
                        },
                      },
                    },
                  }}
                />
              </div>

              {/* Account No */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-slate-600 flex items-center gap-1.5">
                  <CreditCard className="text-slate-400" size={13} />
                  <span>Account No</span>
                  <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <input
                    type="text"
                    value={accountNoSuffix}
                    disabled={!lineNo}
                    maxLength={3}
                    placeholder={lineNo ? "e.g. 7" : "Select Line No first"}
                    onChange={(e) => {
                      setAccountNoSuffix(e.target.value.replace(/\D/g, ''));
                      setErrors((p) => ({ ...p, accountNo: undefined }));
                      setAccountDetails(null);
                    }}
                    onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                    className={`w-full px-4 py-3 pr-12 rounded-xl border text-slate-800 text-sm outline-none focus:ring-2 focus:border-transparent ${!lineNo ? 'border-slate-200 bg-slate-50 text-slate-400 cursor-not-allowed select-none' :
                      errors.accountNo ? 'border-red-300 bg-red-50 focus:ring-red-400' : 'border-slate-300 bg-white focus:ring-blue-500'
                      }`}
                  />
                  <button
                    type="button"
                    onClick={handleSearch}
                    disabled={isSearching || !lineNo}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-600 transition-colors disabled:opacity-50"
                  >
                    <Search size={15} />
                  </button>
                </div>
                {errors.accountNo && <span className="text-xs text-red-500 mt-0.5">⚠ {errors.accountNo}</span>}
              </div>
            </div>

            {/* Details Section */}
            {accountDetails ? (
              <div className="space-y-4">
                <h3 className="text-xs font-bold uppercase tracking-widest text-slate-400 border-b border-slate-100 pb-1.5">
                  Account Summary
                </h3>

                {/* Status Banner */}
                <div className="bg-amber-50 border border-amber-200 rounded-xl p-3.5 flex items-start gap-3">
                  <Activity className="text-amber-600 mt-0.5 flex-shrink-0" size={18} />
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4 className="font-bold text-slate-800 text-sm">Account Status:</h4>
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-black uppercase tracking-wider bg-emerald-100 text-emerald-700 border border-emerald-300 shadow-2xs">
                        {accountDetails.status}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                      Verify that the customer has cleared all pending dues before executing closure. This action will release the account number for reuse.
                    </p>
                  </div>
                </div>

                {/* Info Table */}
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-0.5">
                  <SummaryRow label="Customer Name" value={accountDetails.customerName || accountDetails.customerCode} />
                  <SummaryRow label="Account Number" value={accountDetails.accountNo} />
                  <SummaryRow label="Line Number" value={`Line ${accountDetails.lineNumber}`} />

                  {/* Dates row */}
                  <div className="grid grid-cols-2 gap-4 py-3 border-b border-slate-100">
                    <div>
                      <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Open Date</p>
                      <p className="text-sm font-bold text-slate-800 mt-0.5">{openDateStr}</p>
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Close Date</p>
                      <p className="text-sm font-bold text-slate-800 mt-0.5">{closeDateStr}</p>
                    </div>
                  </div>

                  <SummaryRow label="Total Loan Amount" value={`₹${fmt(totalLoan)}`} />
                  <SummaryRow label="Paid Amount" value={`₹${fmt(paidAmountVal)}`} highlight />
                  <SummaryRow label="Balance Amount" value={`₹${fmt(balanceVal)}`} alert={balanceVal > 0} />
                </div>

                {/* Closure Settings */}
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                    <span>Closure Settings</span>
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Adjustment Type */}
                    <div className="flex flex-col gap-1.5">
                      <label className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide">Adjustment Type</label>
                      <select
                        value={adjType}
                        onChange={(e) => {
                          setAdjType(e.target.value);
                          setAdjAmount('');
                        }}
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-800 text-xs outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all font-semibold"
                      >
                        <option value="discount">Discount (Reduction)</option>
                        <option value="penalty">Penalty (Addition)</option>
                      </select>
                    </div>

                    {/* Adjustment Amount */}
                    <div className="flex flex-col gap-1.5">
                      <label className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide">Adjustment Amount</label>
                      <input
                        type="text"
                        value={adjAmount}
                        placeholder="0"
                        onKeyDown={(e) => {
                          if (e.key === '.') e.preventDefault();
                        }}
                        onChange={(e) => {
                          const val = e.target.value.replace(/\D/g, '');
                          setAdjAmount(val);
                        }}
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-800 text-xs outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all font-bold"
                      />
                    </div>
                  </div>
                  {adjAmountNum > 0 && (
                    <div className="pt-2.5 border-t border-slate-200/60 flex justify-between items-center text-xs font-semibold">
                      <span className="text-slate-500 uppercase tracking-wide">Adjusted Balance:</span>
                      <span className={`font-extrabold text-sm ${adjustedBalance > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                        ₹{fmt(adjustedBalance)}
                      </span>
                    </div>
                  )}
                </div>

                {/* Action Buttons */}
                <div className="flex justify-end pt-2">
                  <button
                    type="button"
                    onClick={handleCloseTrigger}
                    disabled={isClosing}
                    className="w-full sm:w-auto px-8 py-3 rounded-xl bg-gradient-to-r from-rose-500 to-red-600 hover:from-rose-600 hover:to-red-700 text-white font-bold transition-all shadow-lg shadow-red-500/20 text-sm flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isClosing ? (
                      <>
                        <Loader2 className="animate-spin" size={16} />
                        Closing...
                      </>
                    ) : (
                      'Close Account'
                    )}
                  </button>
                </div>
              </div>
            ) : (
              /* Empty State */
              <div className="flex flex-col items-center justify-center py-16 text-center border-2 border-dashed border-slate-200 rounded-2xl p-5">
                <div className="w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center mb-3">
                  <Lock className="text-slate-400 animate-pulse" size={22} />
                </div>
                <p className="font-semibold text-slate-600 text-sm">No Account Selected</p>
                <p className="text-xs text-slate-400 mt-1 max-w-sm leading-relaxed">
                  Choose a Line No, input the Account No suffix (e.g. 19) and press search to query account balance.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* ─────────────────────────────── CONFIRMATION & POST-CLOSE MODALS ─────────────────────────────── */}
        {modalStep === 'CONFIRM' && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
            <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-200">
              {/* Modal Header */}
              <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50">
                <div className="flex items-center gap-2 text-rose-600">
                  <AlertTriangle size={20} />
                  <h3 className="font-bold text-slate-800 text-base">Confirm Closure</h3>
                </div>
                <button
                  onClick={() => setModalStep(null)}
                  className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
                >
                  <X size={20} />
                </button>
              </div>

              {/* Modal Body */}
              <div className="p-6 space-y-4">
                <p className="text-sm text-slate-600 leading-relaxed">
                  Are you sure you want to close account <strong className="text-slate-800">{accountDetails?.accountNo}</strong> on <strong className="text-slate-800">{closeDate}</strong>?
                </p>

                {balanceVal > 0 ? (
                  <div className="bg-rose-50 border border-rose-200 rounded-xl p-3 flex gap-2.5">
                    <AlertTriangle className="text-rose-600 mt-0.5 flex-shrink-0" size={16} />
                    <div>
                      <h4 className="font-bold text-rose-800 text-xs uppercase tracking-wide">Warning: Pending Balance</h4>
                      <p className="text-rose-700 text-xs mt-0.5 font-semibold">
                        This account has a pending balance of <strong>₹{fmt(balanceVal)}</strong>. Closing it will write off the remaining dues.
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 flex gap-2.5">
                    <CheckCircle className="text-emerald-600 mt-0.5 flex-shrink-0" size={16} />
                    <div>
                      <h4 className="font-bold text-emerald-800 text-xs uppercase tracking-wide">Clear Balance</h4>
                      <p className="text-emerald-700 text-xs mt-0.5 font-semibold">
                        All dues are fully settled. It is safe to close this account.
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {/* Modal Actions */}
              <div className="flex justify-end gap-2.5 px-6 py-4 border-t border-slate-100 bg-slate-50">
                <button
                  type="button"
                  onClick={() => setModalStep(null)}
                  className="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-semibold hover:bg-slate-50 text-sm transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmClose}
                  disabled={isClosing}
                  className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-sm transition-all shadow-md shadow-rose-500/10 flex items-center gap-1.5"
                >
                  {isClosing && <Loader2 size={15} className="animate-spin" />}
                  Confirm Close
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Post-Closure Options Modal */}
        {modalStep === 'POST_CLOSE' && closedAccountSnapshot && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
            <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-lg overflow-hidden animate-in zoom-in-95 duration-200">
              {/* Modal Header */}
              <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-emerald-50/60">
                <div className="flex items-center gap-2.5 text-emerald-600">
                  <CheckCircle2 size={22} className="text-emerald-600 flex-shrink-0" />
                  <div>
                    <h3 className="font-bold text-slate-800 text-base leading-tight">Account Closed</h3>
                    <p className="text-xs text-slate-500 font-medium">Account #{closedAccountSnapshot.accountNo} has been closed</p>
                  </div>
                </div>
                <button
                  onClick={handleFinishClose}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Modal Body */}
              <div className="p-6 space-y-4">
                <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3.5 space-y-1.5 text-xs text-slate-600">
                  <div className="flex justify-between">
                    <span className="font-semibold text-slate-500">Customer:</span>
                    <span className="font-bold text-slate-800">{closedAccountSnapshot.customerName || closedAccountSnapshot.customerCode}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="font-semibold text-slate-500">Line Number:</span>
                    <span className="font-bold text-slate-800">Line {closedAccountSnapshot.lineNumber}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="font-semibold text-slate-500">Total Settled:</span>
                    <span className="font-bold text-emerald-600">₹{fmt(closedAccountSnapshot.paidAmount || (closedAccountSnapshot.loanAmount + (closedAccountSnapshot.interestAmount || 0)))}</span>
                  </div>
                </div>

                <p className="text-xs font-semibold text-slate-600 uppercase tracking-wider">
                  Select Next Action:
                </p>

                {/* Options Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {/* Reopen Option */}
                  <div className="p-4 rounded-xl border-2 border-amber-200 bg-amber-50/40 hover:bg-amber-50 hover:border-amber-400 transition-all flex flex-col justify-between group">
                    <div className="space-y-1.5">
                      <div className="w-9 h-9 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center group-hover:scale-105 transition-transform">
                        <RotateCcw size={18} />
                      </div>
                      <h4 className="font-bold text-sm text-slate-800">Reopen</h4>
                      <p className="text-xs text-slate-500 leading-relaxed">
                        Undo this closure and immediately restore the account to active status.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleReopenFromModal}
                      disabled={isReopening}
                      className="mt-4 w-full py-2.5 px-3 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-sm transition-all disabled:opacity-50"
                    >
                      {isReopening ? (
                        <>
                          <Loader2 className="animate-spin" size={14} />
                          Reopening...
                        </>
                      ) : (
                        <>
                          <RotateCcw size={14} />
                          Reopen Account
                        </>
                      )}
                    </button>
                  </div>

                  {/* New Option */}
                  <div className="p-4 rounded-xl border-2 border-blue-200 bg-blue-50/40 hover:bg-blue-50 hover:border-blue-400 transition-all flex flex-col justify-between group">
                    <div className="space-y-1.5">
                      <div className="w-9 h-9 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center group-hover:scale-105 transition-transform">
                        <PlusCircle size={18} />
                      </div>
                      <h4 className="font-bold text-sm text-slate-800">New Account</h4>
                      <p className="text-xs text-slate-500 leading-relaxed">
                        Leave closed and pre-fill a new account with historical data.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleNewFromModal}
                      className="mt-4 w-full py-2.5 px-3 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-sm transition-all"
                    >
                      <PlusCircle size={14} />
                      New Loan
                    </button>
                  </div>
                </div>
              </div>

              {/* Modal Footer */}
              <div className="flex justify-end px-6 py-3.5 border-t border-slate-100 bg-slate-50">
                <button
                  type="button"
                  onClick={handleFinishClose}
                  className="px-5 py-2 rounded-xl text-slate-600 font-semibold hover:bg-slate-200/70 text-xs transition-colors"
                >
                  Done (Keep Closed)
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </LocalizationProvider>
  );
}
