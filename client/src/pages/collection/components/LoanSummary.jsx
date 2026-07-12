import React from 'react';
import { Search, Clock } from 'lucide-react';
import { InfoRow } from './Shared';
import { useLanguage } from '../../../contexts/LanguageContext';

const getDurationString = (noOfDays, t) => {
  if (noOfDays === undefined || noOfDays === null) return '';
  const diffDays = Math.max(0, noOfDays);
  const diffWeeks = Math.floor(diffDays / 7);
  const finalMonths = Math.floor(diffDays / 30);
  
  const daysStr = `${diffDays}D`;
  const weeksStr = `${diffWeeks}W`;
  const monthsStr = `${finalMonths}M`;
  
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
  const { t } = useLanguage();

  if (!accountDetails) {
    return (
      <div className="flex flex-col items-center justify-center h-full min-h-[320px] rounded-xl border-2 border-dashed border-slate-200 dark:border-slate-800 text-center p-5">
        <div className="w-12 h-12 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center mb-3">
          <Search className="text-slate-400 dark:text-slate-500" size={22} />
        </div>
        <p className="font-semibold text-slate-600 dark:text-slate-300 text-sm">{t('no-account-loaded')}</p>
        <p className="text-xs text-slate-400 dark:text-slate-500 mt-1 leading-relaxed max-w-sm">
          {t('select-filters-search') || 'Select filters and click Search to view results'}
        </p>
      </div>
    );
  }

  const noOfDays = accountDetails?.noOfDays ?? 0;
  const overDueDays = accountDetails?.overDueDays ?? 100;
  const isOverdue = noOfDays > overDueDays;

  const containerBgClass = isOverdue
    ? 'bg-red-50/70 dark:bg-red-950/10 border-red-200 dark:border-red-900/30'
    : 'bg-emerald-50/40 dark:bg-emerald-950/10 border-emerald-200/50 dark:border-emerald-900/20';

  const borderClass = isOverdue
    ? 'border-red-100 dark:border-red-950/30'
    : 'border-emerald-100/50 dark:border-emerald-950/20';

  const badgeClass = isOverdue
    ? 'bg-red-100 dark:bg-red-950/30 text-red-800 dark:text-red-400 border-red-200 dark:border-red-900/30'
    : 'bg-emerald-100 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-400 border-emerald-200 dark:border-emerald-900/30';

  return (
    <div className="space-y-2.5">
      {/* Detail grid */}
      <div className={`border rounded-xl p-3.5 space-y-0.5 transition-colors duration-300 ${containerBgClass}`}>
        {/* Key Amounts Summary Row */}
        <div className={`grid grid-cols-3 gap-2 py-2 border-b text-center mb-2.5 ${isOverdue ? 'border-red-200 dark:border-red-900/30' : 'border-emerald-200/50 dark:border-emerald-900/20'}`}>
          <div>
            <p className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide">{t('total-collected-label') || 'Total Loan'}</p>
            <p className="text-base font-extrabold text-slate-800 dark:text-slate-100 mt-0.5">₹{fmt(totalLoan)}</p>
          </div>
          <div>
            <p className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wide">{t('total-paid') || 'Paid Amount'}</p>
            <p className="text-base font-extrabold text-emerald-700 dark:text-emerald-400 mt-0.5">₹{fmt(paidAmountVal)}</p>
          </div>
          <div>
            <p className="text-[10px] font-bold text-rose-500 dark:text-rose-400 uppercase tracking-wide">{t('balance') || 'Balance'}</p>
            <p className="text-base font-extrabold text-rose-600 dark:text-rose-400 mt-0.5">₹{fmt(balanceVal)}</p>
          </div>
        </div>

        <InfoRow label={t('loan-amount') || 'Loan Amount'} value={`₹${fmt(accountDetails.loanAmount)}`} />
        <InfoRow label={t('interest-amount') || 'Interest Amount'} value={`₹${fmt(accountDetails.interestAmount)}`} />
        {accountDetails.loanType && (
          <InfoRow label={t('loan-type') || 'Loan Type'} value={accountDetails.loanType} />
        )}
        {accountDetails.weeklyDay && (
          <InfoRow label={t('weekly-collection-day') || 'Collection Day'} value={accountDetails.weeklyDay} />
        )}

        {/* Dates row */}
        <div className={`grid grid-cols-2 gap-4 py-2 border-b ${borderClass}`}>
          <div>
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide">{t('open-date') || 'Open Date'}</p>
            <p className="text-sm font-bold text-slate-800 dark:text-slate-200 mt-0.5">{formatDate(accountDetails.openDate)}</p>
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide">{t('close-date') || 'Close Date'}</p>
            <p className="text-sm font-bold text-slate-800 dark:text-slate-200 mt-0.5">{closeDateStr}</p>
          </div>
        </div>

        {/* Dues Paid row */}
        <div className={`py-2 border-b ${borderClass}`}>
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-1.5">{t('dues-paid') || 'No of Dues Paid'}</p>
          <div className="flex items-center gap-3">
            <div className="flex-1 bg-slate-200 dark:bg-slate-800 rounded-full h-2 overflow-hidden">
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
            <span className="text-sm font-bold text-slate-700 dark:text-slate-300 whitespace-nowrap">
              {accountDetails.dueAmount > 0 ? Number((paidAmountVal / accountDetails.dueAmount).toFixed(2)) : 0} / {accountDetails.noOfDue ?? 0} {t('dues') || 'Dues'}
            </span>
          </div>
        </div>

        {/* Duration / Age since Open Date */}
        {accountDetails.openDate && (
          <div className={`py-2 border-b ${borderClass} flex items-center justify-between`}>
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide">
              {t('duration-age') || 'Duration (Age)'}
            </span>
            <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-bold font-mono shadow-xs transition-colors duration-300 ${badgeClass}`}>
              <Clock size={12} className={isOverdue ? 'text-red-500' : 'text-emerald-500'} />
              <span>{getDurationString(accountDetails.noOfDays, t)}</span>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
