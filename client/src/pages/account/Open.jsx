import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useFormContext, Controller } from 'react-hook-form';
import { toast } from 'sonner';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import dayjs from 'dayjs';
import customParseFormat from 'dayjs/plugin/customParseFormat';

dayjs.extend(customParseFormat);
import {
  CreditCard,
  User,
  Calendar,
  DollarSign,
  Calculator,
  FileText,
  Save,
  ArrowLeft,
  Search,
  CheckCircle,
  AlertTriangle,
  Info
} from 'lucide-react';
import { FormContainer, InputField, SelectField } from '~components/forms';
import { accountOpenSchema } from '../../schemas/accountOpenSchema';
import {
  useGetLinesQuery,
  useLazyCheckCustomerQuery,
  useLazySearchAccountByNumberQuery,
  useCreateLoanAccountMutation
} from '~services/apiSlice';

function AccountFormContent() {
  const navigate = useNavigate();
  const {
    watch,
    setValue,
    setError,
    clearErrors,
    formState: { errors }
  } = useFormContext();

  const accountType = watch('accountType');
  const customerId = watch('customerId');
  const lineNo = watch('lineNo');
  const accountNo = watch('accountNo');
  const loanAmount = watch('loanAmount');
  const interestAmount = watch('interestAmount');
  const processingAmount = watch('processingAmount');
  const noOfDue = watch('noOfDue');

  const { data: dbLines, isLoading: isLoadingLines } = useGetLinesQuery();
  const [triggerCheckCustomer, { isFetching: isCheckingCustomer }] = useLazyCheckCustomerQuery();
  const [triggerSearchAccount, { isFetching: isSearchingAccount }] = useLazySearchAccountByNumberQuery();
  const [createLoanAccount, { isLoading: isSubmitting }] = useCreateLoanAccountMutation();

  const [customerDetails, setCustomerDetails] = useState(null);
  const [previousLoanDetails, setPreviousLoanDetails] = useState(null);

  // Dynamic lines options from backend
  const rawLines = dbLines?.data || dbLines;
  const lineOptions = Array.isArray(rawLines)
    ? [{ value: '', label: 'Select Line' }, ...rawLines.map((l) => ({
        value: String(l.lineNumber),
        label: `${l.lineName} (Line ${l.lineNumber})`
      }))]
    : [{ value: '', label: 'Select Line' }];

  // Reset details cards when field values are cleared (e.g. after form submit reset)
  useEffect(() => {
    if (!customerId) {
      setCustomerDetails(null);
    }
  }, [customerId]);

  useEffect(() => {
    if (!accountNo) {
      setPreviousLoanDetails(null);
    }
  }, [accountNo]);

  // Reset fields on account type change
  useEffect(() => {
    setValue('customerId', '');
    setValue('lineNo', '');
    setValue('accountNo', '');
    setValue('loanAmount', '');
    setValue('interestAmount', '');
    setValue('processingAmount', '');
    setValue('noOfDue', '');
    setValue('dueAmount', '');
    setValue('previousCustomerAcNo', '');
    setValue('collectionOrderNo', '');
    setCustomerDetails(null);
    setPreviousLoanDetails(null);
    clearErrors();
  }, [accountType, setValue, clearErrors]);

  // Handle Customer ID Check (NEW account type)
  const handleCustomerBlur = async () => {
    if (accountType !== 'NEW' || !customerId) return;
    try {
      const rawRes = await triggerCheckCustomer(customerId).unwrap();
      const res = rawRes?.data || rawRes;
      setCustomerDetails(res);
      setValue('customerId', res.customerCode);
      clearErrors('customerId');
      toast.success('Customer found successfully!');
    } catch (err) {
      setCustomerDetails(null);
      setError('customerId', {
        type: 'manual',
        message: err?.data?.message || 'Customer ID not found.'
      });
      toast.error('Customer ID not found.');
    }
  };

  // Handle Account Number Search (RENEWAL account type)
  const handleAccountNoBlur = async () => {
    if (accountType !== 'RENEWAL' || !accountNo) return;
    if (accountNo.length < 4) {
      setError('accountNo', {
        type: 'manual',
        message: 'Must be at least 4 digits'
      });
      return;
    }

    try {
      const rawRes = await triggerSearchAccount(accountNo).unwrap();
      const res = rawRes?.data || rawRes;
      setCustomerDetails({
        customerCode: res.customerCode,
        name: res.customerName,
        phone: res.phone,
        address: res.address,
        creditLimit: res.creditLimit
      });
      setPreviousLoanDetails(res);
      setValue('customerId', res.customerCode);
      setValue('lineNo', String(res.lineNumber));
      setValue('previousCustomerAcNo', accountNo);
      clearErrors('accountNo');
      toast.success('Active account loaded for renewal!');
    } catch (err) {
      setCustomerDetails(null);
      setPreviousLoanDetails(null);
      setValue('customerId', '');
      setValue('lineNo', '');
      setError('accountNo', {
        type: 'manual',
        message: err?.data?.message || 'Account Number not found.'
      });
      toast.error('Account Number not found.');
    }
  };

  // Check generated account number duplicate (NEW account type)
  useEffect(() => {
    const checkDuplicate = async () => {
      if (accountType === 'NEW' && lineNo && accountNo) {
        let generatedNo = '';
        const prefix = String(lineNo);
        if (accountNo.startsWith(prefix) && accountNo.length > prefix.length) {
          generatedNo = accountNo;
        } else {
          const paddedNo = accountNo.padStart(3, '0');
          generatedNo = `${lineNo}${paddedNo}`;
        }
        try {
          // If search succeeds, it means account already exists
          const rawRes = await triggerSearchAccount(generatedNo).unwrap();
          const res = rawRes?.data || rawRes;
          if (res) {
            setError('accountNo', {
              type: 'manual',
              message: 'Account Number already exists.'
            });
          }
        } catch (err) {
          clearErrors('accountNo');
        }
      }
    };
    checkDuplicate();
  }, [lineNo, accountNo, accountType, triggerSearchAccount, setError, clearErrors]);

  // Live calculations for Due Amount
  useEffect(() => {
    const loanVal = parseFloat(loanAmount) || 0;
    const interestVal = parseFloat(interestAmount) || 0;
    const duesVal = parseInt(noOfDue, 10) || 0;

    if (duesVal > 0) {
      const calculated = ((loanVal + interestVal) / duesVal).toFixed(2);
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

  const handleBack = () => {
    navigate(-1);
  };

  const accountTypeOptions = [
    { value: 'NEW', label: 'NEW' },
    { value: 'RENEWAL', label: 'RENEWAL' }
  ];

  return (
    <div className="p-4 sm:p-6 md:p-8">
      {/* Form Title */}
      <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-800">Account Details</h2>
          <p className="text-slate-500 text-sm">Fill in all the required information to open a new account</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-blue-50 text-blue-600 border border-blue-100">
            Mode: {accountType}
          </span>
        </div>
      </div>

      {/* Main Form Split Layout (Form fields + dynamic info card) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Fields Area */}
        <div className="lg:col-span-2 space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
            {/* Account Type */}
            <SelectField name="accountType" label="Account Type" options={accountTypeOptions} required />

            {/* Customer ID */}
            <InputField
              name="customerId"
              label="Customer ID"
              placeholder="e.g. RVE0001"
              disabled={accountType === 'RENEWAL'}
              onBlur={handleCustomerBlur}
              icon={User}
              required
            />

            {/* Line Number */}
            <SelectField
              name="lineNo"
              label="Line Number"
              options={lineOptions}
              disabled={accountType === 'RENEWAL'}
              required
            />

            {/* Open Date */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-slate-600 flex items-center gap-1.5">
                <Calendar className="text-slate-500" size={14} />
                <span>Open Date</span>
                <span className="text-red-500">*</span>
              </label>
              <Controller
                name="openDate"
                render={({ field: { onChange, value }, fieldState: { error } }) => {
                  const dayjsValue = value ? dayjs(value, 'DD-MM-YYYY') : null;
                  return (
                    <DatePicker
                      value={dayjsValue}
                      disabled={accountType === 'RENEWAL'}
                      format="DD/MM/YYYY"
                      onChange={(newValue) => {
                        if (newValue && newValue.isValid()) {
                          onChange(newValue.format('DD-MM-YYYY'));
                        } else {
                          onChange('');
                        }
                      }}
                      slotProps={{
                        textField: {
                          size: 'small',
                          fullWidth: true,
                          error: !!error,
                          helperText: error?.message,
                          sx: {
                            // Container border and outline
                            '& .MuiOutlinedInput-root': {
                              borderRadius: '12px',
                              height: '48px',
                              fontFamily: 'inherit',
                              backgroundColor: accountType === 'RENEWAL'
                                ? '#f3f4f6'
                                : error
                                ? '#fef2f2'
                                : '#ffffff',
                              transition: 'all 200ms ease',
                              '& fieldset': {
                                borderColor: error ? '#fca5a5' : '#cbd5e1',
                                borderRadius: '12px',
                                transition: 'all 200ms ease',
                              },
                              '&:hover fieldset': {
                                borderColor: error ? '#ef4444' : '#3b82f6',
                              },
                              '&.Mui-focused': {
                                boxShadow: error
                                  ? '0 0 0 2px rgba(239, 68, 68, 0.5)'
                                  : '0 0 0 2px rgba(59, 130, 246, 0.5)',
                              },
                              '&.Mui-focused fieldset': {
                                borderColor: error ? '#ef4444' : 'transparent',
                                borderWidth: '1px',
                              },
                              '&.Mui-disabled': {
                                backgroundColor: '#f3f4f6',
                                cursor: 'not-allowed',
                                '& fieldset': {
                                  borderColor: '#cbd5e1',
                                }
                              }
                            },
                            // Input padding and text
                            '& .MuiInputBase-input': {
                              padding: '12px 16px',
                              fontSize: '0.875rem',
                              color: accountType === 'RENEWAL' ? '#94a3b8' : '#1e293b',
                              fontFamily: 'inherit',
                            },
                            // Calendar icon color and padding
                            '& .MuiInputAdornment-root .MuiIconButton-root': {
                              color: '#64748b',
                              padding: '4px',
                              marginRight: '4px',
                              '&:hover': {
                                backgroundColor: 'transparent',
                              }
                            }
                          }
                        }
                      }}
                    />
                  );
                }}
              />
            </div>

            {/* Account Number */}
            <InputField
              name="accountNo"
              label={accountType === 'NEW' ? "Account Number" : "Account Number (4+ Digits)"}
              placeholder={accountType === 'NEW' ? "e.g. 1005" : "e.g. 1025"}
              maxLength={accountType === 'NEW' ? 10 : 20}
              onBlur={handleAccountNoBlur}
              onChange={(e) => {
                const val = e.target.value.replace(/\D/g, '');
                setValue('accountNo', val, { shouldValidate: true });
              }}
              icon={Search}
              required
            />

            {/* Loan Amount */}
            <InputField
              name="loanAmount"
              label="Loan Amount"
              type="number"
              step="0.01"
              placeholder="0.00"
              onKeyDown={(e) => {
                if (['e', 'E', '+', '-'].includes(e.key)) e.preventDefault();
              }}
              onWheel={(e) => e.target.blur()}
              icon={DollarSign}
              required
            />

            {/* Interest Amount */}
            <InputField
              name="interestAmount"
              label="Interest Amount"
              type="number"
              step="0.01"
              placeholder="0.00"
              onKeyDown={(e) => {
                if (['e', 'E', '+', '-'].includes(e.key)) e.preventDefault();
              }}
              onWheel={(e) => e.target.blur()}
              icon={Calculator}
              required
            />

            {/* Processing Amount */}
            <InputField
              name="processingAmount"
              label="Processing Amount"
              type="number"
              step="0.01"
              placeholder="0.00"
              onKeyDown={(e) => {
                if (['e', 'E', '+', '-'].includes(e.key)) e.preventDefault();
              }}
              onWheel={(e) => e.target.blur()}
              icon={DollarSign}
              required
            />

            {/* Number of Due */}
            <InputField
              name="noOfDue"
              label="Number of Due"
              type="number"
              placeholder="0"
              onKeyDown={(e) => {
                if (['e', 'E', '+', '-', '.'].includes(e.key)) e.preventDefault();
              }}
              onWheel={(e) => e.target.blur()}
              icon={Calculator}
              required
            />

            {/* Due Amount */}
            <InputField
              name="dueAmount"
              label="Due Amount"
              type="number"
              step="0.01"
              placeholder="0.00"
              onKeyDown={(e) => {
                if (['e', 'E', '+', '-'].includes(e.key)) e.preventDefault();
              }}
              onWheel={(e) => e.target.blur()}
              icon={DollarSign}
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
              }}
              icon={FileText}
            />

            {/* Collection Order No */}
            <InputField
              name="collectionOrderNo"
              label="Collection Order No"
              placeholder="Enter collection order"
              onChange={(e) => {
                const val = e.target.value.replace(/\D/g, '');
                setValue('collectionOrderNo', val, { shouldValidate: true });
              }}
              icon={FileText}
            />
          </div>
        </div>

        {/* Dynamic Panels (Customer Card & Previous Loan Card) */}
        <div className="space-y-6">
          
          {/* Customer info card */}
          {customerDetails && (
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
          )}

          {/* Previous Loan info card */}
          {previousLoanDetails && (
            <div className="bg-purple-50/50 border border-purple-100 rounded-2xl p-5 shadow-sm space-y-4">
              <div className="flex items-center gap-2 text-purple-900 font-semibold border-b border-purple-100 pb-2">
                <Info className="text-purple-600" size={20} />
                <span>Previous Loan Info</span>
              </div>
              <div className="space-y-3 text-sm text-purple-950">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <span className="text-purple-700 block text-xs font-semibold">LOAN AMOUNT</span>
                    <span className="font-bold">₹{previousLoanDetails.loanAmount.toLocaleString()}</span>
                  </div>
                  <div>
                    <span className="text-purple-700 block text-xs font-semibold">INTEREST</span>
                    <span className="font-bold">₹{previousLoanDetails.interestAmount.toLocaleString()}</span>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <span className="text-purple-700 block text-xs font-semibold">TOTAL DUES</span>
                    <span className="font-bold">{previousLoanDetails.noOfDue}</span>
                  </div>
                  <div>
                    <span className="text-purple-700 block text-xs font-semibold">DUE AMOUNT</span>
                    <span className="font-bold">₹{previousLoanDetails.dueAmount.toLocaleString()}</span>
                  </div>
                </div>
                <div>
                  <span className="text-purple-700 block text-xs font-semibold">LINE NUMBER</span>
                  <span className="font-bold">Line {previousLoanDetails.lineNumber}</span>
                </div>
              </div>
            </div>
          )}

          {/* Guidelines / Helper details when no customer selected */}
          {!customerDetails && (
            <div className="bg-slate-50 border border-dashed border-slate-300 rounded-2xl p-6 text-center space-y-2">
              <Search className="mx-auto text-slate-400" size={36} />
              <h3 className="font-medium text-slate-700">No Customer Loaded</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                {accountType === 'NEW'
                  ? 'Enter a valid Customer ID and click outside the input field to fetch details.'
                  : 'Enter a valid active Account Number and click outside the input field to load details.'}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Action Buttons */}
      <div className="mt-8 sm:mt-10 border-t border-slate-100 pt-6">
        <div className="flex justify-end gap-3">
          <button
            type="button"
            onClick={handleBack}
            className="px-6 py-3 rounded-xl border border-slate-200 text-slate-700 font-semibold hover:bg-slate-50 transition-all"
          >
            Cancel
          </button>
          {/* {accountType === 'NEW' && (
            <button
              type="submit"
              onClick={() => setValue('submitType', 'NEXT')}
              disabled={isSubmitting || !customerDetails}
              className="flex items-center gap-2 px-6 py-3 rounded-xl border-2 border-purple-500 text-purple-600 font-semibold hover:bg-purple-50 transition-all disabled:border-slate-300 disabled:text-slate-400 disabled:cursor-not-allowed"
            >
              Save & Next
            </button>
          )} */}
          <button
            type="submit"
            onClick={() => setValue('submitType', 'OPEN')}
            disabled={isSubmitting || !customerDetails}
            className="flex items-center gap-2 px-8 py-3 rounded-xl bg-gradient-to-r from-purple-500 to-pink-600 text-white font-semibold hover:from-purple-600 hover:to-pink-700 transition-all shadow-lg shadow-purple-500/20 disabled:from-slate-300 disabled:to-slate-400 disabled:cursor-not-allowed disabled:shadow-none"
          >
            <Save size={18} />
            {isSubmitting ? 'Opening Account...' : 'Open Account'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function AccountOpen() {
  const navigate = useNavigate();
  const [createLoanAccount] = useCreateLoanAccountMutation();

  const defaultValues = {
    accountType: 'NEW',
    customerId: '',
    lineNo: '',
    openDate: '17-11-2025',
    accountNo: '',
    loanAmount: '',
    interestAmount: '',
    processingAmount: '',
    noOfDue: '',
    dueAmount: '',
    previousCustomerAcNo: '',
    collectionOrderNo: '',
    submitType: 'OPEN'
  };

  const handleSubmit = async (data, methods) => {
    // Format payload for backend DTO validation
    const payload = {
      accountType: data.accountType,
      customerCode: data.customerId,
      lineNumber: parseInt(data.lineNo, 10),
      openDate: data.openDate,
      enteredAccountNo: data.accountType === 'NEW' ? data.accountNo.padStart(3, '0') : data.accountNo,
      loanAmount: parseFloat(data.loanAmount),
      interestAmount: parseFloat(data.interestAmount),
      processingAmount: parseFloat(data.processingAmount),
      noOfDue: parseInt(data.noOfDue, 10),
      dueAmount: parseFloat(data.dueAmount),
      previousCustomerAcNo: data.previousCustomerAcNo || null,
      collectionOrderNo: data.collectionOrderNo || null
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
          noOfDue: '',
          dueAmount: '',
          previousCustomerAcNo: '',
          collectionOrderNo: '',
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
          
          {/* Header */}
          <div className="bg-white rounded-2xl shadow-sm p-4 md:p-6 mb-6 border border-slate-200">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="bg-gradient-to-r from-purple-500 to-pink-500 p-3 rounded-2xl text-white">
                  <CreditCard size={28} />
                </div>
                <div>
                  <h1 className="text-2xl font-bold text-slate-800">Account Opening</h1>
                  <p className="text-slate-500 mt-0.5 text-sm">Create a new customer loan account</p>
                </div>
              </div>
              <button
                onClick={handleBack}
                className="flex items-center gap-2 px-4 py-2 sm:px-5 sm:py-2.5 rounded-xl border border-slate-300 text-slate-700 font-semibold hover:bg-slate-50 transition-all text-sm"
              >
                <ArrowLeft size={16} />
                Back
              </button>
            </div>
          </div>

          {/* Form Container */}
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
            <FormContainer
              defaultValues={defaultValues}
              validationSchema={accountOpenSchema}
              onSubmit={handleSubmit}
              mode="onTouched"
            >
              <AccountFormContent />
            </FormContainer>
          </div>
        </div>
      </div>
    </LocalizationProvider>
  );
}