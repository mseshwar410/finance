import React, { useState, useMemo, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Save, FileText, Hash, DollarSign, Calendar, AlignLeft, AlertCircle, CheckSquare, RotateCcw } from 'lucide-react';
import { toast } from 'sonner';
import dayjs from 'dayjs';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import { InputField, LineSelect, TextAreaField, SelectField } from '~components/forms';
import DatePickerField from '../account/components/DatePickerField';
import { useForm, FormProvider } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { useGetChitsQuery, useCreateChitEntryMutation, useLazyGetNextChitDueNoQuery } from '~services/apiSlice';
import { formatAmountShort, calculateChitVoucherMetrics } from '~utils/chitUtils';
import { getChitVoucherSchema } from '~schemas/chitVoucherSchema';
import { useLanguage } from '../../contexts/LanguageContext';

// Read-only display field (compact)
function ReadOnlyField({ label, icon: Icon, value, valueClassName = '' }) {
  return (
    <div className="flex flex-col gap-1">
      <label className="block font-medium text-slate-600 dark:text-slate-400 flex items-center gap-1.5 text-xs mb-1.5">
        {Icon && <Icon className="text-slate-400 dark:text-slate-500" size={12} />}
        <span>{label}</span>
      </label>
      <div
        className={`w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-semibold ${valueClassName}`}
      >
        {value !== '' && value !== 0 && value !== null && value !== undefined
          ? value
          : <span className="text-slate-400 font-normal">—</span>}
      </div>
    </div>
  );
}

