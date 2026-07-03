import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Save, Search, FileText, Hash, DollarSign, Calendar, AlignLeft, User } from 'lucide-react';
import { toast } from 'sonner';
import dayjs from 'dayjs';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import { InputField, LineSelect, TextAreaField, SelectField } from '~components/forms';
import DatePickerField from '../account/components/DatePickerField';
import * as Yup from 'yup';
import { useForm, FormProvider } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';

// Validation schema
const validationSchema = Yup.object().shape({
  lineNo: Yup.string().required('Line No is required'),
  chitName: Yup.string().required('Chit Name is required'),
  dueNo: Yup.number()
    .transform((v, o) => (o === '' ? undefined : v))
    .required('Due No is required')
    .positive()
    .integer(),
  paidDate: Yup.string().required('Paid Date is required'),
  dueAmount: Yup.number()
    .transform((v, o) => (o === '' ? undefined : v))
    .required('Due Amount is required')
    .min(0),
  narration: Yup.string().optional()
});

// Demo chit data keyed by chitName
const CHIT_DATA = {
  RVE0001: {
    totalAmt: 1000000,
    totalDue: 20,
    commissionAmount: 30000,
    chitOpenDate: '15-08-2025',
    address: [
      'RVE0001',
      'MAGUDEESWARAN',
      '9916666385',
      'MICOLAYOUT  GP PALAYA',
      'BANGALORE',
      'Bommanahalli S.O (Bangalore) .',
      'BANGALORE RURAL',
      'KARNATAKA - 560068'
    ]
  },
  RVE0002: {
    totalAmt: 300000,
    totalDue: 15,
    commissionAmount: 9000,
    chitOpenDate: '01-03-2019',
    address: [
      'RVE0002',
      'Arun KUMAR',
      '9876543210',
      'NO 12, 3RD CROSS',
      'RAJAJINAGAR',
      'Rajajinagar S.O (Bangalore) .',
      'BANGALORE URBAN',
      'KARNATAKA - 560010'
    ]
  }
};

