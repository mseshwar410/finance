import React from 'react';
import { Award, Check, X, CreditCard } from 'lucide-react';
import Modal from '@/components/ui/Modal';

export default function ChitFundModal({
  isOpen,
  onClose,
  chitFundData,
  fmt,
  title = "Chit Fund Paid Details"
}) {
  const list = Array.isArray(chitFundData) ? chitFundData : [];

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      icon={CreditCard}
      maxWidth="max-w-md"
    >
      <div className="space-y-4 flex flex-col h-full">
        {list.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-slate-400 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
            <Award className="mb-2 text-slate-300 dark:text-slate-700" size={32} />
            <p className="text-sm font-semibold">No Chit Entries Paid</p>
            <p className="text-xs text-slate-400 mt-0.5">Paid chits for today will appear here.</p>
          </div>
        ) : (
          <div className="border border-slate-200/60 dark:border-slate-800/65 rounded-xl overflow-hidden">
            {/* Headers */}
            <div className="bg-slate-50/80 dark:bg-slate-900/60 px-3 py-2 border-b border-slate-200/60 dark:border-slate-800/60 flex justify-between items-center text-[10px] font-bold text-slate-500 dark:text-slate-400">
              <span className="flex-1 text-left uppercase tracking-wider">Name</span>
              <span className="w-16 text-center uppercase tracking-wider">Due No</span>
              <span className="w-16 text-center uppercase tracking-wider">Picked</span>
              <span className="w-24 text-right uppercase tracking-wider">Amount</span>
            </div>

            {/* List */}
            <div className="overflow-y-auto max-h-[350px] divide-y divide-slate-100 dark:divide-slate-800/50">
              {list.map((item, idx) => (
                <div key={idx} className="px-3 py-2 flex items-center justify-between hover:bg-slate-50/50 dark:hover:bg-slate-950/20 transition-all text-xs">
                  <div className="flex-1 pr-2 min-w-0 font-semibold text-slate-700 dark:text-slate-300 truncate">
                    {item.name}
                  </div>
                  <div className="w-16 text-center text-slate-500 font-medium">
                    {item.dueNo}
                  </div>
                  <div className="w-16 flex justify-center">
                    {item.picked ? (
                      <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 text-[9px] font-bold uppercase tracking-wider flex items-center gap-0.5">
                        <Check size={8} /> Yes
                      </span>
                    ) : (
                      <span className="px-1.5 py-0.5 rounded bg-slate-50 text-slate-400 border border-slate-200 text-[9px] font-medium uppercase tracking-wider flex items-center gap-0.5">
                        <X size={8} /> No
                      </span>
                    )}
                  </div>
                  <div className="w-24 text-right font-mono font-bold text-slate-800 dark:text-slate-100">
                    ₹{fmt(item.dueAmount)}
                  </div>
                </div>
              ))}
            </div>

            {/* Summary footer */}
            <div className="bg-slate-50 px-4 py-2 border-t border-slate-200 flex justify-between items-center text-xs font-bold text-slate-700">
              <span>Total Paid ({list.length})</span>
              <span className="font-mono text-sm text-slate-900">
                ₹{fmt(list.reduce((sum, item) => sum + (item.dueAmount || 0), 0))}
              </span>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}
