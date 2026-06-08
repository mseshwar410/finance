import React from 'react';
import { X, Banknote, Clock } from 'lucide-react';

export default function CurrentCollectionModal({
  isOpen,
  onClose,
  isFetching,
  curColData,
  collectionDate,
  fmt
}) {
  if (!isOpen) return null;

  // Safe extraction of the collections list array from RTK Query object
  const curColList = Array.isArray(curColData)
    ? curColData
    : Array.isArray(curColData?.data)
    ? curColData.data
    : [];

  const accountsPaidCount = curColList.filter(c => c.collectedAmount > 0).length;
  const totalCollectedSum = curColList.reduce((sum, col) => sum + (col.collectedAmount || 0), 0);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-3xl max-h-[85vh] flex flex-col overflow-hidden animate-in zoom-in-95 duration-200">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50">
          <div className="flex items-center gap-2.5">
            <div className="bg-blue-100 p-2 rounded-xl text-blue-700">
              <Banknote size={18} />
            </div>
            <div>
              <h3 className="font-bold text-slate-800 text-base">Current Date Collection</h3>
              <p className="text-slate-500 text-xs">
                Payments on Date: {collectionDate?.format('DD/MM/YYYY')}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto flex-1 space-y-5">
          {isFetching ? (
            <div className="flex flex-col items-center justify-center py-12 text-slate-400">
              <div className="w-8 h-8 border-4 border-slate-200 border-t-blue-500 rounded-full animate-spin mb-3"></div>
              <p className="text-sm font-medium">Loading collections...</p>
            </div>
          ) : curColList.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-slate-400 border border-dashed border-slate-200 rounded-xl">
              <Clock className="mb-2" size={32} />
              <p className="text-sm font-medium">No collections recorded on this date</p>
              <p className="text-xs text-slate-400 mt-0.5">Use the collection entry form to record payments for this date.</p>
            </div>
          ) : (
            <>
              {/* Summary Cards */}
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
                  <span className="text-xs font-semibold text-slate-500 uppercase block tracking-wider">Accounts Paid</span>
                  <span className="text-2xl font-black text-slate-800 mt-1 block">
                    {accountsPaidCount} / {curColList.length}
                  </span>
                </div>
                <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-4">
                  <span className="text-xs font-semibold text-emerald-700 uppercase block tracking-wider">Total Collected</span>
                  <span className="text-2xl font-black text-emerald-600 mt-1 block">
                    ₹{fmt(totalCollectedSum)}
                  </span>
                </div>
              </div>

              {/* Collections Table */}
              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <table className="w-full text-left text-sm border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                      <th className="px-4 py-3 text-xs uppercase tracking-wide">Sl No</th>
                      <th className="px-4 py-3 text-xs uppercase tracking-wide">Account No</th>
                      <th className="px-4 py-3 text-xs uppercase tracking-wide">Customer Name</th>
                      <th className="px-4 py-3 text-xs uppercase tracking-wide">Line No</th>
                      <th className="px-4 py-3 text-xs uppercase tracking-wide text-right">Expected</th>
                      <th className="px-4 py-3 text-xs uppercase tracking-wide text-right">Collected</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {curColList.map((col, i) => (
                      <tr key={col.id} className="hover:bg-slate-50/50 text-slate-700">
                        <td className="px-4 py-3 font-medium text-slate-400">{i + 1}</td>
                        <td className="px-4 py-3 font-bold text-slate-800">{col.accountNo}</td>
                        <td className="px-4 py-3 font-semibold text-slate-600">{col.customerName}</td>
                        <td className="px-4 py-3 font-medium text-slate-500">Line {col.lineNumber}</td>
                        <td className="px-4 py-3 text-right font-medium text-slate-500">₹{fmt(col.collectionAmount)}</td>
                        <td className="px-4 py-3 text-right font-extrabold text-emerald-600">₹{fmt(col.collectedAmount)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>

        {/* Modal Footer */}
        <div className="flex justify-end px-6 py-4 border-t border-slate-100 bg-slate-50/50">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-semibold hover:bg-slate-50 text-sm transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
