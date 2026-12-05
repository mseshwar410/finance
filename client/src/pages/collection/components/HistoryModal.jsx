import React from 'react';
import { ReceiptText, Clock, Wallet, CreditCard } from 'lucide-react';
import Modal from '@/components/ui/Modal';
import { useLanguage } from '../../../contexts/LanguageContext';

export default function HistoryModal({
  isOpen,
  onClose,
  isFetching,
  historyList,
  accountDetails,
  formatDate,
  fmt
}) {
  const { t } = useLanguage();
  const totalPaid = historyList?.reduce((acc, col) => acc + (col.collectedAmount || 0), 0) || 0;

  const sortedHistoryList = React.useMemo(() => {
    if (!historyList) return [];
    return [...historyList].sort((a, b) => new Date(b.collectionDate).getTime() - new Date(a.collectionDate).getTime());
  }, [historyList]);

  const subtitle = (
    <>
      <span className="text-slate-500 dark:text-slate-400">
        {t('account-number') || 'Account'}: {accountDetails?.accountNo} ({accountDetails?.customerName})
      </span>
      {historyList && historyList.length > 0 && (
        <>
          <span className="text-slate-300 dark:text-slate-700 mx-1">•</span>
          <span className="font-extrabold text-emerald-600 dark:text-emerald-400">
            {t('total-paid')}: ₹{fmt(totalPaid)}
          </span>
        </>
      )}
    </>
  );

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={t('payment-history-for') || 'Payment Details'}
      subtitle={subtitle}
      icon={ReceiptText}
    >
      {isFetching ? (
        <div className="flex flex-col items-center justify-center py-12 text-slate-400 dark:text-slate-500">
          <div className="w-8 h-8 border-4 border-slate-200 border-t-blue-500 rounded-full animate-spin mb-3"></div>
          <p className="text-sm font-medium">{t('loading') || 'Loading history...'}</p>
        </div>
      ) : !historyList || historyList.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-12 text-slate-400 dark:text-slate-500 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
          <Clock className="mb-2" size={32} />
          <p className="text-sm font-medium">{t('no-payments-on-date') || 'No payments received yet'}</p>
          <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">{t('no-history-found')}</p>
        </div>
      ) : (
        <>
          {/* Desktop View Table */}
          <div className="hidden sm:block border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 font-semibold">
                  <th className="px-4 py-3 text-xs uppercase tracking-wide">{t('sno') || 'Sl No'}</th>
                  <th className="px-4 py-3 text-xs uppercase tracking-wide">{t('paid-date') || 'Paid Date'}</th>
                  <th className="px-4 py-3 text-xs uppercase tracking-wide text-center">{t('mode') || 'Mode'}</th>
                  <th className="px-4 py-3 text-xs uppercase tracking-wide text-right">{t('total-collected-label') || 'Collected'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {sortedHistoryList.map((col, i) => {
                  const mode = String(col.paymentMode || 'CASH').toUpperCase();
                  const isSplit = mode === 'SPLIT';
                  const isUPI = mode === 'UPI';
                  const cashPart = Number(col.cashAmount || 0);
                  const upiPart = Number(col.upiAmount || 0);
                  return (
                    <tr key={col.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40 text-slate-700 dark:text-slate-300">
                      <td className="px-4 py-3.5 font-medium text-slate-400 dark:text-slate-500">{sortedHistoryList.length - i}</td>
                      <td className="px-4 py-3.5 font-semibold text-slate-600 dark:text-slate-400">{formatDate(col.collectionDate)}</td>
                      <td className="px-4 py-3.5 text-center">
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold uppercase ${isSplit
                            ? 'bg-amber-50 dark:bg-amber-950/20 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-900/30'
                            : isUPI
                              ? 'bg-blue-50 dark:bg-blue-950/20 text-blue-700 dark:text-blue-400 border border-blue-100 dark:border-blue-900/30'
                              : 'bg-emerald-50 dark:bg-emerald-950/20 text-emerald-700 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-900/30'
                          }`}>
                          {isUPI ? <CreditCard size={10} /> : <Wallet size={10} />}
                          {isSplit ? 'SPLIT' : isUPI ? t('upi') : t('cash') || col.paymentMode || 'CASH'}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-right font-bold text-slate-800 dark:text-slate-200">
                        <div>₹{fmt(col.collectedAmount)}</div>
                        {isSplit && (cashPart > 0 || upiPart > 0) && (
                          <div className="text-[10px] font-semibold text-slate-400 dark:text-slate-500">
                            C:₹{fmt(cashPart)} + U:₹{fmt(upiPart)}
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile View Passbook */}
          <div className="block sm:hidden border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden bg-slate-50/20 dark:bg-slate-900/10">
            <div className="bg-slate-100 dark:bg-slate-950 px-3 py-2 border-b border-slate-200 dark:border-slate-800 flex justify-between items-center text-[10px] font-bold text-slate-500 dark:text-slate-400 tracking-wider">
              <span>{t('passbook-ledger') || 'PASSBOOK LEDGER'}</span>
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800/60 font-mono text-xs">
              {sortedHistoryList.map((col, i) => {
                const mode = String(col.paymentMode || 'CASH').toUpperCase();
                const isSplit = mode === 'SPLIT';
                const isUPI = mode === 'UPI';
                const cashPart = Number(col.cashAmount || 0);
                const upiPart = Number(col.upiAmount || 0);
                return (
                  <div key={col.id} className="px-3 py-2.5 flex items-center justify-between gap-1 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                    {/* Sl No & Date */}
                    <div className="flex items-center gap-2 min-w-[75px]">
                      <span className="text-[10px] text-slate-400 dark:text-slate-500 font-semibold">{String(sortedHistoryList.length - i).padStart(2, '0')}</span>
                      <span className="text-slate-700 dark:text-slate-300 font-medium">{formatDate(col.collectionDate)}</span>
                    </div>

                    {/* Payment Mode */}
                    <div className="flex-1 text-center min-w-[50px]">
                      <span className={`px-1 py-0.2 rounded text-[9px] font-extrabold tracking-wide uppercase ${isSplit
                        ? 'text-amber-700 dark:text-amber-400 bg-amber-50/70 dark:bg-amber-950/30'
                        : isUPI
                          ? 'text-blue-700 dark:text-blue-400 bg-blue-50/50 dark:bg-blue-950/20'
                          : 'text-emerald-700 dark:text-emerald-400 bg-emerald-50/50 dark:bg-emerald-950/20'
                        }`}>
                        {isSplit ? 'SPLIT' : isUPI ? t('upi') : t('cash') || col.paymentMode || 'CASH'}
                      </span>
                    </div>

                    {/* Collected Amount */}
                    <div className="min-w-[70px] text-right font-bold text-slate-800 dark:text-slate-200 pr-1">
                      <div>₹{fmt(col.collectedAmount)}</div>
                      {isSplit && (cashPart > 0 || upiPart > 0) && (
                        <div className="text-[9px] font-semibold text-slate-400">C:{cashPart} U:{upiPart}</div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}
    </Modal>
  );
}
