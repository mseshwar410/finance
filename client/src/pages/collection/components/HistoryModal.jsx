import React from 'react';
import { X, ReceiptText, Clock, CheckCircle2, AlertCircle, Wallet, CreditCard } from 'lucide-react';

export default function HistoryModal({
  isOpen,
  onClose,
  isFetching,
  historyList,
  accountDetails,
  formatDate,
  fmt
}) {
  if (!isOpen) return null;

  const totalPaid = historyList?.reduce((acc, col) => acc + (col.collectedAmount || 0), 0) || 0;

  const sortedHistoryList = React.useMemo(() => {
    if (!historyList) return [];
    return [...historyList].sort((a, b) => new Date(b.collectionDate).getTime() - new Date(a.collectionDate).getTime());
  }, [historyList]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-2xl max-h-[85vh] flex flex-col overflow-hidden animate-in zoom-in-95 duration-200">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-4 py-3.5 sm:px-6 sm:py-4 border-b border-slate-100 bg-slate-50">
          <div className="flex items-center gap-2.5">
            <div className="bg-slate-200 p-2 rounded-xl text-slate-700">
              <ReceiptText size={18} />
            </div>
            <div>
              <h3 className="font-bold text-slate-800 text-sm sm:text-base">Payment Details</h3>
              <div className="flex flex-wrap items-center gap-1 mt-0.5 text-slate-500 text-[10px] sm:text-xs">
                <span>Account: {accountDetails?.accountNo} ({accountDetails?.customerName})</span>
                {historyList && historyList.length > 0 && (
                  <>
                    <span className="text-slate-300 mx-1">•</span>
                    <span className="font-extrabold text-emerald-600">Total Paid: ₹{fmt(totalPaid)}</span>
                  </>
                )}
              </div>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 cursor-pointer rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-4 sm:p-6 overflow-y-auto flex-1">
          {isFetching ? (
            <div className="flex flex-col items-center justify-center py-12 text-slate-400">
              <div className="w-8 h-8 border-4 border-slate-200 border-t-blue-500 rounded-full animate-spin mb-3"></div>
              <p className="text-sm font-medium">Loading history...</p>
            </div>
          ) : !historyList || historyList.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-slate-400 border border-dashed border-slate-200 rounded-xl">
              <Clock className="mb-2" size={32} />
              <p className="text-sm font-medium">No payments received yet</p>
              <p className="text-xs text-slate-400 mt-0.5">This customer has not made any collection entries.</p>
            </div>
          ) : (
            <>
              {/* Desktop View Table */}
              <div className="hidden sm:block border border-slate-200 rounded-xl overflow-hidden">
                <table className="w-full text-left text-sm border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                      <th className="px-4 py-3 text-xs uppercase tracking-wide">Sl No</th>
                      <th className="px-4 py-3 text-xs uppercase tracking-wide">Paid Date</th>
                      <th className="px-4 py-3 text-xs uppercase tracking-wide text-center">Mode</th>
                      <th className="px-4 py-3 text-xs uppercase tracking-wide text-right">Collected</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {sortedHistoryList.map((col, i) => {
                      const isUPI = col.paymentMode === 'UPI';
                      return (
                        <tr key={col.id} className="hover:bg-slate-50/50 text-slate-700">
                          <td className="px-4 py-3.5 font-medium text-slate-400">{sortedHistoryList.length - i}</td>
                          <td className="px-4 py-3.5 font-semibold text-slate-600">{formatDate(col.collectionDate)}</td>
                          <td className="px-4 py-3.5 text-center">
                            <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold uppercase ${
                              isUPI
                                ? 'bg-blue-50 text-blue-700 border border-blue-100'
                                : 'bg-emerald-50 text-emerald-700 border border-emerald-100'
                            }`}>
                              {isUPI ? <CreditCard size={10} /> : <Wallet size={10} />}
                              {col.paymentMode || 'CASH'}
                            </span>
                          </td>
                          <td className="px-4 py-3.5 text-right font-bold text-slate-800">₹{fmt(col.collectedAmount)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Mobile View Passbook */}
              <div className="block sm:hidden border border-slate-200 rounded-xl overflow-hidden bg-slate-50/20">
                <div className="bg-slate-100 px-3 py-2 border-b border-slate-200 flex justify-between items-center text-[10px] font-bold text-slate-500 tracking-wider">
                  <span>PASSBOOK LEDGER</span>
                </div>
                <div className="divide-y divide-slate-100 font-mono text-xs">
                  {sortedHistoryList.map((col, i) => {
                    const isUPI = col.paymentMode === 'UPI';
                    return (
                      <div key={col.id} className="px-3 py-2.5 flex items-center justify-between gap-1 hover:bg-slate-50 transition-colors">
                        {/* Sl No & Date */}
                        <div className="flex items-center gap-2 min-w-[75px]">
                          <span className="text-[10px] text-slate-400 font-semibold">{String(sortedHistoryList.length - i).padStart(2, '0')}</span>
                          <span className="text-slate-700 font-medium">{formatDate(col.collectionDate)}</span>
                        </div>
                        
                        {/* Payment Mode */}
                        <div className="flex-1 text-center min-w-[50px]">
                          <span className={`px-1 py-0.2 rounded text-[9px] font-extrabold tracking-wide uppercase ${
                            isUPI ? 'text-blue-700 bg-blue-50/50' : 'text-emerald-700 bg-emerald-50/50'
                          }`}>
                            {col.paymentMode || 'CASH'}
                          </span>
                        </div>
                        
                        {/* Collected Amount */}
                        <div className="min-w-[70px] text-right font-bold text-slate-800 pr-1">
                          ₹{fmt(col.collectedAmount)}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          )}
        </div>

        {/* Modal Footer */}
        {/* <div className="flex justify-end px-4 py-3 sm:px-6 sm:py-4 border-t border-slate-100 bg-slate-50/50">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 sm:px-5 sm:py-2.5 rounded-xl border border-slate-200 text-slate-600 font-semibold hover:bg-slate-50 text-xs sm:text-sm transition-colors cursor-pointer"
          >
            Close
          </button>
        </div> */}
      </div>
    </div>
  );
}
