import React from 'react';
import { Banknote, Clock, Wallet, CreditCard, RotateCw } from 'lucide-react';

export default function CurrentCollectionPanel({
  isFetching,
  curColData,
  collectionDate,
  fmt,
  onRefetch
}) {
  // Safe extraction of the collections list array from RTK Query object
  const curColList = Array.isArray(curColData)
    ? curColData
    : Array.isArray(curColData?.data)
    ? curColData.data
    : [];

  const accountsPaidCount = curColList.filter(c => c.collectedAmount > 0).length;
  const totalCollectedSum = curColList.reduce((sum, col) => sum + (col.collectedAmount || 0), 0);

  const cashCollectedSum = curColList
    .filter(c => c.collectedAmount > 0 && c.paymentMode !== 'UPI')
    .reduce((sum, col) => sum + (col.collectedAmount || 0), 0);

  const upiCollectedSum = curColList
    .filter(c => c.collectedAmount > 0 && c.paymentMode === 'UPI')
    .reduce((sum, col) => sum + (col.collectedAmount || 0), 0);

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm overflow-hidden flex flex-col h-full min-h-[420px]">
      {/* Panel Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 dark:border-slate-800/80 bg-slate-50/60 dark:bg-slate-900/40">
        <div className="flex items-center gap-2">
          <div className="bg-blue-50 dark:bg-blue-950/35 p-1.5 rounded-lg text-blue-600 dark:text-blue-400">
            <Banknote size={15} />
          </div>
          <div>
            <h3 className="font-bold text-slate-800 dark:text-slate-200 text-xs uppercase tracking-wide">Current Collection</h3>
            <p className="text-slate-400 dark:text-slate-500 text-[10px]">{collectionDate?.format('DD/MM/YYYY')}</p>
          </div>
        </div>
        {onRefetch && (
          <button
            type="button"
            onClick={onRefetch}
            disabled={isFetching}
            className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg text-slate-500 dark:text-slate-400 transition-colors disabled:opacity-50 flex items-center justify-center cursor-pointer"
            title="Refetch current collection"
          >
            <RotateCw size={13} className={isFetching ? 'animate-spin' : ''} />
          </button>
        )}
      </div>

      {/* Panel Body */}
      <div className="p-3 flex-1 flex flex-col overflow-hidden">
        {isFetching ? (
          <div className="flex flex-col items-center justify-center py-24 text-slate-400 flex-1">
            <div className="w-6 h-6 border-2 border-slate-200 border-t-blue-500 rounded-full animate-spin mb-2"></div>
            <p className="text-xs">Loading collections...</p>
          </div>
        ) : curColList.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-slate-400 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl flex-1">
            <Clock className="mb-2 text-slate-300 dark:text-slate-700" size={24} />
            <p className="text-xs font-semibold">No payments recorded</p>
            <p className="text-[10px] text-slate-400 mt-0.5">Payments for today will appear here.</p>
          </div>
        ) : (
          <div className="border border-slate-200/60 dark:border-slate-800/65 rounded-xl overflow-hidden flex-1 flex flex-col">
            <div className="bg-slate-50/80 dark:bg-slate-900/60 px-3 py-2 border-b border-slate-200/60 dark:border-slate-800/60 flex justify-between text-[10px] font-bold text-slate-500 dark:text-slate-400">
              <span>ACCOUNT NO</span>
              <span>COLLECTED</span>
            </div>
            <div className="overflow-y-auto max-h-[350px] divide-y divide-slate-100 dark:divide-slate-800/50 flex-1">
              {curColList.map((col) => {
                const isPaid = col.collectedAmount > 0;
                const isUPI = col.paymentMode === 'UPI';
                return (
                  <div key={col.id} className="px-3 py-2 flex items-center justify-between hover:bg-slate-50/50 dark:hover:bg-slate-950/20 transition-all">
                    <div className="min-w-0 flex-1 pr-2">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <p className="text-xs font-bold text-slate-800 dark:text-slate-200">{col.accountNo}</p>
                        {isPaid && (
                          <span className={`inline-flex items-center gap-0.5 text-[8px] font-bold px-1.5 py-0.5 rounded-md uppercase tracking-wider ${
                            isUPI 
                              ? 'bg-blue-50 text-blue-600 dark:bg-blue-950/30 dark:text-blue-400 border border-blue-100 dark:border-blue-900/40' 
                              : 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/30 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-900/40'
                          }`}>
                            {isUPI ? <CreditCard size={8} /> : <Wallet size={8} />}
                            {col.paymentMode || 'CASH'}
                          </span>
                        )}
                      </div>
                      <p className="text-[9px] font-medium text-slate-400 dark:text-slate-500 truncate max-w-[120px]">
                        {col.customerName}
                      </p>
                    </div>
                    <div className="text-right flex-none">
                      <span className={`text-xs font-extrabold ${
                        isPaid ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400'
                      }`}>
                        ₹{fmt(col.collectedAmount)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Stats footer with Cash vs UPI breakdown */}
      {curColList.length > 0 && !isFetching && (
        <div className="px-4 py-3 bg-slate-50 dark:bg-slate-900/60 border-t border-slate-100 dark:border-slate-800 flex flex-col gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
          <div className="flex justify-between items-center">
            <span>Collected: <strong className="text-slate-700 dark:text-slate-300 font-bold">{accountsPaidCount} / {curColList.length}</strong></span>
            <span>Total: <strong className="text-emerald-600 dark:text-emerald-400 font-bold">₹{fmt(totalCollectedSum)}</strong></span>
          </div>
          <div className="flex items-center justify-between pt-2 border-t border-slate-200/60 dark:border-slate-800/60 text-[10px] uppercase tracking-wider">
            <span className="flex items-center gap-1">
              <Wallet size={10} className="text-emerald-500" />
              Cash: <strong className="text-slate-700 dark:text-slate-300">₹{fmt(cashCollectedSum)}</strong>
            </span>
            <span className="flex items-center gap-1">
              <CreditCard size={10} className="text-blue-500" />
              UPI: <strong className="text-slate-700 dark:text-slate-300">₹{fmt(upiCollectedSum)}</strong>
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
