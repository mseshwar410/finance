import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import {
  ArrowLeft,
  Search,
  Calendar,
  Calculator,
  TrendingUp,
  TrendingDown,
  Coins,
  FileText,
  Printer,
  ChevronDown,
  Info
} from 'lucide-react';
import dayjs from 'dayjs';
import {
  useGetLinesQuery,
  useLazyGetThittamReportQuery
} from '~services/apiSlice';
import { DatePicker } from '~components/forms';
import CurrentCollectionModal from '../collection/components/CurrentCollectionModal';
import ChitFundModal from './components/ChitFundModal';

// Helper to format currency in Indian format (e.g. 21,83,732)
const fmt = (v) => {
  if (v === undefined || v === null || isNaN(v)) return '0';
  return Number(v).toLocaleString('en-IN', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  });
};

export default function ThittamReport() {
  const navigate = useNavigate();

  // ── Search & Filter State ──
  const { data: dbLines, isLoading: isLoadingLines } = useGetLinesQuery();
  const [lineNo, setLineNo] = useState('');
  const [reportDate, setReportDate] = useState(dayjs().format('YYYY-MM-DD'));
  const [isSearched, setIsSearched] = useState(false);
  const [isCurrentColModalOpen, setIsCurrentColModalOpen] = useState(false);
  const [isOverdueColModalOpen, setIsOverdueColModalOpen] = useState(false);
  const [isChitFundModalOpen, setIsChitFundModalOpen] = useState(false);

  // ── Lazy Queries ──
  const [triggerGetThittamReport, { data: reportData, isFetching: isFetchingData }] = useLazyGetThittamReportQuery();
  const isFetchingCollections = isFetchingData;

  // Parse lines for dropdown
  const lineOptions = useMemo(() => {
    const rawLines = dbLines?.data || dbLines;
    return Array.isArray(rawLines)
      ? rawLines.map((l) => ({
        value: String(l.lineNumber),
        label: `${l.lineName} (${l.lineNumber})`
      }))
      : [];
  }, [dbLines]);

  // Default to first line on load
  useEffect(() => {
    if (lineOptions.length > 0 && !lineNo) {
      setLineNo(lineOptions[0].value);
    }
  }, [lineOptions, lineNo]);

  // ── Database Aggregations (Pre-computed on the backend) ──
  const {
    dbComputedValues = null,
    currentCollectionList = [],
    overdueCollectionList = [],
    chitFund: chitFundData = []
  } = reportData?.data || {};


  // ── Handle Search click ──
  const handleSearch = async () => {
    if (!lineNo) {
      toast.error('Please select a Line Number first.');
      return;
    }

    try {
      await triggerGetThittamReport({ lineNumber: parseInt(lineNo, 10), date: reportDate }).unwrap();

      setIsSearched(true);
      toast.success('Thittam Report generated successfully!');
    } catch (err) {
      console.error(err);
      toast.error('Failed to load report data.');
    }
  };

  // ── Read-only values computed from DB aggregations ──
  const values = useMemo(() => {
    if (!isSearched || !dbComputedValues) return null;

    return dbComputedValues;
  }, [dbComputedValues, isSearched]);

  // ── Calculations for Final Summaries ──
  const calculatedSums = useMemo(() => {
    if (!values) return { totalCredit: 0, totalDebit: 0, debitMinusCredit: 0, closingBalance: 0, totalCollection: 0 };

    // 1. Total Credit (excludes non-cash account plus adjustments to match cash tally)
    const totalCredit =
      (values.openingBalance || 0) +
      (values.currentCollection || 0) +
      (values.overdueCollection || 0) +
      (values.interestAmount || 0) +
      (values.processingFee || 0) +
      (values.lvCreditAmt || 0) +
      (values.lineInvestment || 0) +
      (values.linePlus || 0) +
      (values.employeeCreditAmt || 0);

    // 2. Total Debit (includes Cash In Hand and excludes non-cash account minus adjustments)
    const totalDebit =
      (values.employeeDebitAmt || 0) +
      (values.chitFund || 0) +
      (values.totalLoanAmount || 0) +
      (values.expenses || 0) +
      (values.lvDebitAmount || 0) +
      (values.lineReturn || 0) +
      (values.lineMinus || 0) +
      (values.cashInHand || 0);

    // 3. Debit Amt - Credit Amt (naturally 0 when Cash In Hand reconciles the day)
    const debitMinusCredit = totalDebit - totalCredit;

    // 4. Closing Balance (naturally 0 when Total Credit == Total Debit with Cash In Hand included)
    const closingBalance = totalCredit - totalDebit;

    // 5. Total Collection (Current + Overdue)
    const totalCollection = values.totalCollection || 0;

    return {
      totalCredit,
      totalDebit,
      debitMinusCredit,
      closingBalance,
      totalCollection
    };
  }, [values]);

  // ── Trigger PDF Print ──
  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="bg-gradient-to-br from-slate-50 to-slate-100 min-h-screen p-3 sm:p-4 md:p-6 print:bg-white print:p-0 print:min-h-0 print:overflow-visible capitalize font-sans">

      {/* Print-Only Header */}
      <div className="hidden print:block text-center border-b border-slate-200 pb-4 print:mb-6">
        <h1 className="text-2xl font-bold text-slate-800 tracking-tight">Thittam Report</h1>
        <div className="mt-2 text-sm text-slate-600 font-semibold flex justify-center gap-6">
          <span>Line Number: Line {lineNo}</span>
          <span>Date: {dayjs(reportDate).format('DD/MM/YYYY')}</span>
        </div>
      </div>

      <div className="max-w-7xl mx-auto space-y-4 print:max-w-full print:p-0 print:m-0 print:shadow-none text-sm">

        {/* Header Block */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200/80 pb-4 print:hidden">
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate(-1)}
              className="p-2 hover:bg-slate-200/60 rounded-xl transition-colors text-slate-700 bg-white border border-slate-200"
              title="Go Back"
            >
              <ArrowLeft size={18} />
            </button>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-slate-800 tracking-tight">Thittam Report</h1>
              <p className="text-slate-600 text-sm">Dynamic analytical summary of line credits and debits</p>
            </div>
          </div>

          {isSearched && (
            <button
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-sm font-semibold transition-all shadow-sm cursor-pointer"
            >
              <Printer size={16} />
              Print / PDF
            </button>
          )}
        </div>

        {/* Search & Filter Form (print:hidden) */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-4 print:hidden">
          <div className="flex items-center gap-2 text-slate-800 font-bold text-sm">
            <Calendar size={16} className="text-blue-700" />
            <span>Select Report Criteria</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 md:grid-cols-12 gap-3 items-end">
            {/* Line Selection */}
            <div className="flex flex-col gap-1.5 md:col-span-4">
              <label className="text-sm font-bold text-slate-600">Line Number</label>
              <div className="relative">
                <select
                  value={lineNo}
                  onChange={(e) => {
                    setLineNo(e.target.value);
                    setIsSearched(false);
                  }}
                  className="w-full px-3.5 py-2.5 pr-10 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-sm font-semibold text-slate-700 appearance-none bg-white cursor-pointer h-10 shadow-2xs"
                >
                  <option value="">Select Line</option>
                  {lineOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none" size={16} />
              </div>
            </div>

            {/* Date Picker */}
            <DatePicker
              label="Date"
              selected={reportDate ? new Date(reportDate) : null}
              onChange={(date) => {
                setReportDate(date ? dayjs(date).format('YYYY-MM-DD') : '');
                setIsSearched(false);
              }}
              className="md:col-span-4"
            />

            {/* Search Button */}
            <div className="md:col-span-4">
              <button
                onClick={handleSearch}
                disabled={isFetchingData || !lineNo}
                className="w-full flex items-center justify-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white rounded-xl font-bold text-sm transition-all shadow-md shadow-blue-500/25 h-10 cursor-pointer text-sm"
              >
                <Search size={16} />
                {isFetchingData ? 'Loading...' : 'Search'}
              </button>
            </div>
          </div>
        </div>

        {/* Main Report Body */}
        {isSearched && values ? (
          <div className="space-y-4">

            {/* Top Summaries Header Grid (print:hidden) */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 print:hidden">

              {/* Card 1: Today's Collection */}
              <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-2xs flex items-center gap-3">
                <div className="bg-emerald-50 text-emerald-800 p-2.5 rounded-xl border border-emerald-200">
                  <TrendingUp size={18} />
                </div>
                <div>
                  <span className="text-sm font-bold text-slate-600 capitalize tracking-wider block">Today's Collection</span>
                  <h3 className="text-base font-extrabold text-slate-800">₹{fmt(calculatedSums.totalCollection)}</h3>
                </div>
              </div>

              {/* Card 2: Today's Loans Issued */}
              <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-2xs flex items-center gap-3">
                <div className="bg-blue-50 text-blue-700 p-2.5 rounded-xl border border-blue-200">
                  <Calculator size={18} />
                </div>
                <div>
                  <span className="text-sm font-bold text-slate-600 capitalize tracking-wider block">Total Loans Given</span>
                  <h3 className="text-base font-extrabold text-slate-800">₹{fmt(values.totalLoanAmount)}</h3>
                </div>
              </div>

              {/* Card 3: Net Cash Flow */}
              <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-2xs flex items-center gap-3">
                <div className="bg-indigo-50 text-indigo-700 p-2.5 rounded-xl border border-indigo-200">
                  <Coins size={18} />
                </div>
                <div>
                  <span className="text-sm font-bold text-slate-600 capitalize tracking-wider block">Net Cash Flow</span>
                  <h3 className={`text-base font-extrabold ${calculatedSums.debitMinusCredit >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                    ₹{fmt(Math.abs(calculatedSums.debitMinusCredit))}
                    <span className="text-sm ml-1 font-semibold text-slate-600">
                      ({calculatedSums.debitMinusCredit >= 0 ? 'Dr' : 'Cr'})
                    </span>
                  </h3>
                </div>
              </div>

              {/* Card 4: Accounts Opened */}
              <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-2xs flex items-center gap-3">
                <div className="bg-amber-50 text-amber-800 p-2.5 rounded-xl border border-amber-250">
                  <FileText size={18} />
                </div>
                <div>
                  <span className="text-sm font-bold text-slate-600 capitalize tracking-wider block">Accounts Opened</span>
                  <h3 className="text-base font-extrabold text-slate-800">
                    {dbComputedValues?.openAccounts || 0}
                    <span className="text-sm font-semibold text-slate-500 ml-1">
                      ({dbComputedValues?.paidAccounts || 0} Paid)
                    </span>
                  </h3>
                </div>
              </div>

            </div>

            {/* Split Grid for Credit and Debit tables */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 print:grid-cols-2 print:gap-4">

              {/* ── LEFT COLUMN: Credit Sheet ── */}
              <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden flex flex-col justify-between">
                <div>
                  <div className="bg-emerald-700 text-white font-extrabold text-sm capitalize tracking-widest px-4 py-2.5 flex items-center gap-1.5">
                    <TrendingUp size={14} className="stroke-[3]" />
                    <span>Credit Sheet</span>
                  </div>

                  <div className="divide-y divide-slate-100">

                    {/* Opening Balance */}
                    <div className="grid grid-cols-12 px-4 py-2.5 items-center hover:bg-slate-50/50 transition-colors">
                      <div className="col-span-7 text-sm font-bold text-slate-700 capitalize">Opening Balance</div>
                      <div className="col-span-5 text-right font-mono font-bold text-slate-800 text-sm pr-2">
                        ₹{fmt(values.openingBalance)}
                      </div>
                    </div>

                    {/* Current Collection */}
                    <div className="grid grid-cols-12 px-4 py-2.5 items-center hover:bg-slate-50/50 transition-colors">
                      <div className="col-span-7 text-sm font-bold text-slate-700 capitalize flex items-center gap-1">
                        <span>Current Collection</span>
                        <span className="text-sm px-1.5 py-0.5 rounded bg-blue-50 text-blue-800 border border-blue-200 scale-90">Auto</span>
                      </div>
                      <div className="col-span-5 flex items-center justify-end gap-2.5 pr-2">
                        {values?.currentCollectionUPI > 0 && (
                          <div className="flex items-center gap-1 text-sm font-bold text-emerald-750">
                            <span className="px-1 py-0.2 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 text-sm capitalize tracking-wider">UPI</span>
                            <span>₹{fmt(values.currentCollectionUPI)}</span>
                          </div>
                        )}
                        <span
                          onClick={() => setIsCurrentColModalOpen(true)}
                          className="font-mono font-bold text-blue-700 text-sm cursor-pointer hover:text-blue-900"
                        >
                          ₹{fmt(values.currentCollection)}
                        </span>
                      </div>
                    </div>

                    {/* Overdue Collection */}
                    <div className="grid grid-cols-12 px-4 py-2.5 items-center hover:bg-slate-50/50 transition-colors">
                      <div className="col-span-7 text-sm font-bold text-slate-700 capitalize flex items-center gap-1">
                        <span>Overdue Collection</span>
                        <span className="text-sm px-1.5 py-0.5 rounded bg-blue-50 text-blue-800 border border-blue-200 scale-90">Auto</span>
                      </div>
                      <div className="col-span-5 flex items-center justify-end gap-2.5 pr-2">
                        {values?.overdueCollectionUPI > 0 && (
                          <div className="flex items-center gap-1 text-sm font-bold text-emerald-750">
                            <span className="px-1 py-0.2 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 text-sm capitalize tracking-wider">UPI</span>
                            <span>₹{fmt(values.overdueCollectionUPI)}</span>
                          </div>
                        )}
                        <span
                          onClick={() => setIsOverdueColModalOpen(true)}
                          className="font-mono font-bold text-blue-700 text-sm cursor-pointer hover:text-blue-900"
                        >
                          ₹{fmt(values.overdueCollection)}
                        </span>
                      </div>
                    </div>

                    {/* Current Account Plus */}
                    <div className="grid grid-cols-12 px-4 py-2.5 items-center hover:bg-slate-50/50 transition-colors">
                      <div className="col-span-7 text-sm font-bold text-slate-700 capitalize">Current Account Plus</div>
                      <div className="col-span-5 text-right font-mono font-bold text-slate-800 text-sm pr-2">
                        ₹{fmt(values.currentAccountPlus)}
                      </div>
                    </div>

                    {/* Overdue Account Plus */}
                    <div className="grid grid-cols-12 px-4 py-2.5 items-center hover:bg-slate-50/50 transition-colors">
                      <div className="col-span-7 text-sm font-bold text-slate-700 capitalize">Overdue Account Plus</div>
                      <div className="col-span-5 text-right font-mono font-bold text-slate-800 text-sm pr-2">
                        ₹{fmt(values.overdueAccountPlus)}
                      </div>
                    </div>



                    {/* Interest Amount */}
                    <div className="grid grid-cols-12 px-4 py-2.5 items-center hover:bg-slate-50/50 transition-colors">
                      <div className="col-span-7 text-sm font-bold text-slate-700 capitalize flex items-center gap-1">
                        <span>Interest Amount</span>
                        <span className="text-sm px-1.5 py-0.5 rounded bg-blue-50 text-blue-800 border border-blue-200 scale-90">Auto</span>
                      </div>
                      <div className="col-span-5 text-right font-mono font-bold text-slate-800 text-sm pr-2">
                        ₹{fmt(values.interestAmount)}
                      </div>
                    </div>

                    {/* Processing Fee */}
                    <div className="grid grid-cols-12 px-4 py-2.5 items-center hover:bg-slate-50/50 transition-colors">
                      <div className="col-span-7 text-sm font-bold text-slate-700 capitalize flex items-center gap-1">
                        <span>Processing Fee</span>
                        <span className="text-sm px-1.5 py-0.5 rounded bg-blue-50 text-blue-800 border border-blue-200 scale-90">Auto</span>
                      </div>
                      <div className="col-span-5 text-right font-mono font-bold text-slate-800 text-sm pr-2">
                        ₹{fmt(values.processingFee)}
                      </div>
                    </div>

                    {/* LV Credit Amt */}
                    <div className="grid grid-cols-12 px-4 py-2.5 items-center hover:bg-slate-50/50 transition-colors">
                      <div className="col-span-7 text-sm font-bold text-slate-700 capitalize">LV Credit Amt</div>
                      <div className="col-span-5 text-right font-mono font-bold text-slate-800 text-sm pr-2">
                        ₹{fmt(values.lvCreditAmt)}
                      </div>
                    </div>

                    {/* Line Investment */}
                    <div className="grid grid-cols-12 px-4 py-2.5 items-center hover:bg-slate-50/50 transition-colors">
                      <div className="col-span-7 text-sm font-bold text-slate-700 capitalize">Line Investment</div>
                      <div className="col-span-5 text-right font-mono font-bold text-slate-800 text-sm pr-2">
                        ₹{fmt(values.lineInvestment)}
                      </div>
                    </div>

                    {/* Line Plus */}
                    <div className="grid grid-cols-12 px-4 py-2.5 items-center hover:bg-slate-50/50 transition-colors">
                      <div className="col-span-7 text-sm font-bold text-slate-700 capitalize">Line Plus</div>
                      <div className="col-span-5 text-right font-mono font-bold text-slate-800 text-sm pr-2">
                        ₹{fmt(values.linePlus)}
                      </div>
                    </div>

                    {/* Employee Credit */}
                    <div className="grid grid-cols-12 px-4 py-2.5 items-center hover:bg-slate-50/50 transition-colors">
                      <div className="col-span-7 text-sm font-bold text-slate-700 capitalize">Employee Credit</div>
                      <div className="col-span-5 text-right font-mono font-bold text-slate-800 text-sm pr-2">
                        ₹{fmt(values.employeeCreditAmt)}
                      </div>
                    </div>

                    {/* Total Credit */}
                    <div className="grid grid-cols-12 px-4 py-3 items-center bg-emerald-50/75 border-t-2 border-emerald-300 font-extrabold text-slate-900 text-sm">
                      <div className="col-span-7">Total Credit</div>
                      <div className="col-span-5 text-right pr-2 font-mono text-emerald-800">
                        ₹{fmt(calculatedSums.totalCredit)}
                      </div>
                    </div>

                    {/* Closing Balance */}
                    <div className="grid grid-cols-12 px-4 py-3 items-center bg-blue-50/75 font-extrabold text-slate-900 text-sm">
                      <div className="col-span-7">Closing Balance</div>
                      <div className="col-span-5 text-right pr-2 font-mono text-blue-800">
                        ₹{fmt(calculatedSums.closingBalance)}
                      </div>
                    </div>

                    {/* Current Balance */}
                    <div className="grid grid-cols-12 px-4 py-2.5 items-center hover:bg-slate-50/50 transition-colors">
                      <div className="col-span-7 text-sm font-bold text-slate-700 capitalize flex items-center gap-1">
                        <span>Current Balance</span>
                        <span className="text-sm px-1.5 py-0.5 rounded bg-blue-50 text-blue-800 border border-blue-200 scale-90">Auto</span>
                      </div>
                      <div className="col-span-5 text-right font-mono font-bold text-slate-800 text-sm pr-2">
                        ₹{fmt(values.currentBalance)}
                      </div>
                    </div>

                    {/* Overdue Balance */}
                    <div className="grid grid-cols-12 px-4 py-2.5 items-center hover:bg-slate-50/50 transition-colors">
                      <div className="col-span-7 text-sm font-bold text-slate-700 capitalize flex items-center gap-1">
                        <span>Overdue Balance</span>
                        <span className="text-sm px-1.5 py-0.5 rounded bg-blue-50 text-blue-800 border border-blue-200 scale-90">Auto</span>
                      </div>
                      <div className="col-span-5 text-right font-mono font-bold text-slate-800 text-sm pr-2">
                        ₹{fmt(values.overdueBalance)}
                      </div>
                    </div>

                    {/* Paid Accounts */}
                    <div className="grid grid-cols-12 px-4 py-2.5 items-center bg-slate-100/50 text-slate-700 font-semibold text-sm">
                      <div className="col-span-7 capitalize">Paid Accounts</div>
                      <div className="col-span-5 text-right pr-2.5 font-mono font-bold text-slate-800">
                        {dbComputedValues?.paidAccounts || 0}
                      </div>
                    </div>

                    {/* Open Accounts */}
                    <div className="grid grid-cols-12 px-4 py-2.5 items-center bg-slate-100/50 text-slate-700 font-semibold text-sm">
                      <div className="col-span-7 capitalize">Open Accounts</div>
                      <div className="col-span-5 text-right pr-2.5 font-mono font-bold text-slate-800">
                        {dbComputedValues?.openAccounts || 0}
                      </div>
                    </div>



                  </div>
                </div>
              </div>

              {/* ── RIGHT COLUMN: Debit Sheet ── */}
              <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden flex flex-col justify-between">
                <div>
                  <div className="bg-rose-700 text-white font-extrabold text-sm capitalize tracking-widest px-4 py-2.5 flex items-center gap-1.5">
                    <TrendingDown size={14} className="stroke-[3]" />
                    <span>Debit Sheet</span>
                  </div>

                  <div className="divide-y divide-slate-100">

                    {/* Group Number */}
                    <div className="grid grid-cols-12 px-4 py-2.5 items-center hover:bg-slate-50/50 transition-colors">
                      <div className="col-span-7 text-sm font-bold text-slate-700 capitalize">Group Number</div>
                      <div className="col-span-5 text-right font-mono font-bold text-slate-800 text-sm pr-2">
                        {values.groupNumber}
                      </div>
                    </div>

                    {/* Employee Debit */}
                    <div className="grid grid-cols-12 px-4 py-2.5 items-center hover:bg-slate-50/50 transition-colors">
                      <div className="col-span-7 text-sm font-bold text-slate-700 capitalize">Employee Debit</div>
                      <div className="col-span-5 text-right font-mono font-bold text-slate-800 text-sm pr-2">
                        ₹{fmt(values.employeeDebitAmt)}
                      </div>
                    </div>

                    {/* Chit Fund */}
                    <div className="grid grid-cols-12 px-4 py-2.5 items-center hover:bg-slate-50/50 transition-colors">
                      <div className="col-span-7 text-sm font-bold text-slate-700 capitalize">Chit Fund</div>
                      <div className="col-span-5 text-right pr-2">
                        <span
                          onClick={() => setIsChitFundModalOpen(true)}
                          className="font-mono font-bold text-blue-700 text-sm cursor-pointer hover:text-blue-900"
                        >
                          ₹{fmt(values.chitFund)}
                        </span>
                      </div>
                    </div>

                    {/* Current Account Minus */}
                    <div className="grid grid-cols-12 px-4 py-2.5 items-center hover:bg-slate-50/50 transition-colors">
                      <div className="col-span-7 text-sm font-bold text-slate-700 capitalize">Current Account Minus</div>
                      <div className="col-span-5 text-right font-mono font-bold text-slate-800 text-sm pr-2">
                        ₹{fmt(values.currentAccountMinus)}
                      </div>
                    </div>

                    {/* Overdue Account Minus */}
                    <div className="grid grid-cols-12 px-4 py-2.5 items-center hover:bg-slate-50/50 transition-colors">
                      <div className="col-span-7 text-sm font-bold text-slate-700 capitalize">Overdue Account Minus</div>
                      <div className="col-span-5 text-right font-mono font-bold text-slate-800 text-sm pr-2">
                        ₹{fmt(values.overdueAccountMinus)}
                      </div>
                    </div>



                    {/* Total Loan Amount */}
                    <div className="grid grid-cols-12 px-4 py-2.5 items-center hover:bg-slate-50/50 transition-colors">
                      <div className="col-span-7 text-sm font-bold text-slate-700 capitalize flex items-center gap-1">
                        <span>Total Loan Amount</span>
                        <span className="text-sm px-1.5 py-0.5 rounded bg-blue-50 text-blue-800 border border-blue-200 scale-90">Auto</span>
                      </div>
                      <div className="col-span-5 text-right font-mono font-bold text-slate-800 text-sm pr-2">
                        ₹{fmt(values.totalLoanAmount)}
                      </div>
                    </div>

                    {/* Expenses */}
                    <div className="grid grid-cols-12 px-4 py-2.5 items-center hover:bg-slate-50/50 transition-colors">
                      <div className="col-span-7 text-sm font-bold text-slate-700 capitalize">Expenses</div>
                      <div className="col-span-5 text-right font-mono font-bold text-slate-800 text-sm pr-2">
                        ₹{fmt(values.expenses)}
                      </div>
                    </div>

                    {/* LV Debit Amount */}
                    <div className="grid grid-cols-12 px-4 py-2.5 items-center hover:bg-slate-50/50 transition-colors">
                      <div className="col-span-7 text-sm font-bold text-slate-700 capitalize">LV Debit Amount</div>
                      <div className="col-span-5 text-right font-mono font-bold text-slate-800 text-sm pr-2">
                        ₹{fmt(values.lvDebitAmount)}
                      </div>
                    </div>

                    {/* Line Return */}
                    <div className="grid grid-cols-12 px-4 py-2.5 items-center hover:bg-slate-50/50 transition-colors">
                      <div className="col-span-7 text-sm font-bold text-slate-700 capitalize">Line Return</div>
                      <div className="col-span-5 text-right font-mono font-bold text-slate-800 text-sm pr-2">
                        ₹{fmt(values.lineReturn)}
                      </div>
                    </div>

                    {/* Line Minus */}
                    <div className="grid grid-cols-12 px-4 py-2.5 items-center hover:bg-slate-50/50 transition-colors">
                      <div className="col-span-7 text-sm font-bold text-slate-700 capitalize">Line Minus</div>
                      <div className="col-span-5 text-right font-mono font-bold text-slate-800 text-sm pr-2">
                        ₹{fmt(values.lineMinus)}
                      </div>
                    </div>

                    {/* Cash In Hand */}
                    <div className="grid grid-cols-12 px-4 py-2.5 items-center hover:bg-slate-50/50 transition-colors">
                      <div className="col-span-7 text-sm font-bold text-slate-700 capitalize flex items-center gap-1">
                        <span>Cash In Hand</span>
                        <span className="text-sm px-1.5 py-0.5 rounded bg-blue-50 text-blue-800 border border-blue-200 scale-90">Auto</span>
                      </div>
                      <div className="col-span-5 text-right font-mono font-bold text-slate-800 text-sm pr-2">
                        ₹{fmt(values.cashInHand)}
                      </div>
                    </div>

                    {/* Total Debit */}
                    <div className="grid grid-cols-12 px-4 py-3 items-center bg-rose-50/75 border-t-2 border-rose-200 font-extrabold text-slate-900 text-sm">
                      <div className="col-span-7">Total Debit</div>
                      <div className="col-span-5 text-right pr-2 font-mono text-rose-800">
                        ₹{fmt(calculatedSums.totalDebit)}
                      </div>
                    </div>



                    {/* Total Collection */}
                    <div className="grid grid-cols-12 px-4 py-3 items-center bg-slate-100 font-extrabold text-slate-900 text-sm">
                      <div className="col-span-7">Total Collection</div>
                      <div className="col-span-5 text-right pr-2 font-mono text-emerald-800">
                        ₹{fmt(calculatedSums.totalCollection)}
                      </div>
                    </div>

                    {/* Current Accounts Count */}
                    <div className="grid grid-cols-12 px-4 py-2.5 items-center bg-slate-100/50 text-slate-700 font-semibold text-sm">
                      <div className="col-span-7 capitalize">Current Accounts</div>
                      <div className="col-span-5 text-right pr-2.5 font-mono font-bold text-slate-800">
                        {dbComputedValues?.currentAccounts || 0}
                      </div>
                    </div>

                    {/* Overdue Accounts Count */}
                    <div className="grid grid-cols-12 px-4 py-2.5 items-center bg-slate-100/50 text-slate-700 font-semibold text-sm">
                      <div className="col-span-7 capitalize">Overdue Accounts</div>
                      <div className="col-span-5 text-right pr-2.5 font-mono font-bold text-slate-800">
                        {dbComputedValues?.overdueAccounts || 0}
                      </div>
                    </div>

                    {/* Unpaid Accounts Count */}
                    <div className="grid grid-cols-12 px-4 py-2.5 items-center bg-slate-100/50 text-slate-700 font-semibold text-sm">
                      <div className="col-span-7 capitalize">Unpaid Accounts</div>
                      <div className="col-span-5 text-right pr-2.5 font-mono font-bold text-slate-800">
                        {dbComputedValues?.unpaidAccounts || 0}
                      </div>
                    </div>

                    {/* Close Accounts Count */}
                    <div className="grid grid-cols-12 px-4 py-2.5 items-center bg-slate-100/50 text-slate-700 font-semibold text-sm">
                      <div className="col-span-7 capitalize">Close Accounts</div>
                      <div className="col-span-5 text-right pr-2.5 font-mono font-bold text-slate-800">
                        {dbComputedValues?.closeAccounts || 0}
                      </div>
                    </div>

                  </div>
                </div>
              </div>

            </div>

            {/* Centered Summary for DEBIT AMT - CREDIT AMT */}
            <div className="flex justify-center my-4 print:my-2">
              <div className="bg-slate-105 border border-slate-200 rounded-xl px-5 py-3 font-extrabold text-slate-800 text-sm shadow-xs flex items-center gap-6 justify-between min-w-[280px]">
                <span className="capitalize text-sm tracking-wider text-slate-600">Debit Amt - Credit Amt</span>
                <span className={`font-mono text-base font-extrabold ${calculatedSums.debitMinusCredit >= 0 ? 'text-slate-800' : 'text-rose-800'}`}>
                  {calculatedSums.debitMinusCredit < 0 ? '-' : ''}₹{fmt(Math.abs(calculatedSums.debitMinusCredit))}
                </span>
              </div>
            </div>

            {/* Bottom Actions */}
            <div className="flex justify-between items-center border-t border-slate-200/80 pt-4 print:hidden text-sm">
              <button
                type="button"
                onClick={() => navigate(-1)}
                className="px-5 py-2 border border-slate-200 text-slate-800 font-semibold rounded-xl bg-white hover:bg-slate-50 transition-colors text-sm cursor-pointer shadow-2xs"
              >
                Back
              </button>

              <button
                type="button"
                onClick={handlePrint}
                className="flex items-center gap-1.5 px-6 py-2 bg-slate-800 hover:bg-slate-700 text-white font-bold rounded-xl transition-all shadow-md text-sm cursor-pointer"
              >
                <Printer size={15} />
                Print / PDF
              </button>
            </div>

            {/* Current Collection Modal */}
            <CurrentCollectionModal
              isOpen={isCurrentColModalOpen}
              onClose={() => setIsCurrentColModalOpen(false)}
              isFetching={isFetchingCollections}
              curColData={currentCollectionList}
              collectionDate={dayjs(reportDate)}
              fmt={fmt}
              title="Current Collection"
            />

            {/* Overdue Collection Modal */}
            <CurrentCollectionModal
              isOpen={isOverdueColModalOpen}
              onClose={() => setIsOverdueColModalOpen(false)}
              isFetching={isFetchingCollections}
              curColData={overdueCollectionList}
              collectionDate={dayjs(reportDate)}
              fmt={fmt}
              title="Overdue Collection"
            />

            {/* Chit Fund Details Modal */}
            <ChitFundModal
              isOpen={isChitFundModalOpen}
              onClose={() => setIsChitFundModalOpen(false)}
              chitFundData={chitFundData}
              fmt={fmt}
            />

          </div>
        ) : (
          /* Placeholder View before search */
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-12 text-center max-w-2xl mx-auto space-y-4 my-8">
            <div className="w-16 h-16 bg-blue-50 border border-blue-200/60 rounded-full flex items-center justify-center mx-auto text-blue-700 shadow-sm">
              <Calculator size={28} className="stroke-[2]" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-800 tracking-tight">Ready to Generate Report</h2>
              <p className="text-slate-650 text-sm mt-1 max-w-sm mx-auto">
                Select a line number and date in the panel above and click Search to pull live figures.
              </p>
            </div>
            <div className="flex justify-center gap-1.5 text-left text-sm bg-slate-105 border border-slate-200/60 rounded-xl p-3 max-w-md mx-auto text-slate-700">
              <Info size={16} className="text-blue-700 flex-shrink-0 mt-0.5" />
              <div>
                <span className="font-semibold block text-slate-800">Database Aggregation:</span>
                Today's collections, disbursed loans, interest, paid accounts, active lines, and closing balances are automatically calculated.
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
// Force HMR refresh

