import React, { useState, useMemo, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm, FormProvider } from 'react-hook-form';
import { ArrowLeft, Search, AlertCircle, Calendar, Filter, Printer, ArrowUpDown, BookOpen, ChevronDown, Download, FileSpreadsheet, FileText } from 'lucide-react';
import dayjs from 'dayjs';
import { useLazyGetAccountsQuery, useGetLinesQuery } from '~services/apiSlice';
import DataTable from '~components/ui/DataTable';
import { LineSelect, SelectField } from '~components/forms';
import DatePickerField from './components/DatePickerField';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';

export default function AccountReports() {
  const navigate = useNavigate();
  const [selectedAccountId, setSelectedAccountId] = useState(null);
  const [isExportOpen, setIsExportOpen] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [isPrinting, setIsPrinting] = useState(false);
  const [renewalStatusFilter, setRenewalStatusFilter] = useState('ALL');

  // Form setup using react-hook-form
  const methods = useForm({
    defaultValues: {
      status: 'ACTIVE',
      line: '',
      fromDate: dayjs().format('DD-MM-YYYY'),
      toDate: dayjs().format('DD-MM-YYYY')
    }
  });

  const { handleSubmit, watch, getValues } = methods;

  const { status, line, fromDate, toDate } = watch();

  useEffect(() => {
    setHasSearched(false);
  }, [status, line, fromDate, toDate]);

  // Applied filter state (only changes when Search button is clicked)
  const [appliedFilters, setAppliedFilters] = useState({
    status: 'ACTIVE',
    line: '',
    fromDate: dayjs().format('YYYY-MM-DD'),
    toDate: dayjs().format('YYYY-MM-DD')
  });

  // Lazy query for accounts, triggered on search
  const [triggerGetAccounts, { data: accountsResponse, isFetching: isFetchingAccounts, error }] = useLazyGetAccountsQuery();

  // Query lines for Line No filter selection
  const { data: linesResponse, isLoading: isLoadingLines } = useGetLinesQuery();

  const accounts = useMemo(() => {
    return Array.isArray(accountsResponse) ? accountsResponse : (accountsResponse?.data || []);
  }, [accountsResponse]);

  const lines = useMemo(() => {
    return Array.isArray(linesResponse) ? linesResponse : (linesResponse?.data || []);
  }, [linesResponse]);

  // Trigger search / apply filters
  const handleSearchSubmit = (data) => {
    setHasSearched(true);
    setRenewalStatusFilter('ALL');
    const fromStr = data.fromDate ? dayjs(data.fromDate, 'DD-MM-YYYY').format('YYYY-MM-DD') : undefined;
    const toStr = data.toDate ? dayjs(data.toDate, 'DD-MM-YYYY').format('YYYY-MM-DD') : undefined;
    const lineNo = data.line && data.line !== 'all' ? data.line : undefined;

    triggerGetAccounts({
      status: data.status || undefined,
      lineNumber: lineNo,
      fromDate: fromStr,
      toDate: toStr
    });
    setAppliedFilters({
      status: data.status,
      line: data.line,
      fromDate: fromStr,
      toDate: toStr
    });
  };

  const isRenewalCheck = appliedFilters.status === 'RENEWED';

  const renewalCounts = useMemo(() => {
    if (!hasSearched || !isRenewalCheck) return { all: 0, active: 0, closed: 0 };
    let active = 0;
    let closed = 0;
    for (const item of accounts) {
      if (item.status === 'ACTIVE') active++;
      else closed++;
    }
    return { all: accounts.length, active, closed };
  }, [accounts, hasSearched, isRenewalCheck]);

  const processedData = useMemo(() => {
    if (!hasSearched) return [];
    if (!isRenewalCheck || renewalStatusFilter === 'ALL') return accounts;
    return accounts.filter((item) =>
      renewalStatusFilter === 'ACTIVE' ? item.status === 'ACTIVE' : item.status !== 'ACTIVE'
    );
  }, [accounts, hasSearched, isRenewalCheck, renewalStatusFilter]);

  // Totals of all currently filtered records
  const totals = useMemo(() => {
    let totalLoan = 0;
    let totalInterest = 0;
    let totalProcessing = 0;
    let activeCount = 0;
    let closedCount = 0;
    for (const item of processedData) {
      totalLoan += item.loanAmount || 0;
      totalInterest += item.interestAmount || 0;
      totalProcessing += item.processingAmount || 0;
      if (item.status === 'ACTIVE' || (appliedFilters.status === 'ACTIVE' && item.status === 'RENEWED')) {
        activeCount++;
      } else if (item.status === 'CLOSED' || item.status === 'RENEWED') {
        closedCount++;
      }
    }
    return { totalLoan, totalInterest, totalProcessing, activeCount, closedCount };
  }, [processedData, appliedFilters.status]);

  const showClosedDateColumn = appliedFilters.status !== 'ACTIVE';

  const columns = useMemo(() => {
    const cols = [
      {
        key: 'accountNo',
        label: 'Account No',
        sortable: true,
        className: 'font-mono font-bold text-slate-900 print:border print:border-slate-300 print:p-1.5 print:text-[11px]'
      },
      {
        key: 'customerCode',
        label: 'Customer ID',
        sortable: true,
        className: 'font-semibold text-blue-600 print:border print:border-slate-300 print:p-1.5 print:text-[11px]'
      },
      {
        key: 'customerName',
        label: 'Customer Name',
        sortable: true,
        getValue: (row) => row.customer?.name || '',
        className: 'print:border print:border-slate-300 print:p-1.5 print:text-[11px] whitespace-normal max-w-[150px] break-words',
        render: (row) => row.customer?.name
      },
      {
        key: 'lineNumber',
        label: 'Line No',
        sortable: true,
        align: 'center',
        className: 'font-medium print:border print:border-slate-300 print:p-1.5 print:text-[11px]',
        render: (row) => `Line ${row.lineNumber}`
      },
      {
        key: 'openDate',
        label: 'Open Date',
        sortable: true,
        className: 'print:border print:border-slate-300 print:p-1.5 print:text-[11px]',
        render: (row) => (
          <div className="flex items-center gap-2 text-slate-600 print:text-black font-semibold">
            {dayjs(row.openDate).format('DD/MM/YYYY')}
          </div>
        )
      }
    ];

    if (showClosedDateColumn) {
      cols.push({
        key: 'closedDate',
        label: 'Closed Date',
        sortable: true,
        className: 'print:border print:border-slate-300 print:p-1.5 print:text-[11px]',
        render: (row) => (
          <div className="flex items-center gap-2 text-slate-600 print:text-black">
            {row.closedDate ? dayjs(row.closedDate).format('DD/MM/YYYY') : '-'}
          </div>
        )
      });
    }

    cols.push(
      {
        key: 'loanAmount',
        label: 'Loan Amount',
        sortable: true,
        align: 'right',
        className: 'font-semibold text-slate-800 print:border print:border-slate-300 print:p-1.5 print:text-[11px]',
        render: (row) => `₹${row.loanAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`
      },
      {
        key: 'interestAmount',
        label: 'Interest',
        sortable: true,
        align: 'right',
        className: 'font-medium text-amber-600 print:text-black print:border print:border-slate-300 print:p-1.5 print:text-[11px]',
        render: (row) => `₹${row.interestAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`
      },
      {
        key: 'processingAmount',
        label: 'Processing',
        sortable: true,
        align: 'right',
        className: 'font-medium text-indigo-600 print:text-black print:border print:border-slate-300 print:p-1.5 print:text-[11px]',
        render: (row) => `₹${row.processingAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`
      },
      {
        key: 'noOfDue',
        label: 'Dues',
        sortable: true,
        align: 'center',
        className: 'font-medium text-slate-500 print:text-black print:border print:border-slate-300 print:p-1.5 print:text-[11px]'
      }
    );

    if (!isRenewalCheck) {
      cols.push({
        key: 'dueAmount',
        label: 'Due Amount',
        sortable: true,
        align: 'right',
        className: 'font-bold text-green-700 print:text-black print:border print:border-slate-300 print:p-1.5 print:text-[11px]',
        render: (row) => `₹${row.dueAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`
      });
    }

    cols.push({
      key: 'status',
      label: 'Status',
      sortable: true,
      getValue: (row) => (isRenewalCheck ? (row.status === 'ACTIVE' ? 'Active' : 'Closed') : row.status),
      className: 'print:border print:border-slate-300 print:p-1.5 print:text-[11px]',
      render: (row) => {
        const displayStatus = isRenewalCheck
          ? (row.status === 'ACTIVE' ? 'Active' : 'Closed')
          : row.status;
        return (
          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold print:text-black print:border-0 print:p-0 ${row.status === 'ACTIVE'
            ? 'bg-emerald-50 text-emerald-700 border border-emerald-100'
            : row.status === 'RENEWED'
              ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
              : 'bg-red-50 text-red-700 border border-red-100'
            }`}>
            {displayStatus}
          </span>
        );
      }
    });

    return cols;
  }, [showClosedDateColumn, isRenewalCheck]);

  const totalsRow = useMemo(() => {
    if (processedData.length === 0) return null;
    return (
      <tr>
        <td className="px-2.5 py-3 print:border print:border-slate-300 print:p-1.5 print:text-[11px]" colSpan={showClosedDateColumn ? 6 : 5}>
          <div className="flex items-center gap-3 text-slate-700 font-medium">
            <span>Total ({processedData.length} Records)</span>
          </div>
        </td>
        <td className="px-2.5 py-3 text-right print:border print:border-slate-300 print:p-1.5 print:text-[11px]">₹{totals.totalLoan.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
        <td className="px-2.5 py-3 text-right text-amber-700 print:text-black print:border print:border-slate-300 print:p-1.5 print:text-[11px]">₹{totals.totalInterest.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
        <td className="px-2.5 py-3 text-right text-indigo-700 print:text-black print:border print:border-slate-300 print:p-1.5 print:text-[11px]">₹{totals.totalProcessing.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
        <td className="px-2.5 py-3 print:border print:border-slate-300 print:p-1.5 print:text-[11px]" colSpan={isRenewalCheck ? 2 : 3}></td>
      </tr>
    );
  }, [processedData.length, showClosedDateColumn, isRenewalCheck, totals]);

  // Handle PDF Print
  const handlePrint = () => {
    setIsPrinting(true);
    setTimeout(() => {
      window.print();
      setIsPrinting(false);
    }, 200);
  };

  const handleExportExcel = () => {
    const headers = [
      'Account No',
      'Customer ID',
      'Customer Name',
      'Line No',
      'Open Date',
      'Closed Date',
      'Loan Amount',
      'Interest Amount',
      'Processing Amount',
      'Dues',
      'Due Amount',
      'Status'
    ];

    const rows = processedData.map(item => [
      item.accountNo,
      item.customerCode,
      item.customer?.name || '',
      `Line ${item.lineNumber}`,
      dayjs(item.openDate).format('DD/MM/YYYY'),
      item.closedDate ? dayjs(item.closedDate).format('DD/MM/YYYY') : '-',
      item.loanAmount,
      item.interestAmount,
      item.processingAmount,
      item.noOfDue,
      item.dueAmount,
      item.status
    ]);

    rows.push([
      'Total Summary',
      '',
      '',
      '',
      '',
      '',
      totals.totalLoan,
      totals.totalInterest,
      totals.totalProcessing,
      '',
      '',
      ''
    ]);

    const csvContent = [
      headers.join(','),
      ...rows.map(e => e.map(val => `"${String(val).replace(/"/g, '""')}"`).join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `Loan_Accounts_Report_${dayjs().format('YYYY-MM-DD')}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleExportWord = () => {
    const dateStr = dayjs().format('DD/MM/YYYY');
    let html = `
      <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">
      <head>
        <title>Loan Accounts Report</title>
        <style>
          body { font-family: Arial, sans-serif; font-size: 12px; }
          h2 { text-align: center; color: #1e293b; }
          table { border-collapse: collapse; width: 100%; margin-top: 20px; }
          th, td { border: 1px solid #cbd5e1; padding: 8px; text-align: left; }
          th { background-color: #f8fafc; font-weight: bold; }
          .text-right { text-align: right; }
          .text-center { text-align: center; }
          .totals { background-color: #f1f5f9; font-weight: bold; }
        </style>
      </head>
      <body>
        <h2>LOAN ACCOUNTS REPORT</h2>
        <p style="text-align: center; font-size: 10px; color: #64748b;">Generated on: ${dateStr}</p>
        
        <table>
          <thead>
            <tr>
              <th>Account No</th>
              <th>Customer ID</th>
              <th>Customer Name</th>
              <th>Line No</th>
              <th>Open Date</th>
              <th>Closed Date</th>
              <th class="text-right">Loan Amount</th>
              <th class="text-right">Interest</th>
              <th class="text-right">Processing</th>
              <th class="text-center">Dues</th>
              <th class="text-right">Due Amount</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
    `;

    processedData.forEach(item => {
      html += `
        <tr>
          <td><b>${item.accountNo}</b></td>
          <td>${item.customerCode}</td>
          <td>${item.customer?.name || ''}</td>
          <td class="text-center">Line ${item.lineNumber}</td>
          <td>${dayjs(item.openDate).format('DD/MM/YYYY')}</td>
          <td>${item.closedDate ? dayjs(item.closedDate).format('DD/MM/YYYY') : '-'}</td>
          <td class="text-right">₹${item.loanAmount.toFixed(2)}</td>
          <td class="text-right">₹${item.interestAmount.toFixed(2)}</td>
          <td class="text-right">₹${item.processingAmount.toFixed(2)}</td>
          <td class="text-center">${item.noOfDue}</td>
          <td class="text-right">₹${item.dueAmount.toFixed(2)}</td>
          <td>${item.status}</td>
        </tr>
      `;
    });

    html += `
        <tr class="totals">
          <td colspan="6">Total Summary</td>
          <td class="text-right">₹${totals.totalLoan.toFixed(2)}</td>
          <td class="text-right">₹${totals.totalInterest.toFixed(2)}</td>
          <td class="text-right">₹${totals.totalProcessing.toFixed(2)}</td>
          <td colspan="3"></td>
        </tr>
      </tbody>
      </table>
      </body>
      </html>
    `;

    const blob = new Blob(['\ufeff' + html], { type: 'application/msword' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `Loan_Accounts_Report_${dayjs().format('YYYY-MM-DD')}.doc`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const statusOptions = [
    { value: 'ACTIVE', label: 'Open (Active)' },
    { value: 'CLOSED', label: 'Close (Closed)' },
    { value: 'RENEWED', label: 'Renewal Check (Renewed)' }
  ];

  const handleBack = () => {
    navigate(-1);
  };

  if (isLoadingLines) {
    return (
      <div className="p-3 sm:p-4 md:p-6 text-center">
        <div className="bg-white rounded-xl sm:rounded-2xl shadow-sm p-8 border border-slate-200 max-w-7xl mx-auto">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading configurations...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-3 sm:p-4 md:p-6 text-center">
        <div className="bg-white rounded-xl sm:rounded-2xl shadow-sm p-8 border border-slate-200 max-w-7xl mx-auto">
          <div className="text-red-500 text-lg mb-4 flex items-center justify-center gap-2">
            <AlertCircle size={24} />
            <span>Error: {error?.data?.message || error?.message || 'Failed to load accounts'}</span>
          </div>
          <button
            onClick={() => {
              setHasSearched(false);
              const data = methods.getValues();
              const lineNo = data.line && data.line !== 'all' ? data.line : undefined;
              triggerGetAccounts({
                status: data.status || undefined,
                lineNumber: lineNo,
                fromDate: data.fromDate ? dayjs(data.fromDate, 'DD-MM-YYYY').format('YYYY-MM-DD') : undefined,
                toDate: data.toDate ? dayjs(data.toDate, 'DD-MM-YYYY').format('YYYY-MM-DD') : undefined
              });
            }}
            className="px-4 py-2 bg-slate-800 text-white rounded-lg hover:bg-slate-700 transition"
          >
            Retry Search
          </button>
        </div>
      </div>
    );
  }

  return (
    <LocalizationProvider dateAdapter={AdapterDayjs}>
      <div className="w-full max-w-[calc(100vw-24px)] sm:max-w-[calc(100vw-32px)] md:max-w-[calc(100vw-48px)] lg:max-w-7xl mx-auto p-3 sm:p-4 md:p-6 space-y-6 print:max-w-full print:p-0 print:m-0 print:shadow-none">

        {/* Print-Only Header */}
        <div className="hidden print:block text-center border-b pb-4 print:mb-6">
          <h2 className="text-xl font-bold text-slate-900">LOAN ACCOUNT REPORT</h2>
          <p className="text-xs text-slate-500">
            Generated on: {dayjs().format('DD/MM/YYYY')} {dayjs().format('hh:mm A')}
          </p>
          <div className="mt-2 text-xs flex justify-center gap-6">
            <span><strong>Status:</strong> {appliedFilters.status || 'All'}</span>
            {appliedFilters.line && <span><strong>Line No:</strong> Line {appliedFilters.line}</span>}
            {appliedFilters.fromDate && <span><strong>From Date:</strong> {dayjs(appliedFilters.fromDate).format('DD/MM/YYYY')}</span>}
            {appliedFilters.toDate && <span><strong>To Date:</strong> {dayjs(appliedFilters.toDate).format('DD/MM/YYYY')}</span>}
          </div>
        </div>

        {/* Filters Form Block */}
        <FormProvider {...methods}>
          <form onSubmit={handleSubmit(handleSearchSubmit)} className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-4 print:hidden">
            <div className="flex justify-between gap-2 text-slate-700 font-semibold text-sm border-b pb-2">
              <div className="flex items-center gap-2">
                <Filter size={16} />
                <span>Filter Criteria</span>
              </div>

              <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200/80 rounded-full pl-1.5 pr-3 py-1 shadow-sm">
                <span className="h-6 min-w-[24px] px-1.5 flex items-center justify-center text-xs font-extrabold text-white bg-blue-600 rounded-full shadow-sm">
                  {processedData?.length || 0}
                </span>
                <span className="text-xs font-semibold text-slate-600 tracking-wide">
                  Accounts Found
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-12 gap-3 items-start">
              {/* Status Dropdown */}
              <div className="flex flex-col gap-1.5 lg:col-span-3">
                <SelectField
                  name="status"
                  label="Account Status/Type"
                  options={statusOptions}
                  compact
                />
              </div>

              {/* Line Selection */}
              <div className="flex flex-col gap-1.5 lg:col-span-2">
                <LineSelect
                  name="line"
                  label="Line Number"
                  compact
                  includeAllOption
                  required="Please select a line number."
                />
              </div>

              {/* Date Range - From */}
              <div className="flex flex-col gap-1.5 lg:col-span-2">
                <DatePickerField
                  name="fromDate"
                  label="From Date"
                  compact
                />
              </div>

              {/* Date Range - To */}
              <div className="flex flex-col gap-1.5 lg:col-span-2">
                <DatePickerField
                  name="toDate"
                  label="To Date"
                  compact
                />
              </div>

              {/* Search Button */}
              <div className="lg:col-span-2">
                <div className="hidden lg:block text-xs mb-1.5 opacity-0 select-none">&nbsp;</div>
                <button
                  type="submit"
                  disabled={isFetchingAccounts}
                  className="w-full flex items-center justify-center gap-2 px-5 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 disabled:bg-blue-300 text-white rounded-lg font-bold text-sm transition shadow-md shadow-blue-500/10 h-[38px] cursor-pointer"
                >
                  <Search size={16} />
                  {isFetchingAccounts ? 'Loading...' : 'Search'}
                </button>
              </div>

              {/* Download/Export Icon Dropdown */}
              <div className="relative lg:col-span-1">
                <div className="hidden lg:block text-xs mb-1.5 opacity-0 select-none">&nbsp;</div>
                <button
                  type="button"
                  onClick={() => setIsExportOpen(!isExportOpen)}
                  className="w-full flex items-center justify-center bg-slate-800 hover:bg-slate-700 text-white rounded-lg transition shadow-sm h-[38px] cursor-pointer"
                  title="Download / Export"
                >
                  <Download size={18} />
                </button>

                {isExportOpen && (
                  <>
                    <div
                      className="fixed inset-0 z-30"
                      onClick={() => setIsExportOpen(false)}
                    />
                    <div className="absolute right-0 mt-2 w-48 bg-white border border-slate-200 rounded-lg shadow-lg py-1 z-40">
                      {/* Print / PDF */}
                      <button
                        type="button"
                        onClick={() => {
                          setIsExportOpen(false);
                          handlePrint();
                        }}
                        className="w-full flex items-center gap-2 px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50 transition text-left cursor-pointer"
                      >
                        <Printer size={16} className="text-slate-500" />
                        Print / PDF
                      </button>

                      {/* Excel */}
                      <button
                        type="button"
                        onClick={() => {
                          setIsExportOpen(false);
                          handleExportExcel();
                        }}
                        className="w-full flex items-center gap-2 px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50 transition text-left cursor-pointer"
                      >
                        <FileSpreadsheet size={16} className="text-emerald-600" />
                        Excel (CSV)
                      </button>

                      {/* Word */}
                      <button
                        type="button"
                        onClick={() => {
                          setIsExportOpen(false);
                          handleExportWord();
                        }}
                        className="w-full flex items-center gap-2 px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50 transition text-left cursor-pointer"
                      >
                        <FileText size={16} className="text-indigo-600" />
                        Word (DOC)
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
          </form>
        </FormProvider>

        {/* Renewal Check Status Group Filter */}
        {hasSearched && isRenewalCheck && accounts.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 mb-4 print:hidden">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 mr-1">Group by Status:</span>
            {[
              { key: 'ALL', label: `All (${renewalCounts.all})`, activeClass: 'bg-slate-800 text-white border-slate-800' },
              { key: 'ACTIVE', label: `Active (${renewalCounts.active})`, activeClass: 'bg-emerald-600 text-white border-emerald-600' },
              { key: 'CLOSED', label: `Closed (${renewalCounts.closed})`, activeClass: 'bg-rose-600 text-white border-rose-600' }
            ].map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() => setRenewalStatusFilter(opt.key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition cursor-pointer ${renewalStatusFilter === opt.key
                  ? opt.activeClass
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                  }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        )}

        {/* Table Section */}
        <div className="w-full min-w-0">
          {(isFetchingAccounts || hasSearched) ? (
            <DataTable
              data={processedData}
              columns={columns}
              totalsRow={totalsRow}
              loading={isFetchingAccounts}
              isPrinting={isPrinting}
              virtualized={true}
              selectedId={selectedAccountId}
              onRowClick={(row) => setSelectedAccountId(row && row.id === selectedAccountId ? null : row?.id || null)}
              emptyState={
                <div className="flex flex-col items-center justify-center py-8 text-slate-400">
                  <BookOpen className="mx-auto mb-2 text-slate-300" size={32} />
                  <p className="font-semibold text-slate-700">No matching records found.</p>
                  <p className="text-xs text-slate-400 mt-1">Modify filters and click Search.</p>
                </div>
              }
              loadingState={
                <div className="flex flex-col items-center justify-center py-12 text-slate-400">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500 mx-auto mb-3"></div>
                  <p className="text-sm text-slate-600 font-medium">Fetching accounts...</p>
                </div>
              }
            />
          ) : (
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-12 text-center">
              <Search className="mx-auto mb-2 text-slate-300 animate-pulse" size={32} />
              <p className="font-semibold text-slate-700">Ready to Search Accounts</p>
              <p className="text-xs text-slate-400 mt-1">Select filters above and click Search to load data.</p>
            </div>
          )}
        </div>

      </div>
    </LocalizationProvider>
  );
}
