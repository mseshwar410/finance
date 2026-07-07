import React, { useState, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Save, Coins, Calendar, Users, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import dayjs from 'dayjs';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import { InputField, LineSelect } from '~components/forms';
import DatePickerField from '../account/components/DatePickerField';
import * as Yup from 'yup';
import { useForm, FormProvider } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { useCreateChitMutation, useLazyCheckCustomerQuery } from '~services/apiSlice';

// Validation Schema for the Chit Master form
const validationSchema = Yup.object().shape({
  lineNo: Yup.string().required('Line Number is required'),
  chitNameCustId: Yup.string().required('Chit Name / Cust ID is required'),
  chitAmount: Yup.number()
    .transform((value, originalValue) => originalValue === '' ? undefined : value)
    .required('Chit Amount is required')
    .positive('Must be a positive number')
    .integer('Must be an integer'),
  totalDue: Yup.number()
    .transform((value, originalValue) => originalValue === '' ? undefined : value)
    .required('Total Due is required')
    .positive('Must be a positive number')
    .integer('Must be an integer'),
  commissionAmount: Yup.number()
    .transform((value, originalValue) => originalValue === '' ? undefined : value)
    .required('Commission is required')
    .positive('Must be a positive number')
    .test('commission-limit', 'Commission cannot exceed Chit Amount', function (value) {
      const { chitAmount } = this.parent;
      return !chitAmount || value <= chitAmount;
    }),
  chitOpenDate: Yup.string().required('Chit Open Date is required')
});



// Pure/External helper function to instantiate a new Chit object to satisfy ESLint react-hooks/purity
const createChitObject = (data) => {
  return {
    id: String(Date.now() + Math.random()),
    ...data,
    chitOpenDate: dayjs(data.chitOpenDate, 'DD-MM-YYYY').format('YYYY-MM-DD')
  };
};

export default function ChitMaster() {
  const navigate = useNavigate();
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [pendingData, setPendingData] = useState(null);
  const [customerDetails, setCustomerDetails] = useState(null);
  const isFetchingCustomerRef = useRef(false);

  const [createChit, { isLoading: isSaving }] = useCreateChitMutation();
  const [triggerCheckCustomer, { isFetching: isCheckingCustomer }] = useLazyCheckCustomerQuery();

  const methods = useForm({
    mode: 'onTouched',
    resolver: yupResolver(validationSchema),
    defaultValues: {
      lineNo: '',
      chitNameCustId: '',
      chitAmount: '',
      totalDue: '',
      commissionAmount: '',
      chitOpenDate: dayjs().format('DD-MM-YYYY')
    }
  });

  const { reset, handleSubmit, setValue, setError, clearErrors, watch } = methods;

  const customerId = watch('chitNameCustId');
  const chitAmount = Number(watch('chitAmount') || 0);
  const commissionAmount = Number(watch('commissionAmount') || 0);

  const commissionPercent = chitAmount > 0 ? (commissionAmount / chitAmount) * 100 : 0;

  const handleBack = () => {
    navigate(-1);
  };

  const loadCustomer = useCallback(async (code) => {
    if (!code) return;
    try {
      const rawRes = await triggerCheckCustomer(code).unwrap();
      const res = rawRes?.data || rawRes;
      setCustomerDetails(res);
      setValue('chitNameCustId', res.customerCode);
      clearErrors('chitNameCustId');
      return res;
    } catch (err) {
      setCustomerDetails(null);
      setError('chitNameCustId', {
        type: 'manual',
        message: err?.data?.message || 'Customer not found'
      });
      throw err;
    }
  }, [triggerCheckCustomer, setValue, setError, clearErrors]);

  const handleCustomerBlur = async () => {
    if (!customerId) return;
    if (isFetchingCustomerRef.current) return;
    if (customerDetails && (customerDetails.customerCode === customerId || customerDetails.id === customerId)) {
      return;
    }
    try {
      isFetchingCustomerRef.current = true;
      await loadCustomer(customerId);
      toast.success('Customer found');
    } catch (err) {
      console.error(err);
    } finally {
      isFetchingCustomerRef.current = false;
    }
  };

  const onSubmit = (data) => {
    if (!customerDetails) {
      setError('chitNameCustId', {
        type: 'manual',
        message: 'Please verify the Customer ID before proceeding'
      });
      toast.error('Please verify the Customer ID first!');
      return;
    }
    setPendingData(data);
    setShowConfirmModal(true);
  };

  const handleConfirmSave = async () => {
    if (!pendingData) return;
    try {
      const newChit = createChitObject(pendingData);
      await createChit(newChit).unwrap();
      toast.success('Chit created successfully!');

      // Reset Form
      reset({
        lineNo: '',
        chitNameCustId: '',
        chitAmount: '',
        totalDue: '',
        commissionAmount: '',
        chitOpenDate: dayjs().format('DD-MM-YYYY')
      });
      setCustomerDetails(null);
    } catch (err) {
      console.error(err);
      const msg = err?.data?.message || err.message || 'Failed to save Chit';
      toast.error(msg);
    } finally {
      setShowConfirmModal(false);
      setPendingData(null);
    }
  };

  return (
    <LocalizationProvider dateAdapter={AdapterDayjs}>
      <FormProvider {...methods}>
        <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-2 sm:p-4">
          <div className="max-w-6xl mx-auto flex flex-col gap-4">

            {/* Header Card */}
            <div className="bg-white dark:bg-slate-900 rounded-xl sm:rounded-2xl shadow-sm p-4 border border-slate-200 dark:border-slate-800">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="bg-gradient-to-br from-amber-500 to-orange-500 p-2.5 rounded-xl text-white shadow-md shadow-orange-500/20">
                    <Coins size={20} />
                  </div>
                  <div>
                    <h1 className="text-base sm:text-lg font-bold text-slate-800 dark:text-slate-100 leading-tight">Chit Fund Master</h1>
                    <p className="text-slate-500 dark:text-slate-400 text-[11px] sm:text-xs">Configure and manage active chit groups and client IDs</p>
                  </div>
                </div>
                <div>
                  <button
                    onClick={handleBack}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 transition-all duration-200 shadow-sm text-xs sm:text-sm"
                  >
                    <ArrowLeft size={14} />
                    Back
                  </button>
                </div>
              </div>
            </div>

            {/* Form Container (Centered) */}
            <div className="w-full max-w-3xl mx-auto bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-sm">
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
                <div>
                  <h2 className="text-sm font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 border-b border-slate-200/60 dark:border-slate-800 pb-2">
                    Chit Details
                  </h2>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">

                  {/* Line Number */}
                  <LineSelect name="lineNo" label="Line No" required />

                  <DatePickerField
                    name="chitOpenDate"
                    label="Chit Open Date"
                    disableFuture={true}
                  />

                  {/* Chit Name Cust ID */}
                  <div>
                    <InputField
                      name="chitNameCustId"
                      label="Customer ID"
                      placeholder="Enter customer ID"
                      icon={Users}
                      required
                      onBlur={handleCustomerBlur}
                      isLoading={isCheckingCustomer}
                    />
                    {customerDetails && (
                      <div className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 mt-1.5 flex items-center gap-1.5 px-1">
                        <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                        <span> {customerDetails.name}</span>
                      </div>
                    )}
                  </div>

                  {/* Chit Amount */}
                  <InputField
                    name="chitAmount"
                    label="Chit Amount"
                    type="number"
                    placeholder="e.g. 500000"
                    icon={Coins}
                    required
                  />

                  {/* Total Due */}
                  <InputField
                    name="totalDue"
                    label="Total Due (Months)"
                    type="number"
                    placeholder="e.g. 20"
                    icon={Calendar}
                    required
                  />

                  {/* Commission Amount */}
                  <div>
                    <InputField
                      name="commissionAmount"
                      label="Commission Amount"
                      type="number"
                      placeholder="e.g. 15000"
                      icon={Coins}
                      required
                    />
                    {commissionPercent > 0 && (
                      <div className="text-md font-semibold text-green-500 mt-1.5 flex items-center gap-1.5 px-1 bg-green-50/50 dark:bg-green-950/10 py-1 rounded-md w-fit font-sans">
                        <span className="inline-block w-1.5 h-1.5 rounded-full bg-green-500"></span>
                        <span>Commission: {commissionPercent.toFixed(2)}%</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Form Buttons */}
                <div className="flex justify-end items-center gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={handleBack}
                    className="px-5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 transition-all text-xs sm:text-sm shadow-sm cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 text-white font-bold transition-all shadow-md shadow-orange-500/25 text-xs sm:text-sm cursor-pointer"
                  >
                    <Save size={15} />
                    Save Chit
                  </button>
                </div>
              </form>
            </div>

          </div>
        </div>

        {showConfirmModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
            <div className="relative w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 text-center shadow-2xl animate-in zoom-in-95 duration-200">
              {isSaving && (
                <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-white/80 dark:bg-slate-900/80 backdrop-blur-[1px] rounded-3xl p-6 animate-in fade-in duration-200">
                  <div className="bg-amber-500/10 text-amber-600 dark:text-amber-400 p-4 rounded-full mb-4">
                    <Loader2 size={36} className="animate-spin" />
                  </div>
                  <h3 className="text-base sm:text-lg font-bold text-slate-800 dark:text-slate-100">
                    Creating Chit
                  </h3>

                </div>
              )}

              <div className="inline-flex p-3 bg-amber-500/10 text-amber-600 dark:text-amber-400 rounded-2xl mb-4">
                <Coins size={28} className="animate-bounce" style={{ animationDuration: '3s' }} />
              </div>

              <h3 className="text-base sm:text-lg font-bold text-slate-800 dark:text-slate-100">
                Confirm New Chit Fund
              </h3>
              <p className="text-slate-500 dark:text-slate-400 text-sm mt-1 mb-5">
                Are you sure you want to open this new chit group? Please verify details.
              </p>

              <div className="bg-slate-50 dark:bg-slate-950/40 border border-slate-200/60 dark:border-slate-800/80 rounded-2xl p-4 space-y-3 text-sm text-left mb-6">
                <div className="flex justify-between items-center py-1 border-b border-slate-200/40 dark:border-slate-800/40 last:border-0">
                  <span className="text-slate-550 dark:text-slate-400 font-medium">Line Number</span>
                  <span className="font-bold text-slate-800 dark:text-slate-250">Line {pendingData?.lineNo}</span>
                </div>
                <div className="flex justify-between items-center py-1 border-b border-slate-200/40 dark:border-slate-800/40 last:border-0">
                  <span className="text-slate-550 dark:text-slate-400 font-medium">Customer ID</span>
                  <span className="font-bold text-slate-800 dark:text-slate-250">{pendingData?.chitNameCustId}</span>
                </div>
                <div className="flex justify-between items-center py-1 border-b border-slate-200/40 dark:border-slate-800/40 last:border-0">
                  <span className="text-slate-550 dark:text-slate-400 font-medium">Chit Pool Amount</span>
                  <span className="font-bold text-emerald-600 dark:text-emerald-450">₹{Number(pendingData?.chitAmount || 0).toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between items-center py-1 border-b border-slate-200/40 dark:border-slate-800/40 last:border-0">
                  <span className="text-slate-550 dark:text-slate-400 font-medium">Total Due</span>
                  <span className="font-bold text-slate-800 dark:text-slate-250">{pendingData?.totalDue} months</span>
                </div>
                <div className="flex justify-between items-center py-1 border-b border-slate-200/40 dark:border-slate-800/40 last:border-0">
                  <span className="text-slate-550 dark:text-slate-400 font-medium">Commission Amount</span>
                  <span className="font-bold text-green-500">₹{Number(pendingData?.commissionAmount || 0).toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between items-center py-1 border-b border-slate-200/40 dark:border-slate-800/40 last:border-0">
                  <span className="text-slate-550 dark:text-slate-400 font-medium">Commission %</span>
                  <span className="font-bold text-green-500">
                    {pendingData && Number(pendingData.chitAmount) > 0
                      ? `${((Number(pendingData.commissionAmount) / Number(pendingData.chitAmount)) * 100).toFixed(2)}%`
                      : '0.00%'}
                  </span>
                </div>
                <div className="flex justify-between items-center py-1 border-b border-slate-200/40 dark:border-slate-800/40 last:border-0">
                  <span className="text-slate-550 dark:text-slate-400 font-medium">Chit Open Date</span>
                  <span className="font-bold text-slate-800 dark:text-slate-250">{pendingData?.chitOpenDate}</span>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3">
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => {
                    setShowConfirmModal(false);
                    setPendingData(null);
                  }}
                  className="px-4 py-2.5 rounded-xl border border-slate-250 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 text-sm transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmSave}
                  disabled={isSaving}
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 text-white font-bold text-sm shadow-md shadow-orange-500/25 transition-all cursor-pointer disabled:from-slate-600 disabled:to-slate-700 disabled:cursor-not-allowed"
                >
                  Confirm & Save
                </button>
              </div>
            </div>
          </div>
        )}
      </FormProvider>
    </LocalizationProvider>
  );
}
