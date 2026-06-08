import React from 'react';
import { User, Search } from 'lucide-react';
import { InfoRow } from './Shared';

export default function LoanSummary({
  accountDetails,
  totalLoan,
  paidAmountVal,
  balanceVal,
  formatDate,
  closeDateStr,
  fmt
}) {
  if (!accountDetails) {
    return (
      <div className="flex flex-col items-center justify-center h-80 rounded-xl border-2 border-dashed border-slate-200 text-center p-5">
        <div className="w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center mb-3">
          <Search className="text-slate-400" size={22} />
        </div>
        <p className="font-semibold text-slate-600 text-sm">No Account Loaded</p>
        <p className="text-xs text-slate-400 mt-1 leading-relaxed max-w-sm">
          Select a Line No, enter the Account No suffix (e.g. 1) and press Enter or click the search button to load details.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-2.5">
      {/* Total Loan, Paid Amount & Balance Amount banner */}
      <div className="bg-gradient-to-r flex justify-between from-blue-600 to-indigo-600 rounded-xl p-4 text-white shadow-sm space-y-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-blue-100">Total Loan Amount</p>
          <p className="text-2xl font-extrabold mt-0.5">₹{fmt(totalLoan)}</p>
        </div>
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
  );
}
