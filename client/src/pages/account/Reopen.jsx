import React, { useState, useCallback } from 'react';
import { toast } from 'sonner';
import dayjs from 'dayjs';
import { RotateCcw, Search, User, Calendar, Hash, CheckCircle, AlertCircle, Loader2 } from 'lucide-react';
import { useLazySearchAccountByNumberQuery, useReopenLoanAccountMutation } from '~services/apiSlice';
import { LineSelect } from '~components/forms';
import { isValidAccountNo, getAccountNoRangeErrorMessage } from '../../utils/accountNoValidator';

export default function AccountReopen() {
  const [triggerSearch, { isFetching: isSearching }] = useLazySearchAccountByNumberQuery();
  const [reopenAccount, { isLoading: isReopening }] = useReopenLoanAccountMutation();

  const [lineNo, setLineNo] = useState('');
  const [accountNoSuffix, setAccountNoSuffix] = useState('');
  const [accountDetails, setAccountDetails] = useState(null);
  const [errors, setErrors] = useState({});
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);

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

    if (!isValidAccountNo(null, accountNoSuffix)) {
      setErrors({ accountNo: getAccountNoRangeErrorMessage() });
      return;
    }

    try {
      const raw = await triggerSearch({ accountNo: accountNoSuffix, lineNumber: lineNo }).unwrap();
      const res = raw?.data || raw;
      setAccountDetails(res);
      if (res.accountNo) {
        setAccountNoSuffix(String(res.accountNo));
      }
      setErrors({});
      if (res.status === 'ACTIVE') {
        toast.info(`Account ${accountNoSuffix} is currently ACTIVE.`);
      } else {
        toast.success(`Closed Account ${accountNoSuffix} loaded.`);
      }
    } catch (err) {
      setAccountDetails(null);
      setErrors({ accountNo: err?.data?.message || 'Account not found.' });
      toast.error('Account not found.');
    }
  }, [lineNo, accountNoSuffix, triggerSearch]);

  const handleConfirmReopen = async () => {
    if (!accountDetails?.id) return;
    setIsConfirmOpen(false);

    try {
      await reopenAccount(accountDetails.id).unwrap();
      toast.success(`Account ${accountDetails.accountNo} reopened successfully!`);
      // Refresh details
      const raw = await triggerSearch({ accountNo: accountDetails.accountNo, lineNumber: lineNo }).unwrap();
      setAccountDetails(raw?.data || raw);
    } catch (err) {
      toast.error(err?.data?.message || 'Failed to reopen account.');
    }
  };

  const fmt = (v) => (v !== undefined && v !== null ? Number(v).toLocaleString('en-IN') : '0');
  const totalLoan = accountDetails ? (accountDetails.loanAmount ?? 0) + (accountDetails.interestAmount ?? 0) : 0;
  const paidAmountVal = accountDetails?.paidAmount ?? 0;
  const balanceVal = accountDetails ? Math.max(0, totalLoan - paidAmountVal) : 0;

  return (
    <div className="bg-gradient-to-br from-slate-50 to-slate-100 p-3 sm:p-4 min-h-screen">
      <div className="max-w-3xl mx-auto bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        {/* Header */}
        <div className="flex items-center gap-3 px-5 py-4 border-b border-slate-100 bg-slate-50">
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 flex items-center justify-center text-amber-600">
            <RotateCcw size={20} />
          </div>
          <div>
            <h1 className="text-base sm:text-lg font-bold text-slate-800">Account Reopen</h1>
            <p className="text-xs text-slate-500">Restore closed accounts and preserve complete historical collection records</p>
          </div>
        </div>

        <div className="p-5 space-y-6">
          {/* Search Controls */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
            <div className="sm:col-span-5">
              <label className="block text-xs font-semibold text-slate-600 mb-1">Line Number</label>
              <LineSelect
                value={lineNo}
                onChange={handleLineChange}
                error={errors.lineNo}
              />
            </div>

            <div className="sm:col-span-4">
              <label className="block text-xs font-semibold text-slate-600 mb-1">Account Number</label>
              <input
                type="text"
                placeholder="e.g. 565"
                value={accountNoSuffix}
                onChange={(e) => {
                  setAccountNoSuffix(e.target.value);
                  setErrors((p) => ({ ...p, accountNo: '' }));
                }}
                onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                className={`w-full h-10 px-3 text-sm rounded-lg border ${
                  errors.accountNo ? 'border-rose-400 bg-rose-50' : 'border-slate-300'
                } focus:outline-none focus:ring-2 focus:ring-amber-500`}
              />
              {errors.accountNo && <p className="text-[11px] text-rose-500 mt-1">{errors.accountNo}</p>}
            </div>

            <div className="sm:col-span-3">
              <button
                type="button"
                onClick={handleSearch}
                disabled={isSearching}
                className="w-full h-10 bg-amber-600 hover:bg-amber-700 text-white font-semibold text-xs rounded-lg flex items-center justify-center gap-1.5 transition disabled:opacity-50"
              >
                {isSearching ? <Loader2 size={15} className="animate-spin" /> : <Search size={15} />}
                Search
              </button>
            </div>
          </div>

          {/* Account Details Card */}
          {accountDetails && (
            <div className="border border-slate-200 rounded-xl overflow-hidden shadow-sm">
              <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <Hash size={16} className="text-amber-600" />
                  <span className="font-extrabold text-slate-800 text-sm">
                    Account #{accountDetails.accountNo} — {accountDetails.customerName || accountDetails.customer?.name}
                  </span>
                </div>
                <span className={`px-2.5 py-0.5 rounded-full text-xs font-black ${
                  accountDetails.status === 'CLOSED' ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-700'
                }`}>
                  {accountDetails.status}
                </span>
              </div>

              <div className="p-4 grid grid-cols-2 sm:grid-cols-4 gap-3 bg-white text-xs">
                <div>
                  <span className="text-slate-400 block font-semibold">Customer ID</span>
                  <span className="font-bold text-slate-700">{accountDetails.customerCode}</span>
                </div>
                <div>
                  <span className="text-slate-400 block font-semibold">Total Loan</span>
                  <span className="font-bold text-slate-700">₹{fmt(totalLoan)}</span>
                </div>
                <div>
                  <span className="text-slate-400 block font-semibold">Historical Paid</span>
                  <span className="font-bold text-indigo-600">₹{fmt(paidAmountVal)}</span>
                </div>
                <div>
                  <span className="text-slate-400 block font-semibold">Remaining Balance</span>
                  <span className="font-bold text-rose-600">₹{fmt(balanceVal)}</span>
                </div>
              </div>

              {/* Action Footer */}
              <div className="p-4 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row justify-between items-center gap-3">
                {accountDetails.status === 'CLOSED' ? (
                  <>
                    <p className="text-xs text-slate-500">
                      Reopening will restore this account to <span className="font-bold text-emerald-600">ACTIVE</span> status with its entire collection history intact.
                    </p>
                    <button
                      type="button"
                      onClick={() => setIsConfirmOpen(true)}
                      disabled={isReopening}
                      className="px-5 py-2.5 bg-amber-600 hover:bg-amber-700 text-white text-xs font-black rounded-lg flex items-center gap-1.5 shadow transition disabled:opacity-50"
                    >
                      {isReopening ? <Loader2 size={14} className="animate-spin" /> : <RotateCcw size={14} />}
                      Reopen Account
                    </button>
                  </>
                ) : (
                  <div className="flex items-center gap-2 text-xs text-emerald-700">
                    <CheckCircle size={16} />
                    <span>This account is currently active and can accept collections.</span>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Confirmation Modal */}
      {isConfirmOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-xl max-w-sm w-full p-5 shadow-2xl space-y-4">
            <div className="flex items-center gap-3 text-amber-600">
              <RotateCcw size={22} />
              <h3 className="font-bold text-base text-slate-800">Confirm Account Reopen</h3>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Are you sure you want to reopen account <span className="font-bold text-slate-900">#{accountDetails?.accountNo}</span> for <span className="font-bold text-slate-900">{accountDetails?.customerName || accountDetails?.customer?.name}</span>?
              <br /><br />
              All historical payments, installments, and ledger history will be strictly restored.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsConfirmOpen(false)}
                className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmReopen}
                disabled={isReopening}
                className="px-4 py-2 text-xs font-black text-white bg-amber-600 hover:bg-amber-700 rounded-lg flex items-center gap-1 shadow"
              >
                {isReopening && <Loader2 size={13} className="animate-spin" />}
                Confirm Reopen
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
