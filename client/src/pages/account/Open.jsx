import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useFormContext } from 'react-hook-form';
import { toast } from 'sonner';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import dayjs from 'dayjs';
import customParseFormat from 'dayjs/plugin/customParseFormat';

dayjs.extend(customParseFormat);
import {
  CreditCard,
  User,
  DollarSign,
  Calculator,
  FileText,
  Save,
  ArrowLeft,
  Search,
  CheckCircle2,
  Calendar
} from 'lucide-react';
import { FormContainer, InputField, SelectField, LineSelect } from '~components/forms';
import { accountOpenSchema } from '../../schemas/accountOpenSchema';
import { isValidAccountNo, getAccountNoRangeErrorMessage } from '../../utils/accountNoValidator';
import {
  useLazyCheckCustomerQuery,
  useLazySearchAccountByNumberQuery,
  useLazyCheckAccountAvailabilityQuery,
  useCreateLoanAccountMutation,
  useGetLinesQuery
} from '~services/apiSlice';

// Subcomponents
import DatePickerField from './components/DatePickerField';
import CustomerDetailsCard from './components/CustomerDetailsCard';
import GuidelinePanel from './components/GuidelinePanel';
import { useAuth } from '../../authentication/AuthContext';

function AccountFormContent({ handleBack }) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const orgCode = user?.uniqueCode || 'RVE';
  const location = useLocation();
  const {
    watch,
    setValue,
    setError,
    clearErrors,
    getValues,
    reset,
    formState: { errors }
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
        { value: 'Daily', label: 'Daily' },
        { value: 'Weekly', label: 'Weekly' },
        { value: 'Monthly', label: 'Monthly' }
      ];
    }
    const type = selectedLineObj.lineType;
    if (type === 'Weekly') {
      return [
        { value: 'Weekly', label: 'Weekly' },
        { value: 'Monthly', label: 'Monthly' }
      ];
    }
    if (type === 'Monthly') {
      return [
        { value: 'Monthly', label: 'Monthly' }
      ];
    }
    return [
      { value: 'Daily', label: 'Daily' },
      { value: 'Weekly', label: 'Weekly' },
      { value: 'Monthly', label: 'Monthly' }
    ];
  }, [selectedLineObj]);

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
  const [createLoanAccount, { isLoading: isSubmitting }] = useCreateLoanAccountMutation();

  const [customerDetails, setCustomerDetails] = useState(null);
  const [accountNoCheckMessage, setAccountNoCheckMessage] = useState('');
  const isFetchingCustomerRef = useRef(false);
  const isFetchingAccountRef = useRef(false);

  // Reset details cards when field values are cleared (e.g. after form reset)
  useEffect(() => {
    if (!customerId) {
      setCustomerDetails(null);
    }
  }, [customerId]);

  // Clear subsequent dependent fields when customerDetails changes
  useEffect(() => {
    if (!customerDetails && accountType === 'NEW') {
      setValue('lineNo', '');
      setValue('accountNo', '');
    }
  }, [customerDetails, accountType, setValue]);

  // Clear subsequent dependent fields when lineNo changes
  useEffect(() => {
    if (!lineNo && accountType === 'NEW') {
      setValue('accountNo', '');
    }
  }, [lineNo, accountType, setValue]);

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
    clearErrors();
  }, [accountType, setValue, clearErrors]);

  const loadCustomer = useCallback(async (code) => {
    if (!code) return;
    try {
      const rawRes = await triggerCheckCustomer(code).unwrap();
      const res = rawRes?.data || rawRes;
      setCustomerDetails(res);
      setValue('customerId', res.customerCode);
      clearErrors('customerId');
    } catch (err) {
      setCustomerDetails(null);
      setError('customerId', {
        type: 'manual',
        message: err?.data?.message || 'Customer ID not found.'
      });
    }
  }, [triggerCheckCustomer, setValue, setError, clearErrors]);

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
      toast.success('Customer found successfully!');
      
      // Focus on the lineNo select box after it gets enabled
      setTimeout(() => {
        const lineNoSelect = document.getElementsByName('lineNo')[0];
        if (lineNoSelect) {
          lineNoSelect.focus();
        }
      }, 50);
    } catch (err) {
      toast.error('Customer ID not found.');
    } finally {
      isFetchingCustomerRef.current = false;
    }
  };

  // Restore form data if returning from edit address
  useEffect(() => {
    if (location.state?.formData) {
      const { formData } = location.state;
      reset(formData);
      
      if (formData.customerId) {
        loadCustomer(formData.customerId);
      }
      
      // Clear navigation state
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [location.state, reset, loadCustomer, navigate, location.pathname]);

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
          message: 'Must be between 1 and 999'
        });
        return;
      }

      try {
        isFetchingAccountRef.current = true;
        const lineNo = watch('lineNo');
        const rawRes = await triggerSearchAccount({ accountNo, lineNumber: lineNo }).unwrap();
        const res = rawRes?.data || rawRes;

        // If account status is ACTIVE, we show an error: "This user already has an active account"
        if (res.status === 'ACTIVE') {
          setCustomerDetails(null);
          setValue('customerId', '');
          setValue('lineNo', '');
          setValue('loanAmount', '');
          setValue('interestAmount', '');
          setValue('processingAmount', '');
          setValue('noOfDue', '');
          setValue('dueAmount', '');
          setValue('previousCustomerAcNo', '');
          setValue('collectionOrderNo', '');
          setError('accountNo', {
            type: 'manual',
            message: 'This user already has an active account.'
          });
          toast.error('This user already has an active account.');
          return;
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
        
        // Calculate last closed account date to fill in openDate
        const lastCloseDate = dayjs(res.openDate).add(res.noOfDue, 'day');
        setValue('openDate', lastCloseDate.format('DD-MM-YYYY'));
        
        // Fill all other fields from the retrieved loan details
        setValue('loanAmount', res.loanAmount, { shouldValidate: true });
        setValue('interestAmount', res.interestAmount, { shouldValidate: true });
        setValue('processingAmount', res.processingAmount, { shouldValidate: true });
        setValue('overDueDays', res.overDueDays || 100, { shouldValidate: true });
        setValue('noOfDue', res.noOfDue, { shouldValidate: true });
        setValue('dueAmount', res.dueAmount, { shouldValidate: true });
        setValue('collectionOrderNo', '', { shouldValidate: true });

        clearErrors('accountNo');
        toast.success('Account details loaded for renewal!');
      } catch (err) {
        setCustomerDetails(null);
        setValue('customerId', '');
        setValue('lineNo', '');
        setValue('loanAmount', '');
        setValue('interestAmount', '');
        setValue('processingAmount', '');
        setValue('noOfDue', '');
        setValue('dueAmount', '');
        setValue('previousCustomerAcNo', '');
        setValue('collectionOrderNo', '');
        setError('accountNo', {
          type: 'manual',
          message: err?.data?.message || 'Account Number not found.'
        });
        toast.error('Account Number not found.');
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
          message: getAccountNoRangeErrorMessage()
        });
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
            message: 'This user already has an active account.'
          });
          toast.error('This user already has an active account.');
        } else {
          clearErrors('accountNo');
          setAccountNoCheckMessage('Available');
          toast.success('Account Number is available.');
          // Auto move focus to next field: loanAmount
          setTimeout(() => {
            document.getElementsByName('loanAmount')?.[0]?.focus();
          }, 100);
        }
      } catch (err) {
        setError('accountNo', {
          type: 'manual',
          message: err?.data?.message || 'Error checking availability.'
        });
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
        message: 'Please select a line first.'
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
          message: 'Previous Account No not available'
        });
        setValue('collectionOrderNo', '');
        toast.error('Previous Account No is not active.');
        return;
      }

      if (res.lineNumber !== parseInt(lineNo, 10)) {
        setError('previousCustomerAcNo', {
          type: 'manual',
          message: `Account belongs to Line ${res.lineNumber}, not Line ${lineNo}`
        });
        setValue('collectionOrderNo', '');
        toast.error(`Account belongs to Line ${res.lineNumber}.`);
        return;
      }

      // Valid and active preceding account found!
      clearErrors('previousCustomerAcNo');
      setValue('collectionOrderNo', prevAcc, { shouldValidate: true });
      toast.success('Previous account validated successfully.');
    } catch (err) {
      setError('previousCustomerAcNo', {
        type: 'manual',
        message: 'Previous Account No not available'
      });
      setValue('collectionOrderNo', '');
      toast.error('Previous Account No not found.');
    }
  };

  // Check generated account number range validation (NEW account type) on line or number changes
  useEffect(() => {
    if (accountType === 'NEW' && lineNo && accountNo) {
      if (!isValidAccountNo(null, accountNo)) {
        setError('accountNo', {
          type: 'manual',
          message: getAccountNoRangeErrorMessage()
        });
      } else {
        clearErrors('accountNo');
      }
    }
  }, [lineNo, accountNo, accountType, setError, clearErrors]);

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
        message: 'Interest amount cannot exceed loan amount.'
      });
    } else {
      if (errors.interestAmount?.message === 'Interest amount cannot exceed loan amount.') {
        clearErrors('interestAmount');
      }
    }

    if (procVal > interestVal) {
      setError('processingAmount', {
        type: 'manual',
        message: 'Processing amount cannot exceed interest amount.'
      });
    } else {
      if (errors.processingAmount?.message === 'Processing amount cannot exceed interest amount.') {
        clearErrors('processingAmount');
      }
    }

    if (customerDetails) {
      const totalAmount = loanVal + interestVal;
      if (totalAmount > customerDetails.creditLimit) {
        setError('loanAmount', {
          type: 'manual',
          message: 'Amount exceeds customer credit limit.'
        });
      } else {
        if (errors.loanAmount?.message === 'Amount exceeds customer credit limit.') {
          clearErrors('loanAmount');
        }
      }
    }
  }, [loanAmount, interestAmount, processingAmount, customerDetails, setError, clearErrors, errors]);


  const accountTypeOptions = [
    { value: 'NEW', label: 'NEW' },
    { value: 'RENEWAL', label: 'RENEWAL' }
  ];

  return (
    <div>
      {/* Sub-header */}
      <div className="flex items-center justify-between px-5 py-3 border-b border-slate-100 bg-slate-50/60">
        <div className="flex items-center gap-2.5">
          <div className="bg-gradient-to-r from-purple-500 to-pink-500 p-2 rounded-xl text-white">
            <CreditCard size={16} />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-800">Account Opening</h2>
            <p className="text-slate-400 text-xs">Create a new customer loan account</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold px-2.5 py-1.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
            Mode: {accountType}
          </span>
          <button
            type="button"
            onClick={handleBack}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 font-semibold hover:bg-slate-50 transition-all text-xs"
          >
            <ArrowLeft size={12} />
            Back
          </button>
        </div>
      </div>

      <div className="p-4 sm:p-5">

      {/* Main Form Split Layout (Form fields + dynamic info card) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        
        {/* Fields Area */}
        <div className="lg:col-span-2 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
            {/* Account Type */}
            <SelectField name="accountType" label="Account Type" options={accountTypeOptions} compact required />

            {/* Customer ID */}
            <InputField
              name="customerId"
              label="Customer ID"
              placeholder={`e.g. ${orgCode}0001`}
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
              label="Line Number"
              disabled={accountType === 'NEW' ? !customerDetails : true}
              compact
              required
            />

            {/* Loan Type */}
            <SelectField
              name="loanType"
              label="Loan Type"
              options={loanTypeOptions}
              disabled={accountType === 'NEW' ? !lineNo : true}
              compact
              required
            />

            {/* Weekly Collection Day */}
            {loanType === 'Weekly' && selectedLineObj?.lineType !== 'Weekly' && (
              <SelectField
                name="weeklyDay"
                label="Weekly Collection Day"
                options={[
                  { value: 'Sunday', label: 'Sunday' },
                  { value: 'Monday', label: 'Monday' },
                  { value: 'Tuesday', label: 'Tuesday' },
                  { value: 'Wednesday', label: 'Wednesday' },
                  { value: 'Thursday', label: 'Thursday' },
                  { value: 'Friday', label: 'Friday' },
                  { value: 'Saturday', label: 'Saturday' }
                ]}
                compact
                required
              />
            )}

            {/* Open Date */}
            <DatePickerField
              name="openDate"
              label="Open Date"
              disabled={accountType === 'RENEWAL'}
              compact
            />

            {/* Account Number */}
            <div>
              <InputField
                name="accountNo"
                label="Account Number"
                placeholder={lineNo ? "e.g. 7" : "Select Line first"}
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
              label="Loan Amount"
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
              label="Interest Amount"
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
              label="Processing Amount"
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
              label="Overdue Days"
              type="number"
              placeholder="100"
              icon={Calendar}
              compact
              required
            />

            {/* Number of Due */}
            <InputField
              name="noOfDue"
              label="Number of Due"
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
              label="Due Amount"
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
              label="Previous Account No"
              placeholder="Enter previous account"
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
              label="Collection Order No"
              placeholder="Auto-filled from Previous Account"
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
            className="px-5 py-2 rounded-lg border border-slate-200 text-slate-600 font-semibold hover:bg-slate-50 transition-all text-sm"
          >
            Cancel
          </button>
          <button
            type="submit"
            onClick={() => setValue('submitType', 'OPEN')}
            disabled={isSubmitting || !customerDetails}
            className="flex items-center gap-2 px-6 py-2 rounded-lg bg-gradient-to-r from-purple-500 to-pink-600 text-white font-semibold hover:from-purple-600 hover:to-pink-700 transition-all shadow-md shadow-purple-500/20 disabled:from-slate-300 disabled:to-slate-400 disabled:cursor-not-allowed disabled:shadow-none text-sm"
          >
            <Save size={15} />
            {isSubmitting ? 'Opening...' : 'Open Account'}
          </button>
        </div>
      </div>
      </div>
    </div>
  );
}

export default function AccountOpen() {
  const navigate = useNavigate();
  const [createLoanAccount] = useCreateLoanAccountMutation();

  const { data: dbLines } = useGetLinesQuery();
  const rawLines = dbLines?.data || dbLines;

  const defaultValues = {
    accountType: 'NEW',
    customerId: '',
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
      toast.success('Account opened successfully!');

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
      toast.error(err?.data?.message || 'Failed to open account.');
    }
  };

  const handleBack = () => {
    navigate(-1);
  };

  return (
    <LocalizationProvider dateAdapter={AdapterDayjs}>
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-3 sm:p-4 md:p-6">
        <div className="max-w-7xl mx-auto">
          {/* Form Container */}
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
            <FormContainer
              defaultValues={defaultValues}
              validationSchema={accountOpenSchema}
              onSubmit={handleSubmit}
              mode="onTouched"
            >
              <AccountFormContent handleBack={handleBack} />
            </FormContainer>
          </div>
        </div>
      </div>
    </LocalizationProvider>
  );
}