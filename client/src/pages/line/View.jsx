import React, { useState, useMemo, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import dayjs from 'dayjs';
import { CreditCard, Search, ArrowLeft, Printer, ReceiptText } from 'lucide-react';
import { useForm, FormProvider } from 'react-hook-form';
import LineSelect from '~components/forms/LineSelect';
import DataTable from '~components/ui/DataTable';
import HistoryModal from '~pages/collection/components/HistoryModal';
import CustomerDetailModal from '~pages/line/components/CustomerDetailModal';
import InputField from '~components/forms/InputField';
import SelectField from '~components/forms/SelectField';
import { useLanguage } from '~/contexts/LanguageContext';
import { useLazyGetLineViewReportQuery, useLazyGetAccountCollectionsHistoryQuery } from '~services/apiSlice';
import { naturalSortValue } from '~/utils';

export default function LineView() {
  const navigate = useNavigate();
  const { t } = useLanguage();

  const methods = useForm({
    defaultValues: {
      lineNo: '',
      repType: 'ALL LIST',
      fromRange: '',
      toRange: ''
    }
  });

  const { watch, setValue, handleSubmit, setError, clearErrors } = methods;

  const lineNo = watch('lineNo');
  const repType = watch('repType');
  const fromRange = watch('fromRange');
  const toRange = watch('toRange');

  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);
  const [selectedAccountDetails, setSelectedAccountDetails] = useState(null);

  const [isCustomerModalOpen, setIsCustomerModalOpen] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState(null);

  const handleOpenCustomerModal = (row) => {
    setSelectedCustomer(row);
    setIsCustomerModalOpen(true);
  };

  const [triggerReport, { data: rawReportData, isFetching: isLoadingReport, reset: resetReport }] = useLazyGetLineViewReportQuery();
  const [triggerHistory, { data: historyData, isFetching: isFetchingHistory }] = useLazyGetAccountCollectionsHistoryQuery();

  const reportData = rawReportData?.data || rawReportData || [];
  const historyList = historyData?.data || historyData || [];

  // Clear report data automatically whenever any filter fields change
  useEffect(() => {
    resetReport();
  }, [lineNo, repType, fromRange, toRange, resetReport]);

  const fmt = (num) =>
    Number(num || 0).toLocaleString('en-IN', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    });

  const totals = useMemo(() => {
    let totalLoan = 0;
    let totalInt = 0;
    let totalPaid = 0;
    let totalBal = 0;
    for (const row of reportData) {
      totalLoan += row.loanAmount || 0;
      totalInt += row.interestAmount || 0;
      totalPaid += row.amtPaid || 0;
      totalBal += row.amtBal || 0;
    }
    return { totalLoan, totalInt, totalPaid, totalBal };
  }, [reportData]);

  const handleOpenHistory = async (row) => {
    setSelectedAccountDetails({
      accountNo: row.accountNo,
      customerName: row.customerName
    });
    setIsHistoryModalOpen(true);
    try {
      await triggerHistory(row.id).unwrap();
    } catch (err) {
      toast.error('Failed to load payment history');
    }
  };

  const validationError = useMemo(() => {
    if (repType === 'DUE MISSED LIST' || repType === 'CUSTOM LIST') {
      if (!fromRange || !toRange) {
        return 'Please enter both From and To range values';
      }
      if (parseInt(fromRange, 10) > parseInt(toRange, 10)) {
        return 'From value must be <= To value';
      }
    }
    return '';
  }, [repType, fromRange, toRange]);

  useEffect(() => {
    if (validationError) {
      setError('toRange', { type: 'custom', message: '' });
      setError('fromRange', { type: 'custom', message: '' });
    } else {
      clearErrors('toRange');
      clearErrors('fromRange');
    }
  }, [validationError, setError, clearErrors]);

  const handleSearch = async (formData) => {
    const { lineNo, repType, fromRange, toRange } = formData;
    if (!lineNo) {
      setError('lineNo', { type: 'required', message: 'Line selection is required' });
      return;
    }
    if (validationError) {
      return;
    }
    try {
      await triggerReport({
        lineNumber: parseInt(lineNo, 10),
        repType,
        fromRange: fromRange ? parseInt(fromRange, 10) : undefined,
        toRange: toRange ? parseInt(toRange, 10) : undefined
      }).unwrap();
      toast.success('Report updated successfully');
    } catch (err) {
      toast.error('Failed to fetch report records');
    }
  };

  const columns = useMemo(() => [
    {
      key: 'index',
      label: 'S.No',
      align: 'center',
      render: (row, idx) => idx + 1
    },
    {
      key: 'customerCode',
      label: 'CUST ID',
      align: 'left',
      sortable: true,
      getValue: (row) => naturalSortValue(row.customerCode),
      render: (row) => (
        <span
          onClick={(e) => {
            e.stopPropagation();
            handleOpenCustomerModal(row);
          }}
          className="text-blue-600 hover:text-blue-800 hover:underline cursor-pointer font-semibold"
        >
          {row.customerCode}
        </span>
      )
    },
     {
      key: 'accountNo',
      label: 'AC No',
      align: 'center',
      sortable: true,
      getValue: (row) => naturalSortValue(row.accountNo)
    },
    {
      key: 'customerName',
      label: 'NAME',
      align: 'left',
      className: 'whitespace-normal break-words max-w-[150px]',
      headerClassName: 'max-w-[150px]',
      sortable: true
    },
    {
      key: 'openDate',
      label: 'Ac OPEN',
      align: 'center',
      render: (row) => row.openDate ? dayjs(row.openDate).format('DD-MM-YYYY') : '',
      sortable: true,
      getValue: (row) => row.openDate ? new Date(row.openDate).getTime() : 0
    },
    {
      key: 'loanAmount',
      label: 'L Amount',
      align: 'right',
      render: (row) => fmt(row.loanAmount),
      sortable: true
    },
    {
      key: 'interestAmount',
      label: 'I Amount',
      align: 'right',
      render: (row) => fmt(row.interestAmount),
      sortable: true
    },
    {
      key: 'paidDues',
      label: 'P Days',
      align: 'center',
      sortable: true
    },
    {
      key: 'days',
      label: 'Days',
      align: 'center',
      sortable: true
    },
    {
      key: 'amtPaid',
      label: 'Amt Paid',
      align: 'right',
      render: (row) => (
        <div className="flex items-center justify-end gap-1.5 font-bold text-emerald-600">
          <span>₹{fmt(row.amtPaid)}</span>
          <button
            onClick={(e) => {
              e.stopPropagation();
              handleOpenHistory(row);
            }}
            className="p-1 text-blue-600 hover:text-blue-600 hover:bg-slate-100 rounded-md transition cursor-pointer print:hidden"
            title="View Payment History"
          >
            <ReceiptText size={13} />
          </button>
        </div>
      ),
      sortable: true
    },
    {
      key: 'amtBal',
      label: 'Amt Bal',
      align: 'right',
      render: (row) => `₹${fmt(row.amtBal)}`,
      sortable: true
    },
    {
      key: 'lPay',
      label: 'L.pay',
      align: 'center',
      render: (row) => row.lPay ? dayjs(row.lPay).format('DD-MM-YYYY') : '01-01-2016',
      sortable: true,
      getValue: (row) => row.lPay ? new Date(row.lPay).getTime() : 0
    },
    {
      key: 'mDays',
      label: 'M days',
      align: 'center',
      sortable: true
    }
  ], []);

  const repTypeOptions = [
    { value: 'ALL LIST', label: 'ALL LIST' },
    { value: 'CURRENTDUE LIST', label: 'CURRENTDUE LIST' },
    { value: 'OVERDUE LIST', label: 'OVERDUE LIST' },
    { value: 'DUE END LIST(TODAY)', label: 'DUE END LIST(TODAY)' },
    { value: 'CUSTOM LIST', label: 'CUSTOM LIST' },
    { value: 'DUE MISSED LIST', label: 'DUE MISSED LIST' }
  ];

  return (
    <div className="bg-slate-50/50 p-3 sm:p-4 md:p-6 print:p-0 print:bg-white">
      <div className="w-full max-w-[calc(100vw-24px)] sm:max-w-[calc(100vw-32px)] md:max-w-[calc(100vw-48px)] lg:max-w-7xl mx-auto space-y-3 sm:space-y-4">
        {/* Header Title Section */}
        <div className="flex items-center justify-between border-b border-slate-100 bg-white rounded-xl p-3 sm:p-4 shadow-xs print:hidden">
          <div className="flex items-center gap-2.5">
            <div className="bg-gradient-to-r from-emerald-500 to-teal-500 p-2 rounded-xl text-white shrink-0">
              <CreditCard size={18} />
            </div>
            <div>
              <h1 className="text-sm sm:text-base font-bold text-slate-800">Line View Report</h1>
              <p className="text-slate-400 text-[11px] sm:text-xs hidden sm:block">Analyze loan records, active dues, and payment performance.</p>
            </div>
          </div>
          <button
            onClick={() => navigate(-1)}
            className="flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg bg-slate-500 hover:bg-slate-600 active:bg-slate-700 text-white font-bold text-xs transition cursor-pointer shadow-sm"
          >
            <ArrowLeft size={14} />
            <span className="hidden sm:inline">Back</span>
          </button>
        </div>

        {/* Filters Header Section */}
        <FormProvider {...methods}>
          <div className="bg-white p-3 sm:p-4 rounded-xl shadow-xs border border-slate-200 print:hidden space-y-3 sm:space-y-4">
            {/* Row 1: Line No + From + To + Buttons */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-6 gap-3 items-center">
              {/* Line No — spans 2 cols on md */}
              <div className="flex items-center gap-2 sm:col-span-2 md:col-span-2">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider w-16 sm:w-20 shrink-0">Line No</span>
                <LineSelect
                  name="lineNo"
                  placeholder="Select Line"
                  className="flex-1 min-w-0"
                  compact
                  required="Line selection is required"
                />
              </div>

              {/* From + To side-by-side on mobile too */}
              <div className="flex items-center gap-2 sm:col-span-1 md:col-span-1 relative">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider w-10 sm:w-12 shrink-0">From</span>
                <div className="relative flex-1 min-w-0">
                  <InputField
                    name="fromRange"
                    type="number"
                    placeholder="From"
                    disabled={repType !== 'CUSTOM LIST' && repType !== 'DUE MISSED LIST'}
                    compact
                    className="w-full"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2 sm:col-span-1 md:col-span-1 relative">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider w-6 sm:w-8 shrink-0">To</span>
                <div className="relative flex-1 min-w-0">
                  <InputField
                    name="toRange"
                    type="number"
                    placeholder="To"
                    disabled={repType !== 'CUSTOM LIST' && repType !== 'DUE MISSED LIST'}
                    compact
                    className="w-full"
                  />
                  {validationError && (
                    <span className="absolute top-full left-0 mt-0.5 text-[9px] text-red-500 font-semibold whitespace-nowrap bg-white px-1.5 py-0.5 rounded-md shadow-xs border border-red-100 z-10">
                      {validationError}
                    </span>
                  )}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="sm:col-span-2 md:col-span-2 flex gap-2">
                <button
                  onClick={handleSubmit(handleSearch)}
                  disabled={isLoadingReport}
                  className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-amber-500 hover:bg-amber-600 active:bg-amber-700 text-white font-bold text-xs transition cursor-pointer shadow-sm disabled:opacity-50"
                >
                  <Search size={14} />
                  <span>Search</span>
                </button>
                <button
                  onClick={() => window.print()}
                  className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white font-bold text-xs transition cursor-pointer shadow-sm"
                >
                  <Printer size={14} />
                  <span>Print</span>
                </button>
              </div>
            </div>

            {/* Row 2: Rep Type + Summary Cards */}
            <div className="flex flex-col sm:flex-row gap-3 pt-3 sm:pt-4 border-t border-slate-100">
              {/* Rep Type */}
              <div className="flex items-center gap-2 shrink-0">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider w-16 sm:w-20 shrink-0">Rep Type</span>
                <SelectField
                  name="repType"
                  options={repTypeOptions}
                  compact
                  className="w-40 sm:w-48"
                />
              </div>

              {/* Summary Cards — wraps naturally on small screens */}
              <div className="flex-1 grid grid-cols-2 xs:grid-cols-3 sm:grid-cols-5 gap-2">
                <div className="bg-blue-50/80 px-2.5 py-1.5 rounded-lg border border-blue-100 flex flex-col justify-center">
                  <span className="text-[9px] text-blue-500 font-bold uppercase tracking-wider">Accounts</span>
                  <span className="text-xs sm:text-sm font-extrabold text-blue-800">{reportData.length}</span>
                </div>
                <div className="bg-slate-50/80 px-2.5 py-1.5 rounded-lg border border-slate-100 flex flex-col justify-center">
                  <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">Loan Amt</span>
                  <span className="text-xs sm:text-sm font-extrabold text-blue-700">₹{fmt(totals.totalLoan)}</span>
                </div>
                <div className="bg-slate-50/80 px-2.5 py-1.5 rounded-lg border border-slate-100 flex flex-col justify-center">
                  <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">Int Amt</span>
                  <span className="text-xs sm:text-sm font-extrabold text-blue-700">₹{fmt(totals.totalInt)}</span>
                </div>
                <div className="bg-slate-50/80 px-2.5 py-1.5 rounded-lg border border-slate-100 flex flex-col justify-center">
                  <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">Paid Amt</span>
                  <span className="text-xs sm:text-sm font-extrabold text-emerald-700">₹{fmt(totals.totalPaid)}</span>
                </div>
                <div className="bg-slate-50/80 px-2.5 py-1.5 rounded-lg border border-slate-100 flex flex-col justify-center">
                  <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">Bal Amt</span>
                  <span className="text-xs sm:text-sm font-extrabold text-amber-700">₹{fmt(totals.totalBal)}</span>
                </div>
              </div>
            </div>
          </div>
        </FormProvider>

        {/* Print Header (Visible only on print) */}
        <div className="hidden print:block text-center border-b pb-4 mb-4">
          <h1 className="text-xl font-bold text-slate-800">Line View Report</h1>
          <p className="text-xs text-slate-500 mt-1">
            Line No: {lineNo} | Report Type: {repType} | Total Records: {reportData.length}
            { (repType === 'CUSTOM LIST' || repType === 'DUE MISSED LIST') && ` | Range: ${fromRange} to ${toRange}` }
          </p>
          <div className="grid grid-cols-4 gap-2 text-center text-xs font-semibold mt-4">
            <div>Loan Amt: ₹{fmt(totals.totalLoan)}</div>
            <div>Int Amt: ₹{fmt(totals.totalInt)}</div>
            <div>Paid Amt: ₹{fmt(totals.totalPaid)}</div>
            <div>Bal Amt: ₹{fmt(totals.totalBal)}</div>
          </div>
        </div>

        {/* Data Table — scrolls internally */}
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
          <DataTable
            data={reportData}
            columns={columns}
            loading={isLoadingReport}
            virtualized={false}
            maxHeight="calc(100vh - 310px)"
          />
        </div>
      </div>

      {/* History Modal */}
      <HistoryModal
        isOpen={isHistoryModalOpen}
        onClose={() => setIsHistoryModalOpen(false)}
        isFetching={isFetchingHistory}
        historyList={historyList}
        accountDetails={selectedAccountDetails}
        formatDate={(d) => (d ? dayjs(d).format('DD-MM-YYYY') : '')}
        fmt={fmt}
      />

      {/* Customer Profile Modal */}
      <CustomerDetailModal
        isOpen={isCustomerModalOpen}
        onClose={() => setIsCustomerModalOpen(false)}
        customer={selectedCustomer}
      />
    </div>
  );
}
