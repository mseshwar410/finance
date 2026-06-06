import React, { useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import dayjs from 'dayjs';
import {
  Search,
  Lock,
  Calendar,
  Hash,
  CreditCard,
  User,
  Activity,
  AlertTriangle,
  CheckCircle,
  HelpCircle,
  X
} from 'lucide-react';
import {
  useLazySearchAccountByNumberQuery,
  useGetLinesQuery,
  useCloseLoanAccountMutation
} from '~services/apiSlice';

// ─────────────────────────────── helper component ─────────────────────────────
function SummaryRow({ label, value, highlight = false, alert = false }) {
  return (
    <div className="flex items-center justify-between py-2.5 border-b border-slate-100 last:border-0">
      <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">{label}</span>
      <span className={`font-bold text-sm ${
        alert ? 'text-rose-600' : highlight ? 'text-emerald-600' : 'text-slate-800'
      }`}>
        {value}
      </span>
    </div>
  );
}

export default function AccountClose() {
  const [triggerSearch, { isFetching: isSearching }] = useLazySearchAccountByNumberQuery();
  const { data: dbLines } = useGetLinesQuery();
  const [closeAccount, { isLoading: isClosing }] = useCloseLoanAccountMutation();

  // ── Form State ──
  const [lineNo, setLineNo] = useState('');
  const [accountNoSuffix, setAccountNoSuffix] = useState('');
  const [accountDetails, setAccountDetails] = useState(null);
  const [errors, setErrors] = useState({});

  // ── Confirmation Modal State ──
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);

  // Parse lines for select dropdown
  const rawLines = dbLines?.data || dbLines;
  const lineOptions = Array.isArray(rawLines)
    ? rawLines.map((l) => ({
        value: String(l.lineNumber),
        label: `${l.lineName} (Line ${l.lineNumber})`,
      }))
    : [];

  const handleLineChange = (e) => {
    setLineNo(e.target.value);
    setAccountNoSuffix('');
    setAccountDetails(null);
    setErrors({});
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

    const fullAccNo = `${lineNo}${accountNoSuffix.padStart(3, '0')}`;
    try {
      const raw = await triggerSearch(fullAccNo).unwrap();
      const res = raw?.data || raw;
      setAccountDetails(res);
      if (res.accountNo && lineNo) {
        const suffix = res.accountNo.substring(lineNo.length);
        setAccountNoSuffix(suffix);
      }
      setErrors({});
      toast.success(`Account ${fullAccNo} loaded successfully!`);
    } catch (err) {
      setAccountDetails(null);
      setErrors({ accountNo: err?.data?.message || 'Account not found.' });
      toast.error('Account not found.');
    }
  }, [lineNo, accountNoSuffix, triggerSearch]);

  const handleCloseTrigger = () => {
    if (!accountDetails) return;
    setIsConfirmOpen(true);
  };

  const handleConfirmClose = async () => {
    setIsConfirmOpen(false);
    try {
      await closeAccount(accountDetails.id).unwrap();
      toast.success(`Account ${accountDetails.accountNo} closed successfully!`);
      // Reset form
      setLineNo('');
      setAccountNoSuffix('');
      setAccountDetails(null);
      setErrors({});
    } catch (err) {
      toast.error(err?.data?.message || 'Failed to close account.');
    }
  };

  // ── calculations ──
  const fmt = (v) => (v !== undefined && v !== null ? Number(v).toLocaleString('en-IN') : '0');

  const totalLoan = accountDetails
    ? (accountDetails.loanAmount ?? 0) + (accountDetails.interestAmount ?? 0)
    : 0;

  const paidAmountVal = accountDetails?.paidAmount ?? 0;
  const balanceVal = accountDetails ? totalLoan - paidAmountVal : 0;

  const openDateStr = accountDetails?.openDate ? dayjs(accountDetails.openDate).format('DD/MM/YYYY') : '—';
  const closeDateStr = accountDetails?.openDate
    ? dayjs(accountDetails.openDate).add(accountDetails.noOfDue, 'day').format('DD/MM/YYYY')
    : '—';

  return (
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
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Line No */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-slate-600 flex items-center gap-1.5">
                <Hash className="text-slate-400" size={13} />
                <span>Line No</span>
                <span className="text-red-500">*</span>
              </label>
              <select
                value={lineNo}
                onChange={handleLineChange}
                className={`w-full px-4 py-3 rounded-xl border text-slate-800 text-sm outline-none focus:ring-2 focus:border-transparent ${
                  errors.lineNo ? 'border-red-300 bg-red-50 focus:ring-red-400' : 'border-slate-300 bg-white focus:ring-blue-500'
                }`}
              >
                <option value="">Select Line</option>
                {lineOptions.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
              {errors.lineNo && <span className="text-xs text-red-500 mt-0.5">⚠ {errors.lineNo}</span>}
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
                  placeholder={lineNo ? `Line ${lineNo} suffix (e.g. 1)` : "Select Line No first"}
                  onChange={(e) => {
                    setAccountNoSuffix(e.target.value.replace(/\D/g, ''));
                    setErrors((p) => ({ ...p, accountNo: undefined }));
                    setAccountDetails(null);
                  }}
                  onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                  className={`w-full px-4 py-3 pr-12 rounded-xl border text-slate-800 text-sm outline-none focus:ring-2 focus:border-transparent ${
                    !lineNo ? 'border-slate-200 bg-slate-50 text-slate-400 cursor-not-allowed select-none' :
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
                  <h4 className="font-bold text-slate-800 text-sm">Account Status: {accountDetails.status}</h4>
                  <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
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

              {/* Action Buttons */}
              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  onClick={handleCloseTrigger}
                  disabled={isClosing}
                  className="w-full sm:w-auto px-8 py-3 rounded-xl bg-gradient-to-r from-rose-500 to-red-600 hover:from-rose-600 hover:to-red-700 text-white font-bold transition-all shadow-lg shadow-red-500/20 text-sm"
                >
                  Close Account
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

      {/* ─────────────────────────────── CONFIRMATION MODAL ─────────────────────────────── */}
      {isConfirmOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50">
              <div className="flex items-center gap-2 text-rose-600">
                <AlertTriangle size={20} />
                <h3 className="font-bold text-slate-800 text-base">Confirm Closure</h3>
              </div>
              <button
                onClick={() => setIsConfirmOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
              >
                <X size={20} />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-4">
              <p className="text-sm text-slate-600 leading-relaxed">
                Are you sure you want to close account <strong className="text-slate-800">{accountDetails?.accountNo}</strong>?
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
                onClick={() => setIsConfirmOpen(false)}
                className="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-semibold hover:bg-slate-50 text-sm transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmClose}
                className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-sm transition-all shadow-md shadow-rose-500/10"
              >
                Confirm Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
