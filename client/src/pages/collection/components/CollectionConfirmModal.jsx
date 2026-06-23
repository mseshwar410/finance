import React from 'react';
import { AlertCircle } from 'lucide-react';

export default function CollectionConfirmModal({
  isOpen,
  onClose,
  mode,
  existingAmount,
  newAmount,
  onConfirm,
  fmt
}) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-sm sm:max-w-md overflow-hidden animate-in zoom-in-95 duration-200">
        
        {/* Modal Header */}
        <div className="flex items-center gap-3 px-5 py-4 border-b border-slate-100 bg-slate-50">
          <div className={`p-2.5 rounded-xl ${mode === 'info' ? 'bg-blue-50 text-blue-600' : 'bg-amber-50 text-amber-600'}`}>
            <AlertCircle size={20} />
          </div>
          <div>
            <h3 className="font-bold text-slate-800 text-sm sm:text-base">
              {mode === 'info' ? 'Already Collected' : 'Update Collection'}
            </h3>
            <p className="text-slate-500 text-[10px] sm:text-xs">Collection Entry Status</p>
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-5 space-y-4">
          {mode === 'info' ? (
            <p className="text-slate-600 text-xs sm:text-sm leading-relaxed">
              A collection of <strong className="text-slate-800">₹{fmt(existingAmount)}</strong> has already been recorded for this account on the selected date.
            </p>
          ) : (
            <div className="space-y-3">
              <p className="text-slate-600 text-xs sm:text-sm leading-relaxed">
                A collection of <strong className="text-slate-800">₹{fmt(existingAmount)}</strong> has already been recorded for this account on the selected date. Do you want to update it to the new amount?
              </p>
              
              <div className="grid grid-cols-2 gap-3 p-3 bg-slate-50 rounded-xl border border-slate-100 text-center font-mono">
                <div>
                  <span className="block text-[9px] font-semibold text-slate-400 uppercase tracking-wider">Already Collected</span>
                  <span className="text-xs sm:text-sm font-bold text-slate-500">₹{fmt(existingAmount)}</span>
                </div>
                <div className="border-l border-slate-200">
                  <span className="block text-[9px] font-semibold text-slate-400 uppercase tracking-wider">New Amount</span>
                  <span className="text-xs sm:text-sm font-bold text-emerald-600">₹{fmt(newAmount)}</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="flex justify-end gap-2 px-5 py-3.5 border-t border-slate-100 bg-slate-50">
          {mode === 'info' ? (
            <button
              type="button"
              onClick={onClose}
              className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-blue-600 text-white font-bold hover:bg-blue-700 text-xs sm:text-sm transition-all cursor-pointer text-center shadow-md shadow-blue-600/10 focus:outline-none active:scale-[0.98]"
            >
              OK
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={onClose}
                className="flex-1 sm:flex-initial px-5 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-bold hover:bg-slate-50 text-xs sm:text-sm transition-all cursor-pointer text-center focus:outline-none active:scale-[0.98]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onConfirm && onConfirm();
                  onClose();
                }}
                className="flex-1 sm:flex-initial px-5 py-2.5 rounded-xl bg-amber-600 text-white font-bold hover:bg-amber-700 text-xs sm:text-sm transition-all cursor-pointer text-center shadow-md shadow-amber-600/10 focus:outline-none active:scale-[0.98]"
              >
                Update
              </button>
            </>
          )}
        </div>

      </div>
    </div>
  );
}
