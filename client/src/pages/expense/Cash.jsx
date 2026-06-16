/* eslint-disable react-hooks/set-state-in-effect */
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import dayjs from 'dayjs';
import {
  Coins,
  ChevronLeft,
  Save,
  Banknote,
  Hash,
  Calendar,
  Building,
  Calculator
} from 'lucide-react';
import { useGetLinesQuery, useGetCashInHandQuery, useSaveCashInHandMutation } from '~services/apiSlice';
import { LineSelect } from '~components/forms';
import { FieldWrapper } from '../collection/components/Shared';

const DENOMINATIONS = [
  { value: 2000, label: '2000 *' },
  { value: 500, label: '500 *' },
  { value: 200, label: '200 *' },
  { value: 100, label: '100 *' },
  { value: 50, label: '50 *' },
  { value: 20, label: '20 *' },
  { value: 10, label: '10 *' },
  { value: 1, label: '1 *' }
];

const getNoteColor = (value) => {
  switch (value) {
    case 2000:
      return 'bg-pink-50 text-pink-700 border-pink-200';
    case 500:
      return 'bg-stone-50 text-stone-700 border-stone-300';
    case 200:
      return 'bg-orange-50 text-orange-700 border-orange-200';
    case 100:
      return 'bg-indigo-50 text-indigo-700 border-indigo-200';
    case 50:
      return 'bg-cyan-50 text-cyan-700 border-cyan-200';
    case 20:
      return 'bg-yellow-50 text-yellow-800 border-yellow-200';
    case 10:
      return 'bg-amber-50 text-amber-800 border-amber-200';
    case 1:
      return 'bg-yellow-50 text-amber-700 border-amber-300';
    default:
      return 'bg-slate-50 text-slate-700 border-slate-200';
  }
};

const compactDatePickerSx = (error, disabled = false) => ({
  '& .MuiOutlinedInput-root': {
    borderRadius: '8px',
    height: '38px',
    fontFamily: 'inherit',
    backgroundColor: disabled ? '#f8fafc' : error ? '#fef2f2' : '#ffffff',
    transition: 'all 200ms ease',
    '& fieldset': {
      borderColor: error ? '#fca5a5' : '#cbd5e1',
      borderRadius: '8px',
      transition: 'all 200ms ease',
    },
    '&:hover fieldset': { borderColor: error ? '#ef4444' : '#3b82f6' },
    '&.Mui-focused': {
      boxShadow: error
        ? '0 0 0 2px rgba(239,68,68,0.4)'
        : '0 0 0 2px rgba(59,130,246,0.4)',
    },
    '&.Mui-focused fieldset': {
      borderColor: error ? '#ef4444' : 'transparent',
      borderWidth: '1px',
    },
  },
  '& .MuiInputBase-input': {
    padding: '8px 12px',
    fontSize: '0.875rem',
    color: disabled ? '#94a3b8' : '#1e293b',
    fontFamily: 'inherit',
  },
  '& .MuiInputAdornment-root .MuiIconButton-root': {
    color: '#64748b',
    padding: '2px',
    marginRight: '2px',
    '&:hover': { backgroundColor: 'transparent' },
  },
});

