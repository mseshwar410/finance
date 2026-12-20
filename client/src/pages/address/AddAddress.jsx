import React, { useState, useEffect, useRef, useMemo } from 'react';
import { User, CreditCard, Building2, FileText, Save, ArrowLeft, ChevronLeft, ChevronRight, MapPin, Search, X, Loader2, CheckCircle2, Copy, Check, Plus, Eye, List } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../authentication/AuthContext';
import { useFormContext } from 'react-hook-form';
import { FormContainer, FormSection, InputField, SelectField, TextAreaField } from '~components/forms';
import { getAddressSchema } from '~src/schemas/addressSchema';
import { useGetPincodeDetailsQuery } from '~services/pincodeApi';
import { useCreateAddressMutation, useGetLineAreasQuery, useLazyGetAddressByIdQuery } from '~services/apiSlice';
import { toast } from 'sonner';

import MapModal from '../../components/MapModal';
import Modal from '@/components/ui/Modal';
import { useLanguage } from '../../contexts/LanguageContext';

const formatCustomerId = (value, orgCode) => {
  if (!value) return '';
  const trimmed = value.trim();
  if (!trimmed) return '';

  if (/^\d+$/.test(trimmed)) {
    return `${orgCode}${trimmed.padStart(4, '0')}`;
  }

  const regex = new RegExp(`^(${orgCode})\\s*(\\d+)$`, 'i');
  const match = trimmed.match(regex);
  if (match) {
    const numPart = match[2];
    return `${orgCode}${numPart.padStart(4, '0')}`;
  }

  return trimmed;
};

const defaultValues = {
  title: '',
  name: '',
  surname: '',
  fatherTitle: '',
  fatherName: '',
  dob: '',
  aadhaar: '',
  address: '',
  area: '',
  pincode: '',
  mobileNumber: '',
  mobileNumber2: '',
  mobileNumber3: '',
  idProof1: '',
  idProof2: '',
  addressProof1: '',
  addressProof2: '',
  shopType: '',
  shopName: '',
  creditLimit: '',
  guarantorCode: ''
};

const handleBack = () => {
  window.history.back();
};

