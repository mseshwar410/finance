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
  useLazyGetAccountsQuery,
  useLazyGetCollectionsByDateQuery,
  useLazyGetCashInHandQuery,
  useLazyGetVouchersQuery
} from '~services/apiSlice';
import CurrentCollectionModal from '../collection/components/CurrentCollectionModal';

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
  const dateInputRef = React.useRef(null);

  // ── Lazy Queries ──
  const [triggerGetAccounts, { data: accountsData, isFetching: isFetchingAccounts }] = useLazyGetAccountsQuery();
  const [triggerGetCollections, { data: collectionsData, isFetching: isFetchingCollections }] = useLazyGetCollectionsByDateQuery();
  const [triggerGetCashInHand, { data: cashInHandData, isFetching: isFetchingCashInHand }] = useLazyGetCashInHandQuery();
  const [triggerGetVouchers, { data: vouchersData, isFetching: isFetchingVouchers }] = useLazyGetVouchersQuery();

  const isFetchingData = isFetchingAccounts || isFetchingCollections || isFetchingCashInHand || isFetchingVouchers;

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

  // ── Database Aggregations ──
  const dbComputedValues = useMemo(() => {
    if (!isSearched) return null;

    const accounts = Array.isArray(accountsData) ? accountsData : (accountsData?.data || []);
    const collections = Array.isArray(collectionsData) ? collectionsData : (collectionsData?.data || []);
    const cashEntry = cashInHandData?.data || cashInHandData;
    const vouchers = Array.isArray(vouchersData) ? vouchersData : (vouchersData?.data || []);

    const selectedLineNum = parseInt(lineNo, 10);
    const selectedDateStr = reportDate;

    // Filter accounts belonging to this line
    const lineAccounts = accounts.filter(acc => acc.lineNumber === selectedLineNum);

    // Accounts opened today
    const accountsOpenedToday = lineAccounts.filter(acc => {
      const openDateStr = acc.openDate ? dayjs(acc.openDate).format('YYYY-MM-DD') : '';
      return openDateStr === selectedDateStr;
    });

    // Accounts closed today
    const accountsClosedToday = lineAccounts.filter(acc => {
      if (acc.status !== 'CLOSED') return false;
      const closedDateStr = acc.closedDate ? dayjs(acc.closedDate).format('YYYY-MM-DD') : '';
      return closedDateStr === selectedDateStr;
    });

    // Financial aggregates from today's opened accounts
    const dbTotalLoanAmount = accountsOpenedToday.reduce((sum, acc) => sum + (acc.loanAmount || 0), 0);
    const dbInterestAmount = accountsOpenedToday.reduce((sum, acc) => sum + (acc.interestAmount || 0), 0);
    const dbProcessingFee = accountsOpenedToday.reduce((sum, acc) => sum + (acc.processingAmount || 0), 0);

    // Compute Collection Categories (Current vs Overdue Collection)
    let dbCurrentCollection = 0;
    let dbOverdueCollection = 0;
    let dbCurrentCollectionUPI = 0;
    let dbOverdueCollectionUPI = 0;
    let dbPaidAccounts = 0;

    collections.forEach(col => {
      if (col.collectedAmount > 0) {
        dbPaidAccounts++;
        // Find corresponding account to check if loan maturity is exceeded
        const acc = lineAccounts.find(a => a.accountNo === col.accountNo);
        const isUpi = col.paymentMode === 'UPI';

        if (acc) {
          const maturityDate = dayjs(acc.openDate).add(acc.noOfDue, 'day');
          const isMaturityPassed = dayjs(selectedDateStr).isAfter(maturityDate, 'day');
          if (isMaturityPassed) {
            dbOverdueCollection += col.collectedAmount;
            if (isUpi) dbOverdueCollectionUPI += col.collectedAmount;
          } else {
            dbCurrentCollection += col.collectedAmount;
            if (isUpi) dbCurrentCollectionUPI += col.collectedAmount;
          }
        } else {
          dbCurrentCollection += col.collectedAmount;
          if (isUpi) dbCurrentCollectionUPI += col.collectedAmount;
        }
      }
    });

    // Compute Account States and Balances today
    let dbCurrentAccounts = 0;
    let dbOverdueAccounts = 0;
    let dbUnpaidAccounts = 0;
    let dbCurrentBalance = 0;
    let dbOverdueBalance = 0;

    const activeLineAccounts = lineAccounts.filter(acc => acc.status === 'ACTIVE');

    activeLineAccounts.forEach(acc => {
      const noOfDays = acc.noOfDays ?? 0;
      const overDueDays = acc.overDueDays ?? 100;
      const isOverdue = noOfDays > overDueDays;

      if (isOverdue) {
        dbOverdueAccounts++;
        dbOverdueBalance += acc.balanceAmount ?? 0;
      } else {
        dbCurrentAccounts++;
        dbCurrentBalance += acc.balanceAmount ?? 0;
      }

      // Check if this account has a payment collection entry today
      const paidToday = collections.some(col => col.accountNo === acc.accountNo && col.collectedAmount > 0);
      if (!paidToday) {
        dbUnpaidAccounts++;
      }
    });

    // Today's Cash In Hand total
    const dbCashInHand = cashEntry?.totalAmount || 0;

    // Voucher Aggregates
    const lvCreditAmt = vouchers
      .filter(v => v.voucherType === 'RECEIPT' && v.category === 'LINE_VOUCHER')
      .reduce((sum, v) => sum + Number(v.amount), 0);

    const lineInvestment = vouchers
      .filter(v => v.voucherType === 'RECEIPT' && v.category === 'LINE_INVESTMENT_VOUCHER')
      .reduce((sum, v) => sum + Number(v.amount), 0);

    const linePlus = vouchers
      .filter(v => v.voucherType === 'RECEIPT' && v.category === 'LINE_PLUS_VOUCHER')
      .reduce((sum, v) => sum + Number(v.amount), 0);

    const expenses = vouchers
      .filter(v => v.voucherType === 'PAYMENT' && v.category === 'EXPENSE_VOUCHER')
      .reduce((sum, v) => sum + Number(v.amount), 0);

    const employeePayment = vouchers
      .filter(v => v.voucherType === 'PAYMENT' && v.category === 'EMPLOYEE_VOUCHER')
      .reduce((sum, v) => sum + Number(v.amount), 0);
    const employeeReceipt = vouchers
      .filter(v => v.voucherType === 'RECEIPT' && v.category === 'EMPLOYEE_VOUCHER')
      .reduce((sum, v) => sum + Number(v.amount), 0);
    const employeeCredit = employeePayment - employeeReceipt;

    const lineReturn = vouchers
      .filter(v => v.voucherType === 'PAYMENT' && v.category === 'LINE_RETURN_VOUCHER')
      .reduce((sum, v) => sum + Number(v.amount), 0);

    const lineMinus = vouchers
      .filter(v => v.voucherType === 'PAYMENT' && v.category === 'LINE_MINUS_VOUCHER')
      .reduce((sum, v) => sum + Number(v.amount), 0);

    const lvDebitAmount = vouchers
      .filter(v => v.voucherType === 'PAYMENT' && v.category === 'LINE_VOUCHER')
      .reduce((sum, v) => sum + Number(v.amount), 0);

    return {
      currentCollection: dbCurrentCollection,
      overdueCollection: dbOverdueCollection,
      currentCollectionUPI: dbCurrentCollectionUPI,
      overdueCollectionUPI: dbOverdueCollectionUPI,
      interestAmount: dbInterestAmount,
      processingFee: dbProcessingFee,
      totalLoanAmount: dbTotalLoanAmount,
      paidAccounts: dbPaidAccounts,
      openAccounts: accountsOpenedToday.length,
      closeAccounts: accountsClosedToday.length,
      currentAccounts: dbCurrentAccounts,
      overdueAccounts: dbOverdueAccounts,
      unpaidAccounts: dbUnpaidAccounts,
      currentBalance: dbCurrentBalance,
      overdueBalance: dbOverdueBalance,
      cashInHand: dbCashInHand,
      lvCreditAmt,
      lineInvestment,
      linePlus,
      expenses,
      employeeCredit,
      lineReturn,
      lineMinus,
      lvDebitAmount
    };
  }, [accountsData, collectionsData, cashInHandData, vouchersData, isSearched, lineNo, reportDate]);

  const currentCollectionList = useMemo(() => {
    if (!isSearched) return [];
    const accounts = Array.isArray(accountsData) ? accountsData : (accountsData?.data || []);
    const collections = Array.isArray(collectionsData) ? collectionsData : (collectionsData?.data || []);
    const selectedLineNum = parseInt(lineNo, 10);
    const lineAccounts = accounts.filter(acc => acc.lineNumber === selectedLineNum);

    return collections.filter(col => {
      if (col.collectedAmount <= 0) return false;
      const acc = lineAccounts.find(a => a.accountNo === col.accountNo);
      if (acc) {
        const maturityDate = dayjs(acc.openDate).add(acc.noOfDue, 'day');
        const isMaturityPassed = dayjs(reportDate).isAfter(maturityDate, 'day');
        return !isMaturityPassed;
      }
      return true;
    });
  }, [accountsData, collectionsData, isSearched, lineNo, reportDate]);

  const overdueCollectionList = useMemo(() => {
    if (!isSearched) return [];
    const accounts = Array.isArray(accountsData) ? accountsData : (accountsData?.data || []);
    const collections = Array.isArray(collectionsData) ? collectionsData : (collectionsData?.data || []);
    const selectedLineNum = parseInt(lineNo, 10);
    const lineAccounts = accounts.filter(acc => acc.lineNumber === selectedLineNum);

    return collections.filter(col => {
      if (col.collectedAmount <= 0) return false;
      const acc = lineAccounts.find(a => a.accountNo === col.accountNo);
      if (acc) {
        const maturityDate = dayjs(acc.openDate).add(acc.noOfDue, 'day');
        const isMaturityPassed = dayjs(reportDate).isAfter(maturityDate, 'day');
        return isMaturityPassed;
      }
      return false;
    });
  }, [accountsData, collectionsData, isSearched, lineNo, reportDate]);


  // ── Handle Search click ──
  const handleSearch = async () => {
    if (!lineNo) {
      toast.error('Please select a Line Number first.');
      return;
    }
    
    try {
      await Promise.all([
        triggerGetAccounts({ lineNumber: parseInt(lineNo, 10) }).unwrap(),
        triggerGetCollections({ date: reportDate, lineNumber: parseInt(lineNo, 10) }).unwrap(),
        triggerGetCashInHand({ lineNumber: parseInt(lineNo, 10), date: reportDate }).unwrap(),
        triggerGetVouchers({ dateFrom: reportDate, dateTo: reportDate, lineNumber: parseInt(lineNo, 10) }).unwrap()
      ]);
      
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

    return {
      openingBalance: 0,
      currentCollection: dbComputedValues.currentCollection || 0,
      overdueCollection: dbComputedValues.overdueCollection || 0,
      currentCollectionUPI: dbComputedValues.currentCollectionUPI || 0,
      overdueCollectionUPI: dbComputedValues.overdueCollectionUPI || 0,
      currentAccountPlus: 0,
      overdueAccountPlus: 0,
      penalty: 0,
      interestAmount: dbComputedValues.interestAmount || 0,
      processingFee: dbComputedValues.processingFee || 0,
      lvCreditAmt: dbComputedValues.lvCreditAmt || 0,
      lineInvestment: dbComputedValues.lineInvestment || 0,
      linePlus: dbComputedValues.linePlus || 0,
      currentBalance: dbComputedValues.currentBalance || 0,
      overdueBalance: dbComputedValues.overdueBalance || 0,
      pendingApproval: 0,

      groupNumber: 1,
      employeeCredit: dbComputedValues.employeeCredit || 0,
      chitFund: 0,
      currentAccountMinus: 0,
      overdueAccountMinus: 0,
      discount: 0,
      totalLoanAmount: dbComputedValues.totalLoanAmount || 0,
      expenses: dbComputedValues.expenses || 0,
      lvDebitAmount: dbComputedValues.lvDebitAmount || 0,
      lineReturn: dbComputedValues.lineReturn || 0,
      lineMinus: dbComputedValues.lineMinus || 0,
      cashInHand: dbComputedValues.cashInHand || 0
    };
  }, [dbComputedValues, isSearched]);

  // ── Calculations for Final Summaries ──
  const calculatedSums = useMemo(() => {
    if (!values) return { totalCredit: 0, totalDebit: 0, debitMinusCredit: 0, closingBalance: 0, totalCollection: 0 };

    // 1. Total Credit
    const totalCredit =
      values.openingBalance +
      values.currentCollection +
      values.overdueCollection +
      values.currentAccountPlus +
      values.overdueAccountPlus +
      values.penalty +
      values.interestAmount +
      values.processingFee +
      values.lvCreditAmt +
      values.lineInvestment +
      values.linePlus;

    // 2. Total Debit
    const totalDebit =
      values.employeeCredit +
      values.chitFund +
      values.currentAccountMinus +
      values.overdueAccountMinus +
      values.discount +
      values.totalLoanAmount +
      values.expenses +
      values.lvDebitAmount +
      values.lineReturn +
      values.lineMinus;

    // 3. Debit Amt - Credit Amt + Cash In Hand
    const debitMinusCredit = totalDebit - totalCredit + values.cashInHand;


    // 4. Closing Balance
    const closingBalance = values.openingBalance + totalCredit - totalDebit;

    // 5. Total Collection (Current + Overdue)
    const totalCollection = values.currentCollection + values.overdueCollection;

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
    <div className="bg-gradient-to-br from-slate-50 to-slate-100 min-h-screen p-3 sm:p-4 md:p-6 print:bg-white print:p-0 print:min-h-0 print:overflow-visible">
      
      {/* Print-Only Header */}
      <div className="hidden print:block text-center border-b border-slate-200 pb-4 print:mb-6">
        <h1 className="text-2xl font-bold text-slate-800 tracking-tight">THITTAM REPORT</h1>
        <div className="mt-2 text-sm text-slate-500 font-semibold flex justify-center gap-6">
          <span>LINE NUMBER: Line {lineNo}</span>
          <span>DATE: {dayjs(reportDate).format('DD/MM/YYYY')}</span>
        </div>
      </div>

      <div className="max-w-7xl mx-auto space-y-4 print:max-w-full print:p-0 print:m-0 print:shadow-none">
        
        {/* Header Block */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200/80 pb-4 print:hidden">
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate(-1)}
              className="p-2 hover:bg-slate-200/60 rounded-xl transition-colors text-slate-600 bg-white border border-slate-200"
              title="Go Back"
            >
              <ArrowLeft size={18} />
            </button>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-slate-800 font-sans tracking-tight">Thittam Report</h1>
              <p className="text-slate-500 text-xs sm:text-sm">Dynamic analytical summary of line credits and debits</p>
            </div>
          </div>

          {isSearched && (
            <button
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-xs sm:text-sm font-semibold transition-all shadow-sm cursor-pointer"
            >
              <Printer size={16} />
              Print / PDF
            </button>
          )}
        </div>

        {/* Search & Filter Form (print:hidden) */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-4 print:hidden">
          <div className="flex items-center gap-2 text-slate-700 font-bold text-xs sm:text-sm">
            <Calendar size={16} className="text-blue-500" />
            <span>Select Report Criteria</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 md:grid-cols-12 gap-3 items-end">
            {/* Line Selection */}
            <div className="flex flex-col gap-1.5 md:col-span-4">
              <label className="text-xs font-bold text-slate-500">Line Number</label>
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
                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={16} />
              </div>
            </div>

            {/* Date Picker */}
            <div className="flex flex-col gap-1.5 md:col-span-4">
              <label className="text-xs font-bold text-slate-500">Date</label>
              <div 
                onClick={() => {
                  try {
                    dateInputRef.current?.showPicker();
                  } catch (e) {
                    dateInputRef.current?.focus();
                  }
                }}
                className="relative w-full border border-slate-200 rounded-xl bg-white h-10 shadow-2xs flex items-center px-3.5 py-2 focus-within:ring-2 focus-within:ring-blue-500/20 focus-within:border-blue-500 transition-all duration-200 cursor-pointer"
              >
                {/* Visual input displaying DD/MM/YYYY */}
                <input
                  type="text"
                  readOnly
                  value={reportDate ? dayjs(reportDate).format('DD/MM/YYYY') : ''}
                  placeholder="DD/MM/YYYY"
                  className="w-full border-none outline-none focus:outline-none text-sm font-semibold text-slate-700 bg-transparent cursor-pointer pointer-events-none pr-8"
                />
                {/* Calendar Icon */}
                <Calendar className="absolute right-3.5 text-slate-400 pointer-events-none" size={16} />
                {/* Actual native date input, hidden and pointer-events-disabled, but triggered programmatically */}
                <input
                  ref={dateInputRef}
                  type="date"
                  value={reportDate}
                  onChange={(e) => {
                    setReportDate(e.target.value);
                    setIsSearched(false);
                  }}
                  className="absolute inset-0 w-full h-full opacity-0 pointer-events-none"
                />
              </div>
            </div>

            {/* Search Button */}
            <div className="md:col-span-4">
              <button
                onClick={handleSearch}
                disabled={isFetchingData || !lineNo}
                className="w-full flex items-center justify-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white rounded-xl font-bold text-sm transition-all shadow-md shadow-blue-500/25 h-10 cursor-pointer"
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
                <div className="bg-emerald-50 text-emerald-600 p-2.5 rounded-xl border border-emerald-100">
                  <TrendingUp size={18} />
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Today's Collection</span>
                  <h3 className="text-base font-extrabold text-slate-800">₹{fmt(calculatedSums.totalCollection)}</h3>
                </div>
              </div>

              {/* Card 2: Today's Loans Issued */}
              <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-2xs flex items-center gap-3">
                <div className="bg-blue-50 text-blue-600 p-2.5 rounded-xl border border-blue-100">
                  <Calculator size={18} />
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Total Loans Given</span>
                  <h3 className="text-base font-extrabold text-slate-800">₹{fmt(values.totalLoanAmount)}</h3>
                </div>
              </div>

              {/* Card 3: Net Cash Flow */}
              <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-2xs flex items-center gap-3">
                <div className="bg-indigo-50 text-indigo-600 p-2.5 rounded-xl border border-indigo-100">
                  <Coins size={18} />
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Net Cash Flow</span>
                  <h3 className={`text-base font-extrabold ${calculatedSums.debitMinusCredit >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                    ₹{fmt(Math.abs(calculatedSums.debitMinusCredit))}
                    <span className="text-[10px] ml-1 font-semibold text-slate-500">
                      ({calculatedSums.debitMinusCredit >= 0 ? 'Dr' : 'Cr'})
                    </span>
                  </h3>
                </div>
              </div>

              {/* Card 4: Accounts Opened */}
              <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-2xs flex items-center gap-3">
                <div className="bg-amber-50 text-amber-600 p-2.5 rounded-xl border border-amber-100">
                  <FileText size={18} />
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Accounts Opened</span>
                  <h3 className="text-base font-extrabold text-slate-800">
                    {dbComputedValues?.openAccounts || 0}
                    <span className="text-xs font-semibold text-slate-400 ml-1">
                      ({dbComputedValues?.paidAccounts || 0} Paid)
                    </span>
                  </h3>
                </div>
              </div>

            </div>

            {/* Split Grid for Credit and Debit tables */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 print:grid-cols-2 print:gap-4">
              
              {/* ── LEFT COLUMN: CREDIT SHEET ── */}
              <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden flex flex-col justify-between">
                <div>
                  <div className="bg-emerald-600 text-white font-extrabold text-xs uppercase tracking-widest px-4 py-2.5 flex items-center gap-1.5">
                    <TrendingUp size={14} className="stroke-[3]" />
                    <span>CREDIT SHEET</span>
                  </div>

                  <div className="divide-y divide-slate-100">
                    
                    {/* Opening Balance */}
                    <div className="grid grid-cols-12 px-4 py-2 items-center hover:bg-slate-50/50 transition-colors">
                      <div className="col-span-7 text-xs font-bold text-slate-600 uppercase">Opening Balance</div>
                      <div className="col-span-5 text-right font-mono font-bold text-slate-800 text-sm pr-2">
                        ₹{fmt(values.openingBalance)}
                      </div>
                    </div>

                    {/* Current Collection */}
                    {/* Current Collection */}
                    <div className="grid grid-cols-12 px-4 py-2 items-center hover:bg-slate-50/50 transition-colors">
                      <div className="col-span-7 text-xs font-bold text-slate-600 uppercase flex items-center gap-1">
                        <span>Current Collection</span>
                        <span className="text-[9px] px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-100/50 scale-90">Auto</span>
                      </div>
                      <div className="col-span-5 flex items-center justify-end gap-2.5 pr-2">
                        {values?.currentCollectionUPI > 0 && (
                          <div className="flex items-center gap-1 text-[10px] font-bold text-emerald-600">
                            <span className="px-1 py-0.2 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 text-[8px] uppercase tracking-wider">UPI</span>
                            <span>₹{fmt(values.currentCollectionUPI)}</span>
                          </div>
                        )}
                        <span 
                          onClick={() => setIsCurrentColModalOpen(true)}
                          className="font-mono font-bold text-blue-600 text-sm cursor-pointer hover:text-blue-800"
                        >
                          ₹{fmt(values.currentCollection)}
                        </span>
                      </div>
                    </div>

                    {/* Overdue Collection */}
                    <div className="grid grid-cols-12 px-4 py-2 items-center hover:bg-slate-50/50 transition-colors">
                      <div className="col-span-7 text-xs font-bold text-slate-600 uppercase flex items-center gap-1">
                        <span>Overdue Collection</span>
                        <span className="text-[9px] px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-100/50 scale-90">Auto</span>
                      </div>
                      <div className="col-span-5 flex items-center justify-end gap-2.5 pr-2">
                        {values?.overdueCollectionUPI > 0 && (
                          <div className="flex items-center gap-1 text-[10px] font-bold text-emerald-600">
                            <span className="px-1 py-0.2 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 text-[8px] uppercase tracking-wider">UPI</span>
                            <span>₹{fmt(values.overdueCollectionUPI)}</span>
                          </div>
                        )}
                        <span 
                          onClick={() => setIsOverdueColModalOpen(true)}
                          className="font-mono font-bold text-blue-600 text-sm cursor-pointer hover:text-blue-800"
                        >
                          ₹{fmt(values.overdueCollection)}
                        </span>
                      </div>
                    </div>

                    {/* Current Account Plus */}
                    <div className="grid grid-cols-12 px-4 py-2 items-center hover:bg-slate-50/50 transition-colors">
                      <div className="col-span-7 text-xs font-bold text-slate-600 uppercase">Current Account Plus</div>
                      <div className="col-span-5 text-right font-mono font-bold text-slate-800 text-sm pr-2">
                        ₹{fmt(values.currentAccountPlus)}
                      </div>
                    </div>

                    {/* Overdue Account Plus */}
                    <div className="grid grid-cols-12 px-4 py-2 items-center hover:bg-slate-50/50 transition-colors">
                      <div className="col-span-7 text-xs font-bold text-slate-600 uppercase">Overdue Account Plus</div>
                      <div className="col-span-5 text-right font-mono font-bold text-slate-800 text-sm pr-2">
                        ₹{fmt(values.overdueAccountPlus)}
                      </div>
                    </div>

                    {/* Penalty */}
                    <div className="grid grid-cols-12 px-4 py-2 items-center hover:bg-slate-50/50 transition-colors">
                      <div className="col-span-7 text-xs font-bold text-slate-600 uppercase">Penalty</div>
                      <div className="col-span-5 text-right font-mono font-bold text-slate-800 text-sm pr-2">
                        ₹{fmt(values.penalty)}
                      </div>
                    </div>

                    {/* Interest Amount */}
                    <div className="grid grid-cols-12 px-4 py-2 items-center hover:bg-slate-50/50 transition-colors">
                      <div className="col-span-7 text-xs font-bold text-slate-600 uppercase flex items-center gap-1">
                        <span>Interest Amount</span>
                        <span className="text-[9px] px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-100/50 scale-90">Auto</span>
                      </div>
                      <div className="col-span-5 text-right font-mono font-bold text-slate-800 text-sm pr-2">
                        ₹{fmt(values.interestAmount)}
                      </div>
                    </div>

                    {/* Processing Fee */}
                    <div className="grid grid-cols-12 px-4 py-2 items-center hover:bg-slate-50/50 transition-colors">
                      <div className="col-span-7 text-xs font-bold text-slate-600 uppercase flex items-center gap-1">
                        <span>Processing Fee</span>
                        <span className="text-[9px] px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-100/50 scale-90">Auto</span>
                      </div>
                      <div className="col-span-5 text-right font-mono font-bold text-slate-800 text-sm pr-2">
                        ₹{fmt(values.processingFee)}
                      </div>
                    </div>

                    {/* LV Credit Amt */}
                    <div className="grid grid-cols-12 px-4 py-2 items-center hover:bg-slate-50/50 transition-colors">
                      <div className="col-span-7 text-xs font-bold text-slate-600 uppercase">LV Credit Amt</div>
                      <div className="col-span-5 text-right font-mono font-bold text-slate-800 text-sm pr-2">
                        ₹{fmt(values.lvCreditAmt)}
                      </div>
                    </div>

                    {/* Line Investment */}
                    <div className="grid grid-cols-12 px-4 py-2 items-center hover:bg-slate-50/50 transition-colors">
                      <div className="col-span-7 text-xs font-bold text-slate-600 uppercase">Line Investment</div>
                      <div className="col-span-5 text-right font-mono font-bold text-slate-800 text-sm pr-2">
                        ₹{fmt(values.lineInvestment)}
                      </div>
                    </div>

                    {/* Line Plus */}
                    <div className="grid grid-cols-12 px-4 py-2 items-center hover:bg-slate-50/50 transition-colors">
                      <div className="col-span-7 text-xs font-bold text-slate-600 uppercase">Line Plus</div>
                      <div className="col-span-5 text-right font-mono font-bold text-slate-800 text-sm pr-2">
                        ₹{fmt(values.linePlus)}
                      </div>
                    </div>

                    {/* TOTAL CREDIT */}
                    <div className="grid grid-cols-12 px-4 py-2.5 items-center bg-emerald-50/75 border-t-2 border-emerald-200 font-extrabold text-slate-900 text-sm">
                      <div className="col-span-7">TOTAL CREDIT</div>
                      <div className="col-span-5 text-right pr-2 font-mono text-emerald-700">
                        ₹{fmt(calculatedSums.totalCredit)}
                      </div>
                    </div>

                    {/* CLOSING BALANCE */}
                    <div className="grid grid-cols-12 px-4 py-2.5 items-center bg-blue-50/75 font-extrabold text-slate-900 text-sm">
                      <div className="col-span-7">CLOSING BALANCE</div>
                      <div className="col-span-5 text-right pr-2 font-mono text-blue-700">
                        ₹{fmt(calculatedSums.closingBalance)}
                      </div>
                    </div>

                    {/* Current Balance */}
                    <div className="grid grid-cols-12 px-4 py-2 items-center hover:bg-slate-50/50 transition-colors">
                      <div className="col-span-7 text-xs font-bold text-slate-600 uppercase flex items-center gap-1">
                        <span>Current Balance</span>
                        <span className="text-[9px] px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-100/50 scale-90">Auto</span>
                      </div>
                      <div className="col-span-5 text-right font-mono font-bold text-slate-800 text-sm pr-2">
                        ₹{fmt(values.currentBalance)}
                      </div>
                    </div>

                    {/* Overdue Balance */}
                    <div className="grid grid-cols-12 px-4 py-2 items-center hover:bg-slate-50/50 transition-colors">
                      <div className="col-span-7 text-xs font-bold text-slate-600 uppercase flex items-center gap-1">
                        <span>Overdue Balance</span>
                        <span className="text-[9px] px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-100/50 scale-90">Auto</span>
                      </div>
                      <div className="col-span-5 text-right font-mono font-bold text-slate-800 text-sm pr-2">
                        ₹{fmt(values.overdueBalance)}
                      </div>
                    </div>

                    {/* Paid Accounts */}
                    <div className="grid grid-cols-12 px-4 py-2 items-center bg-slate-50/40 text-slate-700 font-semibold text-xs">
                      <div className="col-span-7 uppercase">Paid Accounts</div>
                      <div className="col-span-5 text-right pr-2.5 font-mono font-bold text-slate-800">
                        {dbComputedValues?.paidAccounts || 0}
                      </div>
                    </div>

                    {/* Open Accounts */}
                    <div className="grid grid-cols-12 px-4 py-2 items-center bg-slate-50/40 text-slate-700 font-semibold text-xs">
                      <div className="col-span-7 uppercase">Open Accounts</div>
                      <div className="col-span-5 text-right pr-2.5 font-mono font-bold text-slate-800">
                        {dbComputedValues?.openAccounts || 0}
                      </div>
                    </div>

               

                  </div>
                </div>
              </div>

              {/* ── RIGHT COLUMN: DEBIT SHEET ── */}
              <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden flex flex-col justify-between">
                <div>
                  <div className="bg-rose-600 text-white font-extrabold text-xs uppercase tracking-widest px-4 py-2.5 flex items-center gap-1.5">
                    <TrendingDown size={14} className="stroke-[3]" />
                    <span>DEBIT SHEET</span>
                  </div>

                  <div className="divide-y divide-slate-100">
                    
                    {/* Group Number */}
                    <div className="grid grid-cols-12 px-4 py-2 items-center hover:bg-slate-50/50 transition-colors">
                      <div className="col-span-7 text-xs font-bold text-slate-600 uppercase">Group Number</div>
                      <div className="col-span-5 text-right font-mono font-bold text-slate-800 text-sm pr-2">
                        {values.groupNumber}
                      </div>
                    </div>

                    {/* Employee Credit */}
                    <div className="grid grid-cols-12 px-4 py-2 items-center hover:bg-slate-50/50 transition-colors">
                      <div className="col-span-7 text-xs font-bold text-slate-600 uppercase">Employee Credit</div>
                      <div className="col-span-5 text-right font-mono font-bold text-slate-800 text-sm pr-2">
                        ₹{fmt(values.employeeCredit)}
                      </div>
                    </div>

                    {/* Chit Fund */}
                    <div className="grid grid-cols-12 px-4 py-2 items-center hover:bg-slate-50/50 transition-colors">
                      <div className="col-span-7 text-xs font-bold text-slate-600 uppercase">Chit Fund</div>
                      <div className="col-span-5 text-right font-mono font-bold text-slate-800 text-sm pr-2">
                        ₹{fmt(values.chitFund)}
                      </div>
                    </div>

                    {/* Current Account Minus */}
                    <div className="grid grid-cols-12 px-4 py-2 items-center hover:bg-slate-50/50 transition-colors">
                      <div className="col-span-7 text-xs font-bold text-slate-600 uppercase">Current Account Minus</div>
                      <div className="col-span-5 text-right font-mono font-bold text-slate-800 text-sm pr-2">
                        ₹{fmt(values.currentAccountMinus)}
                      </div>
                    </div>

                    {/* Overdue Account Minus */}
                    <div className="grid grid-cols-12 px-4 py-2 items-center hover:bg-slate-50/50 transition-colors">
                      <div className="col-span-7 text-xs font-bold text-slate-600 uppercase">Overdue Account Minus</div>
                      <div className="col-span-5 text-right font-mono font-bold text-slate-800 text-sm pr-2">
                        ₹{fmt(values.overdueAccountMinus)}
                      </div>
                    </div>

                    {/* Discount */}
                    <div className="grid grid-cols-12 px-4 py-2 items-center hover:bg-slate-50/50 transition-colors">
                      <div className="col-span-7 text-xs font-bold text-slate-600 uppercase">Discount</div>
                      <div className="col-span-5 text-right font-mono font-bold text-slate-800 text-sm pr-2">
                        ₹{fmt(values.discount)}
                      </div>
                    </div>

                    {/* Total Loan Amount */}
                    <div className="grid grid-cols-12 px-4 py-2 items-center hover:bg-slate-50/50 transition-colors">
                      <div className="col-span-7 text-xs font-bold text-slate-600 uppercase flex items-center gap-1">
                        <span>Total Loan Amount</span>
                        <span className="text-[9px] px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-100/50 scale-90">Auto</span>
                      </div>
                      <div className="col-span-5 text-right font-mono font-bold text-slate-800 text-sm pr-2">
                        ₹{fmt(values.totalLoanAmount)}
                      </div>
                    </div>

                    {/* Expenses */}
                    <div className="grid grid-cols-12 px-4 py-2 items-center hover:bg-slate-50/50 transition-colors">
                      <div className="col-span-7 text-xs font-bold text-slate-600 uppercase">Expenses</div>
                      <div className="col-span-5 text-right font-mono font-bold text-slate-800 text-sm pr-2">
                        ₹{fmt(values.expenses)}
                      </div>
                    </div>

                    {/* LV Debit Amount */}
                    <div className="grid grid-cols-12 px-4 py-2 items-center hover:bg-slate-50/50 transition-colors">
                      <div className="col-span-7 text-xs font-bold text-slate-600 uppercase">LV Debit Amount</div>
                      <div className="col-span-5 text-right font-mono font-bold text-slate-800 text-sm pr-2">
                        ₹{fmt(values.lvDebitAmount)}
                      </div>
                    </div>

                    {/* Line Return */}
                    <div className="grid grid-cols-12 px-4 py-2 items-center hover:bg-slate-50/50 transition-colors">
                      <div className="col-span-7 text-xs font-bold text-slate-600 uppercase">Line Return</div>
                      <div className="col-span-5 text-right font-mono font-bold text-slate-800 text-sm pr-2">
                        ₹{fmt(values.lineReturn)}
                      </div>
                    </div>

                    {/* Line Minus */}
                    <div className="grid grid-cols-12 px-4 py-2 items-center hover:bg-slate-50/50 transition-colors">
                      <div className="col-span-7 text-xs font-bold text-slate-600 uppercase">Line Minus</div>
                      <div className="col-span-5 text-right font-mono font-bold text-slate-800 text-sm pr-2">
                        ₹{fmt(values.lineMinus)}
                      </div>
                    </div>

                    {/* TOTAL DEBIT */}
                    <div className="grid grid-cols-12 px-4 py-2.5 items-center bg-rose-50/75 border-t-2 border-rose-200 font-extrabold text-slate-900 text-sm">
                      <div className="col-span-7">TOTAL DEBIT</div>
                      <div className="col-span-5 text-right pr-2 font-mono text-rose-700">
                        ₹{fmt(calculatedSums.totalDebit)}
                      </div>
                    </div>

                    {/* Cash In Hand */}
                    <div className="grid grid-cols-12 px-4 py-2 items-center hover:bg-slate-50/50 transition-colors">
                      <div className="col-span-7 text-xs font-bold text-slate-600 uppercase flex items-center gap-1">
                        <span>Cash In Hand</span>
                        <span className="text-[9px] px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-100/50 scale-90">Auto</span>
                      </div>
                      <div className="col-span-5 text-right font-mono font-bold text-slate-800 text-sm pr-2">
                        ₹{fmt(values.cashInHand)}
                      </div>
                    </div>

                    {/* Total Collection */}
                    <div className="grid grid-cols-12 px-4 py-2.5 items-center bg-slate-100 font-extrabold text-slate-900 text-sm">
                      <div className="col-span-7">TOTAL COLLECTION</div>
                      <div className="col-span-5 text-right pr-2 font-mono text-emerald-700">
                        ₹{fmt(calculatedSums.totalCollection)}
                      </div>
                    </div>

                    {/* Current Accounts Count */}
                    <div className="grid grid-cols-12 px-4 py-2 items-center bg-slate-50/40 text-slate-700 font-semibold text-xs">
                      <div className="col-span-7 uppercase">Current Accounts</div>
                      <div className="col-span-5 text-right pr-2.5 font-mono font-bold text-slate-800">
                        {dbComputedValues?.currentAccounts || 0}
                      </div>
                    </div>

                    {/* Overdue Accounts Count */}
                    <div className="grid grid-cols-12 px-4 py-2 items-center bg-slate-50/40 text-slate-700 font-semibold text-xs">
                      <div className="col-span-7 uppercase">Overdue Accounts</div>
                      <div className="col-span-5 text-right pr-2.5 font-mono font-bold text-slate-800">
                        {dbComputedValues?.overdueAccounts || 0}
                      </div>
                    </div>

                    {/* Unpaid Accounts Count */}
                    <div className="grid grid-cols-12 px-4 py-2 items-center bg-slate-50/40 text-slate-700 font-semibold text-xs">
                      <div className="col-span-7 uppercase">Unpaid Accounts</div>
                      <div className="col-span-5 text-right pr-2.5 font-mono font-bold text-slate-800">
                        {dbComputedValues?.unpaidAccounts || 0}
                      </div>
                    </div>

                    {/* Close Accounts Count */}
                    <div className="grid grid-cols-12 px-4 py-2 items-center bg-slate-50/40 text-slate-700 font-semibold text-xs">
                      <div className="col-span-7 uppercase">Close Accounts</div>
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
              <div className="bg-slate-100 border border-slate-200 rounded-xl px-5 py-3 font-extrabold text-slate-800 text-sm shadow-xs flex items-center gap-6 justify-between min-w-[280px]">
                <span className="uppercase text-[11px] tracking-wider text-slate-500">Debit Amt - Credit Amt</span>
                <span className={`font-mono text-base font-extrabold ${calculatedSums.debitMinusCredit >= 0 ? 'text-slate-800' : 'text-rose-600'}`}>
                  {calculatedSums.debitMinusCredit < 0 ? '-' : ''}₹{fmt(Math.abs(calculatedSums.debitMinusCredit))}
                </span>
              </div>
            </div>

            {/* Bottom Actions */}
            <div className="flex justify-between items-center border-t border-slate-200/80 pt-4 print:hidden">
              <button
                type="button"
                onClick={() => navigate(-1)}
                className="px-5 py-2 border border-slate-200 text-slate-700 font-semibold rounded-xl bg-white hover:bg-slate-50 transition-colors text-xs sm:text-sm cursor-pointer shadow-2xs"
              >
                Back
              </button>

              <button
                type="button"
                onClick={handlePrint}
                className="flex items-center gap-1.5 px-6 py-2 bg-slate-800 hover:bg-slate-700 text-white font-bold rounded-xl transition-all shadow-md text-xs sm:text-sm cursor-pointer"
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

          </div>
        ) : (
          /* Placeholder View before search */
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-12 text-center max-w-2xl mx-auto space-y-4 my-8">
            <div className="w-16 h-16 bg-blue-50 border border-blue-100 rounded-full flex items-center justify-center mx-auto text-blue-600 shadow-sm">
              <Calculator size={28} className="stroke-[2]" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-800 font-sans tracking-tight">Ready to Generate Report</h2>
              <p className="text-slate-500 text-xs sm:text-sm mt-1 max-w-sm mx-auto">
                Select a line number and date in the panel above and click Search to pull live figures.
              </p>
            </div>
            <div className="flex justify-center gap-1.5 text-left text-xs bg-slate-50 border border-slate-200/60 rounded-xl p-3 max-w-md mx-auto text-slate-600">
              <Info size={16} className="text-blue-500 flex-shrink-0 mt-0.5" />
              <div>
                <span className="font-semibold block text-slate-700">Database Aggregation:</span>
                Today's collections, disbursed loans, interest, paid accounts, active lines, and closing balances are automatically calculated.
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
