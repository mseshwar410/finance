import React, { useState } from 'react';
import { Banknote, Clock, Wallet, CreditCard, RotateCw, ArrowUpDown, Check, X } from 'lucide-react';
import dayjs from 'dayjs';
import { useLanguage } from '../../../contexts/LanguageContext';

export default function CurrentCollectionPanel({
  isFetching,
  curColData,
  collectionDate,
  fmt,
  onRefetch,
  queue = [],
  onReuploadSingle,
  onReuploadAll
}) {
  const { t } = useLanguage();

  // Safe extraction of the collections list array from RTK Query object
  const curColList = Array.isArray(curColData)
    ? curColData
    : Array.isArray(curColData?.data)
      ? curColData.data
      : [];

  // Merge server list with local queue items
  const mergedList = [...curColList.map(item => ({ ...item, isSynced: true, queueStatus: 'success' }))];

  queue.forEach(qItem => {
    const exists = curColList.some(col => col.accountNo === qItem.accountNo);
    if (!exists) {
      mergedList.push({
        id: qItem.id,
        accountNo: qItem.accountNo,
        customerName: qItem.customerName,
        collectedAmount: qItem.collectedAmount,
        paymentMode: qItem.paymentMode,
        createdAt: qItem.createdAt,
        isSynced: false,
        queueStatus: qItem.status,
        error: qItem.error,
        rawItem: qItem
      });
    }
  });

  const [sortKey, setSortKey] = useState('order'); // 'order', 'accountNo', 'time', 'collectedAmount'
  const [sortDirection, setSortDirection] = useState('asc'); // 'asc' or 'desc'

  const handleSort = (key) => {
    if (sortKey === key) {
      setSortDirection(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setSortKey(key);
      setSortDirection('asc');
    }
  };

  const getSortIcon = (key) => {
    if (sortKey !== key) {
      return <ArrowUpDown size={12} className="opacity-40" />;
    }
    return (
      <ArrowUpDown
        size={12}
        className={`text-blue-500 font-bold transition-transform duration-200 ${sortDirection === 'desc' ? 'rotate-180' : ''
          }`}
      />
    );
  };

  const sortedColList = [...mergedList].sort((a, b) => {
    if (sortKey === 'accountNo') {
      const valA = String(a.accountNo || '');
      const valB = String(b.accountNo || '');
      return sortDirection === 'asc'
        ? valA.localeCompare(valB, undefined, { numeric: true, sensitivity: 'base' })
        : valB.localeCompare(valA, undefined, { numeric: true, sensitivity: 'base' });
    }
    if (sortKey === 'time') {
      const valA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const valB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      return sortDirection === 'asc' ? valA - valB : valB - valA;
    }
    if (sortKey === 'collectedAmount') {
      const valA = a.collectedAmount || 0;
      const valB = b.collectedAmount || 0;
      return sortDirection === 'asc' ? valA - valB : valB - valA;
    }
    return 0;
  });

  const accountsPaidCount = mergedList.filter(c => c.collectedAmount > 0).length;
  const totalCollectedSum = mergedList.reduce((sum, col) => sum + (col.collectedAmount || 0), 0);

  const cashCollectedSum = mergedList
    .filter(c => c.collectedAmount > 0 && c.paymentMode !== 'UPI')
    .reduce((sum, col) => sum + (col.collectedAmount || 0), 0);

  const upiCollectedSum = mergedList
    .filter(c => c.collectedAmount > 0 && c.paymentMode === 'UPI')
    .reduce((sum, col) => sum + (col.collectedAmount || 0), 0);

  const failedCount = queue.filter(item => item.status === 'failed').length;

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm overflow-hidden flex flex-col h-full min-h-[420px]">
      {/* Panel Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 dark:border-slate-800/80 bg-slate-50/60 dark:bg-slate-900/40">
        <div className="flex items-center gap-2">
          <div className="bg-blue-50 dark:bg-blue-950/35 p-1.5 rounded-lg text-blue-600 dark:text-blue-400">
            <Banknote size={15} />
          </div>
          <div>
            <h3 className="font-bold text-slate-800 dark:text-slate-200 text-xs uppercase tracking-wide">{t('current-collection') || 'Current Collection'}</h3>
            <p className="text-slate-600 dark:text-slate-400 text-xs">{collectionDate?.format('DD/MM/YYYY')}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {failedCount > 0 && (
            <button
              type="button"
              onClick={onReuploadAll}
              className="flex items-center gap-1 text-xs font-bold text-red-700 bg-red-50 dark:bg-red-950/40 dark:text-red-400 dark:border-red-900/50 hover:bg-red-100 px-2 py-1 rounded border border-red-200 transition-colors uppercase cursor-pointer"
              title={`Retry all ${failedCount} failed uploads`}
            >
              <RotateCw size={11} className="animate-spin-slow" />
              Reupload All ({failedCount})
            </button>
          )}
          {onRefetch && (
            <button
              type="button"
              onClick={onRefetch}
              disabled={isFetching}
              className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg text-slate-600 dark:text-slate-400 transition-colors disabled:opacity-50 flex items-center justify-center cursor-pointer"
              title="Refetch current collection"
            >
              <RotateCw size={13} className={isFetching ? 'animate-spin' : ''} />
            </button>
          )}
        </div>
      </div>

      {/* Panel Body */}
      <div className="p-3 flex-1 flex flex-col overflow-hidden">
        {isFetching && mergedList.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 text-slate-600 dark:text-slate-400 flex-1">
            <div className="w-6 h-6 border-2 border-slate-200 border-t-blue-500 rounded-full animate-spin mb-2"></div>
            <p className="text-xs">{t('loading') || 'Loading collections...'}</p>
          </div>
        ) : mergedList.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-slate-600 dark:text-slate-400 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl flex-1">
            <Clock className="mb-2 text-slate-400 dark:text-slate-600" size={24} />
            <p className="text-xs font-semibold">{t('no-payments-on-date')}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{t('no-payments-on-date')}</p>
          </div>
        ) : (
          <div className="border border-slate-200/60 dark:border-slate-800/65 rounded-xl overflow-hidden flex-1 flex flex-col">
            <div className="bg-slate-50/80 dark:bg-slate-900/60 px-3 py-2 border-b border-slate-200/60 dark:border-slate-800/60 flex justify-between items-center text-xs font-bold text-slate-600 dark:text-slate-400 select-none">
              <button
                type="button"
                onClick={() => handleSort('accountNo')}
                className="flex items-center gap-1 hover:text-slate-800 dark:hover:text-slate-200 transition-colors cursor-pointer font-bold uppercase tracking-wider flex-1 text-left min-w-0"
              >
                {t('account-number') || 'ACCOUNT NO'} {getSortIcon('accountNo')}
              </button>
              <button
                type="button"
                onClick={() => handleSort('time')}
                className="flex items-center justify-center gap-1 hover:text-slate-800 dark:hover:text-slate-200 transition-colors cursor-pointer font-bold uppercase tracking-wider w-20 flex-none"
              >
                {t('time') || 'TIME'} {getSortIcon('time')}
              </button>
              <button
                type="button"
                onClick={() => handleSort('collectedAmount')}
                className="flex items-center justify-end gap-1 hover:text-slate-800 dark:hover:text-slate-200 transition-colors cursor-pointer font-bold uppercase tracking-wider w-28 flex-none"
              >
                {t('total-collected-label') || 'COLLECTED'} {getSortIcon('collectedAmount')}
              </button>
            </div>
            <div className="overflow-y-auto max-h-[350px] divide-y divide-slate-100 dark:divide-slate-800/50 flex-1">
              {sortedColList.map((col) => {
                const isPaid = col.collectedAmount > 0;
                const isUPI = col.paymentMode === 'UPI';
                return (
                  <div key={col.id} className="px-3 py-2 flex items-center justify-between hover:bg-slate-50/50 dark:hover:bg-slate-950/20 transition-all">
                    <div className="min-w-0 flex-1 pr-2">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <p className="text-xs font-bold text-slate-800 dark:text-slate-200">{col.accountNo}</p>
                        {isPaid && (
                          <span className={`inline-flex items-center gap-0.5 text-xs font-bold px-1.5 py-0.5 rounded-md uppercase tracking-wider ${isUPI
                              ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/30 dark:text-blue-400 border border-blue-100 dark:border-blue-900/40'
                              : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-900/40'
                            }`}>
                            {isUPI ? <CreditCard size={11} /> : <Wallet size={11} />}
                            {isUPI ? t('upi') : t('cash') || col.paymentMode || 'CASH'}
                          </span>
                        )}
                      </div>
                      <p className="text-xs font-medium text-slate-600 dark:text-slate-400 truncate max-w-[120px]">
                        {col.customerName}
                      </p>
                    </div>
                    <div className="w-20 text-center flex-none">
                      {isPaid && col.createdAt ? (
                        <span className="inline-flex items-center text-xs font-semibold text-slate-600 dark:text-slate-400 bg-slate-100/70 dark:bg-slate-800/60 px-1 py-0.5 rounded">
                          {dayjs(col.createdAt).format('hh:mm A')}
                        </span>
                      ) : (
                        <span className="text-xs text-slate-400 dark:text-slate-600">-</span>
                      )}
                    </div>
                    <div className="w-28 text-right flex-none flex items-center justify-end gap-1.5">
                      {col.queueStatus === 'pending' && (
                        <div className="w-3.5 h-3.5 border-2 border-slate-200 border-t-yellow-500 rounded-full animate-spin" title={t('syncing') || "Uploading..."} />
                      )}
                      {col.queueStatus === 'failed' && (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onReuploadSingle(col.rawItem)}
                            className="p-0.5 hover:bg-red-50 text-red-500 rounded transition-colors cursor-pointer"
                            title={col.error || "Retry Upload"}
                          >
                            <RotateCw size={11} className="hover:rotate-45 transition-transform" />
                          </button>
                          <X size={12} className="text-red-500 font-extrabold" title={col.error} />
                        </div>
                      )}
                      {col.queueStatus === 'success' && (
                        <Check size={12} className="text-emerald-500 font-extrabold" title={t('synced') || "Synced Successfully"} />
                      )}
                      <span className={`text-xs font-extrabold ${isPaid ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-600 dark:text-slate-400'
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
      {mergedList.length > 0 && !isFetching && (
        <div className="px-4 py-3 bg-slate-50 dark:bg-slate-900/60 border-t border-slate-100 dark:border-slate-800 flex flex-col gap-2 text-xs font-semibold text-slate-600 dark:text-slate-400">
          <div className="flex justify-between items-center">
            <span>{t('paid-count') || 'Collected'}: <strong className="text-slate-700 dark:text-slate-300 font-bold">{accountsPaidCount} / {mergedList.length}</strong></span>
            <span>{t('total-collected-label') || 'Total'}: <strong className="text-emerald-700 dark:text-emerald-400 font-bold">₹{fmt(totalCollectedSum)}</strong></span>
          </div>
          <div className="flex items-center justify-between pt-2 border-t border-slate-200/60 dark:border-slate-800/60 text-xs uppercase tracking-wider">
            <span className="flex items-center gap-1">
              <Wallet size={12} className="text-emerald-600 dark:text-emerald-400" />
              {t('cash') || 'Cash'}: <strong className="text-slate-700 dark:text-slate-300">₹{fmt(cashCollectedSum)}</strong>
            </span>
            <span className="flex items-center gap-1">
              <CreditCard size={12} className="text-blue-600 dark:text-blue-400" />
              {t('upi') || 'UPI'}: <strong className="text-slate-700 dark:text-slate-300">₹{fmt(upiCollectedSum)}</strong>
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
