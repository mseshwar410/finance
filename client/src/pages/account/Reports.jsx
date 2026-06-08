import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, 
  Search, 
  AlertCircle,
  Calendar,
  Filter,
  Printer,
  ArrowUpDown,
  BookOpen,
  ChevronDown,
  Download,
  FileSpreadsheet,
  FileText
} from 'lucide-react';
import { useGetAccountsQuery, useGetLinesQuery } from '~services/apiSlice';

export default function AccountReports() {
  const navigate = useNavigate();
  
  // Filter input states
  const [filterStatus, setFilterStatus] = useState('ACTIVE'); // default: Open (ACTIVE)
  const [filterLine, setFilterLine] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [isExportOpen, setIsExportOpen] = useState(false);

  // Applied filter state (only changes when Search button is clicked)
  const [appliedFilters, setAppliedFilters] = useState({
    status: 'ACTIVE',
    line: '',
    fromDate: '',
    toDate: ''
  });

  const [sortConfig, setSortConfig] = useState({ key: 'accountNo', direction: 'asc' });

  // Query ALL accounts (we filter client-side based on appliedFilters)
  const { data: accountsResponse, isLoading, error } = useGetAccountsQuery();
  // Query lines for Line No filter selection
  const { data: linesResponse } = useGetLinesQuery();

  const accounts = useMemo(() => {
    return Array.isArray(accountsResponse) ? accountsResponse : (accountsResponse?.data || []);
  }, [accountsResponse]);

  const lines = useMemo(() => {
    return Array.isArray(linesResponse) ? linesResponse : (linesResponse?.data || []);
  }, [linesResponse]);

  // Handle Sort
  const handleSort = (key) => {
    setSortConfig(prev => ({
      key,
      direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc'
    }));
  };

  // Trigger search / apply filters
  const handleApplyFilters = () => {
    setAppliedFilters({
      status: filterStatus,
      line: filterLine,
      fromDate,
      toDate
    });
  };

  // Filter and Sort data based on appliedFilters
  const processedData = useMemo(() => {
    let filtered = accounts.filter(item => {
      // 1. Status Filter
      if (appliedFilters.status && item.status !== appliedFilters.status) {
        return false;
      }
      // 2. Line Number Filter
      if (appliedFilters.line && String(item.lineNumber) !== String(appliedFilters.line)) {
        return false;
      }
      // 3. Date Filters
      if (appliedFilters.fromDate || appliedFilters.toDate) {
        const itemDate = new Date(item.openDate);
        const itemTime = new Date(itemDate.getFullYear(), itemDate.getMonth(), itemDate.getDate()).getTime();
        
        if (appliedFilters.fromDate) {
          const fromTime = new Date(appliedFilters.fromDate).getTime();
          if (itemTime < fromTime) return false;
        }
        if (appliedFilters.toDate) {
          const toTime = new Date(appliedFilters.toDate).getTime();
          if (itemTime > toTime) return false;
        }
      }
      return true;
    });

    // Sort data
    filtered.sort((a, b) => {
      let aValue = sortConfig.key === 'customerName' ? a.customer?.name : a[sortConfig.key];
      let bValue = sortConfig.key === 'customerName' ? b.customer?.name : b[sortConfig.key];

      if (sortConfig.key === 'openDate') {
        aValue = aValue ? new Date(aValue).getTime() : 0;
        bValue = bValue ? new Date(bValue).getTime() : 0;
      }

      if (aValue === undefined || aValue === null) return 1;
      if (bValue === undefined || bValue === null) return -1;

      if (sortConfig.direction === 'asc') {
        return aValue > bValue ? 1 : -1;
      }
      return aValue < bValue ? 1 : -1;
    });

    return filtered;
  }, [accounts, appliedFilters, sortConfig]);

  // Totals of all currently filtered records
  const totals = useMemo(() => {
    let totalLoan = 0;
    let totalInterest = 0;
    let totalProcessing = 0;
    for (const item of processedData) {
      totalLoan += item.loanAmount || 0;
      totalInterest += item.interestAmount || 0;
      totalProcessing += item.processingAmount || 0;
    }
    return { totalLoan, totalInterest, totalProcessing };
  }, [processedData]);

  const handlePrint = () => {
    window.print();
  };

  const handleExportExcel = () => {
    // Define CSV Headers
    const headers = [
      'Account No',
      'Customer ID',
      'Customer Name',
      'Line No',
      'Open Date',
      'Loan Amount',
      'Interest Amount',
      'Processing Amount',
      'Dues',
      'Due Amount',
      'Status'
    ];

    // Map rows
    const rows = processedData.map(item => [
      item.accountNo,
      item.customerCode,
      item.customer?.name || '',
      `Line ${item.lineNumber}`,
      new Date(item.openDate).toLocaleDateString('en-GB'),
      item.loanAmount,
      item.interestAmount,
      item.processingAmount,
      item.noOfDue,
      item.dueAmount,
      item.status
    ]);

    // Add Totals row
    rows.push([
      'Total Summary',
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
    link.setAttribute('download', `Loan_Accounts_Report_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleExportWord = () => {
    const dateStr = new Date().toLocaleDateString('en-GB');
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
          <td>${new Date(item.openDate).toLocaleDateString('en-GB')}</td>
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
          <td colspan="5">Total Summary</td>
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
    link.setAttribute('download', `Loan_Accounts_Report_${new Date().toISOString().slice(0, 10)}.doc`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleBack = () => {
    navigate(-1);
  };

  if (isLoading) {
    return (
      <div className="p-3 sm:p-4 md:p-6 text-center">
        <div className="bg-white rounded-xl sm:rounded-2xl shadow-sm p-8 border border-slate-200 max-w-7xl mx-auto">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading account reports...</p>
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
            onClick={handleBack}
            className="px-4 py-2 bg-slate-800 text-white rounded-lg hover:bg-slate-700 transition"
          >
            Go Back
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="p-3 sm:p-4 md:p-6 max-w-7xl mx-auto space-y-6 print-container">
      
      {/* Styles for clean PDF printing */}
      <style dangerouslySetInnerHTML={{__html: `
        @media print {
          /* Hide all UI layout elements */
          aside, nav, header, .no-print, button, input, select, .topbar-class {
            display: none !important;
          }
          
          /* Full page utilization */
          body, html, #root, main, .print-container, div {
            overflow: visible !important;
            height: auto !important;
            margin: 0 !important;
            padding: 0 !important;
            background: white !important;
            box-shadow: none !important;
            border: none !important;
          }
          
          main {
            margin-left: 0 !important;
            padding: 0 !important;
          }

          .print-header {
            display: block !important;
            margin-bottom: 20px;
          }

          table {
            border-collapse: collapse !important;
            width: 100% !important;
          }

          th, td {
            border: 1px solid #cbd5e1 !important;
            padding: 6px 8px !important;
            font-size: 11px !important;
          }

          tfoot {
            background-color: #f1f5f9 !important;
            font-weight: bold !important;
          }
        }
      `}} />

      {/* Print-Only Header */}
      <div className="hidden print-header text-center border-b pb-4">
        <h2 className="text-xl font-bold text-slate-900">LOAN ACCOUNT REPORT</h2>
        <p className="text-xs text-slate-500">
          Generated on: {new Date().toLocaleDateString('en-GB')} {new Date().toLocaleTimeString()}
        </p>
        <div className="mt-2 text-xs flex justify-center gap-6">
          <span><strong>Status:</strong> {appliedFilters.status || 'All'}</span>
          {appliedFilters.line && <span><strong>Line No:</strong> Line {appliedFilters.line}</span>}
          {appliedFilters.fromDate && <span><strong>From Date:</strong> {appliedFilters.fromDate}</span>}
          {appliedFilters.toDate && <span><strong>To Date:</strong> {appliedFilters.toDate}</span>}
        </div>
      </div>

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4 no-print">
        <div className="flex items-center gap-3">
          <button 
            onClick={handleBack}
            className="p-2 hover:bg-slate-100 rounded-lg transition text-slate-600"
            title="Go Back"
          >
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-800">Account Reports</h1>
            <p className="text-slate-500 text-sm">Filter and generate PDF reports for loan accounts</p>
          </div>
        </div>
        
     
      </div>

      {/* Filters Form Block (no-print) */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-4 no-print">
        <div className="flex justify-between  gap-2 text-slate-700 font-semibold text-sm border-b pb-2">
        <div className="flex items-center gap-2">  <Filter size={16} />
          <span>Filter Criteria</span>
  </div>

             <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200/80 rounded-full pl-1.5 pr-3 py-1 shadow-sm transition-all duration-200">
               <span className="h-6 min-w-[24px] px-1.5 flex items-center justify-center text-xs font-extrabold text-white bg-blue-600 rounded-full shadow-sm">
                 {processedData?.length || 0}
               </span>
               <span className="text-xs font-semibold text-slate-600 tracking-wide">
                 Accounts Found
               </span>
             </div>
        </div>


        
        
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-12 gap-3 items-end">
          
          {/* Status Dropdown */}
          <div className="flex flex-col gap-1.5 lg:col-span-3">
            <label className="text-xs font-semibold text-slate-600">Account Status/Type</label>
            <div className="relative">
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="w-full px-3 py-2 pr-10 border border-slate-200 rounded-lg focus:outline-none focus:border-blue-500 text-sm text-slate-800 appearance-none bg-white cursor-pointer h-10"
              >
                <option value="">All Statuses</option>
                <option value="ACTIVE">Open (Active)</option>
                <option value="CLOSED">Close (Closed)</option>
                <option value="RENEWED">Renewal Check (Renewed)</option>
              </select>
              <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={16} />
            </div>
          </div>

          {/* Line Selection */}
          <div className="flex flex-col gap-1.5 lg:col-span-2">
            <label className="text-xs font-semibold text-slate-600">Line Number</label>
            <div className="relative">
              <select
                value={filterLine}
                onChange={(e) => setFilterLine(e.target.value)}
                className="w-full px-3 py-2 pr-10 border border-slate-200 rounded-lg focus:outline-none focus:border-blue-500 text-sm text-slate-800 appearance-none bg-white cursor-pointer h-10"
              >
                <option value="">All Lines</option>
                {lines.map((line) => (
                  <option key={line.id} value={line.lineNumber}>
                    Line {line.lineNumber} {line.lineName ? `(${line.lineName})` : ''}
                  </option>
                ))}
              </select>
              <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={16} />
            </div>
          </div>

          {/* Date Range - From */}
          <div className="flex flex-col gap-1.5 lg:col-span-2">
            <label className="text-xs font-semibold text-slate-600">From Date</label>
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-blue-500 text-sm text-slate-800 h-10"
            />
          </div>

          {/* Date Range - To */}
          <div className="flex flex-col gap-1.5 lg:col-span-2">
            <label className="text-xs font-semibold text-slate-600">To Date</label>
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-blue-500 text-sm text-slate-800 h-10"
            />
          </div>

          {/* Search Button */}
          <div className="lg:col-span-2">
            <button
              onClick={handleApplyFilters}
              className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold text-sm transition shadow-sm h-10"
            >
              <Search size={16} />
              Search
            </button>
          </div>

          {/* Download/Export Icon Dropdown */}
          <div className="relative lg:col-span-1">
            <button
              onClick={() => setIsExportOpen(!isExportOpen)}
              className="w-full flex items-center justify-center bg-slate-800 hover:bg-slate-700 text-white rounded-lg transition shadow-sm h-10"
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
                    onClick={() => {
                      setIsExportOpen(false);
                      handlePrint();
                    }}
                    className="w-full flex items-center gap-2 px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50 transition text-left"
                  >
                    <Printer size={16} className="text-slate-500" />
                    Print / PDF
                  </button>

                  {/* Excel */}
                  <button
                    onClick={() => {
                      setIsExportOpen(false);
                      handleExportExcel();
                    }}
                    className="w-full flex items-center gap-2 px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50 transition text-left"
                  >
                    <FileSpreadsheet size={16} className="text-emerald-600" />
                    Excel (CSV)
                  </button>

                  {/* Word */}
                  <button
                    onClick={() => {
                      setIsExportOpen(false);
                      handleExportWord();
                    }}
                    className="w-full flex items-center gap-2 px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50 transition text-left"
                  >
                    <FileText size={16} className="text-indigo-600" />
                    Word (DOC)
                  </button>

                </div>
              </>
            )}
          </div>

        </div>
      </div>

      {/* Table Section */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse whitespace-nowrap md:whitespace-normal">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600 uppercase tracking-wider">
                <th className="p-4 cursor-pointer hover:bg-slate-100 no-print" onClick={() => handleSort('accountNo')}>
                  <div className="flex items-center gap-1">
                    Account No <ArrowUpDown size={12} />
                  </div>
                </th>
                <th className="p-4 hidden print:table-cell font-bold">Account No</th>
                
                <th className="p-4 cursor-pointer hover:bg-slate-100 no-print" onClick={() => handleSort('customerCode')}>
                  <div className="flex items-center gap-1">
                    Customer ID <ArrowUpDown size={12} />
                  </div>
                </th>
                <th className="p-4 hidden print:table-cell font-bold">Customer ID</th>

                <th className="p-4 cursor-pointer hover:bg-slate-100 no-print" onClick={() => handleSort('customerName')}>
                  <div className="flex items-center gap-1">
                    Customer Name <ArrowUpDown size={12} />
                  </div>
                </th>
                <th className="p-4 hidden print:table-cell font-bold">Customer Name</th>

                <th className="p-4 cursor-pointer hover:bg-slate-100 no-print" onClick={() => handleSort('lineNumber')}>
                  <div className="flex items-center gap-1">
                    Line No <ArrowUpDown size={12} />
                  </div>
                </th>
                <th className="p-4 hidden print:table-cell font-bold">Line No</th>

                <th className="p-4 cursor-pointer hover:bg-slate-100 no-print" onClick={() => handleSort('openDate')}>
                  <div className="flex items-center gap-1">
                    Open Date <ArrowUpDown size={12} />
                  </div>
                </th>
                <th className="p-4 hidden print:table-cell font-bold">Open Date</th>

                <th className="p-4 cursor-pointer hover:bg-slate-100 text-right no-print" onClick={() => handleSort('loanAmount')}>
                  <div className="flex items-center gap-1 justify-end">
                    Loan Amount <ArrowUpDown size={12} />
                  </div>
                </th>
                <th className="p-4 hidden print:table-cell text-right font-bold">Loan Amount</th>

                <th className="p-4 cursor-pointer hover:bg-slate-100 text-right no-print" onClick={() => handleSort('interestAmount')}>
                  <div className="flex items-center gap-1 justify-end">
                    Interest <ArrowUpDown size={12} />
                  </div>
                </th>
                <th className="p-4 hidden print:table-cell text-right font-bold">Interest</th>

                <th className="p-4 cursor-pointer hover:bg-slate-100 text-right no-print" onClick={() => handleSort('processingAmount')}>
                  <div className="flex items-center gap-1 justify-end">
                    Processing <ArrowUpDown size={12} />
                  </div>
                </th>
                <th className="p-4 hidden print:table-cell text-right font-bold">Processing</th>

                <th className="p-4 cursor-pointer hover:bg-slate-100 text-center no-print" onClick={() => handleSort('noOfDue')}>
                  <div className="flex items-center gap-1 justify-center">
                    Dues <ArrowUpDown size={12} />
                  </div>
                </th>
                <th className="p-4 hidden print:table-cell text-center font-bold">Dues</th>

                <th className="p-4 cursor-pointer hover:bg-slate-100 text-right no-print" onClick={() => handleSort('dueAmount')}>
                  <div className="flex items-center gap-1 justify-end">
                    Due Amount <ArrowUpDown size={12} />
                  </div>
                </th>
                <th className="p-4 hidden print:table-cell text-right font-bold">Due Amount</th>

                <th className="p-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm text-slate-700">
              {processedData.length > 0 ? (
                processedData.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/50 transition">
                    <td className="p-4 font-mono font-bold text-slate-900">{item.accountNo}</td>
                    <td className="p-4 font-semibold text-blue-600">{item.customerCode}</td>
                    <td className="p-4">{item.customer?.name}</td>
                    <td className="p-4 text-center font-medium">Line {item.lineNumber}</td>
                    <td className="p-4">
                      <div className="flex items-center gap-2 text-slate-600">
                        {new Date(item.openDate).toLocaleDateString('en-GB')}
                      </div>
                    </td>
                    <td className="p-4 text-right font-semibold text-slate-800">
                      ₹{item.loanAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </td>
                    <td className="p-4 text-right font-medium text-amber-600">
                      ₹{item.interestAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </td>
                    <td className="p-4 text-right font-medium text-indigo-600">
                      ₹{item.processingAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </td>
                    <td className="p-4 text-center font-medium text-slate-500">{item.noOfDue}</td>
                    <td className="p-4 text-right font-bold text-green-700">
                      ₹{item.dueAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </td>
                    <td className="p-4">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${item.status === 'ACTIVE' ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' : 'bg-red-50 text-red-700 border border-red-100'}`}>
                        {item.status}
                      </span>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={11} className="p-8 text-center text-slate-400">
                    <BookOpen className="mx-auto mb-2 text-slate-300" size={32} />
                    No matching records found. Modify filters and click Search.
                  </td>
                </tr>
              )}
            </tbody>
            {processedData.length > 0 && (
              <tfoot className="bg-slate-100 font-bold text-slate-800 border-t border-slate-200">
                <tr>
                  <td className="p-4" colSpan={5}>Total Summary</td>
                  <td className="p-4 text-right">₹{totals.totalLoan.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                  <td className="p-4 text-right text-amber-700">₹{totals.totalInterest.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                  <td className="p-4 text-right text-indigo-700">₹{totals.totalProcessing.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                  <td className="p-4" colSpan={3}></td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>

    </div>
  );
}
