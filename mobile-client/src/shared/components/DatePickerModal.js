import React, { useState, useEffect, useCallback } from 'react';
import { Modal, View, Text, TouchableOpacity } from 'react-native';
import { ChevronRight, ChevronLeft, Calendar, X } from 'lucide-react-native';
import tw from 'twrnc';
import { getLocalDateString } from '../utils/dateUtils';
import useTranslation from '../../locales';

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const DAY_NAMES = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

function DatePickerModal({ visible, selectedDate, onSelectDate, onClose, isDark, minDate = null, maxDate = null, allowFuture = false }) {
  const { t } = useTranslation();
  const todayStr = getLocalDateString();
  const minDateStr = minDate ? String(minDate).trim() : null;
  const maxDateStr = maxDate ? String(maxDate).trim() : (!allowFuture ? todayStr : null);

  const minYear = minDateStr ? parseInt(minDateStr.slice(0, 4), 10) : null;
  const minMonth = minDateStr ? parseInt(minDateStr.slice(5, 7), 10) - 1 : null;

  const maxYear = maxDateStr ? parseInt(maxDateStr.slice(0, 4), 10) : null;
  const maxMonth = maxDateStr ? parseInt(maxDateStr.slice(5, 7), 10) - 1 : null;

  const getClampedDate = (target) => {
    let d = target || todayStr;
    if (minDateStr && d < minDateStr) d = minDateStr;
    if (maxDateStr && d > maxDateStr) d = maxDateStr;
    return d;
  };

  const [viewDate, setViewDate] = useState(() => new Date(getClampedDate(selectedDate)));

  useEffect(() => {
    if (visible) {
      setViewDate(new Date(getClampedDate(selectedDate)));
    }
  }, [selectedDate, visible, minDateStr, maxDateStr]);

  if (!visible) return null;

  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();

  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDayOfWeek = new Date(year, month, 1).getDay();

  const isMinMonth = minYear !== null && minMonth !== null
    ? (year < minYear || (year === minYear && month <= minMonth))
    : false;

  const isMaxMonth = maxYear !== null && maxMonth !== null
    ? (year > maxYear || (year === maxYear && month >= maxMonth))
    : (!allowFuture && (year > parseInt(todayStr.slice(0, 4), 10) || (year === parseInt(todayStr.slice(0, 4), 10) && month >= parseInt(todayStr.slice(5, 7), 10) - 1)));

  const changeMonth = (offset) => {
    if (offset < 0 && isMinMonth) return;
    if (offset > 0 && isMaxMonth) return;
    setViewDate(new Date(year, month + offset, 1));
  };

  const handleSelectDay = (dayNum) => {
    const m = String(month + 1).padStart(2, '0');
    const d = String(dayNum).padStart(2, '0');
    const dateStr = `${year}-${m}-${d}`;
    if (minDateStr && dateStr < minDateStr) return;
    if (maxDateStr && dateStr > maxDateStr) return;
    onSelectDate(dateStr);
    onClose();
  };

  const isTodayAllowed = (!minDateStr || todayStr >= minDateStr) && (!maxDateStr || todayStr <= maxDateStr);

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onClose}>
      <View style={tw`flex-1 justify-center items-center bg-black/60 px-4`}>
        <View style={tw`w-full max-w-sm ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'} rounded-3xl border p-4 shadow-2xl`}>
          {/* Header */}
          <View style={tw`flex-row justify-between items-center pb-3 border-b ${isDark ? 'border-slate-800' : 'border-slate-100'}`}>
            <View style={tw`flex-row items-center gap-2`}>
              <Calendar color="#6366f1" size={18} />
              <Text style={tw`text-sm font-black ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>
                {t('lines.pickDate')}
              </Text>
            </View>
            <TouchableOpacity onPress={onClose} style={tw`w-7 h-7 rounded-full bg-rose-500 justify-center items-center`}>
              <X color="#ffffff" size={14} />
            </TouchableOpacity>
          </View>

          {/* Month / Year Navigator */}
          <View style={tw`flex-row justify-between items-center my-3 px-2`}>
            <TouchableOpacity onPress={() => changeMonth(-1)} disabled={isMinMonth} style={tw`p-1.5 rounded-lg ${isDark ? 'bg-slate-800' : 'bg-slate-100'} ${isMinMonth ? 'opacity-30' : ''}`}>
              <ChevronLeft color={isDark ? '#cbd5e1' : '#475569'} size={18} />
            </TouchableOpacity>
            <Text style={tw`text-sm font-black ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>
              {MONTH_NAMES[month]} {year}
            </Text>
            <TouchableOpacity
              onPress={() => changeMonth(1)}
              disabled={isMaxMonth}
              style={tw`p-1.5 rounded-lg ${isDark ? 'bg-slate-800' : 'bg-slate-100'} ${isMaxMonth ? 'opacity-30' : ''}`}
            >
              <ChevronRight color={isDark ? '#cbd5e1' : '#475569'} size={18} />
            </TouchableOpacity>
          </View>

          {/* Days Header */}
          <View style={tw`flex-row mb-1`}>
            {DAY_NAMES.map((d, i) => (
              <Text key={i} style={tw`flex-1 text-center text-xs font-black ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                {d}
              </Text>
            ))}
          </View>

          {/* Calendar Days Grid */}
          <View style={tw`flex-row flex-wrap`}>
            {Array.from({ length: firstDayOfWeek }).map((_, i) => (
              <View key={`empty-${i}`} style={tw`w-[14.28%] h-9`} />
            ))}

            {Array.from({ length: daysInMonth }).map((_, i) => {
              const dayNum = i + 1;
              const m = String(month + 1).padStart(2, '0');
              const d = String(dayNum).padStart(2, '0');
              const dateStr = `${year}-${m}-${d}`;
              const isSelected = dateStr === selectedDate;
              const isToday = dateStr === todayStr;
              const isBeforeMin = minDateStr ? dateStr < minDateStr : false;
              const isAfterMax = maxDateStr ? dateStr > maxDateStr : false;
              const isDisabled = isBeforeMin || isAfterMax;

              return (
                <TouchableOpacity
                  key={dayNum}
                  style={tw`w-[14.28%] h-9 justify-center items-center ${isDisabled ? 'opacity-25' : ''}`}
                  onPress={() => !isDisabled && handleSelectDay(dayNum)}
                  disabled={isDisabled}
                >
                  <View style={tw`w-7 h-7 rounded-full justify-center items-center ${isSelected
                    ? 'bg-indigo-600'
                    : isToday
                      ? 'border border-indigo-500 bg-indigo-500/10'
                      : ''
                    }`}>
                    <Text style={tw`text-xs font-extrabold ${isSelected
                      ? 'text-white'
                      : isToday
                        ? 'text-indigo-500'
                        : isDisabled
                          ? (isDark ? 'text-slate-600' : 'text-slate-400')
                          : isDark
                            ? 'text-slate-200'
                            : 'text-slate-800'
                      }`}>
                      {dayNum}
                    </Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Quick Select Today Button */}
          {isTodayAllowed && (
            <View style={tw`mt-4 pt-3 border-t ${isDark ? 'border-slate-800' : 'border-slate-100'}`}>
              <TouchableOpacity
                style={tw`w-full py-2.5 rounded-xl bg-indigo-600 items-center shadow-sm`}
                onPress={() => {
                  onSelectDate(todayStr);
                  onClose();
                }}
              >
                <Text style={tw`text-xs font-black text-white uppercase`}>
                  {t('lines.today')}
                </Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
}

export default React.memo(DatePickerModal);
