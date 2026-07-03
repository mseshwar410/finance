import React from 'react';
import { CheckCircle2, User, Phone, MapPin, CreditCard, Hash } from 'lucide-react';
import { useLanguage } from '../../../contexts/LanguageContext';

function DetailRow({ icon: Icon, label, value, valueClassName = '', onClick, clickable = false }) {
  return (
    <div
      onClick={onClick}
      className={`flex items-start justify-between gap-2 py-1.5 border-b border-slate-100 dark:border-slate-800 last:border-0 ${
        clickable ? 'cursor-pointer hover:bg-violet-50/60 dark:hover:bg-violet-900/10 rounded-lg px-1 -mx-1 transition-all group select-none' : ''
      }`}
    >
      {/* Label side */}
      <div className="flex items-center gap-1.5 min-w-0 shrink-0">
        {Icon && <Icon size={11} className="text-slate-400 dark:text-slate-500 shrink-0" />}
        <span className="text-[11px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wide whitespace-nowrap">
          {label}
        </span>
      </div>
      {/* Value side */}
      <span
        className={`text-xs font-semibold text-right leading-snug ${valueClassName} ${
          clickable ? 'group-hover:underline' : ''
        }`}
      >
        {value}
      </span>
    </div>
  );
}

export default function CustomerDetailsCard({ customerDetails, onCreditLimitClick = null }) {
  const { t } = useLanguage();
  if (!customerDetails) return null;

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm overflow-hidden">
      {/* Card Header */}
      <div className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-violet-50 to-purple-50 dark:from-violet-900/20 dark:to-purple-900/20 border-b border-slate-100 dark:border-slate-800">
        <CheckCircle2 size={14} className="text-emerald-500 shrink-0" />
        <span className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
          {t('customer-details-title')}
        </span>
      </div>

      {/* Rows */}
      <div className="px-4 py-2">
        <DetailRow
          icon={Hash}
          label={t('customer-id')}
          value={customerDetails.customerCode}
          valueClassName="text-violet-600 dark:text-violet-400 font-bold text-sm"
        />
        <DetailRow
          icon={User}
          label={t('customer-name')}
          value={customerDetails.name}
          valueClassName="text-slate-800 dark:text-slate-100"
        />
        <DetailRow
          icon={Phone}
          label={t('customer-phone')}
          value={customerDetails.phone || t('not-available')}
          valueClassName="text-slate-700 dark:text-slate-300"
        />
        <DetailRow
          icon={MapPin}
          label={t('customer-address')}
          value={customerDetails.address || t('not-available')}
          valueClassName="text-slate-600 dark:text-slate-400"
        />
        <DetailRow
          icon={CreditCard}
          label={t('customer-credit-limit')}
          value={`₹${customerDetails.creditLimit.toLocaleString('en-IN')}`}
          valueClassName={`text-base font-extrabold ${onCreditLimitClick ? 'text-blue-600 dark:text-blue-400' : 'text-emerald-600 dark:text-emerald-400'}`}
          onClick={onCreditLimitClick}
          clickable={!!onCreditLimitClick}
        />
      </div>
    </div>
  );
}
