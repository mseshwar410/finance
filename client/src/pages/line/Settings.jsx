import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { ArrowLeft, Save, Sliders, Percent, DollarSign, Calendar, Layers, CheckCircle2, AlertCircle, Info, RefreshCw, ChevronDown } from 'lucide-react';
import { useGetLinesQuery, useUpdateLineSettingsMutation } from '~services/apiSlice';
import { useLanguage } from '../../contexts/LanguageContext';

export default function LineSettings() {
  const navigate = useNavigate();
  const { t } = useLanguage();

  const { data: dbLines, isLoading: isLoadingLines, refetch } = useGetLinesQuery();
  const [updateLineSettings, { isLoading: isSaving }] = useUpdateLineSettingsMutation();

  const rawLines = useMemo(() => dbLines?.data || dbLines || [], [dbLines]);

  // Strict rule: Only active lines are selectable
  const activeLines = useMemo(() => {
    if (!Array.isArray(rawLines)) return [];
    return rawLines.filter((l) => (l.status || 'ACTIVE') === 'ACTIVE');
  }, [rawLines]);

  const [selectedLineNumber, setSelectedLineNumber] = useState('');

  // Selected line object
  const currentLine = useMemo(() => {
    if (!selectedLineNumber || !Array.isArray(activeLines)) return null;
    return activeLines.find((l) => String(l.lineNumber) === String(selectedLineNumber)) || null;
  }, [selectedLineNumber, activeLines]);

  // Form states
  const [interestPerHundred, setInterestPerHundred] = useState('');
  const [processingFee, setProcessingFee] = useState('');
  const [noOfDues, setNoOfDues] = useState('');
  const [overdueDays, setOverdueDays] = useState('');

  // Auto-select first active line when lines load
  useEffect(() => {
    if (activeLines.length > 0 && !selectedLineNumber) {
      setSelectedLineNumber(String(activeLines[0].lineNumber));
    }
  }, [activeLines, selectedLineNumber]);

  // Synchronize form values whenever the selected line changes
  useEffect(() => {
    if (currentLine) {
      setInterestPerHundred(currentLine.interestPerHundred !== null && currentLine.interestPerHundred !== undefined ? String(currentLine.interestPerHundred) : '0');
      setProcessingFee(currentLine.processingFee !== null && currentLine.processingFee !== undefined ? String(currentLine.processingFee) : '0');
      setNoOfDues(currentLine.noOfDues !== null && currentLine.noOfDues !== undefined ? String(currentLine.noOfDues) : '100');
      setOverdueDays(currentLine.overdueDays !== null && currentLine.overdueDays !== undefined ? String(currentLine.overdueDays) : '100');
    }
  }, [currentLine]);

  const handleReset = () => {
    if (currentLine) {
      setInterestPerHundred(currentLine.interestPerHundred !== null && currentLine.interestPerHundred !== undefined ? String(currentLine.interestPerHundred) : '0');
      setProcessingFee(currentLine.processingFee !== null && currentLine.processingFee !== undefined ? String(currentLine.processingFee) : '0');
      setNoOfDues(currentLine.noOfDues !== null && currentLine.noOfDues !== undefined ? String(currentLine.noOfDues) : '100');
      setOverdueDays(currentLine.overdueDays !== null && currentLine.overdueDays !== undefined ? String(currentLine.overdueDays) : '100');
      toast.info(t('reset') || 'Values reset to current settings');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedLineNumber) {
      toast.error(t('msg-select-line-first') || 'Please select a line first.');
      return;
    }

    const payload = {
      lineNumber: Number(selectedLineNumber),
      interestPerHundred: interestPerHundred !== '' ? Number(interestPerHundred) : 0,
      processingFee: processingFee !== '' ? Number(processingFee) : 0,
      noOfDues: noOfDues !== '' ? parseInt(noOfDues, 10) : 100,
      overdueDays: overdueDays !== '' ? parseInt(overdueDays, 10) : 100,
    };

    if (payload.interestPerHundred < 0) {
      toast.error('Interest per hundred cannot be negative');
      return;
    }
    if (payload.processingFee < 0) {
      toast.error('Processing fee cannot be negative');
      return;
    }
    if (payload.noOfDues <= 0) {
      toast.error('Number of dues must be greater than zero');
      return;
    }
    if (payload.overdueDays <= 0) {
      toast.error('Overdue days must be greater than zero');
      return;
    }

    try {
      await updateLineSettings(payload).unwrap();
      toast.success(t('msg-line-settings-updated') || 'Line settings updated successfully');
      refetch();
    } catch (err) {
      console.error(err);
      toast.error(err?.data?.message || err?.message || 'Failed to update line settings');
    }
  };

  // Preview calculation for ₹1,000 principal
  const sampleLoan = 1000;
  const sampleInterest = Math.round((sampleLoan / 100) * (parseFloat(interestPerHundred) || 0));
  const sampleProcessing = Math.round((sampleLoan / 100) * (parseFloat(processingFee) || 0));
  const sampleTotal = sampleLoan + sampleInterest;
  const sampleDueCount = parseInt(noOfDues, 10) || 1;
  const sampleDueAmount = Math.round(sampleTotal / sampleDueCount);

  return (
    <div className="p-3 sm:p-4 md:p-6 max-w-6xl mx-auto space-y-5">
      {/* Header bar */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-xs p-4 sm:p-5 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors text-slate-600 dark:text-slate-300"
            title="Back"
          >
            <ArrowLeft size={20} />
          </button>
          <div className="bg-gradient-to-br from-indigo-500 to-purple-600 p-2.5 rounded-xl text-white shadow-sm shadow-indigo-500/20">
            <Sliders size={22} />
          </div>
          <div>
            <h1 className="text-lg sm:text-xl font-bold text-slate-800 dark:text-slate-100 leading-tight">
              {t('line-settings') || 'Line Settings'}
            </h1>
            <p className="text-slate-500 dark:text-slate-400 text-xs sm:text-sm">
              {t('line-settings-desc') || 'Configure default loan parameters for each line (Active lines only)'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            {activeLines.length} {t('active-lines') || 'Active Lines'}
          </span>
          <button
            type="button"
            onClick={() => refetch()}
            className="p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors border border-slate-200 dark:border-slate-700"
            title="Refresh"
          >
            <RefreshCw size={16} />
          </button>
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Left 2 Cols: Form */}
        <div className="lg:col-span-2 space-y-5">
          <form onSubmit={handleSubmit} className="bg-white dark:bg-slate-900 rounded-2xl shadow-xs border border-slate-200 dark:border-slate-800 p-5 space-y-6">
            {/* Active Line Selector */}
            <div>
              <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
                {t('select-active-line') || 'Select Active Line'} <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <select
                  value={selectedLineNumber}
                  onChange={(e) => setSelectedLineNumber(e.target.value)}
                  disabled={isLoadingLines || activeLines.length === 0}
                  className="w-full px-4 py-3 pr-10 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 font-medium text-sm focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none appearance-none transition-all"
                >
                  {isLoadingLines ? (
                    <option value="">Loading lines...</option>
                  ) : activeLines.length === 0 ? (
                    <option value="">No active lines available</option>
                  ) : (
                    activeLines.map((line) => (
                      <option key={line.lineNumber} value={String(line.lineNumber)}>
                        Line {line.lineNumber}: {line.lineName} ({line.lineType} - {line.thittamType})
                      </option>
                    ))
                  )}
                </select>
                <ChevronDown className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={18} />
              </div>
              <p className="mt-1.5 text-xs text-slate-400 dark:text-slate-500 flex items-center gap-1">
                <CheckCircle2 size={13} className="text-emerald-500" />
                <span>{t('active-lines-only') || 'Only active lines can be configured in this section.'}</span>
              </p>
            </div>

            {/* Selected Line Snapshot Badge */}
            {currentLine && (
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/60 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-slate-700 dark:text-slate-200">{currentLine.lineName}</span>
                  <span className="px-2 py-0.5 rounded-md bg-indigo-100 dark:bg-indigo-900/40 text-indigo-700 dark:text-indigo-300 font-semibold">
                    Line #{currentLine.lineNumber}
                  </span>
                </div>
                <div className="flex items-center gap-3 text-slate-500 dark:text-slate-400">
                  <span>Type: <strong className="text-slate-700 dark:text-slate-300">{currentLine.lineType}</strong></span>
                  <span>Scheme: <strong className="text-slate-700 dark:text-slate-300">{currentLine.thittamType}</strong></span>
                  <span className="px-2 py-0.5 rounded-full bg-green-100 dark:bg-green-900/40 text-green-700 dark:text-green-300 font-bold">
                    {currentLine.status || 'ACTIVE'}
                  </span>
                </div>
              </div>
            )}

            {/* Default Parameters Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              {/* Interest Per Hundred */}
              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 hover:border-indigo-200 dark:hover:border-indigo-800 transition-all space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                    <Percent size={15} className="text-indigo-500" />
                    <span>{t('interest-per-hundred') || 'Interest Per Hundred'}</span>
                  </label>
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400">
                    ₹ / 100
                  </span>
                </div>
                <div className="relative">
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={interestPerHundred}
                    onChange={(e) => setInterestPerHundred(e.target.value)}
                    placeholder="0"
                    disabled={!currentLine}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 font-semibold focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all"
                  />
                </div>
                <p className="text-[11px] text-slate-400 dark:text-slate-500">
                  வட்டி (நூற்றுக்கு) — e.g., 10 means ₹10 interest for every ₹100 of loan.
                </p>
              </div>

              {/* Processing Fee Per Hundred */}
              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 hover:border-indigo-200 dark:hover:border-indigo-800 transition-all space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                    <DollarSign size={15} className="text-emerald-500" />
                    <span>{t('processing-fee-per-hundred') || 'Processing Fee Per Hundred'}</span>
                  </label>
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400">
                    ₹ / 100
                  </span>
                </div>
                <div className="relative">
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={processingFee}
                    onChange={(e) => setProcessingFee(e.target.value)}
                    placeholder="0"
                    disabled={!currentLine}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 font-semibold focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none transition-all"
                  />
                </div>
                <p className="text-[11px] text-slate-400 dark:text-slate-500">
                  செயலாக்கக் கட்டணம் (நூற்றுக்கு) — e.g., 2 means ₹2 processing fee for every ₹100 of loan.
                </p>
              </div>

              {/* Number of Dues */}
              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 hover:border-indigo-200 dark:hover:border-indigo-800 transition-all space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                    <Layers size={15} className="text-blue-500" />
                    <span>{t('number-of-dues') || 'Number of Dues'}</span>
                  </label>
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400">
                    Dues
                  </span>
                </div>
                <div className="relative">
                  <input
                    type="number"
                    min="1"
                    step="1"
                    value={noOfDues}
                    onChange={(e) => setNoOfDues(e.target.value)}
                    placeholder="100"
                    disabled={!currentLine}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 font-semibold focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all"
                  />
                </div>
                <p className="text-[11px] text-slate-400 dark:text-slate-500">
                  தவணைகள் எண்ணிக்கை — Default installment count (e.g. 100).
                </p>
              </div>

              {/* Overdue Days */}
              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 hover:border-indigo-200 dark:hover:border-indigo-800 transition-all space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                    <Calendar size={15} className="text-amber-500" />
                    <span>{t('overdue-days') || 'Overdue Days'}</span>
                  </label>
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400">
                    Days
                  </span>
                </div>
                <div className="relative">
                  <input
                    type="number"
                    min="1"
                    step="1"
                    value={overdueDays}
                    onChange={(e) => setOverdueDays(e.target.value)}
                    placeholder="100"
                    disabled={!currentLine}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 font-semibold focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 outline-none transition-all"
                  />
                </div>
                <p className="text-[11px] text-slate-400 dark:text-slate-500">
                  காலாவதி நாட்கள் — Grace period before flagging as overdue.
                </p>
              </div>
            </div>

            {/* Buttons */}
            <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={handleReset}
                disabled={!currentLine || isSaving}
                className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold text-xs sm:text-sm transition-all"
              >
                {t('reset') || 'Reset'}
              </button>
              <button
                type="submit"
                disabled={!currentLine || isSaving}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white font-semibold text-xs sm:text-sm shadow-sm transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isSaving ? (
                  <>
                    <RefreshCw size={15} className="animate-spin" />
                    <span>Saving...</span>
                  </>
                ) : (
                  <>
                    <Save size={15} />
                    <span>{t('save') || 'Save Settings'}</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>

        {/* Right 1 Col: Live Preview & Guidelines */}
        <div className="space-y-5">
          {/* Live Calculation Preview Card */}
          <div className="bg-gradient-to-br from-indigo-900 to-slate-900 text-white rounded-2xl p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-indigo-800/80 pb-3">
              <span className="text-xs uppercase tracking-wider text-indigo-300 font-semibold">Live Simulation</span>
              <span className="text-[11px] px-2 py-0.5 rounded-full bg-indigo-800/80 text-indigo-200">
                Sample Loan: ₹{sampleLoan.toLocaleString()}
              </span>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="flex justify-between items-center text-slate-300">
                <span>Interest Per Hundred:</span>
                <span className="font-bold text-white">₹{interestPerHundred || 0}</span>
              </div>
              <div className="flex justify-between items-center text-slate-300">
                <span>Calculated Interest:</span>
                <span className="font-bold text-amber-300">₹{sampleInterest.toLocaleString()}</span>
              </div>
              <div className="flex justify-between items-center text-slate-300">
                <span>Processing Fee Per Hundred:</span>
                <span className="font-bold text-white">₹{processingFee || 0}</span>
              </div>
              <div className="flex justify-between items-center text-slate-300">
                <span>Calculated Processing Fee:</span>
                <span className="font-bold text-emerald-300">₹{sampleProcessing.toLocaleString()}</span>
              </div>
              <div className="flex justify-between items-center text-slate-300">
                <span>Number of Dues:</span>
                <span className="font-bold text-white">{sampleDueCount}</span>
              </div>
              <div className="pt-2 border-t border-indigo-800/80 flex justify-between items-center text-sm font-bold">
                <span className="text-indigo-200">Per Due Amount:</span>
                <span className="text-emerald-400 text-base">₹{sampleDueAmount.toLocaleString()}</span>
              </div>
            </div>
          </div>

          {/* Behavior Guidelines Card */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <Info size={15} className="text-indigo-500" />
              <span>How Defaults Work</span>
            </h3>
            <ul className="text-xs text-slate-600 dark:text-slate-300 space-y-2.5 leading-relaxed">
              <li className="flex items-start gap-2">
                <span className="text-indigo-500 font-bold">•</span>
                <span><strong>Active Lines Filter:</strong> Only active lines are selectable in this section and in the Account Opening form.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-indigo-500 font-bold">•</span>
                <span><strong>Auto-Population:</strong> When opening a new account and selecting this line, these parameters will automatically pre-fill into the form.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-indigo-500 font-bold">•</span>
                <span><strong>Manual Edits:</strong> Loan officers can still manually override or fine-tune any values during account creation.</span>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
