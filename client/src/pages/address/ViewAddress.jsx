import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { User, MapPin, Building2, FileText, ArrowLeft, Edit } from 'lucide-react';
import { useGetAddressByIdQuery } from '~services/apiSlice';
import { useLanguage } from '../../contexts/LanguageContext';

export default function ViewAddress() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t } = useLanguage();
  const { data: addressResponse, isLoading, error } = useGetAddressByIdQuery(id);
  const [activeTab, setActiveTab] = useState('personal');

  const guarantorCode = addressResponse?.data?.guarantorCode || addressResponse?.guarantorCode;
  const { data: guarantorResponse } = useGetAddressByIdQuery(guarantorCode, {
    skip: !guarantorCode,
  });
  const guarantor = guarantorResponse?.data || guarantorResponse;

  const formatTitle = (title) => {
    if (!title) return '';
    const key = `title-${title.toLowerCase()}`;
    return t(key);
  };

  if (isLoading) {
    return (
      <div className="p-3 sm:p-4 md:p-6 text-center">
        <div className="bg-white rounded-xl sm:rounded-2xl shadow-sm p-8 border border-slate-200">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
          <p className="text-gray-600 font-semibold">{t('loading-address-details')}</p>
        </div>
      </div>
    );
  }

  if (error || !addressResponse) {
    return (
      <div className="p-3 sm:p-4 md:p-6 text-center">
        <div className="bg-white rounded-xl sm:rounded-2xl shadow-sm p-8 border border-slate-200">
          <div className="text-red-500 text-lg font-bold mb-4">{t('failed-load-address-details')}</div>
          <button
            onClick={() => navigate('/address/list')}
            className="flex items-center gap-2 px-4 py-2 bg-blue-500 text-white rounded-xl hover:bg-blue-600 transition-colors mx-auto font-semibold"
          >
            <ArrowLeft size={16} />
            {t('back-to-list')}
          </button>
        </div>
      </div>
    );
  }

  const address = addressResponse.data || addressResponse;

  const tabs = [
    { id: 'personal', label: t('personal-info'), icon: User, color: 'blue' },
    { id: 'address', label: t('address-info'), icon: MapPin, color: 'green' },
    { id: 'docs', label: t('documents'), icon: FileText, color: 'orange' },
    { id: 'business', label: t('business-info'), icon: Building2, color: 'cyan' },
  ];

  const DetailItem = ({ label, value }) => (
    <div className="bg-slate-50 border border-slate-100 rounded-xl p-3 sm:p-4">
      <span className="block text-[11px] sm:text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">{label}</span>
      <span className="text-sm font-bold text-slate-800 break-words">{value || '—'}</span>
    </div>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-2 sm:p-4">
      <div className="max-w-7xl mx-auto flex flex-col gap-3">
        {/* Header */}
        <div className="bg-white rounded-xl sm:rounded-2xl shadow-sm p-3 border border-slate-200">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="bg-blue-500 p-2 rounded-xl flex-shrink-0">
                <User className="text-white" size={20} />
              </div>
              <div className="min-w-0">
                <h1 className="text-base sm:text-lg font-bold text-slate-800 leading-tight">
                  {[formatTitle(address.title), address.name, address.surname].filter(Boolean).join(' ')}
                </h1>
                <p className="text-slate-500 text-[11px] sm:text-xs">{t('customer-id')}: {address.customerCode || address.id}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => navigate(`/address/edit/${address.id}`)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-orange-500 text-white font-semibold hover:bg-orange-600 transition-all duration-200 shadow-md shadow-orange-500/20 text-xs sm:text-sm"
              >
                <Edit size={14} />
                {t('edit')}
              </button>
              <button
                onClick={() => navigate('/address/list')}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-300 text-slate-700 font-semibold hover:bg-slate-50 transition-all duration-200 shadow-sm text-xs sm:text-sm"
              >
                <ArrowLeft size={14} />
                {t('back')}
              </button>
            </div>
          </div>
        </div>

        {/* Details Container */}
        <div className="bg-white rounded-xl sm:rounded-2xl shadow-sm border border-slate-200 overflow-hidden flex flex-col min-h-[400px]">
          {/* Tabs Navigation */}
          <div className="bg-slate-50 border-b border-slate-200 px-3 py-2 sm:px-4">
            <div className="flex flex-wrap gap-1 sm:gap-2">
              {tabs.map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex items-center gap-1.5 sm:gap-2 px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all duration-200 ${
                      isActive
                        ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20'
                        : 'text-slate-600 hover:bg-slate-200/70 hover:text-slate-800'
                    }`}
                  >
                    <Icon size={14} className="sm:w-4 sm:h-4" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Details Content */}
          <div className="p-4 sm:p-6 flex-1">
            {/* Personal Info Tab */}
            {activeTab === 'personal' && (
              <div className="space-y-4">
                <h3 className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-2">
                  <User size={16} className="text-blue-500" />
                  {t('personal-info')}
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
                  <DetailItem label={t('title')} value={formatTitle(address.title)} />
                  <DetailItem label={t('first-name')} value={address.name} />
                  <DetailItem label={t('surname')} value={address.surname} />
                  <DetailItem label={t('father-title')} value={formatTitle(address.fatherTitle)} />
                  <DetailItem label={t('father-name')} value={address.fatherName} />
                  <DetailItem label={t('dob')} value={address.dob ? new Date(address.dob).toLocaleDateString('en-IN') : '—'} />
                  <DetailItem label={t('aadhaar-number')} value={address.aadhaar} />
                  <DetailItem label={t('mobile-number')} value={address.phone || address.mobileNumber} />
                  <DetailItem label={t('credit-limit')} value={address.creditLimit !== null ? `₹${Number(address.creditLimit).toLocaleString()}` : ''} />
                  <DetailItem
                    label={t('supporting-cus-id') || 'Guarantor'}
                    value={
                      address.guarantorCode ? (
                        guarantor ? (
                          `${formatTitle(guarantor.title)} ${guarantor.name} ${guarantor.surname || ''} (${address.guarantorCode})`
                        ) : (
                          address.guarantorCode
                        )
                      ) : (
                        '—'
                      )
                    }
                  />
                </div>
                <div className="mt-4">
                  <DetailItem label={t('full-address')} value={address.address} />
                </div>
              </div>
            )}

            {/* Address Info Tab */}
            {activeTab === 'address' && (
              <div className="space-y-4">
                <h3 className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-2">
                  <MapPin size={16} className="text-green-500" />
                  {t('address-info')}
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
                  <DetailItem label={t('pin-code')} value={address.pincode} />
                  <DetailItem label={t('area')} value={address.area} />
                </div>
              </div>
            )}

            {/* Verification Documents Tab */}
            {activeTab === 'docs' && (
              <div className="space-y-4">
                <h3 className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-2">
                  <FileText size={16} className="text-orange-500" />
                  {t('verification-documents')}
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                  <DetailItem label={t('id-proof-1')} value={address.idProof1} />
                  <DetailItem label={t('id-proof-2')} value={address.idProof2} />
                  <DetailItem label={t('address-proof-1')} value={address.addressProof1} />
                  <DetailItem label={t('address-proof-2')} value={address.addressProof2} />
                </div>
              </div>
            )}

            {/* Business Info Tab */}
            {activeTab === 'business' && (
              <div className="space-y-4">
                <h3 className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-2">
                  <Building2 size={16} className="text-cyan-500" />
                  {t('business-info')}
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
                  <DetailItem label={t('shop-type')} value={address.shopType} />
                  <DetailItem label={t('shop-name')} value={address.shopName} />
                  <DetailItem label={t('customer-id')} value={address.customerCode} />
                  <DetailItem label={t('status')} value={address.status === 'ACTIVE' ? t('active') : address.status === 'INACTIVE' ? t('inactive') : address.status} />
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