// Inner component to access React Hook Form context
function AddressFormFields({ isSubmitting }) {
  const { user } = useAuth();
  const orgCode = user?.uniqueCode || 'RVE';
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
  const [extraPhoneCount, setExtraPhoneCount] = useState(0);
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
    if (initialCode) {
      const formattedCode = formatCustomerId(initialCode, orgCode);
      if (formattedCode !== initialCode) {
        setValue('guarantorCode', formattedCode);
      }
      if (formattedCode.trim().length >= 4) {
        setGuarantorLoading(true);
        triggerGetAddress(formattedCode.trim())
          .unwrap()
          .then((res) => {
            if (res) {
              setGuarantorInfo(res);
            }
          })
          .catch(() => { })
          .finally(() => {
            setGuarantorLoading(false);
          });
      }
    }
  }, [triggerGetAddress, getValues, orgCode, setValue]);

  const handleGuarantorBlur = async (inputCode) => {
    const code = typeof inputCode === 'string' ? inputCode : watch('guarantorCode');
    if (!code) {
      setGuarantorInfo(null);
      return;
    }
    const formattedCode = formatCustomerId(code, orgCode);
    if (formattedCode !== code) {
      setValue('guarantorCode', formattedCode, { shouldValidate: true });
    }
    if (formattedCode.trim().length < 4) {
      setGuarantorInfo(null);
      return;
    }
    if (guarantorLoading) return;
    if (guarantorInfo && guarantorInfo.customerCode === formattedCode.trim()) {
      return;
    }

    try {
      setGuarantorLoading(true);
      const rawRes = await triggerGetAddress(formattedCode.trim()).unwrap();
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

  const { data: lineAreasData, isLoading: isLoadingLineAreas } = useGetLineAreasQuery();
  const enabledLineAreaOptions = useMemo(() => {
    const list = lineAreasData?.data || lineAreasData || [];
    if (!Array.isArray(list)) return [];
    const unique = Array.from(
      new Set(
        list
          .filter((item) => item && item.isActive)
          .map((item) => String(item.name || '').trim())
          .filter(Boolean)
      )
    );
    return unique.sort((a, b) => a.localeCompare(b)).map((name) => ({ value: name, label: name }));
  }, [lineAreasData]);

  const pincode = watch('pincode');

  const { data: pincodeData, isFetching: isFetchingPincode, error: pincodeError } = useGetPincodeDetailsQuery(pincode, {
    skip: !pincode || !/^\d{6}$/.test(pincode),
  });

  useEffect(() => {
    const isValid = pincode && /^\d{6}$/.test(pincode);
    if (!isValid) {
      if (isLoadingLineAreas) {
        setIsLoadingAreas(true);
        setAreaOptions([{ value: '', label: t('loading-areas') }]);
        return;
      }

      const options = [...enabledLineAreaOptions];
      const currentArea = String(getValues('area') || '').trim();
      if (currentArea && !options.some((opt) => opt.value === currentArea)) {
        options.push({ value: currentArea, label: currentArea });
      }
      setAreaOptions([{ value: '', label: t('select-area') }, ...options]);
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
  }, [pincode, pincodeData, isFetchingPincode, pincodeError, enabledLineAreaOptions, isLoadingLineAreas, setValue, getValues, t]);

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
    <div className="bg-white dark:bg-slate-900 rounded-xl sm:rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col min-h-[460px] md:min-h-[500px]">
      {/* Tabs Navigation */}
      <div className="bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 px-3 py-2 sm:px-4">
        <div className="flex flex-wrap gap-1.5 sm:gap-2">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            const hasError = hasTabErrors(tab.id);
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`relative flex items-center gap-1.5 sm:gap-2 px-2.5 py-1.5 sm:px-3 sm:py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all duration-200 cursor-pointer ${isActive
                  ? 'bg-gradient-to-br from-violet-500 to-purple-600 text-white shadow-md shadow-purple-500/20'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-800 hover:text-slate-800 dark:hover:text-slate-200'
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
      <div className="p-3 sm:p-6 flex-1">
        {/* Personal Information Tab (Required Fields) */}
        <div className={activeTab === 'personal' ? 'block' : 'hidden'}>
          <FormSection
            title={t('personal-req-info')}
            icon={User}
            iconColor="blue"
            className="mb-0"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
              <SelectField name="title" label={t('title')} options={titleOptions} compact />
              <InputField name="name" label={t('first-name')} placeholder="First name" compact required />
              <InputField name="surname" label={t('surname')} placeholder="Surname" compact />
              <div className="flex flex-row items-end gap-2">
                <div className="flex-1 min-w-0">
                  <InputField name="mobileNumber" label={t('mobile-number')} type="tel" placeholder="10-digit mobile" compact required />
                </div>
                {extraPhoneCount < 2 && (
                  <button
                    type="button"
                    onClick={() => setExtraPhoneCount((prev) => Math.min(prev + 1, 2))}
                    className="mb-0.5 inline-flex items-center gap-1 px-3 py-2 text-xs font-semibold text-indigo-600 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-lg transition-colors shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add
                  </button>
                )}
              </div>
              {extraPhoneCount >= 1 && (
                <InputField name="mobileNumber2" label={`${t('mobile-number')} 2`} type="tel" placeholder="Optional 10-digit" compact />
              )}
              {extraPhoneCount >= 2 && (
                <InputField name="mobileNumber3" label={`${t('mobile-number')} 3`} type="tel" placeholder="Optional 10-digit" compact />
              )}
              <InputField name="pincode" label={t('pin-code')} placeholder="6-digit PIN (Optional)" compact />
              <SelectField name="area" label={t('area')} options={areaOptions} compact required />
              <InputField name="creditLimit" label={t('credit-limit')} placeholder="0.00" icon={CreditCard} compact required />
              <div className="flex flex-col">
                <InputField
                  name="guarantorCode"
                  label={t('supporting-cus-id')}
                  placeholder={`e.g. ${orgCode}0001`}
                  compact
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
                      const formattedId = formatCustomerId(guarantorCode, orgCode);
                      if (formattedId !== guarantorCode) {
                        setValue('guarantorCode', formattedId, { shouldValidate: true });
                      }
                      if (formattedId && (!guarantorInfo || guarantorInfo.customerCode !== formattedId.trim())) {
                        e.preventDefault();
                        handleGuarantorBlur(formattedId);
                      }
                    }
                  }}
                  isLoading={guarantorLoading}
                />
                {!guarantorLoading && guarantorCode && guarantorCode.trim().length >= 4 && !guarantorInfo && (
                  <p className="text-[11px] text-rose-500 font-semibold mt-1 pl-0.5 flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-rose-400 inline-block"></span>
                    {t('not-found')}
                  </p>
                )}
                {!guarantorLoading && guarantorInfo && (
                  <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold mt-1 pl-0.5 flex items-center gap-1 truncate">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block shrink-0"></span>
                    {guarantorInfo.name} {guarantorInfo.surname || ''}
                  </p>
                )}
              </div>
            </div>
            <div className="mt-3 sm:mt-4">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                <label className="text-sm font-medium text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                  <span>{t('full-address')}</span>
                  <span className="text-red-500">*</span>
                </label>
                <button
                  type="button"
                  onClick={() => setIsMapOpen(true)}
                  className="shrink-0 flex items-center gap-1.5 px-3 py-1 bg-blue-50 dark:bg-blue-950/20 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-900/30 rounded-lg text-xs font-semibold hover:bg-blue-100 dark:hover:bg-blue-950/30 active:bg-blue-200 dark:active:bg-blue-950/40 transition-all cursor-pointer font-inter animate-pulse hover:animate-none"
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
              <SelectField name="fatherTitle" label={t('father-title')} options={fatherTitleOptions} compact />
              <InputField name="fatherName" label={t('father-name')} placeholder="Father's name" compact />
              <InputField name="dob" label={t('dob')} type="date" compact />
              <InputField name="aadhaar" label={t('aadhaar-number')} placeholder="12-digit Aadhaar" compact />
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
              <InputField name="idProof1" label={t('id-proof-1')} placeholder="e.g. PAN card" compact />
              <InputField name="idProof2" label={t('id-proof-2')} placeholder="e.g. Voter ID" compact />
              <InputField name="addressProof1" label={t('address-proof-1')} placeholder="e.g. Utility bill" compact />
              <InputField name="addressProof2" label={t('address-proof-2')} placeholder="e.g. Rent agreement" compact />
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
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
              <InputField name="shopType" label={t('shop-type')} placeholder="e.g. Retail" compact />
              <InputField name="shopName" label={t('shop-name')} placeholder="Shop name" compact />
            </div>
          </FormSection>
        </div>
      </div>

      {/* Footer Navigation Buttons */}
      <div className="bg-slate-50 dark:bg-slate-950 border-t border-slate-200 dark:border-slate-800 px-3 py-3 sm:px-6 flex flex-wrap justify-between items-center gap-2">
        <div>
          {activeTab !== 'personal' && (
            <button
              type="button"
              onClick={handlePrev}
              className="flex items-center gap-1.5 px-3 sm:px-4 py-2 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 rounded-xl transition-all duration-200 border border-slate-300 dark:border-slate-700 shadow-sm cursor-pointer"
            >
              <ChevronLeft size={16} />
              {t('previous')}
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 ml-auto">
          {activeTab !== 'business' && (
            <button
              type="button"
              onClick={handleNext}
              className="flex items-center gap-1.5 px-3 sm:px-4 py-2 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 rounded-xl transition-all duration-200 border border-slate-300 dark:border-slate-700 shadow-sm cursor-pointer"
            >
              {t('next')}
              <ChevronRight size={16} />
            </button>
          )}

          <button
            type="submit"
            form="address-form"
            disabled={isSubmitting}
            className="flex items-center gap-1.5 px-4 sm:px-5 py-2 text-xs sm:text-sm font-semibold bg-gradient-to-r from-violet-500 to-purple-600 hover:from-violet-600 hover:to-purple-700 text-white rounded-xl transition-all duration-200 shadow-md shadow-purple-500/25 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
          >
            <Save size={16} />
            {isSubmitting ? t('saving') : t('save-address')}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function AddAddress() {
  const navigate = useNavigate();
  const [createAddress, { isLoading: isSubmitting }] = useCreateAddressMutation();
  const [errorMsg, setErrorMsg] = useState('');
  const [isSuccessModalOpen, setIsSuccessModalOpen] = useState(false);
  const [successData, setSuccessData] = useState(null);
  const [formKey, setFormKey] = useState(0);
  const { t } = useLanguage();
  const schema = useMemo(() => getAddressSchema(t), [t]);

  const handleSubmit = async (data, methods) => {
    setErrorMsg('');
    try {
      const response = await createAddress(data).unwrap();
      const customerData = response?.data || response;
      setSuccessData(customerData);
      setIsSuccessModalOpen(true);
    } catch (err) {
      console.error(err);
      const msg = err?.data?.message || err.message || t('saving-error');
      setErrorMsg(msg);
      toast.error(msg);
    }
  };

  const handleAddAnother = () => {
    setFormKey(prev => prev + 1);
    setIsSuccessModalOpen(false);
    setSuccessData(null);
  };

  const handleViewDetails = () => {
    setIsSuccessModalOpen(false);
    if (successData?.customerCode) {
      navigate(`/address/view/${successData.customerCode}`);
    }
  };

  const handleOpenAccount = () => {
    setIsSuccessModalOpen(false);
    if (successData?.customerCode) {
      navigate('/account/open', { state: { customerId: successData.customerCode } });
    }
  };

  const handleGoToList = () => {
    setIsSuccessModalOpen(false);
    navigate('/address/list');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-950 dark:to-slate-900 p-2 sm:p-4 transition-colors duration-300">
      <div className="max-w-3xl mx-auto w-full flex flex-col gap-3">
        {/* Header */}
        <div className="bg-white dark:bg-slate-900 rounded-xl sm:rounded-2xl shadow-sm p-3 border border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="bg-gradient-to-br from-violet-500 to-purple-600 p-2 rounded-xl flex-shrink-0 shadow-sm shadow-purple-500/20">
                <User className="text-white" size={20} />
              </div>
              <div className="min-w-0">
                <h1 className="text-base sm:text-lg font-bold text-slate-800 dark:text-slate-100 leading-tight">{t('add-new-address')}</h1>
                <p className="text-slate-500 dark:text-slate-400 text-[11px] sm:text-xs">{t('complete-address-form')}</p>
              </div>
            </div>
            <div>
              <button
                onClick={handleBack}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 transition-all duration-200 shadow-sm text-xs sm:text-sm cursor-pointer"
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
          key={formKey}
          id="address-form"
          validationSchema={schema}
          defaultValues={defaultValues}
          onSubmit={handleSubmit}
        >
          <AddressFormFields isSubmitting={isSubmitting} errorMsg={errorMsg} />
        </FormContainer>
      </div>

      {/* Success Modal */}
      <Modal
        isOpen={isSuccessModalOpen}
        onClose={handleGoToList}
        title={t('address-saved-success')}
        subtitle={t('cust-record-created-verified')}
        icon={CheckCircle2}
        maxWidth="max-w-md"
      >
        <div className="flex flex-col items-center text-center p-2">
          {/* Animated Success Circle */}
          <div className="relative flex items-center justify-center w-12 h-12 rounded-full bg-emerald-50 dark:bg-emerald-950/30 text-emerald-500 mb-3">
            <span className="absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-20 animate-ping"></span>
            <CheckCircle2 size={28} className="relative text-emerald-600 dark:text-emerald-400" />
          </div>

          <p className="text-slate-600 dark:text-slate-400 text-sm mb-4">
            {t('cust-record-saved')}
          </p>

          {/* Premium Customer Info Card */}
          <div className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-800 rounded-xl p-3 mb-4 shadow-inner text-left text-xs">
            <div className="grid grid-cols-[85px_1fr] gap-x-2 gap-y-2">
              <span className="font-bold text-slate-400 dark:text-slate-500">{t('id-code')}</span>
              <span className="font-extrabold text-violet-600 dark:text-violet-400 font-mono tracking-wide">
                {successData?.customerCode}
              </span>

              <span className="font-bold text-slate-400 dark:text-slate-500">{t('customer-name')}</span>
              <span className="font-bold text-slate-800 dark:text-slate-100">
                {successData?.title ? `${successData.title}. ` : ''}
                {successData?.name} {successData?.surname || ''}
              </span>

              {successData?.mobileNumber && (
                <>
                  <span className="font-bold text-slate-400 dark:text-slate-500">{t('mobile-number')}</span>
                  <span className="font-medium text-slate-700 dark:text-slate-300">
                    {successData.mobileNumber}
                  </span>
                </>
              )}

              {(successData?.area || successData?.pincode) && (
                <>
                  <span className="font-bold text-slate-400 dark:text-slate-500">{t('area-pin')}</span>
                  <span className="font-medium text-slate-700 dark:text-slate-300">
                    {successData.area ? `${successData.area}, ` : ''}
                    {successData.pincode || ''}
                  </span>
                </>
              )}
            </div>
          </div>

          {/* Actions */}
          <div className="w-full flex flex-col gap-2.5">
            <button
              type="button"
              onClick={handleOpenAccount}
              className="w-full py-2.5 bg-gradient-to-r from-violet-500 to-purple-600 hover:from-violet-600 hover:to-purple-700 text-white rounded-xl font-bold text-sm transition-all duration-200 shadow-md shadow-purple-500/25 flex items-center justify-center gap-2 cursor-pointer"
            >
              <CreditCard size={16} />
              {t('open-loan-account')}
            </button>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleAddAnother}
                className="py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 rounded-xl font-semibold text-xs hover:bg-slate-50 dark:hover:bg-slate-800 transition-all duration-200 flex items-center justify-center gap-1.5 cursor-pointer shadow-sm animate-pulse hover:animate-none"
              >
                <Plus size={14} />
                {t('add-another')}
              </button>

              <button
                type="button"
                onClick={handleViewDetails}
                className="py-2 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl font-semibold text-xs hover:bg-slate-200 dark:hover:bg-slate-700 transition-all duration-200 flex items-center justify-center gap-1.5 cursor-pointer shadow-sm"
              >
                <Eye size={14} />
                {t('view-details')}
              </button>
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
}