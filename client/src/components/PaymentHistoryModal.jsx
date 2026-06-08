import React from 'react';
import dayjs from 'dayjs';
import { ClipboardList, AlertCircle, User, Phone, X } from 'lucide-react';

export default function PaymentHistoryModal({ isOpen, onClose, account }) {
  if (!isOpen || !account) return null;

  const fmt = (v) => (v !== undefined && v !== null ? Number(v).toLocaleString('en-IN') : '0');
  const formatDate = (dateStr) => (dateStr ? dayjs(dateStr).format('DD/MM/YYYY') : '—');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4 animate-fade-in">
      <div className="bg-white w-full max-w-2xl rounded-2xl shadow-xl border border-slate-200 overflow-hidden flex flex-col max-h-[85vh] animate-scale-up">
        {/* Modal Header */}
        <div className="flex items-start justify-between px-6 py-4 bg-white border-b border-slate-150">
          <div className="flex items-start gap-3">
            <div className="bg-gradient-to-r from-blue-500 to-indigo-500 p-2.5 rounded-xl text-white mt-0.5">
              <ClipboardList size={18} />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
                <span>Payment History</span>
                <span className="px-2 py-0.5 text-xs font-bold bg-indigo-50 text-indigo-700 border border-indigo-100 rounded-md">
                  A/C: {account.accountNo}
                </span>
              </h3>
              <div className="flex flex-wrap items-center gap-2 mt-1">
                <span className="inline-flex items-center gap-1 text-xs text-slate-500 font-semibold">
                  <User size={12} className="text-slate-400" />
                  <span className="text-slate-700">{account.customerName}</span>
                </span>
                <span className="h-3 w-px bg-slate-200"></span>
                <span className="inline-flex items-center gap-1 text-[10px] bg-slate-100 text-slate-655 px-2 py-0.5 rounded font-bold uppercase tracking-wider">
                  ID: {account.customerCode}
                </span>
                {account.phone && account.phone !== 'N/A' && (
                  <>
                    <span className="h-3 w-px bg-slate-200"></span>
                    <span className="inline-flex items-center gap-1 text-xs text-slate-500 font-medium">
                      <Phone size={12} className="text-slate-400" />
                      <span>{account.phone}</span>
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="text-slate-400 hover:text-slate-700 bg-slate-50 hover:bg-slate-100 p-2 rounded-full border border-slate-100 hover:border-slate-200 transition-all duration-200"
          >
            <X size={16} />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 pt-0 overflow-y-auto space-y-4">
          {/* Summary Stats */}
          <div className="flex flex-wrap items-center gap-3 bg-slate-50 px-4 py-2.5 rounded-xl border border-slate-100 text-xs">
            <span className="text-slate-500 font-semibold">
              Total Loan: <span className="text-slate-850 font-extrabold ml-1">₹{fmt((account.loanAmount ?? 0) + (account.interestAmount ?? 0))}</span>
            </span>
            <span className="h-3.5 w-px bg-slate-300/80"></span>
            <span className="text-slate-500 font-semibold">
              Paid Amount: <span className="text-emerald-600 font-extrabold ml-1">₹{fmt(account.paidAmount)}</span>
            </span>
            <span className="h-3.5 w-px bg-slate-300/80"></span>
            <span className="text-slate-500 font-semibold">
              Balance: <span className="text-rose-600 font-extrabold ml-1">₹{fmt(account.balance)}</span>
            </span>
          </div>

          {/* History Table */}
          <div>
            <h4 className="text-xs font-bold text-slate-700 mb-2 uppercase tracking-wider">Payments Received</h4>
            {(!account.collections || account.collections.length === 0) ? (
              <div className="flex flex-col items-center justify-center py-8 text-slate-400 border border-dashed border-slate-200 rounded-xl">
                <AlertCircle size={20} className="mb-1 text-slate-300" />
                <p className="text-xs font-semibold text-slate-500">No payment history found</p>
                <p className="text-[10px] text-slate-400">No payments have been collected for this account yet.</p>
              </div>
            ) : (
              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <div className="max-h-[320px] overflow-y-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead className="sticky top-0 bg-slate-50 z-10 shadow-[0_1px_0_0_rgba(226,232,240,1)]">
                      <tr className="bg-slate-50 text-slate-600 font-semibold">
                        <th className="px-3 py-2.5 border-r border-slate-200">S.No</th>
                        <th className="px-3 py-2.5 border-r border-slate-200">Collection Date</th>
                        <th className="px-3 py-2.5 border-r border-slate-200 text-right">Collected Amount</th>
                        <th className="px-3 py-2.5 text-center">Payment Mode</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {account.collections.map((col, cIdx) => (
                        <tr key={col.id} className="hover:bg-slate-50/50">
                          <td className="px-3 py-2 border-r border-slate-200 font-medium text-slate-500">{cIdx + 1}</td>
                          <td className="px-3 py-2 border-r border-slate-200 font-semibold text-slate-700">
                            {formatDate(col.collectionDate)}
                          </td>
                          <td className="px-3 py-2 border-r border-slate-200 text-right font-bold text-emerald-600">
                            ₹{fmt(col.collectedAmount)}
                          </td>
                          <td className="px-3 py-2 text-center">
                            <span className="inline-flex px-2 py-0.5 rounded-full text-[9px] font-bold bg-blue-50 text-blue-700 border border-blue-100">
                              {col.paymentMode}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Modal Footer */}
        <div className="flex justify-end gap-2 px-5 py-3 bg-slate-50 border-t border-slate-100">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 font-bold text-xs transition-all"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
