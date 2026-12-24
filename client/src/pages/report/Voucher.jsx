import React, { useState, useMemo } from 'react';
import {
  Calendar,
  Search,
  RefreshCw,
  TrendingUp,
  TrendingDown,
  DollarSign,
  AlertCircle,
  FileText
} from 'lucide-react';
import dayjs from 'dayjs';
import {
  useGetLinesQuery,
  useGetVouchersQuery
} from '~services/apiSlice';

export default function VoucherReports() {
  // --- Filter State ---
  const [filterDateFrom, setFilterDateFrom] = useState(dayjs().format('YYYY-MM-DD'));
  const [filterDateTo, setFilterDateTo] = useState(dayjs().format('YYYY-MM-DD'));
  const [filterLineNumber, setFilterLineNumber] = useState('');
  const [filterVoucherType, setFilterVoucherType] = useState('');
  const [filterCategory, setFilterCategory] = useState('');

  // --- API Queries ---
  const { data: linesData } = useGetLinesQuery();
  
  const voucherParams = useMemo(() => {
    return {
      dateFrom: filterDateFrom || undefined,
      dateTo: filterDateTo || undefined,
      lineNumber: filterLineNumber || undefined,
      voucherType: filterVoucherType || undefined,
      category: filterCategory || undefined
    };
  }, [filterDateFrom, filterDateTo, filterLineNumber, filterVoucherType, filterCategory]);

  const { data: vouchersData, isLoading: isLoadingVouchers, refetch: refetchVouchers } = useGetVouchersQuery(voucherParams);

  // --- Parse Options ---
  const lineOptions = useMemo(() => {
    const raw = linesData?.data || linesData;
    return Array.isArray(raw) ? raw : [];
  }, [linesData]);

  const vouchersList = useMemo(() => {
    const raw = vouchersData?.data || vouchersData;
    return Array.isArray(raw) ? raw : [];
  }, [vouchersData]);

  // --- Aggregates ---
  const { totalReceipts, totalPayments, netFlow } = useMemo(() => {
    let receipts = 0;
    let payments = 0;
    vouchersList.forEach(v => {
      const amt = Number(v.amount) || 0;
      if (v.voucherType === 'RECEIPT') {
        receipts += amt;
      } else {
        payments += amt;
      }
    });
    return {
      totalReceipts: receipts,
      totalPayments: payments,
      netFlow: receipts - payments
    };
  }, [vouchersList]);

  // --- Formatter Helpers ---
  const formatAmount = (val) => {
    return Number(val).toLocaleString('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 2
    });
  };

  const formatCategoryLabel = (cat) => {
    if (!cat) return '';
    return cat.replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, c => c.toUpperCase());
  };

  const clearFilters = () => {
    setFilterDateFrom(dayjs().format('YYYY-MM-DD'));
    setFilterDateTo(dayjs().format('YYYY-MM-DD'));
    setFilterLineNumber('');
    setFilterVoucherType('');
    setFilterCategory('');
  };

  // Categories list based on selected voucher type
  const receiptCategories = [
    { value: 'LINE_INVESTMENT_VOUCHER', label: 'Line Investment' },
    { value: 'LINE_VOUCHER', label: 'Line Voucher' },
    { value: 'EMPLOYEE_VOUCHER', label: 'Employee Voucher' },
    { value: 'LINE_PLUS_VOUCHER', label: 'Line Plus' }
  ];

  const paymentCategories = [
    { value: 'LINE_VOUCHER', label: 'Line Voucher' },
    { value: 'EMPLOYEE_VOUCHER', label: 'Employee Voucher' },
    { value: 'EXPENSE_VOUCHER', label: 'Expense Voucher' },
    { value: 'LINE_MINUS_VOUCHER', label: 'Line Minus' },
    { value: 'LINE_RETURN_VOUCHER', label: 'Line Return' }
  ];

  const availableCategories = useMemo(() => {
    if (filterVoucherType === 'RECEIPT') return receiptCategories;
    if (filterVoucherType === 'PAYMENT') return paymentCategories;
    return [...receiptCategories, ...paymentCategories].filter(
      (v, i, a) => a.findIndex(t => t.value === v.value) === i
    );
  }, [filterVoucherType]);

  return (
    <div className="bg-gradient-to-br from-slate-50 to-slate-100 p-3 sm:p-4 md:p-6 min-h-screen">
      <div className="max-w-7xl mx-auto flex flex-col gap-4 sm:gap-6">
        
        {/* Header Bar */}
        <div className="bg-white rounded-2xl shadow-sm p-4 border border-slate-200">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="bg-gradient-to-tr from-blue-500 to-indigo-600 p-2.5 rounded-xl text-white shadow-md shadow-blue-500/20">
                <FileText size={22} />
              </div>
              <div>
                <h1 className="text-lg sm:text-xl font-black text-slate-800 leading-tight">Voucher Reports</h1>
                <p className="text-slate-500 text-xs sm:text-sm">Filter, search, and analyze transactions across your organization</p>
              </div>
            </div>
            <button
              onClick={() => refetchVouchers()}
              className="flex items-center justify-center gap-1.5 px-4 py-2 border border-slate-200 rounded-xl text-slate-700 hover:bg-slate-50 transition-all font-semibold text-xs sm:text-sm shadow-sm cursor-pointer self-start sm:self-auto"
            >
              <RefreshCw size={14} />
              Reload Report
            </button>
          </div>
        </div>

        {/* Aggregates Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {/* Receipts */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Total Receipts</span>
              <h3 className="text-lg sm:text-xl font-black text-emerald-600 font-mono">
                {formatAmount(totalReceipts)}
              </h3>
            </div>
            <div className="p-3 bg-emerald-50 rounded-xl text-emerald-600">
              <TrendingUp size={22} />
            </div>
          </div>

          {/* Payments */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Total Payments</span>
              <h3 className="text-lg sm:text-xl font-black text-rose-600 font-mono">
                {formatAmount(totalPayments)}
              </h3>
            </div>
            <div className="p-3 bg-rose-50 rounded-xl text-rose-600">
              <TrendingDown size={22} />
            </div>
          </div>

          {/* Net Flow */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Net Cash Flow</span>
              <h3 className={`text-lg sm:text-xl font-black font-mono ${netFlow >= 0 ? 'text-blue-600' : 'text-amber-600'}`}>
                {formatAmount(netFlow)}
              </h3>
            </div>
            <div className="p-3 bg-blue-50 rounded-xl text-blue-600">
              <DollarSign size={22} />
            </div>
          </div>
        </div>

        {/* Filter Section */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
            <span className="text-slate-800 font-bold text-sm flex items-center gap-2">
              <Search size={14} className="text-blue-500" />
              Filter parameters
            </span>
            <button
              onClick={clearFilters}
              className="text-xs text-blue-600 hover:text-blue-800 font-semibold cursor-pointer"
            >
              Clear Filters
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
            <div>
              <label className="text-[10px] font-bold text-slate-500 uppercase">Date From</label>
              <div className="relative w-full mt-1 h-[34px] px-2.5 border border-slate-200 rounded-lg bg-white flex items-center justify-between">
                <span className="text-xs text-slate-700 font-medium tabular-nums truncate">
                  {filterDateFrom ? dayjs(filterDateFrom, 'YYYY-MM-DD').format('DD-MM-YYYY') : 'DD-MM-YYYY'}
                </span>
                <input
                  type="date"
                  value={filterDateFrom}
                  onChange={(e) => {
                    if (e.target.value) setFilterDateFrom(e.target.value);
                  }}
                  max={dayjs().format('YYYY-MM-DD')}
                  aria-label="Date From"
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                />
              </div>
            </div>
            <div>
              <label className="text-[10px] font-bold text-slate-500 uppercase">Date To</label>
              <div className="relative w-full mt-1 h-[34px] px-2.5 border border-slate-200 rounded-lg bg-white flex items-center justify-between">
                <span className="text-xs text-slate-700 font-medium tabular-nums truncate">
                  {filterDateTo ? dayjs(filterDateTo, 'YYYY-MM-DD').format('DD-MM-YYYY') : 'DD-MM-YYYY'}
                </span>
                <input
                  type="date"
                  value={filterDateTo}
                  onChange={(e) => {
                    if (e.target.value) setFilterDateTo(e.target.value);
                  }}
                  max={dayjs().format('YYYY-MM-DD')}
                  aria-label="Date To"
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                />
              </div>
            </div>
            <div>
              <label className="text-[10px] font-bold text-slate-500 uppercase">Line</label>
              <select
                value={filterLineNumber}
                onChange={(e) => setFilterLineNumber(e.target.value)}
                className="w-full mt-1 px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs text-slate-700 bg-white focus:outline-none"
              >
                <option value="">All Lines</option>
                {lineOptions.map((opt) => (
                  <option key={opt.id} value={opt.lineNumber}>
                    Line {opt.lineNumber}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-[10px] font-bold text-slate-500 uppercase">Type</label>
              <select
                value={filterVoucherType}
                onChange={(e) => setFilterVoucherType(e.target.value)}
                className="w-full mt-1 px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs text-slate-700 bg-white focus:outline-none"
              >
                <option value="">All Types</option>
                <option value="PAYMENT">Payment</option>
                <option value="RECEIPT">Receipt</option>
              </select>
            </div>
            <div>
              <label className="text-[10px] font-bold text-slate-500 uppercase">Category</label>
              <select
                value={filterCategory}
                onChange={(e) => setFilterCategory(e.target.value)}
                className="w-full mt-1 px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs text-slate-700 bg-white focus:outline-none"
              >
                <option value="">All Categories</option>
                {availableCategories.map((cat) => (
                  <option key={cat.value} value={cat.value}>
                    {cat.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Ledger Table Section */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-200 bg-slate-50/70 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-800">Filtered Transactions</h3>
              <p className="text-[10px] text-slate-500 mt-0.5">Voucher transaction history for the selected filters</p>
            </div>
            <span className="text-[10px] px-2 py-0.5 bg-slate-200 text-slate-700 font-bold rounded-full">
              {vouchersList.length} entries
            </span>
          </div>

          {isLoadingVouchers ? (
            <div className="p-8 text-center text-slate-500 text-sm">Loading ledger...</div>
          ) : vouchersList.length === 0 ? (
            <div className="p-10 text-center text-slate-400 space-y-2">
              <AlertCircle size={32} className="mx-auto text-slate-300" />
              <p className="text-sm font-semibold">No voucher entries found</p>
              <p className="text-xs">Adjust your filter parameters above.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4">Type</th>
                    <th className="py-3 px-4">Category</th>
                    <th className="py-3 px-4">Details</th>
                    <th className="py-3 px-4 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs text-slate-700">
                  {vouchersList.map((v) => (
                    <tr key={v.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="py-3.5 px-4 font-semibold whitespace-nowrap text-slate-700">
                        {dayjs(v.voucherDate).format('DD/MM/YYYY')}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                          v.voucherType === 'RECEIPT'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-100'
                            : 'bg-rose-50 text-rose-700 border border-rose-100'
                        }`}>
                          {v.voucherType}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 font-semibold whitespace-nowrap">
                        {formatCategoryLabel(v.category)}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="space-y-0.5">
                          {v.lineNumber && (
                            <div className="text-[10px] font-bold text-slate-600">Line: {v.lineNumber}</div>
                          )}
                          {v.employee && (
                            <div className="text-[10px] text-amber-700 font-semibold">
                              User/Emp: {v.employee.name}
                            </div>
                          )}
                          {v.expense && (
                            <div className="text-[10px] text-purple-700 font-semibold">
                              Exp: {v.expense.expenseName}
                            </div>
                          )}
                          {v.remarks && (
                            <div className="text-[9px] text-slate-400 italic" title={v.remarks}>
                              "{v.remarks}"
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-right font-extrabold text-slate-900 font-mono">
                        {formatAmount(v.amount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
        
      </div>
    </div>
  );
}