const CHIT_OPTIONS = [
  { value: '', label: '-- Select Chit --' },
  { value: 'RVE0001', label: 'RVE0001' },
  { value: 'RVE0002', label: 'RVE0002' }
];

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

  const methods = useForm({
    mode: 'onTouched',
    resolver: yupResolver(validationSchema),
    defaultValues: {
      lineNo: '',
      chitName: '',
      dueNo: '',
      paidDate: dayjs().format('DD-MM-YYYY'),
      dueAmount: '',
      narration: ''
    }
  });

  const { reset, handleSubmit, watch } = methods;

  const selectedChit = watch('chitName');
  const dueAmountInput = Number(watch('dueAmount') || 0);
  const dueNo = Number(watch('dueNo') || 0);
  const chitDetails = CHIT_DATA[selectedChit] || null;

  const totalAmt = chitDetails?.totalAmt || 0;
  const totalDue = chitDetails?.totalDue || 0;
  const commissionAmt = chitDetails?.commissionAmount || 0;
  const netAmt = (dueAmountInput * totalDue) - commissionAmt

  // Kaseer Amt = Due Amount + Commission Amt (auto-calculated)
  const kaseerAmt = totalAmt - netAmt;

  const _dueXtotal = dueAmountInput * totalDue;
  const _riDenomInner = _dueXtotal - commissionAmt;
  const _riDivisor = totalDue - dueNo;
  const riPercent =
    dueAmountInput > 0 && totalDue > 0 && _riDenomInner !== 0 && _riDivisor !== 0
      ? Math.round(((totalAmt - _dueXtotal) / _riDenomInner / _riDivisor) * 100 * 100) / 100
      : 0;

  const handleBack = () => navigate(-1);

  const onSubmit = (data) => {
    console.log('Voucher data:', data);
    toast.success('Chit Voucher saved successfully!');
    reset({
      lineNo: '',
      chitName: '',
      dueNo: '',
      paidDate: dayjs().format('DD-MM-YYYY'),
      dueAmount: '',
      narration: ''
    });
  };

  const handleSearch = () => {
    toast.info('Search functionality coming soon.');
  };

  return (
    <LocalizationProvider dateAdapter={AdapterDayjs}>
      <FormProvider {...methods}>
        <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-2 sm:p-4">
          <div className="max-w-3xl mx-auto w-full flex flex-col gap-4">

            {/* Header */}
            <div className="bg-white dark:bg-slate-900 rounded-xl sm:rounded-2xl shadow-sm p-4 border border-slate-200 dark:border-slate-800">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="bg-gradient-to-br from-violet-500 to-purple-600 p-2.5 rounded-xl text-white shadow-md shadow-purple-500/20">
                    <FileText size={20} />
                  </div>
                  <div>
                    <h1 className="text-base sm:text-lg font-bold text-slate-800 dark:text-slate-100 leading-tight">
                      Chit Voucher
                    </h1>
                    <p className="text-slate-500 dark:text-slate-400 text-[11px] sm:text-xs">
                      Record and manage chit fund payment vouchers
                    </p>
                  </div>
                </div>
                <button
                  onClick={handleBack}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 transition-all duration-200 shadow-sm text-xs sm:text-sm"
                >
                  <ArrowLeft size={14} />
                  Back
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
                      Voucher Details
                    </h2>
                  </div>

                  {/* All 12 fields — 2 cols mobile (6×2), 3 cols sm+ (4×3) */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">

                    {/* Row 1 */}
                    <LineSelect name="lineNo" label="Line No" compact required />
                    <SelectField
                      name="chitName"
                      label="Chit Name"
                      icon={Hash}
                      compact
                      required
                      options={CHIT_OPTIONS}
                    />
                    <InputField
                      name="dueNo"
                      label="Due No"
                      type="number"
                      placeholder="e.g. 21"
                      icon={Hash}
                      compact
                      required
                    />

                    {/* Row 2 */}
                    <DatePickerField
                      name="paidDate"
                      label="Paid Date"
                      compact
                      disableFuture={false}
                    />
                    <InputField
                      name="dueAmount"
                      label="Due Amount"
                      type="number"
                      placeholder="Enter due amount"
                      icon={DollarSign}
                      compact
                      required
                    />
                    <ReadOnlyField
                      label="Kaseer Amt"
                      icon={DollarSign}
                      value={kaseerAmt > 0 ? kaseerAmt.toLocaleString('en-IN') : ''}
                      valueClassName="text-amber-600 dark:text-amber-400"
                    />

                    {/* Row 3 */}
                    <ReadOnlyField
                      label="Total Amt"
                      icon={DollarSign}
                      value={totalAmt > 0 ? totalAmt.toLocaleString('en-IN') : ''}
                      valueClassName="text-slate-700 dark:text-slate-300"
                    />
                    <ReadOnlyField
                      label="Total Due"
                      icon={Hash}
                      value={totalDue > 0 ? totalDue : ''}
                      valueClassName="text-slate-700 dark:text-slate-300"
                    />
                    <ReadOnlyField
                      label="Commission Amt"
                      icon={DollarSign}
                      value={commissionAmt > 0 ? commissionAmt.toLocaleString('en-IN') : ''}
                      valueClassName="text-rose-600 dark:text-rose-400"
                    />

                    {/* Row 4 */}
                    <ReadOnlyField
                      label="Net Amt"
                      icon={DollarSign}
                      value={netAmt > 0 ? netAmt.toLocaleString('en-IN') : ''}
                      valueClassName="text-emerald-600 dark:text-emerald-400"
                    />
                    <ReadOnlyField
                      label="Chit Open Date"
                      icon={Calendar}
                      value={chitDetails?.chitOpenDate || ''}
                      valueClassName="text-slate-700 dark:text-slate-300"
                    />
                    <ReadOnlyField
                      label="RI / Month (%)"
                      icon={DollarSign}
                      value={riPercent !== 0 ? `${riPercent.toFixed(2)}%` : ''}
                      valueClassName="text-blue-600 dark:text-blue-400"
                    />

                  </div>

                  {/* Narration — full width */}
                  <TextAreaField
                    name="narration"
                    label="Narration"
                    placeholder="Enter narration (optional)"
                    icon={AlignLeft}
                    compact
                    rows={2}
                  />

                  {/* Buttons */}
                  <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                    <button
                      type="button"
                      onClick={handleBack}
                      className="flex items-center gap-2 px-5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 transition-all text-xs sm:text-sm shadow-sm cursor-pointer"
                    >
                      <ArrowLeft size={14} />
                      Back
                    </button>
                    <button
                      type="button"
                      onClick={handleSearch}
                      className="flex items-center gap-2 px-5 py-2.5 rounded-xl border border-violet-300 dark:border-violet-700 text-violet-700 dark:text-violet-300 font-semibold hover:bg-violet-50 dark:hover:bg-violet-900/20 transition-all text-xs sm:text-sm shadow-sm cursor-pointer"
                    >
                      <Search size={14} />
                      Search
                    </button>
                    <button
                      type="submit"
                      className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-violet-500 to-purple-600 hover:from-violet-600 hover:to-purple-700 text-white font-bold transition-all shadow-md shadow-purple-500/25 text-xs sm:text-sm cursor-pointer"
                    >
                      <Save size={15} />
                      Save
                    </button>
                  </div>
                </form>
              </div>



            </div>
          </div>
        </div>
      </FormProvider>
    </LocalizationProvider>
  );
}
