import React from 'react';
import { Search } from 'lucide-react';

export default function GuidelinePanel({ accountType }) {
  return (
    <div className="bg-slate-50 border border-dashed border-slate-300 rounded-2xl p-6 text-center space-y-2">
      <Search className="mx-auto text-slate-400" size={36} />
      <h3 className="font-medium text-slate-700">No Customer Loaded</h3>
      <p className="text-xs text-slate-500 leading-relaxed">
        {accountType === 'NEW'
          ? 'Enter a valid Customer ID and click outside the input field to fetch details.'
          : 'Enter a valid active Account Number and click outside the input field to load details.'}
      </p>
    </div>
  );
}