export default function ChitVoucher() {
  const navigate = useNavigate();
  const { t } = useLanguage();
  const [createChitEntry, { isLoading: isSaving }] = useCreateChitEntryMutation();
  const [triggerGetNextDueNo] = useLazyGetNextChitDueNoQuery();
  const [pickedInfo, setPickedInfo] = useState({ isPicked: false, pickedDueNo: null });

  const schema = useMemo(() => getChitVoucherSchema(t), [t]);

  const methods = useForm({
    mode: 'onTouched',
    resolver: (values, context, options) =>
      yupResolver(schema)(values, { ...context, totalAmt, totalDue }, options),
    defaultValues: {
      lineNo: '',
      chitName: '',
      dueNo: '',
      paidDate: dayjs().format('DD-MM-YYYY'),
      dueAmount: '',
      picked: false,
      narration: ''
    }
  });

  const { reset, handleSubmit, watch, setValue, register } = methods;

  const selectedLineNo = watch('lineNo');
  const selectedChit = watch('chitName');
  const dueAmountRaw = watch('dueAmount');
  const dueNo = Number(watch('dueNo') || 0);

  // Fetch running chits for selected line only (skipped if lineNo is empty)
  const { data: chitsResponse, isFetching: isFetchingChits, refetch } = useGetChitsQuery(
    { lineNo: selectedLineNo, isCompleted: 'false' },
    { skip: !selectedLineNo }
  );

  const chits = useMemo(() => {
    if (Array.isArray(chitsResponse?.data?.data)) {
      return chitsResponse.data.data;
    }
    if (Array.isArray(chitsResponse?.data)) {
      return chitsResponse.data;
    }
    if (Array.isArray(chitsResponse)) {
      return chitsResponse;
    }
    return [];
  }, [chitsResponse]);

  const chitLookup = useMemo(() => {
    const lookup = {};
    chits.forEach((chit) => {
      lookup[chit.id] = {
        id: chit.id,
        lineNo: chit.lineNo,
        chitNameCustId: chit.chitNameCustId,
        customerName: chit.customerName,
        totalAmt: chit.chitAmount,
        totalDue: chit.totalDue,
        commissionAmount: chit.commissionAmount,
        chitOpenDate: chit.chitOpenDate ? dayjs(chit.chitOpenDate).format('DD-MM-YYYY') : ''
      };
    });
    return lookup;
  }, [chits]);

  const chitOptions = useMemo(() => {
    if (!selectedLineNo) {
      return [{ value: '', label: t('placeholder-select-line') }];
    }
    return [
      { value: '', label: isFetchingChits ? t('loading-chits') : t('placeholder-select-chit') },
      ...chits.map((chit) => {
        const name = chit.customerName || chit.chitNameCustId || '';
        const amtStr = chit.chitAmount ? `(${formatAmountShort(chit.chitAmount)})` : '';
        return {
          value: String(chit.id),
          label: `${name}${amtStr}`
        };
      })
    ];
  }, [chits, selectedLineNo, isFetchingChits, t]);

  // When lineNo changes, reset selected chit, dueNo and picked, and trigger refetch
  useEffect(() => {
    setValue('chitName', '');
    setValue('dueNo', '');
    setValue('picked', false);
    setPickedInfo({ isPicked: false, pickedDueNo: null });
    if (selectedLineNo) {
      refetch();
    }
  }, [selectedLineNo, setValue, refetch]);

  const chitDetails = chitLookup[selectedChit] || null;

  // Auto populate dueNo ONLY when selectedChit changes
  useEffect(() => {
    if (!selectedChit) {
      setValue('dueNo', '');
      setValue('picked', false);
      setPickedInfo({ isPicked: false, pickedDueNo: null });
      return;
    }
    const targetChit = chitLookup[selectedChit];
    if (targetChit?.id) {
      triggerGetNextDueNo(targetChit.id)
        .unwrap()
        .then((res) => {
          const resData = res?.data?.data ?? res?.data ?? res ?? {};
          const nextDue = resData?.nextDueNo ?? 1;
          const isPicked = Boolean(resData?.isPicked);
          const pickedDueNo = resData?.pickedDueNo || null;
          const chitTotalDue = targetChit?.totalDue || 0;

          setValue('dueNo', nextDue);
          setPickedInfo({ isPicked, pickedDueNo });

          // Auto-select picked checkbox if not picked yet and current due is the last due (nextDue === totalDue)
          const shouldAutoPick = !isPicked && chitTotalDue > 0 && Number(nextDue) === Number(chitTotalDue);
          setValue('picked', shouldAutoPick);
        })
        .catch(() => {
          setValue('dueNo', 1);
          setPickedInfo({ isPicked: false, pickedDueNo: null });
          setValue('picked', false);
        });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedChit]);


  const { hasDueAmount, totalAmt, totalDue, commissionAmt, netAmt, kaseerAmt, riPercent } = useMemo(
    () => calculateChitVoucherMetrics({ chitDetails, dueAmountRaw, dueNo }),
    [chitDetails, dueAmountRaw, dueNo]
  );

  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [pendingData, setPendingData] = useState(null);

  const handleBack = () => navigate(-1);

  const handleReset = () => {
    reset({
      lineNo: '',
      chitName: '',
      dueNo: '',
      paidDate: dayjs().format('DD-MM-YYYY'),
      dueAmount: '',
      picked: false,
      narration: ''
    });
    setPickedInfo({ isPicked: false, pickedDueNo: null });
    toast.info('Form cleared cleanly.');
  };

  const onSubmit = (data) => {
    if (!chitDetails?.id) {
      toast.error(t('msg-failed-save-chit'));
      return;
    }
    setPendingData(data);
    setShowConfirmModal(true);
  };

  const handleConfirmSave = async () => {
    if (!pendingData || !chitDetails?.id) return;
    try {
      const payload = {
        chitId: chitDetails.id,
        dueNo: Number(pendingData.dueNo || dueNo || 0),
        paidDate: dayjs(pendingData.paidDate, 'DD-MM-YYYY').format('YYYY-MM-DD'),
        dueAmount: Number(pendingData.dueAmount),
        kaseerAmount: Number(kaseerAmt || 0),
        netAmount: Number(netAmt || 0),
        riPercent: Number(riPercent || 0),
        picked: Boolean(pendingData.picked),
        narration: pendingData.narration || ''
      };

      await createChitEntry(payload).unwrap();
      toast.success(t('msg-chit-saved'));
      reset({
        lineNo: '',
        chitName: '',
        dueNo: '',
        paidDate: dayjs().format('DD-MM-YYYY'),
        dueAmount: '',
        picked: false,
        narration: ''
      });
      setPickedInfo({ isPicked: false, pickedDueNo: null });
    } catch (err) {
      console.error(err);
      const msg = err?.data?.message || err.message || t('msg-failed-save-chit');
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
          <div className="max-w-3xl mx-auto w-full flex flex-col gap-4">

            {/* Header */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl p-3 border border-slate-200 dark:border-slate-800 shadow-xs">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="bg-gradient-to-br from-violet-500 to-purple-600 p-2 rounded-xl flex-shrink-0 shadow-xs shadow-purple-500/20">
                    <FileText className="text-white" size={20} />
                  </div>
                  <div className="min-w-0">
                    <h1 className="text-base sm:text-lg font-bold text-slate-800 dark:text-slate-100 leading-tight">
                      {t('chit-voucher')}
                    </h1>
                    <p className="text-slate-500 dark:text-slate-400 text-[11px] sm:text-xs">
                      {t('record-manage-chit-vouchers')}
                    </p>
                  </div>
                </div>
                <button
                  onClick={handleBack}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 transition-all duration-200 shadow-sm text-xs sm:text-sm"
                >
                  <ArrowLeft size={14} />
                  {t('back')}
                </button>
              </div>
            </div>

            {/* Form + Address Panel */}
            <div className="flex flex-col lg:flex-row gap-4">

              {/* Form Card */}
              <div className="flex-1 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-sm">
                <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">

                  <div>
                    <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 border-b border-slate-200/60 dark:border-slate-800 pb-2">
                      {t('voucher-details')}
                    </h2>
                  </div>

                  {/* Prioritized 13 fields grid — 2 cols mobile, 3 cols sm+ */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">

                    {/* Section 1: Selection & Entry Date */}
                    <LineSelect name="lineNo" label={t('line-number')} compact required />
                    <SelectField
                      name="chitName"
                      label={t('chit-name')}
                      icon={Hash}
                      compact
                      required
                      options={chitOptions}
                    />
                    <DatePickerField
                      name="paidDate"
                      label={t('paid-date')}
                      compact
                      disableFuture={false}
                    />

                    {/* Section 2: Due Entry & Status */}
                    <InputField
                      name="dueAmount"
                      label={t('due-amount')}
                      type="number"
                      placeholder={t('due-amount')}
                      icon={DollarSign}
                      compact
                      required
                      sanitize={(val) => val.slice(0, 10)}
                    />
                    <ReadOnlyField
                      label={t('current-due-no')}
                      icon={Hash}
                      value={dueNo > 0 ? dueNo : ''}
                      valueClassName="text-slate-700 dark:text-slate-300 font-bold"
                    />
                    {/* Chit Fund Taken Status or Checkbox */}
                    {pickedInfo.isPicked ? (
                      <ReadOnlyField
                        label={t('chit-fund-taken')}
                        icon={CheckSquare}
                        value={t('picked-month', { dueNo: pickedInfo.pickedDueNo })}
                        valueClassName="text-purple-600  dark:text-purple-400 font-bold bg-purple-50 dark:bg-purple-950/30 border-purple-200 dark:border-purple-800"
                      />
                    ) : (
                      <div className="flex flex-col gap-1">
                        <label className="block font-medium text-slate-600 dark:text-slate-400 flex items-center gap-1.5 text-xs mb-1.5">
                          <CheckSquare className="text-slate-400 dark:text-slate-500" size={12} />
                          <span>{t('chit-fund-taken')}</span>
                        </label>
                        {(() => {
                          const isLastDue = !pickedInfo.isPicked && totalDue > 0 && Number(dueNo) > 0 && Number(dueNo) === Number(totalDue);
                          return (
                            <label className={`w-full px-3 py-2 rounded-lg border flex items-center gap-2 text-sm font-semibold transition-all ${isLastDue
                              ? 'border-purple-300 dark:border-purple-700 bg-purple-100/70 dark:bg-purple-950/60 text-purple-800 dark:text-purple-200 cursor-not-allowed'
                              : watch('picked')
                                ? 'border-purple-500 bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 shadow-xs cursor-pointer'
                                : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:border-slate-300 cursor-pointer'
                              }`}>
                              <input
                                type="checkbox"
                                {...register('picked')}
                                disabled={!selectedChit || isLastDue}
                                className="w-4 h-4 text-purple-600 rounded border-slate-300 focus:ring-purple-500 disabled:cursor-not-allowed opacity-90"
                              />
                              <span className="text-xs font-bold">
                                {watch('picked')
                                  ? isLastDue
                                    ? t('picked-month-final', { dueNo })
                                    : t('picked-month', { dueNo })
                                  : t('mark-as-picked')}
                              </span>
                            </label>
                          );
                        })()}
                      </div>
                    )}

                    {/* Section 3: Master Chit Information */}
                    <ReadOnlyField
                      label={t('total-amount')}
                      icon={DollarSign}
                      value={totalAmt > 0 ? totalAmt.toLocaleString('en-IN') : ''}
                      valueClassName="text-slate-700 dark:text-slate-300"
                    />
                    <ReadOnlyField
                      label={t('total-due')}
                      icon={Hash}
                      value={totalDue > 0 ? totalDue : ''}
                      valueClassName="text-slate-700 dark:text-slate-300"
                    />
                    <ReadOnlyField
                      label={t('commission-amt')}
                      icon={DollarSign}
                      value={commissionAmt > 0 ? commissionAmt.toLocaleString('en-IN') : ''}
                      valueClassName="text-rose-600 dark:text-rose-400"
                    />

                    {/* Section 4: Calculated Metrics for This Due */}
                    <ReadOnlyField
                      label={t('net-amt')}
                      icon={DollarSign}
                      value={hasDueAmount && netAmt > 0 ? netAmt.toLocaleString('en-IN') : ''}
                      valueClassName="text-emerald-600 dark:text-emerald-400"
                    />
                    <ReadOnlyField
                      label={t('kaseer-amt')}
                      icon={DollarSign}
                      value={hasDueAmount && kaseerAmt > 0 ? kaseerAmt.toLocaleString('en-IN') : ''}
                      valueClassName="text-amber-600 dark:text-amber-400"
                    />
                    <ReadOnlyField
                      label={t('ri-month-percent')}
                      icon={DollarSign}
                      value={hasDueAmount && riPercent !== 0 ? `${riPercent.toFixed(2)}%` : ''}
                      valueClassName="text-blue-600 dark:text-blue-400"
                    />
                    <ReadOnlyField
                      label={t('chit-open-date')}
                      icon={Calendar}
                      value={chitDetails?.chitOpenDate || ''}
                      valueClassName="text-slate-700 dark:text-slate-300"
                    />

                  </div>

                  {/* Narration — full width */}
                  <TextAreaField
                    name="narration"
                    label={t('narration')}
                    placeholder={t('narration-placeholder')}
                    icon={AlignLeft}
                    compact
                    rows={2}
                    maxLength={1000}
                  />

                  {/* Buttons */}
                  <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">

                    <button
                      type="button"
                      onClick={handleReset}
                      className="flex items-center gap-2 px-5 py-2.5 rounded-xl border border-amber-300 dark:border-amber-700 text-amber-700 dark:text-amber-400 font-semibold hover:bg-amber-50 dark:hover:bg-amber-950/30 transition-all text-xs sm:text-sm shadow-sm cursor-pointer"
                    >
                      <RotateCcw size={14} />
                      {t('reset')}
                    </button>

                    <button
                      type="submit"
                      disabled={isSaving}
                      className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-violet-500 to-purple-600 hover:from-violet-600 hover:to-purple-700 text-white font-bold transition-all shadow-md shadow-purple-500/25 text-xs sm:text-sm cursor-pointer disabled:from-slate-400 disabled:to-slate-500 disabled:cursor-not-allowed"
                    >
                      <Save size={15} className={isSaving ? 'animate-spin' : ''} />
                      {isSaving ? t('saving') : t('save')}
                    </button>
                  </div>
                </form>
              </div>



            </div>
          </div>
        </div>

        {showConfirmModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
            <div className="relative w-full max-w-sm sm:max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 text-left shadow-2xl animate-in zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto">
              {/* Modal Header */}
              <div className="flex items-center gap-2.5 mb-3 pb-2 border-b border-slate-100 dark:border-slate-800">
                <div className="p-2 bg-violet-500/10 text-violet-600 dark:text-violet-400 rounded-xl">
                  <FileText size={20} />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-slate-800 dark:text-slate-100 leading-tight">
                    {t('confirm-chit-voucher')}
                  </h3>
                  <p className="text-slate-400 text-[11px]">
                    {t('verify-details-before-saving')}
                  </p>
                </div>
              </div>

              {/* Summary Box */}
              <div className="bg-slate-50 dark:bg-slate-950/40 border border-slate-200/60 dark:border-slate-800/80 rounded-xl p-3 space-y-1.5 text-xs text-left mb-3">
                <div className="flex justify-between items-center py-0.5 border-b border-slate-200/40 dark:border-slate-800/40 last:border-0">
                  <span className="text-slate-500 dark:text-slate-400 font-medium">{t('customer-chit')}</span>
                  <span className="font-bold text-slate-800 dark:text-slate-200">
                    {chitDetails?.customerName || chitDetails?.chitNameCustId}
                  </span>
                </div>
                <div className="flex justify-between items-center py-0.5 border-b border-slate-200/40 dark:border-slate-800/40 last:border-0">
                  <span className="text-slate-500 dark:text-slate-400 font-medium">{t('line-number')}</span>
                  <span className="font-bold text-slate-800 dark:text-slate-200">{t('line-number-format', { lineNumber: pendingData?.lineNo })}</span>
                </div>
                <div className="flex justify-between items-center py-0.5 border-b border-slate-200/40 dark:border-slate-800/40 last:border-0">
                  <span className="text-slate-500 dark:text-slate-400 font-medium">{t('due-no')}</span>
                  <span className="font-bold text-slate-800 dark:text-slate-200">{t('due-month-format', { dueNo })}</span>
                </div>
                <div className="flex justify-between items-center py-0.5 border-b border-slate-200/40 dark:border-slate-800/40 last:border-0">
                  <span className="text-slate-500 dark:text-slate-400 font-medium">{t('due-amount')}</span>
                  <span className="font-bold text-emerald-600 dark:text-emerald-400">
                    ₹{Number(pendingData?.dueAmount || 0).toLocaleString('en-IN')}
                  </span>
                </div>
                {hasDueAmount && netAmt > 0 && (
                  <div className="flex justify-between items-center py-0.5 border-b border-slate-200/40 dark:border-slate-800/40 last:border-0">
                    <span className="text-slate-500 dark:text-slate-400 font-medium">{t('net-amt')}</span>
                    <span className="font-bold text-emerald-600 dark:text-emerald-400">
                      ₹{Number(netAmt).toLocaleString('en-IN')}
                    </span>
                  </div>
                )}
                {hasDueAmount && kaseerAmt > 0 && (
                  <div className="flex justify-between items-center py-0.5 border-b border-slate-200/40 dark:border-slate-800/40 last:border-0">
                    <span className="text-slate-500 dark:text-slate-400 font-medium">{t('kaseer-amt')}</span>
                    <span className="font-bold text-amber-600 dark:text-amber-400">
                      ₹{Number(kaseerAmt).toLocaleString('en-IN')}
                    </span>
                  </div>
                )}
                {hasDueAmount && riPercent !== 0 && (
                  <div className="flex justify-between items-center py-0.5 border-b border-slate-200/40 dark:border-slate-800/40 last:border-0">
                    <span className="text-slate-500 dark:text-slate-400 font-medium">{t('ri-month-percent')}</span>
                    <span className="font-bold text-blue-600 dark:text-blue-400">
                      {riPercent.toFixed(2)}%
                    </span>
                  </div>
                )}
                <div className="flex justify-between items-center py-0.5 border-b border-slate-200/40 dark:border-slate-800/40 last:border-0">
                  <span className="text-slate-500 dark:text-slate-400 font-medium">{t('paid-date')}</span>
                  <span className="font-bold text-slate-800 dark:text-slate-200">{pendingData?.paidDate}</span>
                </div>
                {pickedInfo.isPicked && (
                  <div className="flex justify-between items-center py-0.5 border-b border-slate-200/40 dark:border-slate-800/40 last:border-0">
                    <span className="text-slate-500 dark:text-slate-400 font-medium">{t('chit-fund-status')}</span>
                    <span className="font-bold text-purple-600 dark:text-purple-400">
                      {t('picked-month', { dueNo: pickedInfo.pickedDueNo })}
                    </span>
                  </div>
                )}
                {!pickedInfo.isPicked && pendingData?.picked && (
                  <div className="flex justify-between items-center py-1 border-b border-purple-200/60 dark:border-purple-800/60 last:border-0 bg-purple-50/80 dark:bg-purple-950/50 -mx-1 px-2.5 rounded-lg my-1 shadow-xs">
                    <span className="text-purple-900 dark:text-purple-300 font-bold flex items-center gap-1.5 text-xs">
                      <span className="w-2 h-2 rounded-full bg-purple-600 animate-ping shrink-0" />
                      {t('chit-fund-taken')}
                    </span>
                    <span className="font-black px-2 py-0.5 rounded-md bg-purple-600 text-white text-[11px] shadow-xs tracking-wide">
                      {t('yes-month-format', { dueNo })}
                    </span>
                  </div>
                )}
              </div>

              {!pickedInfo.isPicked && pendingData?.picked && (
                <div className="relative overflow-hidden bg-gradient-to-r from-purple-500/15 via-violet-500/20 to-purple-500/15 border-2 border-purple-500/70 dark:border-purple-400/80 rounded-xl p-3 text-left mb-3 flex items-start gap-2.5 shadow-md shadow-purple-500/10 animate-pulse" style={{ animationDuration: '2.5s' }}>
                  <div className="p-1.5 bg-purple-600 text-white rounded-lg shrink-0 shadow-xs mt-0.5">
                    <CheckSquare size={16} className="animate-bounce" style={{ animationDuration: '3s' }} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-purple-600 text-white shadow-xs">
                        {t('star-chit-taken')}
                      </span>
                      <span className="text-xs font-extrabold text-purple-900 dark:text-purple-200">
                        {t('due-month-format', { dueNo })}
                      </span>
                    </div>
                    <p className="text-[11px] sm:text-xs text-purple-950 dark:text-purple-100 font-bold leading-snug mt-1">
                      {t('permanent-mark-taken-warning', { dueNo })}
                    </p>
                  </div>
                </div>
              )}

              {/* Thittam Impact Warning Alert */}
              <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/50 rounded-xl p-2.5 text-left mb-4 flex items-center gap-2">
                <AlertCircle size={16} className="text-amber-600 dark:text-amber-400 shrink-0" />
                <p className="text-[11px] sm:text-xs text-amber-800 dark:text-amber-300 font-semibold leading-tight">
                  {t('thittam-impact-warning')}
                </p>
              </div>

              {/* Actions */}
              <div className="flex items-center justify-end gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setShowConfirmModal(false);
                    setPendingData(null);
                  }}
                  className="px-3.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 text-xs transition-all cursor-pointer"
                >
                  {t('cancel')}
                </button>
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={handleConfirmSave}
                  className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-gradient-to-r from-violet-500 to-purple-600 hover:from-violet-600 hover:to-purple-700 text-white font-bold text-xs shadow-sm shadow-purple-500/25 transition-all cursor-pointer disabled:opacity-50"
                >
                  <Save size={14} className={isSaving ? 'animate-spin' : ''} />
                  {isSaving ? t('saving') : t('confirm-and-save')}
                </button>
              </div>
            </div>
          </div>
        )}
      </FormProvider>
    </LocalizationProvider>
  );
}
