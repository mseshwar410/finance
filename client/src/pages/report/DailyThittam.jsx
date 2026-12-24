import React, { useMemo, useState } from 'react';
import dayjs from 'dayjs';
import { Calendar, Layers, RefreshCw } from 'lucide-react';
import { useGetDailyThittamMonthlyQuery, useGetLinesQuery } from '~services/apiSlice';

const fmt = (val) => Number(val || 0).toLocaleString('en-IN');

const formatDisplayDate = (iso) => {
  if (!iso) return '—';
  const clean = String(iso).split('T')[0];
  const parts = clean.split('-');
  if (parts.length === 3 && parts[0].length === 4) return `${parts[2]}-${parts[1]}-${parts[0]}`;
  const parsed = dayjs(iso);
  return parsed.isValid() ? parsed.format('DD-MM-YYYY') : String(iso);
};

export default function DailyThittamMonthwise() {
  const [lineNumber, setLineNumber] = useState('all');
  const [fromDate, setFromDate] = useState(dayjs().startOf('month').format('YYYY-MM-DD'));
  const [toDate, setToDate] = useState(dayjs().format('YYYY-MM-DD'));

  const { data: linesRaw } = useGetLinesQuery();
  const linesList = useMemo(() => {
    const raw = linesRaw?.data || linesRaw;
    return Array.isArray(raw) ? raw : [];
  }, [linesRaw]);

  const isRangeValid = Boolean(fromDate && toDate && fromDate <= toDate);

  const totalDayCount = useMemo(() => {
    if (!isRangeValid) return 0;
    return Math.max(0, dayjs(toDate).diff(dayjs(fromDate), 'day') + 1);
  }, [fromDate, toDate, isRangeValid]);

  const { data: reportRaw, isFetching, refetch } = useGetDailyThittamMonthlyQuery(
    { fromDate, toDate, lineNumber },
    { skip: !isRangeValid }
  );

  const report = reportRaw?.data || reportRaw || {};
  const days = Array.isArray(report.days) ? report.days : [];
  const totals = report.totals || {};

  return (
    <div className="bg-slate-50 p-2.5 sm:p-4 md:p-6 min-h-screen w-full max-w-full overflow-x-hidden box-border">
        <div className="max-w-7xl mx-auto w-full min-w-0 space-y-3 sm:space-y-4">
          {/* Header & Filter Bar */}
          <div className="bg-white rounded-2xl shadow-xs border border-slate-200 p-2.5 sm:p-5 space-y-2.5 sm:space-y-3 w-full max-w-full min-w-0 overflow-hidden box-border">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <div className="bg-gradient-to-br from-indigo-500 to-purple-600 p-1.5 sm:p-2 rounded-xl text-white shadow-sm shrink-0">
                  <Layers size={16} />
                </div>
                <div className="min-w-0">
                  <h1 className="text-sm sm:text-lg font-extrabold text-slate-800 truncate">Thittam Analytics</h1>
                  <p className="text-[10px] sm:text-xs text-slate-500 truncate">
                    Daily collections, disbursements, expenses, chit fund &amp; rest amount
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => refetch()}
                disabled={isFetching || !isRangeValid}
                className="flex items-center justify-center gap-1 h-[32px] sm:h-[36px] px-2.5 sm:px-3.5 rounded-lg sm:rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] sm:text-xs font-bold transition-all disabled:opacity-50 cursor-pointer shrink-0"
              >
                <RefreshCw size={13} className={isFetching ? 'animate-spin' : ''} />
                <span className="hidden sm:inline">Refresh</span>
              </button>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-3 pt-2.5 sm:pt-3 border-t border-slate-100 items-end w-full max-w-full min-w-0 overflow-hidden">
              <div className="flex flex-col gap-1 min-w-0 max-w-full">
                <label className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-slate-500 truncate">Line No</label>
                <select
                  value={lineNumber}
                  onChange={(e) => setLineNumber(e.target.value)}
                  className="w-full max-w-full min-w-0 box-border h-[38px] sm:h-[40px] px-2.5 sm:px-3 rounded-[10px] sm:rounded-xl border border-slate-300 bg-white text-xs sm:text-sm font-semibold text-slate-700 outline-none focus:border-indigo-500 truncate"
                >
                  <option value="all">All Lines</option>
                  {linesList.map((l) => (
                    <option key={l.lineNumber} value={String(l.lineNumber)}>
                      Line #{l.lineNumber} — {l.lineName}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1 min-w-0 max-w-full">
                <label className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-slate-500 truncate">Total Days</label>
                <div className="w-full max-w-full min-w-0 box-border h-[38px] sm:h-[40px] px-2.5 sm:px-3 rounded-[10px] sm:rounded-xl border border-indigo-200 bg-indigo-50/70 flex items-center justify-center text-xs sm:text-sm font-bold text-indigo-700 tabular-nums">
                  <span className="truncate">{totalDayCount} {totalDayCount === 1 ? 'Day' : 'Days'}</span>
                </div>
              </div>

              <div className="flex flex-col gap-1 min-w-0 max-w-full">
                <label className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1 whitespace-nowrap">
                  <Calendar size={12} className="text-indigo-500 shrink-0" />
                  <span className="truncate">From Date</span>
                </label>
                <div className="relative w-full max-w-full min-w-0 h-[38px] sm:h-[40px] px-2.5 sm:px-3 rounded-[10px] sm:rounded-xl border border-slate-300 bg-white flex items-center justify-between focus-within:border-indigo-500 box-border">
                  <span className="text-xs sm:text-sm font-semibold text-slate-700 tabular-nums truncate">
                    {formatDisplayDate(fromDate)}
                  </span>
                  <Calendar size={15} className="text-slate-400 shrink-0 ml-1" />
                  <input
                    type="date"
                    value={fromDate}
                    max={toDate || dayjs().format('YYYY-MM-DD')}
                    onChange={(e) => {
                      if (e.target.value) setFromDate(e.target.value);
                    }}
                    aria-label="From Date"
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1 min-w-0 max-w-full">
                <label className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1 whitespace-nowrap">
                  <Calendar size={12} className="text-indigo-500 shrink-0" />
                  <span className="truncate">To Date</span>
                </label>
                <div className="relative w-full max-w-full min-w-0 h-[38px] sm:h-[40px] px-2.5 sm:px-3 rounded-[10px] sm:rounded-xl border border-slate-300 bg-white flex items-center justify-between focus-within:border-indigo-500 box-border">
                  <span className="text-xs sm:text-sm font-semibold text-slate-700 tabular-nums truncate">
                    {formatDisplayDate(toDate)}
                  </span>
                  <Calendar size={15} className="text-slate-400 shrink-0 ml-1" />
                  <input
                    type="date"
                    value={toDate}
                    min={fromDate}
                    max={dayjs().format('YYYY-MM-DD')}
                    onChange={(e) => {
                      if (e.target.value) setToDate(e.target.value);
                    }}
                    aria-label="To Date"
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Mobile Card View */}
          <div className="block sm:hidden space-y-2.5">
            {!isRangeValid ? (
              <div className="bg-white rounded-2xl border border-rose-200 p-6 text-center text-xs font-semibold text-rose-500">
                From Date must be less than or equal to To Date.
              </div>
            ) : isFetching ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-6 text-center text-xs font-semibold text-slate-500">
                Loading Thittam analytics...
              </div>
            ) : days.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-6 text-center text-xs font-semibold text-slate-400">
                No data available for selected date range.
              </div>
            ) : (
              <>
                <div className="bg-indigo-50/90 rounded-2xl border border-indigo-200 p-3.5 space-y-2.5">
                  <div className="grid grid-cols-3 gap-2">
                    <div className="min-w-0">
                      <p className="text-[10px] font-bold uppercase text-slate-500 truncate">Total Coll.</p>
                      <p className="text-sm font-black text-emerald-700 truncate">₹{fmt(totals.totalCollection)}</p>
                    </div>
                    <div className="min-w-0">
                      <p className="text-[10px] font-bold uppercase text-slate-500 truncate">Loan Amt</p>
                      <p className="text-sm font-black text-rose-700 truncate">₹{fmt(totals.loanAmount)}</p>
                    </div>
                    <div className="min-w-0">
                      <p className="text-[10px] font-bold uppercase text-slate-500 truncate">Rest Amt</p>
                      <p className={`text-sm font-black truncate ${(totals.restAmt || 0) >= 0 ? 'text-indigo-800' : 'text-rose-700'}`}>
                        ₹{fmt(totals.restAmt)}
                      </p>
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-2 pt-2 border-t border-indigo-200/70">
                    <div className="min-w-0">
                      <p className="text-[10px] font-bold uppercase text-slate-500 truncate">Expense</p>
                      <p className="text-xs font-extrabold text-rose-600 truncate">₹{fmt(totals.expenseAmount)}</p>
                    </div>
                    <div className="min-w-0">
                      <p className="text-[10px] font-bold uppercase text-slate-500 truncate">Proc. Fees</p>
                      <p className="text-xs font-extrabold text-teal-700 truncate">₹{fmt(totals.processingFees)}</p>
                    </div>
                    <div className="min-w-0">
                      <p className="text-[10px] font-bold uppercase text-slate-500 truncate">Chit Fund</p>
                      <p className="text-xs font-extrabold text-purple-700 truncate">₹{fmt(totals.chitFund)}</p>
                    </div>
                  </div>
                </div>

                {days.map((row) => {
                  const restPositive = (row.restAmt || 0) >= 0;
                  return (
                    <div key={row.date} className="bg-white rounded-2xl border border-slate-200 p-3.5 shadow-xs space-y-2.5">
                      <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100">
                        <div>
                          <p className="text-[10px] font-bold uppercase text-slate-400">Date</p>
                          <p className="text-sm font-black text-slate-800">{formatDisplayDate(row.date)}</p>
                        </div>
                        <div className={`px-2.5 py-1 rounded-xl border text-right ${restPositive ? 'bg-indigo-50 border-indigo-200' : 'bg-rose-50 border-rose-200'}`}>
                          <p className={`text-[9px] font-bold uppercase ${restPositive ? 'text-indigo-500' : 'text-rose-500'}`}>Rest Amt</p>
                          <p className={`text-sm font-black ${restPositive ? 'text-indigo-700' : 'text-rose-700'}`}>₹{fmt(row.restAmt)}</p>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-x-3 gap-y-2">
                        <div>
                          <p className="text-[10px] font-bold uppercase text-slate-400">Total Coll.</p>
                          <p className="text-sm font-black text-emerald-700">₹{fmt(row.totalCollection)}</p>
                        </div>
                        <div>
                          <p className="text-[10px] font-bold uppercase text-slate-400">Current Coll.</p>
                          <p className="text-sm font-bold text-slate-800">₹{fmt(row.currentCollection)}</p>
                        </div>
                        <div>
                          <p className="text-[10px] font-bold uppercase text-slate-400">Overdue Coll.</p>
                          <p className="text-sm font-bold text-amber-700">₹{fmt(row.overdueCollection)}</p>
                        </div>
                        <div>
                          <p className="text-[10px] font-bold uppercase text-slate-400">Loan Amt</p>
                          <p className="text-sm font-black text-rose-700">₹{fmt(row.loanAmount)}</p>
                        </div>
                        <div>
                          <p className="text-[10px] font-bold uppercase text-slate-400">Interest Amt</p>
                          <p className="text-sm font-bold text-indigo-700">₹{fmt(row.interestAmount)}</p>
                        </div>
                        <div>
                          <p className="text-[10px] font-bold uppercase text-slate-400">Proc. Fees</p>
                          <p className="text-sm font-bold text-teal-700">₹{fmt(row.processingFees)}</p>
                        </div>
                        <div>
                          <p className="text-[10px] font-bold uppercase text-slate-400">Expense Amt</p>
                          <p className="text-sm font-bold text-rose-600">₹{fmt(row.expenseAmount)}</p>
                        </div>
                        <div>
                          <p className="text-[10px] font-bold uppercase text-slate-400">Chit Fund</p>
                          <p className="text-sm font-bold text-purple-700">₹{fmt(row.chitFund)}</p>
                        </div>
                        <div>
                          <p className="text-[10px] font-bold uppercase text-slate-400">Line Plus</p>
                          <p className="text-sm font-bold text-emerald-600">₹{fmt(row.linePlus)}</p>
                        </div>
                        <div>
                          <p className="text-[10px] font-bold uppercase text-slate-400">Line Minus</p>
                          <p className="text-sm font-bold text-orange-600">₹{fmt(row.lineMinus)}</p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </>
            )}
          </div>

          {/* Desktop Horizontal Scrolling Data Table */}
          <div className="hidden sm:block bg-white rounded-2xl shadow-xs border border-slate-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[1260px]">
                <thead>
                  <tr className="bg-slate-100/90 border-b border-slate-200 text-xs font-extrabold uppercase tracking-wider text-slate-600">
                    <th className="py-3.5 px-3.5 sticky left-0 bg-slate-100 z-10">DATE</th>
                    <th className="py-3.5 px-3.5 text-right">TOTAL COLL.</th>
                    <th className="py-3.5 px-3.5 text-right">CURRENT COLL.</th>
                    <th className="py-3.5 px-3.5 text-right">OVERDUE COLL.</th>
                    <th className="py-3.5 px-3.5 text-right">INTEREST AMT</th>
                    <th className="py-3.5 px-3.5 text-right">LOAN AMT</th>
                    <th className="py-3.5 px-3.5 text-right">EXPENSE AMT</th>
                    <th className="py-3.5 px-3.5 text-right">PROC. FEES</th>
                    <th className="py-3.5 px-3.5 text-right">LINE PLUS</th>
                    <th className="py-3.5 px-3.5 text-right">LINE MINUS</th>
                    <th className="py-3.5 px-3.5 text-right">CHIT FUND</th>
                    <th className="py-3.5 px-3.5 text-right">REST AMT</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {!isRangeValid ? (
                    <tr>
                      <td colSpan={12} className="py-12 text-center text-rose-500 font-semibold">
                        From Date must be less than or equal to To Date.
                      </td>
                    </tr>
                  ) : isFetching ? (
                    <tr>
                      <td colSpan={12} className="py-12 text-center text-slate-500 font-semibold">
                        Loading Thittam analytics...
                      </td>
                    </tr>
                  ) : days.length === 0 ? (
                    <tr>
                      <td colSpan={12} className="py-12 text-center text-slate-400 font-semibold">
                        No data available for selected date range.
                      </td>
                    </tr>
                  ) : (
                    days.map((row) => (
                      <tr key={row.date} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-2.5 px-3 font-bold text-slate-800 whitespace-nowrap sticky left-0 bg-white">
                          {formatDisplayDate(row.date)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-extrabold text-emerald-700">₹{fmt(row.totalCollection)}</td>
                        <td className="py-2.5 px-3 text-right font-semibold text-slate-700">₹{fmt(row.currentCollection)}</td>
                        <td className="py-2.5 px-3 text-right font-semibold text-amber-700">₹{fmt(row.overdueCollection)}</td>
                        <td className="py-2.5 px-3 text-right font-semibold text-indigo-700">₹{fmt(row.interestAmount)}</td>
                        <td className="py-2.5 px-3 text-right font-bold text-rose-700">₹{fmt(row.loanAmount)}</td>
                        <td className="py-2.5 px-3 text-right font-semibold text-rose-600">₹{fmt(row.expenseAmount)}</td>
                        <td className="py-2.5 px-3 text-right font-semibold text-teal-700">₹{fmt(row.processingFees)}</td>
                        <td className="py-2.5 px-3 text-right font-semibold text-emerald-600">₹{fmt(row.linePlus)}</td>
                        <td className="py-2.5 px-3 text-right font-semibold text-orange-600">₹{fmt(row.lineMinus)}</td>
                        <td className="py-2.5 px-3 text-right font-semibold text-purple-700">₹{fmt(row.chitFund)}</td>
                        <td className={`py-2.5 px-3 text-right font-black ${(row.restAmt || 0) >= 0 ? 'text-indigo-700' : 'text-rose-700'}`}>
                          ₹{fmt(row.restAmt)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
                {days.length > 0 && (
                  <tfoot>
                    <tr className="bg-indigo-50/90 border-t-2 border-indigo-200 text-sm font-black text-slate-900">
                      <td className="py-3 px-3 sticky left-0 bg-indigo-50">TOTAL</td>
                      <td className="py-3 px-3 text-right text-emerald-700">₹{fmt(totals.totalCollection)}</td>
                      <td className="py-3 px-3 text-right">₹{fmt(totals.currentCollection)}</td>
                      <td className="py-3 px-3 text-right text-amber-700">₹{fmt(totals.overdueCollection)}</td>
                      <td className="py-3 px-3 text-right text-indigo-700">₹{fmt(totals.interestAmount)}</td>
                      <td className="py-3 px-3 text-right text-rose-700">₹{fmt(totals.loanAmount)}</td>
                      <td className="py-3 px-3 text-right text-rose-600">₹{fmt(totals.expenseAmount)}</td>
                      <td className="py-3 px-3 text-right text-teal-700">₹{fmt(totals.processingFees)}</td>
                      <td className="py-3 px-3 text-right text-emerald-600">₹{fmt(totals.linePlus)}</td>
                      <td className="py-3 px-3 text-right text-orange-600">₹{fmt(totals.lineMinus)}</td>
                      <td className="py-3 px-3 text-right text-purple-700">₹{fmt(totals.chitFund)}</td>
                      <td className={`py-3 px-3 text-right ${(totals.restAmt || 0) >= 0 ? 'text-indigo-800' : 'text-rose-700'}`}>
                        ₹{fmt(totals.restAmt)}
                      </td>
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>
          </div>
        </div>
      </div>
  );
}
