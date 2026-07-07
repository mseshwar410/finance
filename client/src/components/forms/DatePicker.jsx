import React, { useState, useEffect, useRef } from 'react';
import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react';
import dayjs from 'dayjs';

const months = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

const startYear = 1950;
const endYear = 2100;
const years = Array.from({ length: endYear - startYear + 1 }, (_, i) => startYear + i);

export default function DatePicker({
  selected,
  onChange,
  label,
  placeholder = 'DD-MM-YYYY',
  required = false,
  disabled = false,
  dateFormat = 'DD-MM-YYYY',
  className = '',
  ...props
}) {
  const containerRef = useRef(null);
  const [isOpen, setIsOpen] = useState(false);
  const [currentMonth, setCurrentMonth] = useState(() => {
    return selected ? dayjs(selected) : dayjs();
  });

  const touchStartXRef = useRef(0);
  const touchEndXRef = useRef(0);

  // Sync internal month view when selected date changes externally
  useEffect(() => {
    if (selected) {
      setCurrentMonth(dayjs(selected));
    }
  }, [selected]);

  // Click / touch outside handler to close dropdown
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('touchstart', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
    };
  }, []);

  const displayValue = selected ? dayjs(selected).format(dateFormat) : '';

  // Swipe Months Gesture Navigation
  const handleTouchStart = (e) => {
    touchStartXRef.current = e.targetTouches[0].clientX;
    touchEndXRef.current = e.targetTouches[0].clientX;
  };

  const handleTouchMove = (e) => {
    touchEndXRef.current = e.targetTouches[0].clientX;
  };

  const handleTouchEnd = () => {
    const diff = touchStartXRef.current - touchEndXRef.current;
    const threshold = 50;
    if (Math.abs(diff) > threshold) {
      if (diff > 0) {
        // Swipe Left -> Next Month
        handleNextMonth();
      } else {
        // Swipe Right -> Previous Month
        handlePrevMonth();
      }
    }
  };

  const handlePrevMonth = (e) => {
    if (e) e.stopPropagation();
    setCurrentMonth(prev => prev.subtract(1, 'month'));
  };

  const handleNextMonth = (e) => {
    if (e) e.stopPropagation();
    setCurrentMonth(prev => prev.add(1, 'month'));
  };

  const handleDayClick = (day) => {
    const newDate = currentMonth.date(day);
    if (onChange) {
      onChange(newDate.toDate());
    }
    setIsOpen(false);
  };

  const handleTodayClick = (e) => {
    e.stopPropagation();
    const today = dayjs();
    setCurrentMonth(today);
    if (onChange) {
      onChange(today.toDate());
    }
    setIsOpen(false);
  };

  // Month Calculations
  const startOfMonth = currentMonth.startOf('month');
  const daysInMonth = currentMonth.daysInMonth();
  const startDayOfWeek = startOfMonth.day(); // 0 = Sunday, 1 = Monday, etc.

  const weekDays = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
  const blanks = Array(startDayOfWeek).fill(null);
  const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);

  return (
    <div ref={containerRef} className={`relative flex flex-col gap-1.5 ${className}`}>
      {label && (
        <label className="text-xs font-bold text-slate-500 dark:text-slate-400 flex items-center gap-1">
          {label}
          {required && <span className="text-red-500">*</span>}
        </label>
      )}

      {/* Visual Input Field Container */}
      <div
        onClick={() => !disabled && setIsOpen(!isOpen)}
        className={`relative w-full border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-slate-900 h-10 shadow-2xs flex items-center px-3.5 py-2 transition-all duration-200 ${
          disabled
            ? 'bg-slate-50 border-slate-200/80 cursor-not-allowed opacity-75'
            : 'focus-within:ring-2 focus-within:ring-blue-500/20 focus-within:border-blue-500 cursor-pointer'
        }`}
      >
        <input
          type="text"
          readOnly
          value={displayValue}
          placeholder={placeholder}
          disabled={disabled}
          className={`w-full border-none outline-none focus:outline-none text-sm font-semibold text-slate-700 dark:text-slate-200 bg-transparent pr-8 ${
            disabled ? 'cursor-not-allowed text-slate-400' : 'cursor-pointer'
          }`}
        />
        <Calendar className="absolute right-3.5 text-slate-400 pointer-events-none" size={16} />
      </div>

      {/* Premium Custom Calendar Dropdown */}
      {isOpen && (
        <div
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          className="absolute z-50 top-full mt-1 left-0 w-72 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl p-4 select-none animate-in fade-in slide-in-from-top-2 duration-150"
        >
          {/* Header Controls */}
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={handlePrevMonth}
              className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-650 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 transition-all cursor-pointer flex-shrink-0"
              title="Previous Month"
            >
              <ChevronLeft size={16} />
            </button>
            <div className="flex items-center gap-1 font-sans text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100">
              <select
                value={currentMonth.month()}
                onChange={(e) => setCurrentMonth(currentMonth.month(parseInt(e.target.value, 10)))}
                className="bg-transparent border-none outline-none focus:outline-none cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800 rounded px-1.5 py-0.5"
              >
                {months.map((m, idx) => (
                  <option key={m} value={idx} className="bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 font-semibold">
                    {m}
                  </option>
                ))}
              </select>

              <select
                value={currentMonth.year()}
                onChange={(e) => setCurrentMonth(currentMonth.year(parseInt(e.target.value, 10)))}
                className="bg-transparent border-none outline-none focus:outline-none cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800 rounded px-1.5 py-0.5"
              >
                {years.map((y) => (
                  <option key={y} value={y} className="bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 font-semibold">
                    {y}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              onClick={handleNextMonth}
              className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-650 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 transition-all cursor-pointer flex-shrink-0"
              title="Next Month"
            >
              <ChevronRight size={16} />
            </button>
          </div>

          {/* Weekday Names Row */}
          <div className="grid grid-cols-7 gap-1 mt-2 text-center">
            {weekDays.map((wd) => (
              <span key={wd} className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider py-1">
                {wd}
              </span>
            ))}
          </div>

          {/* Days Grid Container */}
          <div className="grid grid-cols-7 gap-1 mt-1">
            {/* Blank cells for starting day offset (Hides other months days completely) */}
            {blanks.map((_, idx) => (
              <div key={`blank-${idx}`} className="w-8 h-8" />
            ))}

            {/* Current month days */}
            {days.map((day) => {
              const isSelected = selected && dayjs(selected).isSame(currentMonth.date(day), 'day');
              const isToday = dayjs().isSame(currentMonth.date(day), 'day');

              return (
                <button
                  key={`day-${day}`}
                  type="button"
                  onClick={() => handleDayClick(day)}
                  className={`w-8 h-8 flex items-center justify-center text-xs font-semibold rounded-xl transition-all duration-150 cursor-pointer ${
                    isSelected
                      ? 'bg-gradient-to-r from-blue-500 to-indigo-600 text-white font-bold shadow-md shadow-blue-500/25'
                      : isToday
                      ? 'border border-blue-500 text-blue-600 dark:text-blue-400 font-bold hover:bg-slate-100 dark:hover:bg-slate-800'
                      : 'text-slate-700 dark:text-slate-350 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {day}
                </button>
              );
            })}
          </div>

          {/* Today Button */}
          <div className="mt-3 pt-2 border-t border-slate-100 dark:border-slate-800 text-center">
            <button
              type="button"
              onClick={handleTodayClick}
              className="text-xs font-bold text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 transition-all cursor-pointer w-full py-1.5 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              Today
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
