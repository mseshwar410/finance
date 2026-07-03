import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Save, Coins, Percent, Calendar, Search, Trash2, Users } from 'lucide-react';
import { toast } from 'sonner';
import dayjs from 'dayjs';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import { InputField, LineSelect } from '~components/forms';
import DatePickerField from '../account/components/DatePickerField';
import DataTable from '~components/ui/DataTable';
import * as Yup from 'yup';
import { useForm, FormProvider } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';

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
  const [searchTerm, setSearchTerm] = useState('');
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [pendingData, setPendingData] = useState(null);

  // Persistent localStorage for local testing/demo purposes since backend doesn't have Chit Fund yet
  const [chits, setChits] = useState(() => {
    const saved = localStorage.getItem('chits_data');
    return saved ? JSON.parse(saved) : [];
  });

  useEffect(() => {
    localStorage.setItem('chits_data', JSON.stringify(chits));
  }, [chits]);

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

  const { reset, handleSubmit } = methods;

  const handleBack = () => {
    navigate(-1);
  };

  const onSubmit = (data) => {
    setPendingData(data);
    setShowConfirmModal(true);
  };

  const handleConfirmSave = () => {
    if (!pendingData) return;
    const newChit = createChitObject(pendingData);

    setChits((prev) => [newChit, ...prev]);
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

    setShowConfirmModal(false);
    setPendingData(null);
  };

  const handleDeleteChit = (id) => {
    if (window.confirm('Are you sure you want to delete this chit?')) {
      setChits((prev) => prev.filter((c) => c.id !== id));
      toast.success('Chit deleted successfully!');
    }
  };

  const filteredChits = chits.filter((c) =>
    c.chitNameCustId.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.lineNo.toString().includes(searchTerm)
  );

  const fmtCurrency = (v) => Number(v).toLocaleString('en-IN');

  // DataTable columns definition
  const columns = [
    {
      key: 'lineNo',
      label: 'Line No',
      sortable: true,
      render: (row) => `Line ${row.lineNo}`
    },
    {
      key: 'chitNameCustId',
      label: 'Chit Name / Cust ID',
      sortable: true,
      className: 'font-semibold text-slate-800 dark:text-slate-200'
    },
    {
      key: 'chitAmount',
      label: 'Chit Amount',
      align: 'right',
      sortable: true,
      render: (row) => `₹${fmtCurrency(row.chitAmount)}`,
      className: 'font-bold text-emerald-600 dark:text-emerald-400'
    },
    {
      key: 'totalDue',
      label: 'Total Due',
      align: 'center',
      sortable: true,
      render: (row) => `${row.totalDue} months`
    },
    {
      key: 'commissionAmount',
      label: 'Commission',
      align: 'right',
      sortable: true,
      render: (row) => {
        const pct = row.chitAmount > 0 ? (row.commissionAmount / row.chitAmount) * 100 : 0;
        return (
          <div className="text-right">
            <span className="font-semibold text-rose-500">₹{fmtCurrency(row.commissionAmount)}</span>
            <span className="text-[10px] text-slate-400 block font-normal">({pct.toFixed(2)}%)</span>
          </div>
        );
      }
    },
    {
      key: 'chitOpenDate',
      label: 'Open Date',
      sortable: true,
      render: (row) => dayjs(row.chitOpenDate).format('DD-MM-YYYY')
    },
    {
      key: 'actions',
      label: 'Actions',
      align: 'center',
      render: (row) => (
        <button
          onClick={() => handleDeleteChit(row.id)}
          className="p-1 text-slate-400 hover:text-red-500 transition-colors rounded-lg hover:bg-red-50 dark:hover:bg-red-950/20 cursor-pointer"
          title="Delete Chit"
        >
          <Trash2 size={15} />
        </button>
      )
    }
  ];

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
                  <InputField
                    name="chitNameCustId"
                    label="Customer ID"
                    placeholder="Enter customer ID"
                    icon={Users}
                    required
                  />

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
                  <InputField
                    name="commissionAmount"
                    label="Commission Amount"
                    type="number"
                    placeholder="e.g. 15000"
                    icon={Coins}
                    required
                  />

                  {/* Chit Open Date */}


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

            {/* Saved Chits Database List */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">

              {/* List Header */}
              <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50/40 dark:bg-slate-900/40">
                <div>
                  <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">Configured Chits ({filteredChits.length})</h3>
                  <p className="text-xs text-slate-400 mt-0.5">List of active and open chit funds in the system</p>
                </div>
                <div className="relative">
                  <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search chit or line..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full sm:w-64 pl-9 pr-4 py-1.5 rounded-lg border border-slate-250 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-800 dark:text-slate-100 placeholder:text-slate-400 outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                  />
                </div>
              </div>

              {/* List Table / Content */}
              <div className="p-4 sm:p-5">
                <DataTable
                  data={filteredChits}
                  columns={columns}
                  virtualized={false}
                  maxHeight="500px"
                  emptyState={
                    <div className="py-12 px-4 text-center">
                      <div className="text-3xl mb-2 text-slate-300">📁</div>
                      <h4 className="text-sm font-bold text-slate-700 dark:text-slate-300">No chits found</h4>
                      <p className="text-xs text-slate-400 mt-0.5">
                        {searchTerm ? 'Try adjusting your search criteria' : 'Create a chit using the form above to get started'}
                      </p>
                    </div>
                  }
                />
              </div>

            </div>
          </div>
        </div>

        {showConfirmModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
            <div className="relative w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 text-center shadow-2xl animate-in zoom-in-95 duration-200">
              <div className="inline-flex p-3 bg-amber-500/10 text-amber-600 dark:text-amber-400 rounded-2xl mb-4">
                <Coins size={28} className="animate-bounce" style={{ animationDuration: '3s' }} />
              </div>

              <h3 className="text-base sm:text-lg font-bold text-slate-800 dark:text-slate-100">
                Confirm New Chit Fund
              </h3>
              <p className="text-slate-500 dark:text-slate-400 text-xs mt-1 mb-5">
                Are you sure you want to open this new chit group? Please verify details.
              </p>

              <div className="bg-slate-50 dark:bg-slate-950/40 border border-slate-200/60 dark:border-slate-800/80 rounded-2xl p-4 space-y-2.5 text-xs text-left mb-6">
                <div className="flex justify-between items-center py-1 border-b border-slate-200/40 dark:border-slate-800/40 last:border-0">
                  <span className="text-slate-550 dark:text-slate-400 font-medium">Line Number</span>
                  <span className="font-bold text-slate-800 dark:text-slate-200">Line {pendingData?.lineNo}</span>
                </div>
                <div className="flex justify-between items-center py-1 border-b border-slate-200/40 dark:border-slate-800/40 last:border-0">
                  <span className="text-slate-550 dark:text-slate-400 font-medium">Customer ID</span>
                  <span className="font-bold text-slate-800 dark:text-slate-200">{pendingData?.chitNameCustId}</span>
                </div>
                <div className="flex justify-between items-center py-1 border-b border-slate-200/40 dark:border-slate-800/40 last:border-0">
                  <span className="text-slate-550 dark:text-slate-400 font-medium">Chit Pool Amount</span>
                  <span className="font-bold text-emerald-600 dark:text-emerald-400">₹{Number(pendingData?.chitAmount || 0).toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between items-center py-1 border-b border-slate-200/40 dark:border-slate-800/40 last:border-0">
                  <span className="text-slate-550 dark:text-slate-400 font-medium">Total Due</span>
                  <span className="font-bold text-slate-800 dark:text-slate-200">{pendingData?.totalDue} months</span>
                </div>
                <div className="flex justify-between items-center py-1 border-b border-slate-200/40 dark:border-slate-800/40 last:border-0">
                  <span className="text-slate-550 dark:text-slate-400 font-medium">Commission Amount</span>
                  <span className="font-bold text-rose-500">₹{Number(pendingData?.commissionAmount || 0).toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between items-center py-1 border-b border-slate-200/40 dark:border-slate-800/40 last:border-0">
                  <span className="text-slate-550 dark:text-slate-400 font-medium">Chit Open Date</span>
                  <span className="font-bold text-slate-800 dark:text-slate-200">{pendingData?.chitOpenDate}</span>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setShowConfirmModal(false);
                    setPendingData(null);
                  }}
                  className="px-4 py-2.5 rounded-xl border border-slate-250 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 text-xs transition-all cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmSave}
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 text-white font-bold text-xs shadow-md shadow-orange-500/25 transition-all cursor-pointer"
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
