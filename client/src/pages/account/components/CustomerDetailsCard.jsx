import React from 'react';
import { CheckCircle } from 'lucide-react';

export default function CustomerDetailsCard({ customerDetails }) {
  if (!customerDetails) return null;

  return (
    <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
      <div className="flex items-center gap-2 text-slate-800 font-semibold border-b border-slate-200 pb-2">
        <CheckCircle className="text-emerald-500" size={20} />
        <span>Customer Information</span>
      </div>
      <div className="space-y-3 text-sm">
        <div>
          <span className="text-slate-500 block text-xs font-semibold uppercase">Customer ID</span>
          <span className="text-slate-800 font-bold text-base">{customerDetails.customerCode}</span>
        </div>
        <div>
          <span className="text-slate-500 block text-xs font-semibold uppercase">Name</span>
          <span className="text-slate-800 font-medium">{customerDetails.name}</span>
        </div>
        <div>
          <span className="text-slate-500 block text-xs font-semibold uppercase">Phone</span>
          <span className="text-slate-800 font-medium">{customerDetails.phone || 'N/A'}</span>
        </div>
        <div>
          <span className="text-slate-500 block text-xs font-semibold uppercase">Address</span>
          <span className="text-slate-800 font-medium block leading-relaxed">{customerDetails.address || 'N/A'}</span>
        </div>
        <div>
          <span className="text-slate-500 block text-xs font-semibold uppercase">Credit Limit</span>
          <span className="text-emerald-600 font-extrabold text-lg">₹{customerDetails.creditLimit.toLocaleString()}</span>
        </div>
      </div>
    </div>
  );
}
