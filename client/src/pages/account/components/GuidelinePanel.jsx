import React from 'react';
import { Search } from 'lucide-react';
import { useLanguage } from '../../../contexts/LanguageContext';

export default function GuidelinePanel({ accountType }) {
  const { t } = useLanguage();

  return (
    <div className="bg-slate-50 border border-dashed border-slate-300 rounded-2xl p-6 text-center space-y-2">
      <Search className="mx-auto text-slate-400" size={36} />
      <h3 className="font-medium text-slate-700">{t('no-customer-loaded')}</h3>
      <p className="text-xs text-slate-500 leading-relaxed">
        {accountType === 'NEW'
          ? t('guide-new-account')
          : t('guide-renewal-account')}
      </p>
    </div>
  );
}