export default function CashInHand() {
  const navigate = useNavigate();
  const { data: dbLines } = useGetLinesQuery();
  
  // Form State
  const [lineNo, setLineNo] = useState('');
  const [collectionDate, setCollectionDate] = useState(dayjs());

  const formattedDate = collectionDate ? collectionDate.format('YYYY-MM-DD') : '';
  const { data: cashData, isFetching: isFetchingCash } = useGetCashInHandQuery(
    { lineNumber: lineNo, date: formattedDate },
    { skip: !lineNo || !formattedDate }
  );

  const [saveCashInHand, { isLoading: isSaving }] = useSaveCashInHandMutation();
  
  // Denomination counts state (key: value, val: string of count)
  const [counts, setCounts] = useState(
    DENOMINATIONS.reduce((acc, d) => {
      acc[d.value] = '';
      return acc;
    }, {})
  );
  
  // Bank amount state
  const [bankAmount, setBankAmount] = useState('');
  
  const [errors, setErrors] = useState({});

  // Construct table rows with Bank Cash positioned before Coins 1 X
  const tableRows = React.useMemo(() => {
    const rows = [];
    DENOMINATIONS.forEach((d) => {
      rows.push({ type: 'denomination', ...d });
    });
    // Insert Bank Cash at the end (after all denominations)
    rows.push({ type: 'bank', label: 'BANK CASH' });
    return rows;
  }, []);

  // Parse lines for default selection
  const lineOptions = React.useMemo(() => {
    const rawLines = dbLines?.data || dbLines;
    return Array.isArray(rawLines)
      ? rawLines.map((l) => ({
          value: String(l.lineNumber),
          label: `${l.lineName} (${l.lineNumber})`,
        }))
      : [];
  }, [dbLines]);

  useEffect(() => {
    if (lineOptions.length > 0 && !lineNo) {
      setLineNo(lineOptions[0].value);
    }
  }, [lineOptions, lineNo]);

  // Handle count change
  const handleCountChange = (value, valString) => {
    // Only allow positive integers
    const clean = valString.replace(/\D/g, '');
    setCounts((prev) => ({
      ...prev,
      [value]: clean
    }));
  };

  // Calculations
  const denominationTotals = DENOMINATIONS.map((d) => {
    const count = parseInt(counts[d.value] || '0', 10);
    return {
      value: d.value,
      label: d.label,
      total: count * d.value
    };
  });

  const cashTotal = denominationTotals.reduce((sum, item) => sum + item.total, 0);
  const bankTotal = parseFloat(bankAmount || '0');
  const grandTotal = cashTotal + bankTotal;

  useEffect(() => {
    if (isFetchingCash) return;

    const entry = cashData?.data || cashData;
    if (entry && (entry.c2000 !== undefined || entry.bankAmount !== undefined)) {
      setCounts({
        2000: entry.c2000 > 0 ? String(entry.c2000) : '',
        500: entry.c500 > 0 ? String(entry.c500) : '',
        200: entry.c200 > 0 ? String(entry.c200) : '',
        100: entry.c100 > 0 ? String(entry.c100) : '',
        50: entry.c50 > 0 ? String(entry.c50) : '',
        20: entry.c20 > 0 ? String(entry.c20) : '',
        10: entry.c10 > 0 ? String(entry.c10) : '',
        1: entry.c1 > 0 ? String(entry.c1) : ''
      });
      setBankAmount(entry.bankAmount > 0 ? String(entry.bankAmount) : '');
    } else {
      setCounts(
        DENOMINATIONS.reduce((acc, d) => {
          acc[d.value] = '';
          return acc;
        }, {})
      );
      setBankAmount('');
    }
  }, [cashData, isFetchingCash]);

  // Handle Save
  const handleSave = async () => {
    const newErrors = {};
    if (!lineNo) newErrors.lineNo = 'Required';
    if (!collectionDate) newErrors.collectionDate = 'Required';

    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return;

    try {
      await saveCashInHand({
        lineNumber: lineNo,
        date: collectionDate.format('YYYY-MM-DD'),
        c2000: counts[2000] || '0',
        c500: counts[500] || '0',
        c200: counts[200] || '0',
        c100: counts[100] || '0',
        c50: counts[50] || '0',
        c20: counts[20] || '0',
        c10: counts[10] || '0',
        c1: counts[1] || '0',
        bankAmount: bankAmount || '0'
      }).unwrap();
      toast.success('Cash in Hand entry saved successfully!');
    } catch (err) {
      console.error(err);
      toast.error(err?.data?.message || 'Failed to save Cash in Hand entry');
    }
  };

  // Helper to format currency
  const formatCurrency = (val) => {
    return Number(val).toLocaleString('en-IN', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    });
  };

  return (
    <LocalizationProvider dateAdapter={AdapterDayjs}>
      <div className="bg-gradient-to-br from-slate-50 to-slate-100 p-2 sm:p-3 min-h-screen">
        <div className="max-w-2xl mx-auto">
          {/* Form Card */}
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
            {/* Header info */}
            <div className="flex items-center gap-2.5 px-4 py-2 border-b border-slate-100 bg-slate-50/60">
              <div className="bg-gradient-to-r from-emerald-500 to-teal-500 p-1.5 rounded-lg text-white">
                <Coins size={14} />
              </div>
              <div>
                <h2 className="text-xs font-bold text-slate-800">Cash Management</h2>
              </div>
            </div>

            <div className={`p-3 transition-opacity duration-200 ${isFetchingCash ? 'opacity-60 pointer-events-none' : ''}`}>
              {/* Date & Line Selectors */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3">
                <FieldWrapper label="Line No" icon={Hash} required error={errors.lineNo}>
                  <LineSelect
                    value={lineNo}
                    onChange={(e) => {
                      setLineNo(e.target.value);
                      setErrors((p) => ({ ...p, lineNo: undefined }));
                    }}
                    error={errors.lineNo}
                    placeholder="Select Line"
                    compact={true}
                  />
                </FieldWrapper>

                <FieldWrapper label="Date" icon={Calendar} required error={errors.collectionDate}>
                  <DatePicker
                    value={collectionDate}
                    format="DD/MM/YYYY"
                    onChange={(v) => {
                      setCollectionDate(v);
                      setErrors((p) => ({ ...p, collectionDate: undefined }));
                    }}
                    slotProps={{
                      textField: {
                        size: 'small',
                        fullWidth: true,
                        error: !!errors.collectionDate,
                        sx: compactDatePickerSx(errors.collectionDate),
                      },
                    }}
                  />
                </FieldWrapper>
              </div>

              {/* Denomination list */}
              <div className="border border-slate-200 rounded-xl overflow-hidden mb-3">
                <div className="grid grid-cols-12 bg-slate-50 text-slate-500 text-[10px] sm:text-xs font-bold uppercase tracking-wider px-3 py-1.5 border-b border-slate-200">
                  <div className="col-span-4 flex items-center">Denomination</div>
                  <div className="col-span-3 text-center flex items-center justify-center">Count / Value</div>
                  <div className="col-span-1 text-center flex items-center justify-center"></div>
                  <div className="col-span-4 text-right flex items-center justify-end">Total Amount (₹)</div>
                </div>

                <div className="divide-y divide-slate-100 bg-white">
                  {tableRows.map((row) => {
                    if (row.type === 'denomination') {
                      const rowTotal = (parseInt(counts[row.value] || '0', 10) * row.value);
                      return (
                        <div key={`denom-${row.value}`} className="grid grid-cols-12 px-3 py-1 items-center hover:bg-slate-50/50 transition-colors">
                          <div className="col-span-4 font-semibold text-slate-700 text-xs sm:text-sm flex items-center justify-between">
                            <span className={`px-2 py-0.5 rounded text-sm font-bold border ${getNoteColor(row.value)} shadow-2xs leading-none`}>
                              ₹{row.value}
                            </span>
                            <span className="text-slate-400 text-sm font-bold mr-1.5 translate-y-[2px] leading-none">*</span>
                          </div>
                          <div className="col-span-3">
                            <input
                              type="text"
                              inputMode="numeric"
                              value={counts[row.value]}
                              placeholder="0"
                              onChange={(e) => handleCountChange(row.value, e.target.value)}
                              className="w-full text-center px-2 py-0.5 rounded border border-slate-200 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all text-xs bg-slate-50/50"
                              style={{ height: '26px' }}
                            />
                          </div>
                          <div className="col-span-1 text-center text-slate-400 text-xs font-medium">
                            =
                          </div>
                          <div className="col-span-4 text-right font-bold text-slate-800 text-xs sm:text-sm">
                            {formatCurrency(rowTotal)}
                          </div>
                        </div>
                      );
                    } else {
                      const rowTotal = parseFloat(bankAmount || '0');
                      return (
                        <div key="row-bank" className="grid grid-cols-12 px-3 py-1 items-center hover:bg-slate-50/50 transition-colors">
                          <div className="col-span-4 font-semibold text-slate-700 text-xs sm:text-sm flex items-center gap-1.5">
                            <span className="w-5 h-5 rounded flex items-center justify-center bg-blue-50 text-blue-700 border border-blue-200 shadow-2xs">
                              <Building size={10} className="stroke-[2.5]" />
                            </span>
                            {row.label}
                          </div>
                          <div className="col-span-3">
                            <input
                              type="text"
                              inputMode="decimal"
                              value={bankAmount}
                              placeholder="0.00"
                              onChange={(e) => {
                                const val = e.target.value.replace(/[^\d.]/g, '');
                                setBankAmount(val);
                              }}
                              className="w-full text-center px-2 py-0.5 rounded border border-slate-200 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all text-xs bg-slate-50/50 font-semibold"
                              style={{ height: '26px' }}
                            />
                          </div>
                          <div className="col-span-1 text-center text-slate-400 text-xs font-medium">
                            =
                          </div>
                          <div className="col-span-4 text-right font-bold text-slate-800 text-xs sm:text-sm">
                            {formatCurrency(rowTotal)}
                          </div>
                        </div>
                      );
                    }
                  })}
                </div>
              </div>

              {/* Total Summary Panel */}
              <div className="bg-blue-50/60 border border-blue-100 rounded-xl p-2.5 flex flex-col sm:flex-row justify-between items-center gap-3 shadow-sm">
                <div className="flex items-center gap-2">
                  <div className="bg-blue-500/10 p-1.5 rounded-lg text-blue-600 border border-blue-200/50">
                    <Calculator size={16} className="stroke-[2.5]" />
                  </div>
                  <div>
                    <h3 className="text-[10px] font-bold uppercase tracking-widest text-slate-500">Total Calculation</h3>
                    <p className="text-[10px] text-slate-500 font-medium">Cash: ₹{formatCurrency(cashTotal)} | Bank: ₹{formatCurrency(bankTotal)}</p>
                  </div>
                </div>
                <div className="text-right flex items-center gap-2">
                  <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Grand Total:</span>
                  <span className="text-base sm:text-lg font-black text-blue-600">
                    ₹{formatCurrency(grandTotal)}
                  </span>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="mt-3 border-t border-slate-100 pt-3 flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => navigate(-1)}
                  className="flex items-center justify-center px-4 py-1.5 rounded-lg border border-slate-200 text-slate-700 font-semibold hover:bg-slate-50 transition-all text-xs cursor-pointer"
                >
                  Back
                </button>
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={isSaving || isFetchingCash}
                  className="flex items-center justify-center gap-1.5 px-5 py-1.5 rounded-lg bg-gradient-to-r from-emerald-500 to-teal-600 text-white font-semibold hover:from-emerald-600 hover:to-teal-700 transition-all shadow-md shadow-emerald-500/20 text-xs cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Save size={14} />
                  {isSaving ? 'Saving...' : 'Save'}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </LocalizationProvider>
  );
}
