import React, { useState } from 'react';
import { Clock, Wallet, RotateCw, ArrowUpDown } from 'lucide-react';
import Modal from '@/components/ui/Modal';
import { useLanguage } from '../../../contexts/LanguageContext';
import CollectionListRows from './CollectionListRows';

export default function CurrentCollectionModal({
  isOpen,
  onClose,
  isFetching,
  curColData,
  collectionDate,
  fmt,
  onRefetch,
  title = "Current Date Collection",
  queue = [],
  totalActiveCount = 0,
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
    const exists = curColList.some(col =>
      qItem.loanAccountId ? String(col.loanAccountId) === String(qItem.loanAccountId) : col.accountNo === qItem.accountNo
    );
    if (!exists) {
      mergedList.push({
        id: qItem.id,
        loanAccountId: qItem.loanAccountId,
        accountNo: qItem.accountNo,
        customerName: qItem.customerName,
        collectedAmount: qItem.collectedAmount,
        cashAmount: qItem.cashAmount || 0,
        upiAmount: qItem.upiAmount || 0,
        paymentMode: qItem.paymentMode,
        status: qItem.accountStatus || 'ACTIVE',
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

  const paidOnlyList = mergedList.filter(c => Number(c.collectedAmount || 0) > 0);

  const sortedColList = [...paidOnlyList].sort((a, b) => {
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

  const accountsPaidCount = new Set(
    paidOnlyList.map((c) => String(c.loanAccountId || c.accountNo || c.id))
  ).size;
  const totalCustomersCount = totalActiveCount > 0 ? totalActiveCount : mergedList.length;
  const totalCollectedSum = mergedList.reduce((sum, col) => sum + (col.collectedAmount || 0), 0);

  const { cashCollectedSum, upiCollectedSum } = mergedList.reduce(
    (acc, col) => {
      const amt = Number(col.collectedAmount || 0);
      if (amt <= 0) return acc;
      const cash = Number(col.cashAmount || 0);
      const upi = Number(col.upiAmount || 0);
      if (cash > 0 || upi > 0) {
        acc.cashCollectedSum += cash;
        acc.upiCollectedSum += upi;
      } else if ((col.paymentMode || 'CASH').toUpperCase() === 'UPI') {
        acc.upiCollectedSum += amt;
      } else {
        acc.cashCollectedSum += amt;
      }
      return acc;
    },
    { cashCollectedSum: 0, upiCollectedSum: 0 }
  );

  const failedCount = queue.filter(item => item.status === 'failed').length;

  const subtitle = (
    <div className="flex items-center justify-between w-full pr-6">
      <span>{t('payments-on-date', { date: collectionDate?.format('DD/MM/YYYY') })}</span>
      {failedCount > 0 && (
        <button
          type="button"
          onClick={onReuploadAll}
          className="flex items-center gap-1 text-xs font-bold text-red-700 bg-red-50 dark:bg-red-950/40 dark:text-red-400 dark:border-red-900/50 hover:bg-red-100 px-2 py-0.5 rounded border border-red-200 transition-colors uppercase cursor-pointer"
        >
          <RotateCw size={11} className="animate-spin-slow" />
          Reupload All ({failedCount})
        </button>
      )}
    </div>
  );

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={t('current-collection') || title}
      subtitle={subtitle}
      icon={Wallet}
      maxWidth="max-w-2xl"
    >
      <div className="space-y-3.5 flex flex-col h-full">
        {/* Top Quick Summary Cards */}
        <div className="grid grid-cols-4 gap-1.5 sm:gap-2">
          <div className="bg-emerald-50/90 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/50 rounded-xl p-2 text-center">
            <p className="text-[9px] sm:text-[10px] font-extrabold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider">TOTAL</p>
            <p className="text-xs sm:text-sm font-black text-slate-900 dark:text-slate-100 mt-0.5 tabular-nums truncate">
              ₹{fmt(totalCollectedSum)}
            </p>
          </div>
          <div className="bg-teal-50/80 dark:bg-teal-950/35 border border-teal-200 dark:border-teal-900/50 rounded-xl p-2 text-center">
            <p className="text-[9px] sm:text-[10px] font-extrabold text-teal-700 dark:text-teal-400 uppercase tracking-wider">{t('cash') || 'CASH'}</p>
            <p className="text-xs sm:text-sm font-black text-teal-900 dark:text-teal-200 mt-0.5 tabular-nums truncate">
              ₹{fmt(cashCollectedSum)}
            </p>
          </div>
          <div className="bg-blue-50/90 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900/50 rounded-xl p-2 text-center">
            <p className="text-[9px] sm:text-[10px] font-extrabold text-blue-700 dark:text-blue-400 uppercase tracking-wider">{t('upi') || 'UPI'}</p>
            <p className="text-xs sm:text-sm font-black text-blue-900 dark:text-blue-200 mt-0.5 tabular-nums truncate">
              ₹{fmt(upiCollectedSum)}
            </p>
          </div>
          <div className="bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl p-2 text-center">
            <p className="text-[9px] sm:text-[10px] font-extrabold text-slate-500 dark:text-slate-400 uppercase tracking-wider">PAID</p>
            <p className="text-xs sm:text-sm font-black text-slate-900 dark:text-slate-100 mt-0.5 tabular-nums truncate">
              {accountsPaidCount}/{totalCustomersCount}
            </p>
          </div>
        </div>

        {/* Panel Body */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {isFetching && mergedList.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-slate-600 dark:text-slate-400 flex-1">
              <div className="w-8 h-8 border-4 border-slate-200 border-t-blue-500 rounded-full animate-spin mb-3"></div>
              <p className="text-sm font-medium">{t('loading') || 'Loading collections...'}</p>
            </div>
          ) : mergedList.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-slate-600 dark:text-slate-400 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl flex-1">
              <Clock className="mb-2 text-slate-400 dark:text-slate-600" size={32} />
              <p className="text-sm font-semibold">{t('no-payments-on-date')}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{t('no-payments-on-date')}</p>
            </div>
          ) : (
            <div className="border border-slate-200/60 dark:border-slate-800/65 rounded-xl overflow-hidden flex-1 flex flex-col">
              {/* Table sorting headers */}
              <div className="bg-slate-50/80 dark:bg-slate-900/60 px-3 py-2 border-b border-slate-200/60 dark:border-slate-800/60 flex justify-between items-center text-xs font-bold text-slate-600 dark:text-slate-400 select-none">
                <button
                  type="button"
                  onClick={() => handleSort('accountNo')}
                  className="flex items-center gap-1 hover:text-slate-800 dark:hover:text-slate-200 transition-colors cursor-pointer font-bold uppercase tracking-wider flex-1 text-left min-w-0"
                >
                  ACC / NAME {getSortIcon('accountNo')}
                </button>
                <button
                  type="button"
                  onClick={() => handleSort('time')}
                  className="flex items-center justify-center gap-1 hover:text-slate-800 dark:hover:text-slate-200 transition-colors cursor-pointer font-bold uppercase tracking-wider w-14 sm:w-20 shrink-0"
                >
                  {t('time') || 'TIME'} {getSortIcon('time')}
                </button>
                <span className="w-14 sm:w-16 text-center font-bold uppercase tracking-wider shrink-0">
                  {t('mode') || 'MODE'}
                </span>
                <button
                  type="button"
                  onClick={() => handleSort('collectedAmount')}
                  className="flex items-center justify-end gap-1 hover:text-slate-800 dark:hover:text-slate-200 transition-colors cursor-pointer font-bold uppercase tracking-wider w-16 sm:w-24 shrink-0"
                >
                  AMOUNT {getSortIcon('collectedAmount')}
                </button>
              </div>

              {/* Collections List */}
              <CollectionListRows
                sortedColList={sortedColList}
                fmt={fmt}
                onReuploadSingle={onReuploadSingle}
              />
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}
