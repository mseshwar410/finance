import React from 'react';
import { User, Search, Clock } from 'lucide-react';
import { InfoRow } from './Shared';

const getDurationString = (openDateStr) => {
  if (!openDateStr) return '';
  const openDate = new Date(openDateStr);
  const currentDate = new Date();
  
  const openTime = new Date(openDate.getFullYear(), openDate.getMonth(), openDate.getDate()).getTime();
  const currentTime = new Date(currentDate.getFullYear(), currentDate.getMonth(), currentDate.getDate()).getTime();
  
  const diffTime = currentTime - openTime;
  const diffDays = Math.max(0, Math.floor(diffTime / (1000 * 60 * 60 * 24)));
  
  const diffWeeks = Math.max(0, Math.floor(diffDays / 7));
  
  let diffMonths = (currentDate.getFullYear() - openDate.getFullYear()) * 12 + (currentDate.getMonth() - openDate.getMonth());
  if (currentDate.getDate() < openDate.getDate()) {
    diffMonths--;
  }
  const finalMonths = Math.max(0, diffMonths);
  
  const daysStr = `${diffDays} ${diffDays === 1 ? 'DAY' : 'DAYS'}`;
  const weeksStr = `${diffWeeks} ${diffWeeks === 1 ? 'WEEK' : 'WEEKS'}`;
  const monthsStr = `${finalMonths} ${finalMonths === 1 ? 'MONTH' : 'MONTHS'}`;
  
  return `${daysStr} / ${weeksStr} / ${monthsStr}`;
};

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
      {/* Detail grid */}
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-0.5">
        {/* Key Amounts Summary Row */}
        <div className="grid grid-cols-3 gap-2 py-2 border-b border-slate-200 text-center mb-2.5">
          <div>
            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wide">Total Loan</p>
            <p className="text-base font-extrabold text-slate-800 mt-0.5">₹{fmt(totalLoan)}</p>
          </div>
          <div>
            <p className="text-[10px] font-bold text-emerald-600 uppercase tracking-wide">Paid Amount</p>
            <p className="text-base font-extrabold text-emerald-700 mt-0.5">₹{fmt(paidAmountVal)}</p>
          </div>
          <div>
            <p className="text-[10px] font-bold text-rose-500 uppercase tracking-wide">Balance</p>
            <p className="text-base font-extrabold text-rose-600 mt-0.5">₹{fmt(balanceVal)}</p>
          </div>
        </div>

        <InfoRow label="Loan Amount" value={`₹${fmt(accountDetails.loanAmount)}`} />
        <InfoRow label="Interest Amount" value={`₹${fmt(accountDetails.interestAmount)}`} />
        {accountDetails.loanType && (
          <InfoRow label="Loan Type" value={accountDetails.loanType} />
        )}
        {accountDetails.weeklyDay && (
          <InfoRow label="Collection Day" value={accountDetails.weeklyDay} />
        )}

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
                    ((accountDetails.dueAmount > 0 ? (paidAmountVal / accountDetails.dueAmount) : 0) / (accountDetails.noOfDue ?? 1)) * 100
                  )}%`,
                }}
              />
            </div>
            <span className="text-sm font-bold text-slate-700 whitespace-nowrap">
              {accountDetails.dueAmount > 0 ? Number((paidAmountVal / accountDetails.dueAmount).toFixed(2)) : 0} / {accountDetails.noOfDue ?? 0} Dues
            </span>
          </div>
        </div>

        {/* Duration / Age since Open Date */}
        {accountDetails.openDate && (
          <div className="py-2 border-b border-slate-100 flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
              Duration (Age)
            </span>
            <div className="flex items-center gap-1.5 bg-blue-50 text-blue-700 px-2.5 py-1 rounded-lg border border-blue-100 text-xs font-bold font-mono shadow-xs">
              <Clock size={12} className="text-blue-500" />
              <span>{getDurationString(accountDetails.openDate)}</span>
            </div>
          </div>
        )}

   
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
        {accountDetails.address && (
          <p className="text-xs text-slate-600 mt-1">{accountDetails.address}</p>
        )}
      </div>
    </div>
  );
}
