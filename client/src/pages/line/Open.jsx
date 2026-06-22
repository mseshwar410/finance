import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Save, MapPin } from 'lucide-react';
import { useGetNextLineNumberQuery, useCreateLineMutation } from '~services/apiSlice';
import { toast } from 'sonner';
import { useForm, FormProvider } from 'react-hook-form';
import dayjs from 'dayjs';
import DatePickerField from '../account/components/DatePickerField';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';

export default function LineOpen() {
  const navigate = useNavigate();
  
  const { data: nextNumberData, isLoading, refetch } = useGetNextLineNumberQuery();
  const [createLine, { isLoading: isSubmitting }] = useCreateLineMutation();
  const lineNumber = nextNumberData?.data?.nextLineNumber || 1;
  const [lineName, setLineName] = useState('');
  
  const methods = useForm({
    defaultValues: {
      lineOpenDate: dayjs().format('DD-MM-YYYY')
    }
  });

  const { watch, setValue } = methods;
  const lineOpenDate = watch('lineOpenDate');

  const [lineType, setLineType] = useState('Daily');
  const [weeklyDay, setWeeklyDay] = useState('Sunday');
  const [lineEntryType, setLineEntryType] = useState('New');
  const [thittamType, setThittamType] = useState('Daily Thittam');
  
  const [errorMsg, setErrorMsg] = useState('');

  const handleBack = () => {
    navigate(-1);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!lineName.trim()) {
      toast.error('Line name is required');
      return;
    }

    setErrorMsg('');

    const formattedOpenDate = dayjs(lineOpenDate, 'DD-MM-YYYY').format('YYYY-MM-DD');

    const payload = {
      lineName,
      lineOpenDate: formattedOpenDate,
      lineType,
      lineEntryType,
      thittamType,
      weeklyDay: lineType === 'Weekly' ? weeklyDay : null
    };

    try {
      const resData = await createLine(payload).unwrap();

      toast.success(`Line created successfully! Line Number: ${resData?.data?.lineNumber}`);
      setLineName('');
      setValue('lineOpenDate', dayjs().format('DD-MM-YYYY'));
      // Fetch next line number again for subsequent entries
      refetch();
    } catch (err) {
      console.error(err);
      const errMsg = err?.data?.message || err.message || 'Failed to open line';
      setErrorMsg(errMsg);
      toast.error(errMsg);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-2 sm:p-4">
      <div className="max-w-4xl mx-auto flex flex-col gap-3">
        {/* Header */}
        <div className="bg-white rounded-xl sm:rounded-2xl shadow-sm p-3 border border-slate-200">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="bg-emerald-500 p-2 rounded-xl flex-shrink-0">
                <MapPin className="text-white" size={20} />
              </div>
              <div className="min-w-0">
                <h1 className="text-base sm:text-lg font-bold text-slate-800 leading-tight">Open New Line</h1>
                <p className="text-slate-500 text-[11px] sm:text-xs">Initialize a collection line with automatic numbering</p>
              </div>
            </div>
            <div>
              <button
                onClick={handleBack}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-300 text-slate-700 font-semibold hover:bg-slate-50 transition-all duration-200 shadow-sm text-xs sm:text-sm"
              >
                <ArrowLeft size={14} className="sm:w-4 sm:h-4" />
                Back
              </button>
            </div>
          </div>
        </div>

        {/* Error Message */}
        {errorMsg && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-3 text-red-600 text-xs sm:text-sm font-semibold flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse"></span>
            {errorMsg}
          </div>
        )}

        {/* Form Card */}
        <div className="bg-white rounded-xl sm:rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
          {isLoading ? (
            <div className="p-12 text-center">
              <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-emerald-500 mx-auto"></div>
              <p className="text-slate-500 mt-4 text-xs sm:text-sm">Fetching configuration...</p>
            </div>
          ) : (
            <LocalizationProvider dateAdapter={AdapterDayjs}>
              <FormProvider {...methods}>
                <form onSubmit={handleSubmit} className="p-4 sm:p-6 md:p-8 space-y-6">
              <div>
                <h2 className="text-base sm:text-lg font-semibold text-slate-800 mb-1">Line Details</h2>
                <p className="text-xs text-slate-500">Provide line, schedule, and scheme details below</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
                {/* Line Number (Auto filled / Read Only) */}
                <div>
                  <label className="block text-xs sm:text-sm font-semibold text-slate-700 mb-1.5">
                    Line Number (Auto-filled)
                  </label>
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400 font-mono">
                      #
                    </span>
                    <input
                      type="number"
                      value={lineNumber}
                      disabled
                      className="w-full pl-8 pr-4 py-2 sm:py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm bg-slate-100 font-bold text-slate-600 font-mono outline-none cursor-not-allowed"
                    />
                  </div>
                  <p className="text-[10px] text-slate-400 mt-1">Automatically computed next available number</p>
                </div>

                {/* Line Name */}
                <div>
                  <label className="block text-xs sm:text-sm font-semibold text-slate-700 mb-1.5">
                    Line Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={lineName}
                    onChange={(e) => setLineName(e.target.value)}
                    placeholder="e.g. West Coast Route 1"
                    className="w-full px-3.5 py-2 sm:py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none transition-all duration-200 text-xs sm:text-sm bg-slate-50 text-slate-800"
                  />
                </div>

                {/* Line Open Date */}
                <DatePickerField
                  name="lineOpenDate"
                  label="Line Open Date"
                  compact
                />

                {/* Line Type */}
                <div>
                  <label className="block text-xs sm:text-sm font-semibold text-slate-700 mb-1.5">
                    Line Type <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={lineType}
                    onChange={(e) => {
                      const val = e.target.value;
                      setLineType(val);
                      if (val === 'Weekly') {
                        setThittamType('Weekly Thittam');
                      } else if (val === 'Monthly') {
                        setThittamType('Monthly Thittam');
                      } else {
                        setThittamType('Daily Thittam');
                      }
                    }}
                    className="w-full px-3.5 py-2 sm:py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none transition-all duration-200 text-xs sm:text-sm bg-white text-slate-800"
                  >
                    <option value="Daily">Daily</option>
                    <option value="Weekly">Weekly</option>
                    <option value="Monthly">Monthly</option>
                  </select>
                </div>

                {lineType === 'Weekly' && (
                  <div>
                    <label className="block text-xs sm:text-sm font-semibold text-slate-700 mb-1.5">
                      Weekly Collection Day <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={weeklyDay}
                      onChange={(e) => setWeeklyDay(e.target.value)}
                      className="w-full px-3.5 py-2 sm:py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none transition-all duration-200 text-xs sm:text-sm bg-white text-slate-800"
                    >
                      <option value="Sunday">Sunday</option>
                      <option value="Monday">Monday</option>
                      <option value="Tuesday">Tuesday</option>
                      <option value="Wednesday">Wednesday</option>
                      <option value="Thursday">Thursday</option>
                      <option value="Friday">Friday</option>
                      <option value="Saturday">Saturday</option>
                    </select>
                  </div>
                )}

                {/* Line Entry Type */}
                <div>
                  <label className="block text-xs sm:text-sm font-semibold text-slate-700 mb-1.5">
                    Line Entry Type <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={lineEntryType}
                    onChange={(e) => setLineEntryType(e.target.value)}
                    className="w-full px-3.5 py-2 sm:py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none transition-all duration-200 text-xs sm:text-sm bg-white text-slate-800"
                  >
                    <option value="New">New</option>
                    <option value="Old">Old</option>
                  </select>
                </div>

                {/* Line Thittam Type */}
                <div>
                  <label className="block text-xs sm:text-sm font-semibold text-slate-700 mb-1.5">
                    Line Thittam Type <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={thittamType}
                    onChange={(e) => setThittamType(e.target.value)}
                    className="w-full px-3.5 py-2 sm:py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none transition-all duration-200 text-xs sm:text-sm bg-white text-slate-800"
                  >
                    <option value="Daily Thittam">Daily Thittam</option>
                    <option value="Weekly Thittam">Weekly Thittam</option>
                    <option value="Monthly Thittam">Monthly Thittam</option>
                    <option value="Group Thittam">Group Thittam</option>
                  </select>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="pt-4 border-t border-slate-100 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={handleBack}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-all duration-200 shadow-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex items-center gap-2 px-5 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-green-600 text-white font-semibold hover:from-emerald-600 hover:to-green-700 transition-all duration-200 shadow-md shadow-emerald-500/20 text-xs sm:text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Save size={16} />
                  {isSubmitting ? 'Opening Line...' : 'Open Line'}
                </button>
              </div>
            </form>
          </FormProvider>
        </LocalizationProvider>
      )}
        </div>
      </div>
    </div>
  );
}
