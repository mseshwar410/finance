import React, { useState, useEffect, useMemo } from 'react';
import { User, CreditCard, Building2, FileText, Save, ArrowLeft, ChevronLeft, ChevronRight, Edit, MapPin } from 'lucide-react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { useFormContext } from 'react-hook-form';
import { toast } from 'sonner';
import { FormContainer, FormSection, InputField, SelectField, TextAreaField } from '~components/forms';
import { getAddressSchema } from '~src/schemas/addressSchema';
import { useGetPincodeDetailsQuery } from '~services/pincodeApi';
import { useGetAddressByIdQuery, useUpdateAddressMutation, useLazyGetAddressByIdQuery } from '~services/apiSlice';
import { useAuth } from '@/authentication/AuthContext';
import MapModal from '../../components/MapModal';
import { useLanguage } from '../../contexts/LanguageContext';

const handleBack = () => {
  window.history.back();
};

// Inner component to access React Hook Form context
function AddressFormFields({ isSubmitting }) {
  const { formState: { errors }, watch, setValue, getValues } = useFormContext();
  const { t } = useLanguage();

  const titleOptions = useMemo(() => [
    { value: 'Mr', label: t('title-mr') },
    { value: 'Mrs', label: t('title-mrs') },
    { value: 'Ms', label: t('title-ms') },
    { value: 'Dr', label: t('title-dr') }
  ], [t]);

  const fatherTitleOptions = useMemo(() => [
    { value: 'Mr', label: t('title-mr') },
    { value: 'Late', label: t('title-late') }
  ], [t]);

  const [activeTab, setActiveTab] = useState('personal');
  const [areaOptions, setAreaOptions] = useState([{ value: '', label: t('select-area') }]);
  const [isLoadingAreas, setIsLoadingAreas] = useState(false);
  const [guarantorInfo, setGuarantorInfo] = useState(null);
  const [guarantorLoading, setGuarantorLoading] = useState(false);
  const { user } = useAuth();
  const orgCode = user?.uniqueCode || 'RVE';
  const [isMapOpen, setIsMapOpen] = useState(false);

  const handleMapConfirm = (resolvedAddress, coords) => {
    const addr = resolvedAddress.address || {};
    
    // Set PIN code
    const postcode = addr.postcode || '';
    if (postcode && /^\d{6}$/.test(postcode)) {
      setValue('pincode', postcode, { shouldValidate: true });
    }
    
    // Set Area
    const areaVal = addr.suburb || addr.neighbourhood || addr.city_district || addr.village || addr.city || '';
    if (areaVal) {
      setAreaOptions(prev => {
        const exists = prev.some(opt => opt.value === areaVal);
        if (!exists) {
          const filtered = prev.filter(opt => opt.value !== '');
          return [...filtered, { value: areaVal, label: areaVal }];
        }
        return prev;
      });
      setValue('area', areaVal, { shouldValidate: true });
    }
    
    // Format full address
    let fullAddr = resolvedAddress.display_name;
    fullAddr += `\nGPS: ${coords.lat.toFixed(6)}, ${coords.lng.toFixed(6)}`;
    
    setValue('address', fullAddr, { shouldValidate: true });
    setValue('latitude', coords.lat);
    setValue('longitude', coords.lng);
    
    toast.success(t('gps-autofill-success'));
  };

  const guarantorCode = watch('guarantorCode');
  const [triggerGetAddress] = useLazyGetAddressByIdQuery();

  // Fetch guarantor details on mount if guarantorCode is present
  useEffect(() => {
    const initialCode = getValues('guarantorCode');
    if (initialCode && initialCode.trim().length >= 4) {
      setGuarantorLoading(true);
      triggerGetAddress(initialCode.trim())
        .unwrap()
        .then((res) => {
          if (res) {
            setGuarantorInfo(res);
          }
        })
        .catch(() => {})
        .finally(() => {
          setGuarantorLoading(false);
        });
    }
  }, [triggerGetAddress, getValues]);

  const handleGuarantorBlur = async () => {
    const code = watch('guarantorCode');
    if (!code || code.trim().length < 4) {
      setGuarantorInfo(null);
      return;
    }
    if (guarantorLoading) return;
    if (guarantorInfo && guarantorInfo.customerCode === code.trim()) {
      return;
    }

    try {
      setGuarantorLoading(true);
      const rawRes = await triggerGetAddress(code.trim()).unwrap();
      const res = rawRes?.data || rawRes;
      if (res) {
        setGuarantorInfo(res);
      } else {
        setGuarantorInfo(null);
      }
    } catch (err) {
      setGuarantorInfo(null);
    } finally {
      setGuarantorLoading(false);
    }
  };

  const pincode = watch('pincode');

  const { data: pincodeData, isFetching: isFetchingPincode, error: pincodeError } = useGetPincodeDetailsQuery(pincode, {
    skip: !pincode || !/^\d{6}$/.test(pincode),
  });

  useEffect(() => {
    const isValid = pincode && /^\d{6}$/.test(pincode);
    if (!isValid) {
      setAreaOptions([{ value: '', label: t('select-area') }]);
      setIsLoadingAreas(false);
      return;
    }

    if (isFetchingPincode) {
      setIsLoadingAreas(true);
      setAreaOptions([{ value: '', label: t('loading-areas') }]);
      return;
    }

    setIsLoadingAreas(false);

    if (pincodeError) {
      console.error('Failed to fetch pincode details:', pincodeError);
      setAreaOptions([{ value: '', label: t('error-loading-areas') }]);
      return;
    }

    if (pincodeData && pincodeData[0] && pincodeData[0].Status === 'Success' && pincodeData[0].PostOffice) {
      const postOffices = pincodeData[0].PostOffice;
      const areas = postOffices.map(po => po.Name);
      
      const currentArea = getValues('area');
      if (currentArea && !areas.includes(currentArea)) {
        areas.push(currentArea);
      }
      
      const options = areas.map(a => ({ value: a, label: a }));
      setAreaOptions(options);

      if (currentArea && !areas.includes(currentArea)) {
        setValue('area', areas[0], { shouldValidate: true });
      } else if (!currentArea) {
        setValue('area', areas[0], { shouldValidate: true });
      }
    } else {
      setAreaOptions([{ value: '', label: t('no-areas-found') }]);
    }
  }, [pincode, pincodeData, isFetchingPincode, pincodeError, setValue, getValues, t]);

  const tabs = [
    { id: 'personal', label: t('personal-info'), icon: User, color: 'blue' },
    { id: 'other_personal', label: t('other-personal'), icon: User, color: 'blue' },
    { id: 'contact_docs', label: t('docs'), icon: FileText, color: 'orange' },
    { id: 'business', label: t('business-info'), icon: Building2, color: 'cyan' },
  ];

  const tabOrder = ['personal', 'other_personal', 'contact_docs', 'business'];

  const handleNext = (e) => {
    e.preventDefault();
    const currentIndex = tabOrder.indexOf(activeTab);
    if (currentIndex < tabOrder.length - 1) {
      setActiveTab(tabOrder[currentIndex + 1]);
    }
  };

  const handlePrev = (e) => {
    e.preventDefault();
    const currentIndex = tabOrder.indexOf(activeTab);
    if (currentIndex > 0) {
      setActiveTab(tabOrder[currentIndex - 1]);
    }
  };

  const hasTabErrors = (tabId) => {
    switch (tabId) {
      case 'personal':
        return !!(errors.title || errors.name || errors.surname || errors.mobileNumber || errors.pincode || errors.area || errors.creditLimit || errors.address || errors.guarantorCode);
      case 'other_personal':
        return !!(errors.fatherTitle || errors.fatherName || errors.dob || errors.aadhaar);
      case 'contact_docs':
        return !!(errors.idProof1 || errors.idProof2 || errors.addressProof1 || errors.addressProof2);
      case 'business':
        return !!(errors.shopType || errors.shopName);
      default:
        return false;
    }
  };

  return (
    <div className="bg-white rounded-xl sm:rounded-2xl shadow-sm border border-slate-200 overflow-hidden flex flex-col min-h-[460px] md:min-h-[500px]">
      {/* Tabs Navigation */}
      <div className="bg-slate-50 border-b border-slate-200 px-3 py-2 sm:px-4">
        <div className="flex flex-wrap gap-1 sm:gap-2">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            const hasError = hasTabErrors(tab.id);
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`relative flex items-center gap-1.5 sm:gap-2 px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all duration-200 ${
                  isActive
                    ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20'
                    : 'text-slate-600 hover:bg-slate-200/70 hover:text-slate-800'
                }`}
              >
                <Icon size={14} className="sm:w-4 sm:h-4" />
                <span>{tab.label}</span>
                {hasError && (
                  <span className="absolute -top-1 -right-1 flex h-2.5 w-2.5">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-red-500"></span>
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab Panels */}
      <div className="p-4 sm:p-6 flex-1">
        {/* Personal Information Tab */}
        <div className={activeTab === 'personal' ? 'block' : 'hidden'}>
          <FormSection
            title={t('personal-req-info')}
            icon={User}
            iconColor="blue"
            className="mb-0"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
              <SelectField name="title" label={t('title')} options={titleOptions} />
              <InputField name="name" label={t('first-name')} placeholder="First name" required />
              <InputField name="surname" label={t('surname')} placeholder="Surname" />
              <InputField name="mobileNumber" label={t('mobile-number')} type="tel" placeholder="10-digit mobile" required />
              <InputField name="pincode" label={t('pin-code')} placeholder="6-digit PIN" required />
              <SelectField name="area" label={t('area')} options={areaOptions} required />
              <InputField name="creditLimit" label={t('credit-limit')} placeholder="0.00" icon={CreditCard} required />
              <div className="flex flex-col">
                <InputField
                  name="guarantorCode"
                  label={t('supporting-cus-id') || 'Guarantor Customer ID'}
                  placeholder={`e.g. ${orgCode}0001`}
                  onChange={(e) => {
                    const val = e.target.value;
                    setValue('guarantorCode', val, { shouldValidate: true });
                    setGuarantorInfo(null);
                  }}
                  onBlur={handleGuarantorBlur}
                  onKeyDown={(e) => {
                    if (e.key === 'Tab' || e.key === 'Enter') {
                      if (guarantorLoading) {
                        e.preventDefault();
                        return;
                      }
                      if (guarantorCode && !guarantorInfo) {
                        e.preventDefault();
                        handleGuarantorBlur();
                      }
                    }
                  }}
                  isLoading={guarantorLoading}
                />
                {!guarantorLoading && guarantorCode && guarantorCode.trim().length >= 4 && !guarantorInfo && (
                  <p className="text-xs text-rose-500 mt-1 pl-1">{t('not-found')}</p>
                )}
                {!guarantorLoading && guarantorInfo && (
                  <p className="text-xs text-emerald-600 font-medium mt-1 pl-1">
                    {t('supporting-cus-id') || 'Guarantor'}: {guarantorInfo.name} {guarantorInfo.surname || ''} ({guarantorInfo.mobileNumber || guarantorInfo.phone || ''})
                  </p>
                )}
              </div>
            </div>
            <div className="mt-3 sm:mt-4">
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-sm font-medium text-slate-700 flex items-center gap-1.5">
                  <span>{t('full-address')}</span>
                  <span className="text-red-500">*</span>
                </label>
                <button
                  type="button"
                  onClick={() => setIsMapOpen(true)}
                  className="flex items-center gap-1.5 px-3 py-1 bg-blue-50 text-blue-600 border border-blue-200 rounded-lg text-xs font-semibold hover:bg-blue-100 active:bg-blue-200 transition-all cursor-pointer font-inter animate-pulse hover:animate-none"
                >
                  <MapPin size={13} className="text-blue-500" />
                  {t('locate-on-map')}
                </button>
              </div>
              <TextAreaField name="address" placeholder={t('enter-complete-address')} rows={2} required />
              
              <MapModal
                isOpen={isMapOpen}
                onClose={() => setIsMapOpen(false)}
                onConfirm={handleMapConfirm}
                orgCode={orgCode}
              />
            </div>
          </FormSection>
        </div>

        {/* Other Personal Info Tab */}
        <div className={activeTab === 'other_personal' ? 'block' : 'hidden'}>
          <FormSection
            title={t('other-personal')}
            icon={User}
            iconColor="blue"
            className="mb-0"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
              <SelectField name="fatherTitle" label={t('father-title')} options={fatherTitleOptions} />
              <InputField name="fatherName" label={t('father-name')} placeholder="Father's name" />
              <InputField name="dob" label={t('dob')} type="date" />
              <InputField name="aadhaar" label={t('aadhaar-number')} placeholder="12-digit Aadhaar" />
            </div>
          </FormSection>
        </div>

        {/* Contact & Docs Tab */}
        <div className={activeTab === 'contact_docs' ? 'block' : 'hidden'}>
          <FormSection
            title={t('verification-documents')}
            icon={FileText}
            iconColor="orange"
            className="mb-0"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
              <InputField name="idProof1" label={t('id-proof-1')} placeholder="e.g. PAN card" />
              <InputField name="idProof2" label={t('id-proof-2')} placeholder="e.g. Voter ID" />
              <InputField name="addressProof1" label={t('address-proof-1')} placeholder="e.g. Utility bill" />
              <InputField name="addressProof2" label={t('address-proof-2')} placeholder="e.g. Rent agreement" />
            </div>
          </FormSection>
        </div>

        {/* Business Information Tab */}
        <div className={activeTab === 'business' ? 'block' : 'hidden'}>
          <FormSection
            title={t('business-info')}
            icon={Building2}
            iconColor="cyan"
            className="mb-0"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 border-slate-100 pb-2">
              <InputField name="shopType" label={t('shop-type')} placeholder="e.g. Retail" />
              <InputField name="shopName" label={t('shop-name')} placeholder="Shop name" />
            </div>
          </FormSection>
        </div>
      </div>

      {/* Footer Navigation Buttons */}
      <div className="bg-slate-50 border-t border-slate-200 px-4 py-3 sm:px-6 flex justify-between items-center">
        <div>
          {activeTab !== 'personal' && (
            <button
              type="button"
              onClick={handlePrev}
              className="flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-200/70 rounded-xl transition-all duration-200 border border-slate-300 shadow-sm"
            >
              <ChevronLeft size={16} />
              {t('previous')}
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          {activeTab !== 'business' && (
            <button
              type="button"
              onClick={handleNext}
              className="flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-200/70 rounded-xl transition-all duration-200 border border-slate-300 shadow-sm"
            >
              {t('next')}
              <ChevronRight size={16} />
            </button>
          )}

          <button
            type="submit"
            form="address-form"
            disabled={isSubmitting}
            className="flex items-center gap-1.5 px-5 py-2 text-xs sm:text-sm font-semibold bg-gradient-to-r from-orange-500 to-orange-600 text-white hover:from-orange-600 hover:to-orange-700 rounded-xl transition-all duration-200 shadow-lg shadow-orange-500/30 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Save size={16} />
            {isSubmitting ? t('saving') : t('update-address')}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function EditAddress() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { t } = useLanguage();
  const { data: addressResponse, isLoading, error } = useGetAddressByIdQuery(id);
  const [updateAddress, { isLoading: isSubmitting }] = useUpdateAddressMutation();
  const [errorMsg, setErrorMsg] = useState('');

  const schema = useMemo(() => getAddressSchema(t), [t]);

  const handleSubmit = async (data, methods) => {
    setErrorMsg('');
    try {
      await updateAddress({ id, body: data }).unwrap();
      toast.success(t('address-updated-success'));
      if (location.state?.from === '/account/edit') {
        navigate('/account/edit', {
          state: {
            searchAccountNo: location.state.searchAccountNo,
            searchLineNo: location.state.searchLineNo
          }
        });
      } else if (location.state?.from === '/account/open') {
        navigate('/account/open', {
          state: {
            formData: location.state.formData
          }
        });
      } else {
        navigate('/address/list');
      }
    } catch (err) {
      console.error(err);
      const msg = err?.data?.message || err.message || t('saving-error');
      setErrorMsg(msg);
      toast.error(msg);
    }
  };

  if (isLoading) {
    return (
      <div className="p-3 sm:p-4 md:p-6 text-center">
        <div className="bg-white rounded-xl sm:rounded-2xl shadow-sm p-8 border border-slate-200">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
          <p className="text-gray-600 font-semibold">{t('loading') || 'Loading...'}</p>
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
  const defaultValues = {};
  for (const key in address) {
    defaultValues[key] = address[key] === null ? '' : address[key];
  }
  defaultValues.guarantorCode = defaultValues.guarantorCode || '';
  
  if (defaultValues.dob) {
    defaultValues.dob = defaultValues.dob.split('T')[0];
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-2 sm:p-4">
      <div className="max-w-7xl mx-auto flex flex-col gap-3">
        {/* Header */}
        <div className="bg-white rounded-xl sm:rounded-2xl shadow-sm p-3 border border-slate-200">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="bg-orange-500 p-2 rounded-xl flex-shrink-0">
                <Edit className="text-white" size={20} />
              </div>
              <div className="min-w-0">
                <h1 className="text-base sm:text-lg font-bold text-slate-800 leading-tight">{t('edit-address')} {id && `- ${id}`}</h1>
                <p className="text-slate-500 text-[11px] sm:text-xs">{t('update-address-details')}</p>
              </div>
            </div>
            <div>
              <button
                onClick={handleBack}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-300 text-slate-700 font-semibold hover:bg-slate-50 transition-all duration-200 shadow-sm text-xs sm:text-sm"
              >
                <ArrowLeft size={14} className="sm:w-4 sm:h-4" />
                {t('back')}
              </button>
            </div>
          </div>
        </div>

        {/* Error Message */}
        {errorMsg && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-3 text-red-600 text-xs sm:text-sm font-semibold flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse"></span>
            {errorMsg}
          </div>
        )}

        <FormContainer
          id="address-form"
          validationSchema={schema}
          defaultValues={defaultValues}
          onSubmit={handleSubmit}
        >
          <AddressFormFields isSubmitting={isSubmitting} />
        </FormContainer>
      </div>
    </div>
  );
}
