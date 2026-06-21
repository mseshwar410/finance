import React from 'react';
import { CheckCircle } from 'lucide-react';
import { useLanguage } from '../../../contexts/LanguageContext';

export default function CustomerDetailsCard({ customerDetails, onCreditLimitClick = null }) {
  const { t } = useLanguage();
  if (!customerDetails) return null;

  return (
    <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
      <div className="flex items-center gap-2 text-slate-800 font-semibold border-b border-slate-200 pb-2">
        <CheckCircle className="text-emerald-500" size={20} />
        <span>{t('customer-details-title')}</span>
      </div>
      <div className="space-y-3 text-sm">
        <div>
          <span className="text-slate-500 block text-xs font-semibold uppercase">{t('customer-id')}</span>
          <span className="text-slate-800 font-bold text-base">{customerDetails.customerCode}</span>
        </div>
        <div>
          <span className="text-slate-500 block text-xs font-semibold uppercase">{t('customer-name')}</span>
          <span className="text-slate-800 font-medium">{customerDetails.name}</span>
        </div>
        <div>
          <span className="text-slate-500 block text-xs font-semibold uppercase">{t('customer-phone')}</span>
          <span className="text-slate-800 font-medium">{customerDetails.phone || t('not-available')}</span>
        </div>
        <div>
          <span className="text-slate-500 block text-xs font-semibold uppercase">{t('customer-address')}</span>
          <span className="text-slate-800 font-medium block leading-relaxed">{customerDetails.address || t('not-available')}</span>
        </div>
        <div 
          onClick={onCreditLimitClick} 
          className={`flex flex-col ${onCreditLimitClick ? 'cursor-pointer group select-none hover:bg-white/50 p-1.5 rounded-lg -m-1.5 transition-all' : ''}`}
        >
          <span className="text-slate-500 block text-xs font-semibold uppercase">{t('customer-credit-limit')}</span>
          <span className={`font-extrabold text-lg ${onCreditLimitClick ? 'text-blue-600 group-hover:text-blue-800 group-hover:underline' : 'text-emerald-600'}`}>
            ₹{customerDetails.creditLimit.toLocaleString()}
          </span>
        </div>
      </div>
    </div>
  );
}
