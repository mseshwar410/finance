import React from 'react';
import { Wallet, CreditCard, RotateCw, Check, X } from 'lucide-react';
import dayjs from 'dayjs';
import { useLanguage } from '../../../contexts/LanguageContext';

export const isCollectionClosedAccount = (col) =>
  String(col?.loanAccount?.status || col?.accountStatus || col?.status || '').toUpperCase() === 'CLOSED';

function CollectionRow({ col, fmt, onReuploadSingle, isClosedAccount }) {
  const { t } = useLanguage();
  const isPaid = col.collectedAmount > 0;
  const mode = String(col.paymentMode || 'CASH').toUpperCase();
  const isSplit = mode === 'SPLIT';
  const isUPI = mode === 'UPI';
  const cashPart = Number(col.cashAmount || 0);
  const upiPart = Number(col.upiAmount || 0);

  return (
    <div
      className={`px-3 py-2.5 flex items-center justify-between gap-2 transition-colors ${isClosedAccount
        ? 'bg-rose-50/90 dark:bg-rose-950/35 hover:bg-rose-100/80 dark:hover:bg-rose-950/50'
        : 'hover:bg-slate-50/70 dark:hover:bg-slate-950/30'
        }`}
    >
      {/* Account Info & Customer Name */}
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5 flex-nowrap">
          <span
            className={`text-xs sm:text-sm font-extrabold shrink-0 ${isClosedAccount
              ? 'text-rose-700 dark:text-rose-300'
              : 'text-slate-900 dark:text-slate-100'
              }`}
          >
            {col.accountNo}
          </span>
        </div>

        <p
          className={`text-[11px] sm:text-xs font-medium truncate mt-0.5 ${isClosedAccount
            ? 'text-rose-600 dark:text-rose-400'
            : 'text-slate-600 dark:text-slate-400'
            }`}
        >
          {col.customerName}
        </p>
      </div>

      {/* Time */}
      <div className="w-14 sm:w-20 text-center shrink-0">
        {isPaid && col.createdAt ? (
          <span
            className={`inline-flex items-center justify-center text-[10px] sm:text-xs font-semibold px-1.5 py-0.5 rounded whitespace-nowrap ${isClosedAccount
              ? 'text-rose-700 bg-rose-100/80 dark:text-rose-300 dark:bg-rose-900/40'
              : 'text-slate-600 dark:text-slate-400 bg-slate-100/80 dark:bg-slate-800/70'
              }`}
          >
            {dayjs(col.createdAt).format('hh:mm A')}
          </span>
        ) : (
          <span className={`text-xs ${isClosedAccount ? 'text-rose-400 dark:text-rose-500' : 'text-slate-400 dark:text-slate-600'}`}>-</span>
        )}
      </div>

      {/* Payment Mode */}
      <div className="w-14 sm:w-16 flex justify-center shrink-0">
        {isPaid ? (
          <span
            className={`inline-flex items-center justify-center gap-0.5 text-[9px] sm:text-[10px] font-bold px-1.5 py-0.5 rounded uppercase tracking-wider whitespace-nowrap border ${isClosedAccount
              ? 'bg-rose-100 text-rose-700 border-rose-300 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800/60'
              : isSplit
                ? 'bg-amber-50 text-amber-700 dark:bg-amber-950/30 dark:text-amber-400 border-amber-200 dark:border-amber-900/40'
                : isUPI
                  ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/30 dark:text-blue-400 border-blue-200 dark:border-blue-900/40'
                  : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-400 border-emerald-200 dark:border-emerald-900/40'
              }`}
          >
            {isUPI ? <CreditCard size={10} /> : <Wallet size={10} />}
            {isSplit ? 'SPLIT' : isUPI ? (t('upi') || 'UPI') : (t('cash') || col.paymentMode || 'CASH')}
          </span>
        ) : (
          <span className={`text-xs ${isClosedAccount ? 'text-rose-400 dark:text-rose-500' : 'text-slate-400 dark:text-slate-600'}`}>-</span>
        )}
      </div>

      {/* Amount & Sync Status */}
      <div className="w-24 sm:w-32 text-right shrink-0 flex items-center justify-end gap-1">
        {col.queueStatus === 'pending' && (
          <div className="w-3 h-3 border-2 border-slate-200 border-t-yellow-500 rounded-full animate-spin shrink-0" title={t('syncing') || 'Uploading...'} />
        )}
        {col.queueStatus === 'failed' && (
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => onReuploadSingle(col.rawItem)}
              className="p-0.5 hover:bg-red-50 text-red-500 rounded transition-colors cursor-pointer"
              title={col.error || 'Retry Upload'}
            >
              <RotateCw size={11} className="hover:rotate-45 transition-transform" />
            </button>
            <X size={12} className="text-red-500 font-extrabold" title={col.error} />
          </div>
        )}
        {col.queueStatus === 'success' && (
          <Check size={12} className="text-emerald-500 font-extrabold shrink-0" title={t('synced') || 'Synced Successfully'} />
        )}
        <div className="flex flex-col items-end">
          <span
            className={`text-xs sm:text-sm font-extrabold tabular-nums ${isClosedAccount
              ? 'text-rose-700 dark:text-rose-300'
              : isPaid
                ? 'text-emerald-700 dark:text-emerald-400'
                : 'text-slate-600 dark:text-slate-400'
              }`}
          >
            ₹{fmt(col.collectedAmount)}
          </span>
          {isSplit && (cashPart > 0 || upiPart > 0) && (
            <div className="flex flex-wrap justify-end gap-1 mt-1">
              {cashPart > 0 && (
                <span className={`text-[10px] sm:text-[11px] font-bold tabular-nums px-1.5 py-0.5 rounded border whitespace-nowrap ${isClosedAccount
                  ? 'text-rose-700 bg-rose-100/90 border-rose-300 dark:text-rose-200 dark:bg-rose-900/50 dark:border-rose-700'
                  : 'text-teal-800 bg-teal-50 border-teal-200 dark:text-teal-200 dark:bg-teal-950/60 dark:border-teal-800'
                  }`}>
                  Cash ₹{fmt(cashPart)}
                </span>
              )}
              {upiPart > 0 && (
                <span className={`text-[10px] sm:text-[11px] font-bold tabular-nums px-1.5 py-0.5 rounded border whitespace-nowrap ${isClosedAccount
                  ? 'text-rose-700 bg-rose-100/90 border-rose-300 dark:text-rose-200 dark:bg-rose-900/50 dark:border-rose-700'
                  : 'text-blue-800 bg-blue-50 border-blue-200 dark:text-blue-200 dark:bg-blue-950/60 dark:border-blue-800'
                  }`}>
                  UPI ₹{fmt(upiPart)}
                </span>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function CollectionListRows({ sortedColList, fmt, onReuploadSingle }) {
  const paidCols = sortedColList.filter((col) => Number(col.collectedAmount || 0) > 0);

  return (
    <div className="overflow-y-auto max-h-[350px] divide-y divide-slate-100 dark:divide-slate-800/50 flex-1">
      {paidCols.map((col) => (
        <CollectionRow
          key={col.id}
          col={col}
          fmt={fmt}
          onReuploadSingle={onReuploadSingle}
          isClosedAccount={isCollectionClosedAccount(col)}
        />
      ))}
    </div>
  );
}
