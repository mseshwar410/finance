import React, { useState, useRef, useEffect } from 'react';
import { Phone, Calendar, Wallet, CreditCard, Clock, CheckCircle2, User, Activity, Search, Hash, Check } from 'lucide-react';

import dayjs from 'dayjs';
import { MobileCollectionCardSkeleton } from './SkeletonLoader';

// ── Duration helper ──
const getDuration = (noOfDays) => {
  if (!noOfDays && noOfDays !== 0) return '—';
  const d = Math.max(0, noOfDays);
  return `${d}D|${Math.floor(d / 7)}W|${Math.floor(d / 30)}M`;
};

// ── Progress bar ──
function ProgressBar({ value, max, color = 'violet' }) {
  const pct = max > 0 ? Math.min(100, (value / max) * 100) : 0;
  const colors = {
    violet: 'from-violet-500 to-purple-500',
    emerald: 'from-emerald-400 to-teal-400',
    rose: 'from-rose-400 to-pink-500',
  };
  return (
    <div className="w-full bg-slate-200/80 rounded-full h-1.5 overflow-hidden">
      <div
        className={`h-1.5 bg-gradient-to-r ${colors[color]} rounded-full transition-all duration-500`}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

// ── Info row ──
function InfoRow({ icon: Icon, label, value, valueClass = '', onClick }) {
  return (
    <div
      className={`flex items-start gap-3 py-2.5 border-b border-slate-100/70 last:border-0 ${onClick ? 'cursor-pointer group' : ''}`}
      onClick={onClick}
    >
      <div className="w-7 h-7 rounded-lg bg-slate-100 flex items-center justify-center flex-shrink-0 mt-0.5">
        <Icon size={13} className="text-slate-500" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{label}</p>
        <p className={`text-sm font-semibold text-slate-800 mt-0.5 leading-snug break-words ${valueClass} ${onClick ? 'group-hover:text-violet-700 transition-colors' : ''}`}>
          {value || '—'}
        </p>
      </div>
    </div>
  );
}

// ── Main component ──
export default function MobileCollectionCard({
  accountDetails,
  activeAccounts = [],
  currentIdx = -1,
  collectionAmount,
  onCollectionAmountChange,
  paymentMode,
  onPaymentModeChange,
  collectedAmount,
  onSave,
  onPrev,
  onNext,
  isSaving,
  isSearching,
  fmt,
  formatDate,
  closeDateStr,
  // Search props
  lineNo,
  lineOptions = [],
  accountNoSuffix,
  onAccountNoChange,
  onLineChange,
  onSearch,
  errors = {},
  accountInputRef,
}) {
  const [animKey, setAnimKey] = useState(0);
  const [slideDir, setSlideDir] = useState(null);
  const prevIdx = useRef(currentIdx);

  const today = dayjs();
  const todayDayOfWeek = today.day();

  const daysOfWeek = Array.from({ length: 7 }, (_, i) => {
    const date = today.subtract(todayDayOfWeek - i, 'day');
    return {
      dayLabel: ['S', 'M', 'T', 'W', 'T', 'F', 'S'][i],
      date: date.format('YYYY-MM-DD'),
      isFuture: date.isAfter(today, 'day'),
      isToday: date.isSame(today, 'day'),
    };
  });



  useEffect(() => {
    if (prevIdx.current !== currentIdx && accountDetails) {
      const dir = currentIdx > prevIdx.current ? 'left' : 'right';
      setSlideDir(dir);
      setAnimKey((k) => k + 1);
      const t = setTimeout(() => setSlideDir(null), 350);
      prevIdx.current = currentIdx;
      return () => clearTimeout(t);
    }
    prevIdx.current = currentIdx;
  }, [currentIdx, accountDetails]);

  // ── Touch swipe gesture ──
  const touchStartX = useRef(null);
  const handleTouchStart = (e) => {
    touchStartX.current = e.touches[0].clientX;
  };
  const handleTouchEnd = (e) => {
    if (touchStartX.current === null) return;
    const deltaX = e.changedTouches[0].clientX - touchStartX.current;
    touchStartX.current = null;
    const THRESHOLD = 50;
    if (deltaX < -THRESHOLD && canNext) {
      // Swipe left → next
      onNext?.();
    } else if (deltaX > THRESHOLD && canPrev) {
      // Swipe right → prev
      onPrev?.();
    }
  };

  const canPrev = currentIdx > 0 && !isSaving && !isSearching;
  const canNext = currentIdx !== -1 && currentIdx < activeAccounts.length - 1 && !isSaving && !isSearching;
  const totalAccounts = activeAccounts.length;

  const totalLoan = accountDetails
    ? (accountDetails.loanAmount ?? 0) + (accountDetails.interestAmount ?? 0)
    : 0;
  const paidDues = accountDetails?.dueAmount > 0
    ? Number(((accountDetails.paidAmount ?? 0) / accountDetails.dueAmount).toFixed(1))
    : 0;
  const isOverdue = (accountDetails?.noOfDays ?? 0) > (accountDetails?.overDueDays ?? 100);

  const animStyle = slideDir
    ? { animation: `${slideDir === 'left' ? 'slideInLeft' : 'slideInRight'} 0.3s ease-out` }
    : {};

  return (
    <div className="flex flex-col h-full relative select-none">

      {/* ── Search bar ── */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-3 mb-3 space-y-2">
        {/* Line select */}
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-slate-100 flex items-center justify-center flex-shrink-0">
            <Hash size={13} className="text-slate-500" />
          </div>
          <select
            value={lineNo}
            onChange={onLineChange}
            className="flex-1 text-sm font-semibold text-slate-800 bg-white border border-slate-200 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-violet-400/40 focus:border-violet-400 transition-all"
          >
            <option value="">Select Line</option>
            {lineOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
        </div>

        {/* Account no + search */}
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-slate-100 flex items-center justify-center flex-shrink-0">
            <CreditCard size={13} className="text-slate-500" />
          </div>
          <input
            ref={accountInputRef}
            type="text"
            inputMode="numeric"
            value={accountNoSuffix || ''}
            maxLength={3}
            placeholder={lineNo ? 'Account No (e.g. 7)' : 'Select line first'}
            disabled={!lineNo || isSearching}
            onChange={(e) => onAccountNoChange?.(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && onSearch?.()}
            className={`flex-1 text-sm font-semibold text-slate-800 bg-white border rounded-xl px-3 py-2 focus:outline-none focus:ring-2 transition-all ${errors.accountNo
              ? 'border-red-300 focus:ring-red-400/40 focus:border-red-400'
              : 'border-slate-200 focus:ring-violet-400/40 focus:border-violet-400'
              } disabled:opacity-50`}
          />
          <button
            type="button"
            onClick={onSearch}
            disabled={isSearching || !lineNo}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-700 text-white font-bold text-xs transition-all shadow-sm shadow-violet-600/20 disabled:opacity-50 cursor-pointer"
          >
            {isSearching ? (
              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <Search size={14} />
            )}
          </button>
        </div>
        {errors.accountNo && (
          <p className="text-xs text-red-500 font-semibold pl-9">{errors.accountNo}</p>
        )}
      </div>

      {/* ── Top nav ── */}


      {/* ── Card Loading & Empty States ── */}
      {isSearching ? (
        <MobileCollectionCardSkeleton />
      ) : !accountDetails ? (
        <div className="flex-1 flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-200 text-center p-8 min-h-[400px]">
          <div className="w-16 h-16 rounded-2xl bg-violet-50 flex items-center justify-center mb-4">
            <User size={28} className="text-violet-300" />
          </div>
          <p className="font-bold text-slate-600 text-sm">No Account Loaded</p>
          <p className="text-xs text-slate-400 mt-1.5 leading-relaxed max-w-[200px]">
            Search an account number to view the collection card
          </p>
        </div>
      ) : (
        <div
          key={animKey}
          style={animStyle}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          className="flex-1 flex flex-col rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden"
        >
          {/* Card header — violet gradient */}
          <div className="relative bg-gradient-to-br from-violet-600 via-purple-600 to-indigo-700 px-5 pt-5 pb-7 overflow-hidden">
            <div className="absolute -top-4 -right-4 w-24 h-24 rounded-full bg-white/10" />
            <div className="absolute -bottom-6 -left-6 w-20 h-20 rounded-full bg-white/5" />
            <div className="relative flex items-start gap-4">
              {/* Avatar */}
              <div className="w-16 h-20 bg-white/20 border-2 border-white/30 rounded-xl flex flex-col items-center justify-center text-white/70 shadow-lg flex-shrink-0 backdrop-blur-sm">
                <User size={24} className="text-white/60" />
                <span className="text-[7px] font-bold uppercase tracking-wider mt-1 text-white/50">Photo</span>
              </div>
              {/* Identity */}
              <div className="flex-1 min-w-0 pt-1">
                <div className="flex items-baseline gap-2 flex-wrap">
                  <span className="text-3xl font-black text-white tracking-tight">
                    {accountDetails.accountNo}
                  </span>
                  {isOverdue && (
                    <span className="text-[10px] font-bold bg-rose-500 text-white px-2 py-0.5 rounded-full">
                      OVERDUE
                    </span>
                  )}
                </div>
                <p className="text-base font-bold text-white/90 mt-0.5 leading-tight line-clamp-2">
                  {accountDetails.customerName}
                </p>
                {accountDetails.customerCode && (
                  <p className="text-xs text-white/60 font-semibold mt-0.5">
                    {accountDetails.customerCode}
                  </p>
                )}
              </div>
            </div>
            {/* Badges */}
            <div className="relative mt-3 flex items-center gap-2">
              <span className={`inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full ${isOverdue
                ? 'bg-rose-500/30 text-rose-200 border border-rose-400/30'
                : 'bg-emerald-500/30 text-emerald-200 border border-emerald-400/30'
                }`}>
                <Activity size={10} />
                {accountDetails.status || 'ACTIVE'}
              </span>
              {accountDetails.loanType && (
                <span className="text-[11px] font-semibold text-white/50 bg-white/10 px-2 py-0.5 rounded-full">
                  {accountDetails.loanType}
                </span>
              )}
            </div>
          </div>

          {/* Amount summary strip */}
          <div className="grid grid-cols-3 border-b border-slate-100 bg-slate-50/50 flex-shrink-0">
            <div className="py-3 px-2 text-center border-r border-slate-100">
              <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">Total Loan</p>
              <p className="text-sm font-extrabold text-slate-800 mt-0.5">₹{fmt(totalLoan)}</p>
            </div>
            <div className="py-3 px-2 text-center border-r border-slate-100">
              <p className="text-[9px] font-bold text-emerald-500 uppercase tracking-wider">Paid</p>
              <p className="text-sm font-extrabold text-emerald-700 mt-0.5">₹{fmt(accountDetails.paidAmount)}</p>
            </div>
            <div className="py-3 px-2 text-center">
              <p className="text-[9px] font-bold text-rose-400 uppercase tracking-wider">Balance</p>
              <p className="text-sm font-extrabold text-rose-600 mt-0.5">₹{fmt(accountDetails.balanceAmount)}</p>
            </div>
          </div>

          {/* Info rows */}
          <div className="flex-1 px-4 py-1 overflow-y-auto">
            {/* Mobile & Line No */}
            <div className="flex gap-3 py-2.5 border-b border-slate-100/70">
              <div className="w-7 h-7 rounded-lg bg-slate-100 flex items-center justify-center flex-shrink-0 mt-0.5">
                <Phone size={13} className="text-slate-500" />
              </div>
              <div className="flex-1 grid grid-cols-2 gap-3 items-center">
                <div
                  className={accountDetails.phone ? 'cursor-pointer group/tel' : ''}
                  onClick={accountDetails.phone ? () => { window.location.href = `tel:${accountDetails.phone}`; } : undefined}
                >
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Mobile</p>
                  <p className={`text-sm font-semibold text-violet-700 mt-0.5 group-hover/tel:text-violet-900 transition-colors`}>
                    {accountDetails.phone || '—'}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Line No</p>
                  <p className="text-sm font-semibold text-slate-800 mt-0.5">{accountDetails.lineNumber || '—'}</p>
                </div>
              </div>
            </div>

            <div className="flex gap-3 py-2.5 border-b border-slate-100/70">
              <div className="w-7 h-7 rounded-lg bg-slate-100 flex items-center justify-center flex-shrink-0 mt-0.5">
                <Calendar size={13} className="text-slate-500" />
              </div>
              <div className="flex-1 grid grid-cols-2 gap-3">
                <div>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Open Date</p>
                  <p className="text-sm font-semibold text-slate-800 mt-0.5">{formatDate(accountDetails.openDate)}</p>
                </div>
                <div className="text-right">
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Close Date</p>
                  <p className="text-sm font-semibold text-slate-800 mt-0.5">{closeDateStr}</p>
                </div>
              </div>
            </div>

            {/* Duration & Paid on this Date */}
            <div className="flex gap-3 py-2.5 border-b border-slate-100/70">
              <div className="w-7 h-7 rounded-lg bg-slate-100 flex items-center justify-center flex-shrink-0 mt-0.5">
                <Clock size={13} className="text-slate-500" />
              </div>
              <div className="flex-1 grid grid-cols-2 gap-3 items-center">
                <div>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Duration</p>
                  <div className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-bold font-mono shadow-xs mt-0.5 transition-colors duration-300 ${isOverdue
                    ? 'bg-red-100 text-red-800 border-red-200'
                    : 'bg-emerald-100 text-emerald-800 border-emerald-200'
                    }`}>
                    <span>{getDuration(accountDetails.noOfDays)}</span>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Dues Paid</p>
                  <p className="text-sm font-bold text-slate-800 mt-0.5">
                    {paidDues}/{accountDetails.noOfDue ?? 0}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex gap-3 py-2.5 border-b border-slate-100/70">
              <div className="w-7 h-7 rounded-lg bg-slate-100 flex items-center justify-center flex-shrink-0 mt-0.5">
                <Wallet size={13} className="text-slate-500" />
              </div>
              <div className="flex-1 grid grid-cols-2 gap-3">
                <div>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Due Amt</p>
                  <p className="text-sm font-bold text-violet-700 mt-0.5">₹{fmt(accountDetails.dueAmount)}</p>


                </div>
                <div className="text-right">
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Paid on this Date</p>
                  <p className={`text-sm font-bold mt-0.5 ${Number(collectedAmount) > 0 ? 'text-emerald-600' : 'text-slate-400'}`}>
                    {Number(collectedAmount) > 0 ? `₹${fmt(collectedAmount)}` : 'No entry'}
                  </p>  </div>
              </div>
            </div>

            {/* Weekly Payment Status Grid */}
            <div className="py-3 border-b border-slate-100/70">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">
                Weekly Payments ({dayjs(daysOfWeek[0].date).format('DD/MM')} - {dayjs(daysOfWeek[6].date).format('DD/MM')})
              </p>
              <div className="flex justify-between items-center bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                {daysOfWeek.map((day, idx) => {
                  const dayCol = (accountDetails?.weeklyCollections || []).find((c) => c.date === day.date);
                  const isPaid = dayCol && (dayCol.amount ?? 0) > 0;

                  let circleClass = '';
                  let content = null;

                  if (day.isFuture) {
                    circleClass = 'bg-slate-100 text-slate-400';
                    content = <span className="text-xs font-bold select-none">-</span>;
                  } else if (isPaid) {
                    circleClass = 'bg-violet-600 text-white shadow-xs';
                    content = <span className="text-[8px] font-extrabold select-none truncate px-0.5">{dayCol.amount}</span>;
                  } else {
                    circleClass = 'bg-white text-rose-600 border border-rose-200';
                    content = (
                      <picture>
                        <source srcSet="https://fonts.gstatic.com/s/e/notoemoji/latest/1f642_200d_2194_fe0f/512.webp" type="image/webp" />
                        <img
                          src="https://fonts.gstatic.com/s/e/notoemoji/latest/1f642_200d_2194_fe0f/512.gif"
                          alt="🙂‍↔️"
                          className="w-5 h-5 object-contain select-none"
                        />
                      </picture>
                    );
                  }

                  return (
                    <div key={idx} className="flex flex-col items-center gap-1.5 flex-1">
                      <span className={`text-[10px] font-bold uppercase ${day.isToday ? 'text-violet-600 font-extrabold' : 'text-slate-400'}`}>
                        {day.dayLabel}
                      </span>
                      <div className={`w-7 h-7 rounded-full flex items-center justify-center transition-all ${circleClass}`}>
                        {content}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>



          </div>

          {/* Collection input strip */}
          <div className="border-t border-slate-200 bg-slate-50/60 px-4 pt-3 pb-3 space-y-2.5 flex-shrink-0">
            <div>
              <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Collection Amount</p>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-bold text-slate-500">₹</span>
                <input
                  type="number"
                  value={collectionAmount}
                  onChange={(e) => onCollectionAmountChange?.(e.target.value)}
                  onKeyDown={(e) => ['e', 'E', '+', '-'].includes(e.key) && e.preventDefault()}
                  onWheel={(e) => e.target.blur()}
                  placeholder="0.00"
                  min="0"
                  step="0.01"
                  className="w-full pl-7 pr-14 py-2.5 text-sm font-bold text-slate-800 bg-white border border-violet-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-violet-400/40 focus:border-violet-400 transition-all"
                />
                {Number(collectedAmount) > 0 && (
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-emerald-100 text-emerald-700">
                    PAID
                  </span>
                )}
              </div>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => onPaymentModeChange?.('CASH')}
                className={`flex-1 py-2 rounded-xl border font-bold text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer ${paymentMode === 'CASH'
                  ? 'bg-emerald-500 text-white border-emerald-500 shadow-sm'
                  : 'bg-white text-slate-600 border-slate-200 hover:border-emerald-300 hover:text-emerald-600'
                  }`}
              >
                <Wallet size={13} />
                CASH
              </button>
              <button
                type="button"
                onClick={() => onPaymentModeChange?.('UPI')}
                className={`flex-1 py-2 rounded-xl border font-bold text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer ${paymentMode === 'UPI'
                  ? 'bg-violet-600 text-white border-violet-600 shadow-sm'
                  : 'bg-white text-slate-600 border-slate-200 hover:border-violet-300 hover:text-violet-600'
                  }`}
              >
                <CreditCard size={13} />
                UPI
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Floating Save button */}
      {accountDetails && (
        <div className="mt-3 flex justify-center">
          <button
            type="button"
            onClick={onSave}
            disabled={isSaving || isSearching}
            title="Save Collection"
            className="w-14 h-14 rounded-full bg-gradient-to-br from-violet-600 to-indigo-700 text-white shadow-xl shadow-violet-500/40 flex items-center justify-center hover:shadow-violet-500/60 hover:scale-105 active:scale-95 transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
          >
            {isSaving ? (
              <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <CheckCircle2 size={26} />
            )}
          </button>
        </div>
      )}

      <style>{`
        @keyframes slideInLeft {
          from { opacity: 0; transform: translateX(32px); }
          to   { opacity: 1; transform: translateX(0); }
        }
        @keyframes slideInRight {
          from { opacity: 0; transform: translateX(-32px); }
          to   { opacity: 1; transform: translateX(0); }
        }
      `}</style>
    </div>
  );
}
