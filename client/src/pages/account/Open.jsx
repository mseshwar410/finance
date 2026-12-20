import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useFormContext } from 'react-hook-form';
import { toast } from 'sonner';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import dayjs from 'dayjs';
import customParseFormat from 'dayjs/plugin/customParseFormat';

dayjs.extend(customParseFormat);
import { CreditCard, User, DollarSign, Calculator, FileText, Save, ArrowLeft, Search, CheckCircle2, Calendar } from 'lucide-react';
import { FormContainer, InputField, SelectField, LineSelect } from '~components/forms';
import { getAccountOpenSchema } from '../../schemas/accountOpenSchema';
import { isValidAccountNo } from '../../utils/accountNoValidator';
import { useLazyCheckCustomerQuery, useLazySearchAccountByNumberQuery, useLazyCheckAccountAvailabilityQuery, useCreateLoanAccountMutation, useGetLinesQuery } from '~services/apiSlice';

// Subcomponents
import DatePickerField from './components/DatePickerField';
import CustomerDetailsCard from './components/CustomerDetailsCard';
import GuidelinePanel from './components/GuidelinePanel';
import { useAuth } from '../../authentication/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';

function AccountFormContent({ handleBack, closedAccountDate, setClosedAccountDate }) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { t } = useLanguage();
  const orgCode = user?.uniqueCode || 'RVE';
  const location = useLocation();
  const {
    watch,
    setValue,
    setError,
    clearErrors,
    getValues,
    reset,
    formState: { errors, isSubmitting }
  } = useFormContext();

  const accountType = watch('accountType');
  const customerId = watch('customerId');
  const lineNo = watch('lineNo');
  const accountNo = watch('accountNo');
  const loanAmount = watch('loanAmount');
  const interestAmount = watch('interestAmount');
  const processingAmount = watch('processingAmount');
  const overDueDays = watch('overDueDays');
  const noOfDue = watch('noOfDue');
  const loanType = watch('loanType');
  const weeklyDay = watch('weeklyDay');

  const { data: dbLines } = useGetLinesQuery();
  const rawLines = dbLines?.data || dbLines;

  const selectedLineObj = React.useMemo(() => {
    if (!lineNo || !Array.isArray(rawLines)) return null;
    return rawLines.find(l => String(l.lineNumber) === String(lineNo));
  }, [lineNo, rawLines]);

  const loanTypeOptions = React.useMemo(() => {
    if (!selectedLineObj) {
      return [
        { value: 'Daily', label: t('daily') },
        { value: 'Weekly', label: t('weekly') },
        { value: 'Monthly', label: t('monthly') }
      ];
    }
    const type = selectedLineObj.lineType;
    if (type === 'Weekly') {
      return [
        { value: 'Weekly', label: t('weekly') },
        { value: 'Monthly', label: t('monthly') }
      ];
    }
    if (type === 'Monthly') {
      return [
        { value: 'Monthly', label: t('monthly') }
      ];
    }
    return [
      { value: 'Daily', label: t('daily') },
      { value: 'Weekly', label: t('weekly') },
      { value: 'Monthly', label: t('monthly') }
    ];
  }, [selectedLineObj, t]);

  // Sync loanType value to match available options
  useEffect(() => {
    if (loanTypeOptions.length > 0) {
      const hasCurrent = loanTypeOptions.some(o => o.value === loanType);
      if (!hasCurrent) {
        setValue('loanType', loanTypeOptions[0].value, { shouldValidate: true });
      }
    }
  }, [loanTypeOptions, loanType, setValue]);

  const [triggerCheckCustomer, { isFetching: isCheckingCustomer }] = useLazyCheckCustomerQuery();
  const [triggerSearchAccount, { isFetching: isSearchingAccount }] = useLazySearchAccountByNumberQuery();
  const [triggerCheckAvailability, { isFetching: isCheckingAvailability }] = useLazyCheckAccountAvailabilityQuery();

  const [customerDetails, setCustomerDetails] = useState(null);
  const [accountNoCheckMessage, setAccountNoCheckMessage] = useState('');
  const [accountNoVerified, setAccountNoVerified] = useState(false);
  const isFetchingCustomerRef = useRef(false);
  const isFetchingAccountRef = useRef(false);

  // Reset details cards when field values are cleared (e.g. after form reset)
  useEffect(() => {
    if (!customerId) {
      setCustomerDetails(null);
    }
  }, [customerId]);

  // Clear account verification status/message when accountNo is cleared (e.g. after form reset)
  useEffect(() => {
    if (!accountNo) {
      setAccountNoCheckMessage('');
      setAccountNoVerified(false);
    }
  }, [accountNo]);

  // Clear subsequent dependent fields when customerDetails changes
  useEffect(() => {
    if (!customerDetails && accountType === 'NEW') {
      setValue('lineNo', '');
      setValue('accountNo', '');
    }
  }, [customerDetails, accountType, setValue]);

  // Clear subsequent dependent fields when lineNo changes (both NEW and RENEWAL)
  useEffect(() => {
    setAccountNoVerified(false);
    setClosedAccountDate(null);
    if (!lineNo) {
      setValue('accountNo', '');
      if (accountType === 'RENEWAL') {
        setCustomerDetails(null);
        setValue('customerId', '');
        setValue('loanAmount', '');
        setValue('interestAmount', '');
        setValue('processingAmount', '');
        setValue('overDueDays', '');
        setValue('noOfDue', '');
        setValue('dueAmount', '');
        setValue('previousCustomerAcNo', '');
        setValue('collectionOrderNo', '');
        clearErrors('accountNo');
      }
    } else {
      if (accountType === 'RENEWAL') {
        const currentAccountNo = getValues('accountNo');
        if (currentAccountNo) {
          setValue('accountNo', '');
          setCustomerDetails(null);
          setValue('customerId', '');
          setValue('loanAmount', '');
          setValue('interestAmount', '');
          setValue('processingAmount', '');
          setValue('overDueDays', '');
          setValue('noOfDue', '');
          setValue('dueAmount', '');
          setValue('previousCustomerAcNo', '');
          setValue('collectionOrderNo', '');
          clearErrors('accountNo');
        }
      }
    }
  }, [lineNo, accountType, setValue, getValues, clearErrors]);

  // Auto-populate line default settings when a line is selected for a NEW account
  const lastLoanAmountForCalcRef = useRef(null);

  useEffect(() => {
    if (accountType === 'NEW') {
      lastLoanAmountForCalcRef.current = null;
      if (selectedLineObj) {
        if (selectedLineObj.noOfDues !== null && selectedLineObj.noOfDues !== undefined) {
          setValue('noOfDue', String(selectedLineObj.noOfDues), { shouldValidate: true });
        }
        if (selectedLineObj.overdueDays !== null && selectedLineObj.overdueDays !== undefined) {
          setValue('overDueDays', String(selectedLineObj.overdueDays), { shouldValidate: true });
        }
        const currentLoan = parseFloat(getValues('loanAmount')) || 0;
        if (currentLoan > 0) {
          if (selectedLineObj.interestPerHundred !== null && selectedLineObj.interestPerHundred !== undefined) {
            const interestRate = Number(selectedLineObj.interestPerHundred);
            if (interestRate >= 0) {
              const calculatedInterest = Math.round((currentLoan / 100) * interestRate);
              setValue('interestAmount', String(calculatedInterest), { shouldValidate: true });
            }
          }
          if (selectedLineObj.processingFee !== null && selectedLineObj.processingFee !== undefined) {
            const procRate = Number(selectedLineObj.processingFee);
            if (procRate >= 0) {
              const calculatedProc = Math.round((currentLoan / 100) * procRate);
              setValue('processingAmount', String(calculatedProc), { shouldValidate: true });
            }
          }
          lastLoanAmountForCalcRef.current = String(currentLoan);
        } else {
          setValue('processingAmount', '', { shouldValidate: true });
        }
      }
    }
  }, [lineNo, selectedLineObj, accountType, setValue, getValues]);

  // Recalculate default interest & processing fee whenever loanAmount changes for NEW account, while still allowing manual edits
  useEffect(() => {
    if (accountType === 'NEW' && selectedLineObj) {
      const currentLoan = loanAmount ? parseFloat(loanAmount) : 0;
      if (currentLoan > 0 && lastLoanAmountForCalcRef.current !== loanAmount) {
        lastLoanAmountForCalcRef.current = loanAmount;
        if (selectedLineObj.interestPerHundred !== null && selectedLineObj.interestPerHundred !== undefined) {
          const interestRate = Number(selectedLineObj.interestPerHundred);
          if (interestRate >= 0) {
            const calculatedInterest = Math.round((currentLoan / 100) * interestRate);
            setValue('interestAmount', String(calculatedInterest), { shouldValidate: true });
          }
        }
        if (selectedLineObj.processingFee !== null && selectedLineObj.processingFee !== undefined) {
          const procRate = Number(selectedLineObj.processingFee);
          if (procRate >= 0) {
            const calculatedProc = Math.round((currentLoan / 100) * procRate);
            setValue('processingAmount', String(calculatedProc), { shouldValidate: true });
          }
        }
      } else if (!loanAmount && lastLoanAmountForCalcRef.current !== loanAmount) {
        lastLoanAmountForCalcRef.current = loanAmount;
        setValue('interestAmount', '', { shouldValidate: true });
        setValue('processingAmount', '', { shouldValidate: true });
      }
    }
  }, [loanAmount, selectedLineObj, accountType, setValue]);

  // Reset fields on account type change
  useEffect(() => {
    setValue('customerId', '');
    setValue('lineNo', '');
    setValue('accountNo', '');
    setValue('loanAmount', '');
    setValue('interestAmount', '');
    setValue('processingAmount', '');
    setValue('overDueDays', 100);
    setValue('noOfDue', '');
    setValue('dueAmount', '');
    setValue('previousCustomerAcNo', '');
    setValue('collectionOrderNo', '');
    setValue('loanType', 'Daily');
    setValue('weeklyDay', '');
    setValue('openDate', dayjs().format('DD-MM-YYYY'));
    setCustomerDetails(null);
    setAccountNoVerified(false);
    setClosedAccountDate(null);
    clearErrors();
  }, [accountType, setValue, clearErrors, setClosedAccountDate]);

  const loadCustomer = useCallback(async (code) => {
    if (!code) return;
    try {
      const rawRes = await triggerCheckCustomer(code).unwrap();
      const res = rawRes?.data || rawRes;
      setCustomerDetails(res);
      setValue('customerId', res.customerCode);
      clearErrors('customerId');
      return res;
    } catch (err) {
      setCustomerDetails(null);
      setError('customerId', {
        type: 'manual',
        message: err?.data?.message || t('msg-customer-not-found')
      });
      throw err;
    }
  }, [triggerCheckCustomer, setValue, setError, clearErrors, t]);

  // Handle Customer ID Check (NEW account type)
  const handleCustomerBlur = async () => {
    if (accountType !== 'NEW' || !customerId) return;
    if (isFetchingCustomerRef.current) return;
    if (customerDetails && (customerDetails.customerCode === customerId || customerDetails.id === customerId)) {
      return;
    }
    try {
      isFetchingCustomerRef.current = true;
      await loadCustomer(customerId);
      toast.success(t('msg-customer-found'));

      // Focus on the lineNo select box after it gets enabled
      setTimeout(() => {
        const lineNoSelect = document.getElementsByName('lineNo')[0];
        if (lineNoSelect) {
          lineNoSelect.focus();
        }
      }, 50);
    } catch (err) {
      toast.error(err?.data?.message || t('msg-customer-not-found'));
    } finally {
      isFetchingCustomerRef.current = false;
    }
  };

  // Restore form data if returning from edit address, or initialize customerId if passed from address page
  useEffect(() => {
    if (location.state?.formData) {
      const { formData } = location.state;
      reset(formData);
      if (formData.closedDate) {
        setClosedAccountDate(String(formData.closedDate).trim().split('T')[0]);
      }

      if (formData.customerId) {
        loadCustomer(formData.customerId).catch(() => { });
      }

      // Clear navigation state
      navigate(location.pathname, { replace: true, state: null });
    } else {
      const searchParams = new URLSearchParams(location.search);
      const passedCustomerId = location.state?.customerId || searchParams.get('customerId');
      if (passedCustomerId && customerId !== passedCustomerId) {
        setValue('customerId', passedCustomerId);
        loadCustomer(passedCustomerId).catch(() => { });
        // Clear navigation state to avoid refetching on refresh
        navigate(location.pathname, { replace: true, state: null });
      }
    }
  }, [location.state, location.search, location.pathname, customerId, reset, loadCustomer, navigate, setValue, setClosedAccountDate]);

  // Handle Account Number Search & Availability checks (RENEWAL and NEW account types)
  const handleAccountNoBlur = async () => {
    const accountNo = watch('accountNo');
    if (!accountNo) return;

    if (accountType === 'RENEWAL') {
      if (isFetchingAccountRef.current) return;
      const numVal = parseInt(accountNo, 10);
      if (isNaN(numVal) || numVal < 1 || numVal > 999) {
        setError('accountNo', {
          type: 'manual',
          message: t('msg-must-be-between-1-999')
        });
        setAccountNoVerified(false);
        return;
      }

      try {
        isFetchingAccountRef.current = true;
        const lineNo = watch('lineNo');
        const rawRes = await triggerSearchAccount({ accountNo, lineNumber: lineNo }).unwrap();
        const res = rawRes?.data || rawRes;

        // If account status is ACTIVE or already RENEWED, block renewal
        if (res.status === 'ACTIVE' || res.status === 'RENEWED') {
          const msg = res.status === 'RENEWED'
            ? 'This account has already been renewed.'
            : t('msg-already-active-account');
          setCustomerDetails(null);
          setClosedAccountDate(null);
          setValue('customerId', '');
          setValue('loanAmount', '');
          setValue('interestAmount', '');
          setValue('processingAmount', '');
          setValue('noOfDue', '');
          setValue('dueAmount', '');
          setValue('previousCustomerAcNo', '');
          setValue('collectionOrderNo', '');
          setError('accountNo', {
            type: 'manual',
            message: msg
          });
          toast.error(msg);
          setAccountNoVerified(false);
          return;
        }

        const resolvedClosedIso = res.closedDate ? String(res.closedDate).trim().split('T')[0] : null;
        setClosedAccountDate(resolvedClosedIso);
        const currentOpenVal = watch('openDate');
        const currentOpenParsed = currentOpenVal ? dayjs(currentOpenVal, 'DD-MM-YYYY', true) : null;
        const currentOpenIso = currentOpenParsed && currentOpenParsed.isValid() ? currentOpenParsed.format('YYYY-MM-DD') : null;
        if (resolvedClosedIso && currentOpenIso && currentOpenIso < resolvedClosedIso) {
          setError('openDate', {
            type: 'manual',
            message: `Open date must be between ${dayjs(resolvedClosedIso, 'YYYY-MM-DD').format('DD/MM/YYYY')} and ${dayjs().format('DD/MM/YYYY')}`
          });
        } else {
          clearErrors('openDate');
        }

        setCustomerDetails({
          customerCode: res.customerCode,
          name: res.customerName,
          phone: res.phone,
          address: res.address,
          creditLimit: res.creditLimit
        });

        setValue('customerId', res.customerCode);
        setValue('lineNo', String(res.lineNumber));
        setValue('previousCustomerAcNo', accountNo);

        // Fill all other fields from the retrieved loan details
        setValue('loanAmount', res.loanAmount, { shouldValidate: true });
        setValue('interestAmount', res.interestAmount, { shouldValidate: true });
        setValue('processingAmount', res.processingAmount, { shouldValidate: true });
        setValue('overDueDays', res.overDueDays, { shouldValidate: true });
        setValue('noOfDue', res.noOfDue, { shouldValidate: true });
        setValue('dueAmount', res.dueAmount, { shouldValidate: true });
        setValue('collectionOrderNo', '', { shouldValidate: true });
        setValue('loanType', res.loanType || 'Daily', { shouldValidate: true });
        setValue('weeklyDay', res.weeklyDay || '', { shouldValidate: true });

        clearErrors('accountNo');
        setAccountNoVerified(true);
        toast.success(t('msg-renewal-details-loaded'));
      } catch (err) {
        setCustomerDetails(null);
        setValue('customerId', '');
        setValue('loanAmount', '');
        setValue('interestAmount', '');
        setValue('processingAmount', '');
        setValue('noOfDue', '');
        setValue('dueAmount', '');
        setValue('previousCustomerAcNo', '');
        setValue('collectionOrderNo', '');
        setError('accountNo', {
          type: 'manual',
          message: err?.data?.message || t('msg-account-not-found')
        });
        toast.error(t('msg-account-not-found'));
        setAccountNoVerified(false);
      } finally {
        isFetchingAccountRef.current = false;
      }
    } else if (accountType === 'NEW') {
      if (isFetchingAccountRef.current) return;
      if (!lineNo) return;

      // Range check first
      if (!isValidAccountNo(null, accountNo)) {
        setError('accountNo', {
          type: 'manual',
          message: t('msg-must-be-between-1-999')
        });
        setAccountNoVerified(false);
        return;
      }

      try {
        isFetchingAccountRef.current = true;
        setAccountNoCheckMessage('');
        const rawRes = await triggerCheckAvailability({ accountNo, lineNumber: lineNo }).unwrap();
        const res = rawRes?.data || rawRes;

        if (res.active || !res.available) {
          setError('accountNo', {
            type: 'manual',
            message: t('msg-already-active-account')
          });
          toast.error(t('msg-already-active-account'));
          setAccountNoVerified(false);
        } else {
          clearErrors('accountNo');
          setAccountNoCheckMessage(t('available'));
          setAccountNoVerified(true);
          toast.success(t('msg-account-available'));
        }
      } catch (err) {
        setError('accountNo', {
          type: 'manual',
          message: err?.data?.message || t('msg-error-checking-availability')
        });
        setAccountNoVerified(false);
      } finally {
        isFetchingAccountRef.current = false;
      }
    }
  };

  const handlePreviousAccountNoBlur = async () => {
    const prevAcc = watch('previousCustomerAcNo');
    if (!prevAcc) {
      clearErrors('previousCustomerAcNo');
      setValue('collectionOrderNo', '');
      return;
    }

    if (!lineNo) {
      setError('previousCustomerAcNo', {
        type: 'manual',
        message: t('msg-select-line-first')
      });
      setValue('collectionOrderNo', '');
      return;
    }

    try {
      const rawRes = await triggerSearchAccount({ accountNo: prevAcc, lineNumber: lineNo }).unwrap();
      const res = rawRes?.data || rawRes;

      if (res.status !== 'ACTIVE') {
        setError('previousCustomerAcNo', {
          type: 'manual',
          message: t('msg-prev-acc-not-available')
        });
        setValue('collectionOrderNo', '');
        toast.error(t('msg-prev-acc-not-active'));
        return;
      }

      if (res.lineNumber !== parseInt(lineNo, 10)) {
        setError('previousCustomerAcNo', {
          type: 'manual',
          message: t('msg-acc-belongs-to-line', { lineNumber: res.lineNumber, lineNo })
        });
        setValue('collectionOrderNo', '');
        toast.error(t('msg-acc-belongs-to-line', { lineNumber: res.lineNumber, lineNo }));
        return;
      }

      // Valid and active preceding account found!
      clearErrors('previousCustomerAcNo');
      setValue('collectionOrderNo', prevAcc, { shouldValidate: true });
      toast.success(t('msg-prev-acc-validated'));
    } catch (err) {
      setError('previousCustomerAcNo', {
        type: 'manual',
        message: t('msg-prev-acc-not-available')
      });
      setValue('collectionOrderNo', '');
      toast.error(t('msg-prev-acc-not-found'));
    }
  };

  // Check generated account number range validation (NEW account type) on line or number changes
  useEffect(() => {
    if (accountType === 'NEW' && lineNo && accountNo) {
      if (!isValidAccountNo(null, accountNo)) {
        setError('accountNo', {
          type: 'manual',
          message: t('msg-must-be-between-1-999')
        });
      } else {
        clearErrors('accountNo');
      }
    }
  }, [lineNo, accountNo, accountType, setError, clearErrors, t]);

  // Live calculations for Due Amount
  useEffect(() => {
    const loanVal = parseFloat(loanAmount) || 0;
    const interestVal = parseFloat(interestAmount) || 0;
    const duesVal = parseInt(noOfDue, 10) || 0;

    if (duesVal > 0) {
      const calculated = Math.round((loanVal + interestVal) / duesVal).toString();
      setValue('dueAmount', calculated, { shouldValidate: true });
    } else {
      setValue('dueAmount', '');
    }
  }, [loanAmount, interestAmount, noOfDue, setValue]);

  // Financial constraint check
  useEffect(() => {
    const loanVal = parseFloat(loanAmount) || 0;
    const interestVal = parseFloat(interestAmount) || 0;
    const procVal = parseFloat(processingAmount) || 0;

    if (interestVal > loanVal) {
      setError('interestAmount', {
        type: 'manual',
        message: t('msg-interest-exceed-loan')
      });
    } else {
      if (errors.interestAmount?.message === t('msg-interest-exceed-loan')) {
        clearErrors('interestAmount');
      }
    }

    if (procVal > interestVal) {
      setError('processingAmount', {
        type: 'manual',
        message: t('msg-processing-exceed-interest')
      });
    } else {
      if (errors.processingAmount?.message === t('msg-processing-exceed-interest')) {
        clearErrors('processingAmount');
      }
    }

    if (customerDetails) {
      const totalAmount = loanVal + interestVal;
      if (totalAmount > customerDetails.creditLimit) {
        setError('loanAmount', {
          type: 'manual',
          message: t('msg-amount-exceed-credit-limit')
        });
      } else {
        if (errors.loanAmount?.message === t('msg-amount-exceed-credit-limit')) {
          clearErrors('loanAmount');
        }
      }
    }
  }, [loanAmount, interestAmount, processingAmount, customerDetails, setError, clearErrors, errors, t]);


  const accountTypeOptions = [
    { value: 'NEW', label: t('new') },
    { value: 'RENEWAL', label: t('renewal') }
  ];

  return (
    <div>
      {/* Sub-header */}
      <div className="flex items-center justify-between px-5 py-3 border-b border-slate-200/60 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-900/40">
        <div className="flex items-center gap-2.5">
          <div className="bg-gradient-to-br from-violet-500 to-purple-600 p-2 rounded-xl text-white shadow-sm shadow-purple-500/20">
            <CreditCard size={16} />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-800 dark:text-slate-100 leading-tight">{t('account-opening')}</h2>
            <p className="text-slate-400 dark:text-slate-500 text-[11px]">{t('create-new-loan-account')}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-violet-50 text-violet-700 border border-violet-200 dark:bg-violet-900/20 dark:text-violet-300 dark:border-violet-700">
            {accountType === 'NEW' ? t('new') : t('renewal')}
          </span>
          <button
            type="button"
            onClick={handleBack}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 transition-all text-xs shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-violet-600 focus-visible:bg-slate-50 dark:focus-visible:bg-slate-800 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900"
          >
            <ArrowLeft size={12} />
            {t('back')}
          </button>
        </div>
      </div>

      <div className="p-4 sm:p-5">

        {/* Main Form Split Layout (Form fields + dynamic info card) */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">

          {/* Fields Area */}
          <div className="lg:col-span-2 space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-2 gap-3 sm:gap-4">
              {/* Account Type */}
              <SelectField name="accountType" label={t('account-type')} options={accountTypeOptions} compact required />

              {/* Customer ID */}
              <InputField
                name="customerId"
                label={t('customer-id')}
                placeholder={t('placeholder-customer-id', { orgCode })}
                disabled={accountType === 'RENEWAL'}
                onChange={(e) => {
                  const val = e.target.value;
                  setValue('customerId', val, { shouldValidate: true });
                  setCustomerDetails(null);
                }}
                onBlur={handleCustomerBlur}
                onKeyDown={(e) => {
                  if (e.key === 'Tab' || e.key === 'Enter') {
                    if (isCheckingCustomer) {
                      e.preventDefault();
                      return;
                    }
                    if (customerId && !customerDetails) {
                      e.preventDefault();
                      handleCustomerBlur();
                    }
                  }
                }}
                icon={User}
                isLoading={isCheckingCustomer}
                compact
                required
              />

              {/* Line Number */}
              <LineSelect
                name="lineNo"
                label={t('line-number')}
                disabled={accountType === 'NEW' ? !customerDetails : false}
                onlyActive={true}
                compact
                required
              />

              {/* Loan Type */}
              <SelectField
                name="loanType"
                label={t('loan-type')}
                options={loanTypeOptions}
                disabled={!lineNo}
                compact
                required
              />

              {/* Weekly Collection Day */}
              {loanType === 'Weekly' && selectedLineObj?.lineType !== 'Weekly' && (
                <SelectField
                  name="weeklyDay"
                  label={t('weekly-collection-day')}
                  options={[
                    { value: 'Sunday', label: t('sunday') },
                    { value: 'Monday', label: t('monday') },
                    { value: 'Tuesday', label: t('tuesday') },
                    { value: 'Wednesday', label: t('wednesday') },
                    { value: 'Thursday', label: t('thursday') },
                    { value: 'Friday', label: t('friday') },
                    { value: 'Saturday', label: t('saturday') }
                  ]}
                  compact
                  required
                />
              )}

              {/* Open Date */}
              <DatePickerField
                name="openDate"
                label={t('open-date')}
                minDate={accountType === 'RENEWAL' && closedAccountDate ? dayjs(closedAccountDate, 'YYYY-MM-DD') : undefined}
                compact
              />

              {/* Account Number */}
              <div>
                <InputField
                  name="accountNo"
                  label={t('account-number')}
                  placeholder={lineNo ? t('placeholder-account-number-line') : t('placeholder-account-number-select')}
                  maxLength={3}
                  disabled={!lineNo}
                  onBlur={handleAccountNoBlur}
                  onChange={(e) => {
                    const val = e.target.value.replace(/\D/g, '');
                    setValue('accountNo', val, { shouldValidate: true });
                    setAccountNoCheckMessage('');
                  }}
                  isLoading={isCheckingAvailability}
                  icon={Search}
                  compact
                  required
                />
                {accountType === 'NEW' && accountNoCheckMessage && !errors.accountNo && (
                  <p className="mt-1 text-xs text-green-600 flex items-center gap-1 font-semibold">
                    <CheckCircle2 size={12} />
                    {accountNoCheckMessage}
                  </p>
                )}
              </div>

              {/* Loan Amount */}
              <InputField
                name="loanAmount"
                label={t('loan-amount')}
                type="number"
                placeholder="0"
                onKeyDown={(e) => {
                  if (e.key === '.') e.preventDefault();
                }}
                icon={DollarSign}
                compact
                required
              />

              {/* Interest Amount */}
              <InputField
                name="interestAmount"
                label={t('interest-amount')}
                type="number"
                placeholder="0"
                onKeyDown={(e) => {
                  if (e.key === '.') e.preventDefault();
                }}
                icon={Calculator}
                compact
                required
              />

              {/* Processing Amount */}
              <InputField
                name="processingAmount"
                label={t('processing-amount')}
                type="number"
                placeholder="0"
                onKeyDown={(e) => {
                  if (e.key === '.') e.preventDefault();
                }}
                icon={DollarSign}
                compact
                required
              />

              {/* Overdue Days */}
              <InputField
                name="overDueDays"
                label={t('overdue-days')}
                type="number"
                placeholder="0"
                icon={Calendar}
                compact
                required
              />

              {/* Number of Due */}
              <InputField
                name="noOfDue"
                label={t('number-of-due')}
                type="number"
                placeholder="0"
                onKeyDown={(e) => {
                  if (e.key === '.') e.preventDefault();
                }}
                icon={Calculator}
                compact
                required
              />

              {/* Due Amount */}
              <InputField
                name="dueAmount"
                label={t('due-amount')}
                type="number"
                placeholder="0"
                onKeyDown={(e) => {
                  if (e.key === '.') e.preventDefault();
                }}
                icon={DollarSign}
                compact
                required
              />

              {/* Previous Account No */}
              <InputField
                name="previousCustomerAcNo"
                label={t('previous-account-no')}
                placeholder={t('placeholder-prev-account')}
                onChange={(e) => {
                  const val = e.target.value.replace(/\D/g, '');
                  setValue('previousCustomerAcNo', val, { shouldValidate: true });
                  if (!val) {
                    setValue('collectionOrderNo', '');
                    clearErrors('previousCustomerAcNo');
                  }
                }}
                onBlur={handlePreviousAccountNoBlur}
                icon={FileText}
                compact
              />

              {/* Collection Order No */}
              <InputField
                name="collectionOrderNo"
                label={t('collection-order-no')}
                placeholder={t('placeholder-collection-order')}
                readOnly
                className="bg-slate-50 cursor-not-allowed opacity-75"
                icon={FileText}
                compact
              />
            </div>
          </div>

          {/* Dynamic Panels (Customer Card) */}
          <div className="space-y-4">
            <CustomerDetailsCard
              customerDetails={customerDetails}
              onCreditLimitClick={customerDetails ? () => {
                const currentValues = getValues();
                navigate(`/address/edit/${customerDetails.customerCode}`, {
                  state: {
                    from: '/account/open',
                    formData: currentValues
                  }
                });
              } : null}
            />
            {!customerDetails && <GuidelinePanel accountType={accountType} />}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="mt-6 border-t border-slate-100 pt-4">
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={handleBack}
              className="px-5 py-2 rounded-lg border border-slate-200 text-slate-600 font-semibold hover:bg-slate-50 transition-all text-sm cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:bg-slate-100 focus-visible:text-slate-900 focus-visible:border-slate-300 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900 dark:focus-visible:bg-slate-800 dark:focus-visible:text-slate-100"
            >
              {t('cancel')}
            </button>
            <button
              type="submit"
              onClick={() => setValue('submitType', 'OPEN')}
              disabled={isSubmitting || !customerDetails}
              className="flex items-center gap-2 px-6 py-2 rounded-lg bg-blue-600 text-white font-semibold hover:bg-blue-700 active:bg-blue-800 transition-all shadow-md shadow-blue-500/10 disabled:bg-slate-200 disabled:text-slate-400 cursor-pointer disabled:shadow-none text-sm outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:bg-blue-700 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900"
            >
              <Save size={15} />
              {isSubmitting ? t('opening') : t('open-account')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function AccountOpen() {
  const navigate = useNavigate();
  const location = useLocation();
  const { t } = useLanguage();
  const [createLoanAccount] = useCreateLoanAccountMutation();

  const { data: dbLines } = useGetLinesQuery();
  const rawLines = dbLines?.data || dbLines;

  const schema = React.useMemo(() => getAccountOpenSchema(t), [t]);
  const [closedAccountDate, setClosedAccountDate] = useState(null);

  const searchParams = new URLSearchParams(location.search);
  const paramCustomerId = location.state?.customerId || searchParams.get('customerId') || '';

  const defaultValues = {
    accountType: 'NEW',
    customerId: paramCustomerId,
    lineNo: '',
    openDate: dayjs().format('DD-MM-YYYY'),
    accountNo: '',
    loanAmount: '',
    interestAmount: '',
    processingAmount: '',
    overDueDays: 100,
    noOfDue: '',
    dueAmount: '',
    previousCustomerAcNo: '',
    collectionOrderNo: '',
    loanType: 'Daily',
    weeklyDay: '',
    submitType: 'OPEN'
  };

  const handleSubmit = async (data, methods) => {
    const todayIso = dayjs().format('YYYY-MM-DD');
    const parsedOpen = data.openDate ? dayjs(data.openDate, 'DD-MM-YYYY', true) : null;
    if (!parsedOpen || !parsedOpen.isValid()) {
      methods.setError('openDate', { type: 'manual', message: t('val-open-date-req') || 'Open date is required' });
      return;
    }
    const parsedOpenIso = parsedOpen.format('YYYY-MM-DD');
    if (parsedOpenIso > todayIso) {
      methods.setError('openDate', { type: 'manual', message: 'Open date cannot be in the future' });
      return;
    }
    if (data.accountType === 'RENEWAL' && closedAccountDate && parsedOpenIso < closedAccountDate) {
      const msg = `Open date must be between ${dayjs(closedAccountDate, 'YYYY-MM-DD').format('DD/MM/YYYY')} and ${dayjs().format('DD/MM/YYYY')}`;
      methods.setError('openDate', { type: 'manual', message: msg });
      toast.error(msg);
      return;
    }

    const selectedLineObj = Array.isArray(rawLines)
      ? rawLines.find(l => String(l.lineNumber) === String(data.lineNo))
      : null;

    const finalWeeklyDay = selectedLineObj?.lineType === 'Weekly'
      ? selectedLineObj.weeklyDay
      : (data.loanType === 'Weekly' ? data.weeklyDay : null);

    // Format payload for backend DTO validation
    const payload = {
      accountType: data.accountType,
      customerCode: data.customerId,
      lineNumber: parseInt(data.lineNo, 10),
      openDate: data.openDate,
      enteredAccountNo: data.accountNo,
      loanAmount: parseFloat(data.loanAmount),
      interestAmount: parseFloat(data.interestAmount),
      processingAmount: parseFloat(data.processingAmount),
      overDueDays: parseInt(data.overDueDays, 10) || 100,
      noOfDue: parseInt(data.noOfDue, 10),
      dueAmount: parseFloat(data.dueAmount),
      previousCustomerAcNo: data.previousCustomerAcNo || null,
      collectionOrderNo: data.collectionOrderNo || null,
      loanType: data.loanType || 'Daily',
      weeklyDay: finalWeeklyDay || null
    };

    try {
      await createLoanAccount(payload).unwrap();
      toast.success(t('msg-account-opened'));

      if (data.submitType === 'NEXT') {
        const currentLineNo = data.lineNo;
        const currentAccountType = data.accountType;
        const currentOpenDate = data.openDate;

        // Reset all fields except line number, account type, and open date
        methods.reset({
          accountType: currentAccountType,
          customerId: '',
          lineNo: currentLineNo,
          openDate: currentOpenDate,
          accountNo: '',
          loanAmount: '',
          interestAmount: '',
          processingAmount: '',
          overDueDays: 100,
          noOfDue: '',
          dueAmount: '',
          previousCustomerAcNo: '',
          collectionOrderNo: '',
          loanType: 'Daily',
          weeklyDay: '',
          submitType: 'NEXT'
        });

        // Focus cursor on Customer ID input field
        setTimeout(() => {
          const customerInput = document.querySelector('input[name="customerId"]');
          if (customerInput) {
            customerInput.focus();
          }
        }, 100);
      } else {
        methods.reset(defaultValues);
      }
    } catch (err) {
      toast.error(err?.data?.message || t('msg-failed-open-account'));
    }
  };

  const handleBack = () => {
    navigate(-1);
  };

  return (
    <LocalizationProvider dateAdapter={AdapterDayjs}>
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-3 sm:p-4 md:p-6">
        <div className="max-w-5xl mx-auto w-full">
          {/* Form Container */}
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
            <FormContainer
              defaultValues={defaultValues}
              validationSchema={schema}
              onSubmit={handleSubmit}
              mode="onTouched"
            >
              <AccountFormContent
                handleBack={handleBack}
                closedAccountDate={closedAccountDate}
                setClosedAccountDate={setClosedAccountDate}
              />
            </FormContainer>
          </div>
        </div>
      </div>
    </LocalizationProvider>
  );
}