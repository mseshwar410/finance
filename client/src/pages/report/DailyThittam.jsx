import React, { useMemo, useState } from 'react';
import dayjs from 'dayjs';
import { Calendar, Layers, RefreshCw } from 'lucide-react';
import { useGetDailyThittamMonthlyQuery, useGetLinesQuery } from '~services/apiSlice';

const fmt = (val) => Number(val || 0).toLocaleString('en-IN');

const formatDisplayDate = (iso) => {
  if (!iso) return '—';
  const parts = String(iso).split('-');
  if (parts.length === 3) return `${parts[2]}-${parts[1]}-${parts[0]}`;
  return iso;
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
    <div className="bg-slate-50 p-3 sm:p-4 md:p-6 min-h-screen">
      <div className="max-w-[1440px] mx-auto space-y-4">
        {/* Header & Filter Bar */}
        <div className="bg-white rounded-2xl shadow-xs border border-slate-200 p-4 sm:p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="bg-gradient-to-br from-indigo-500 to-purple-600 p-2.5 rounded-xl text-white shadow-sm">
                <Layers size={20} />
              </div>
              <div>
                <h1 className="text-base sm:text-lg font-extrabold text-slate-800">Thittam Analytics</h1>
                <p className="text-xs text-slate-500">
                  Daily collections, disbursements, expenses, chit fund &amp; rest amount by line and date range
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => refetch()}
              disabled={isFetching || !isRangeValid}
              className="flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition-all disabled:opacity-50 cursor-pointer self-start sm:self-auto"
            >
              <RefreshCw size={14} className={isFetching ? 'animate-spin' : ''} />
              <span>Refresh</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-slate-100">
            <div className="flex flex-col gap-1">
              <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Line No</label>
              <select
                value={lineNumber}
                onChange={(e) => setLineNumber(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs sm:text-sm font-semibold text-slate-700 outline-none focus:border-indigo-500"
              >
                <option value="all">All Lines</option>
                {linesList.map((l) => (
                  <option key={l.lineNumber} value={String(l.lineNumber)}>
                    Line #{l.lineNumber} — {l.lineName}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Total Days</label>
              <div className="w-full px-3 py-2 rounded-xl border border-indigo-200 bg-indigo-50/70 flex items-center justify-between text-xs sm:text-sm font-bold text-indigo-700">
                <span className="text-slate-600 font-semibold">Selected Range</span>
                <span>{totalDayCount} {totalDayCount === 1 ? 'Day' : 'Days'}</span>
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1">
                <Calendar size={12} className="text-indigo-500" />
                <span>From Date</span>
              </label>
              <input
                type="date"
                value={fromDate}
                max={toDate || dayjs().format('YYYY-MM-DD')}
                onChange={(e) => setFromDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs sm:text-sm font-semibold text-slate-700 outline-none focus:border-indigo-500"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1">
                <Calendar size={12} className="text-indigo-500" />
                <span>To Date</span>
              </label>
              <input
                type="date"
                value={toDate}
                min={fromDate}
                max={dayjs().format('YYYY-MM-DD')}
                onChange={(e) => setToDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs sm:text-sm font-semibold text-slate-700 outline-none focus:border-indigo-500"
              />
            </div>
          </div>
        </div>

        {/* Horizontal Scrolling Data Table */}
        <div className="bg-white rounded-2xl shadow-xs border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[1220px]">
              <thead>
                <tr className="bg-slate-100/90 border-b border-slate-200 text-[11px] font-extrabold uppercase tracking-wider text-slate-600">
                  <th className="py-3 px-3 sticky left-0 bg-slate-100 z-10">DATE</th>
                  <th className="py-3 px-3 text-right">TOTAL COLL.</th>
                  <th className="py-3 px-3 text-right">CURRENT COLL.</th>
                  <th className="py-3 px-3 text-right">OVERDUE COLL.</th>
                  <th className="py-3 px-3 text-right">INTEREST AMT</th>
                  <th className="py-3 px-3 text-right">LOAN AMT</th>
                  <th className="py-3 px-3 text-right">EXPENSE AMT</th>
                  <th className="py-3 px-3 text-right">PROC. FEES</th>
                  <th className="py-3 px-3 text-right">LINE PLUS</th>
                  <th className="py-3 px-3 text-right">LINE MINUS</th>
                  <th className="py-3 px-3 text-right">CHIT FUND</th>
                  <th className="py-3 px-3 text-right">REST AMT</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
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
                  <tr className="bg-indigo-50/90 border-t-2 border-indigo-200 text-xs font-black text-slate-900">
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
