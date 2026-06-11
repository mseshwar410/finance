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
import { useGetLinesQuery } from '~services/apiSlice';
import { LineSelect } from '~components/forms';
import { FieldWrapper, datePickerSx } from '../collection/components/Shared';

const DENOMINATIONS = [
  { value: 2000, label: '2000 X' },
  { value: 500, label: '500 X' },
  { value: 200, label: '200 X' },
  { value: 100, label: '100 X' },
  { value: 50, label: '50 X' },
  { value: 20, label: '20 X' },
  { value: 10, label: '10 X' },
  { value: 1, label: 'COINS 1 X' }
];

export default function CashInHand() {
  const navigate = useNavigate();
  const { data: dbLines } = useGetLinesQuery();
  
  // Form State
  const [lineNo, setLineNo] = useState('');
  const [collectionDate, setCollectionDate] = useState(dayjs());
  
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

  // Parse lines for default selection
  const rawLines = dbLines?.data || dbLines;
  const lineOptions = Array.isArray(rawLines)
    ? rawLines.map((l) => ({
        value: String(l.lineNumber),
        label: `${l.lineName} (${l.lineNumber})`,
      }))
    : [];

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

  // Handle Save
  const handleSave = () => {
    const newErrors = {};
    if (!lineNo) newErrors.lineNo = 'Required';
    if (!collectionDate) newErrors.collectionDate = 'Required';

    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return;

    // Simulate saving
    toast.success('Cash in Hand entry saved successfully!');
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
      <div className="bg-gradient-to-br from-slate-50 to-slate-100 p-3 sm:p-4 md:p-6 min-h-screen">
        <div className="max-w-3xl mx-auto">
      

          {/* Form Card */}
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
            {/* Header info */}
            <div className="flex items-center gap-2.5 px-5 py-3 border-b border-slate-100 bg-slate-50/60">
              <div className="bg-gradient-to-r from-emerald-500 to-teal-500 p-2 rounded-xl text-white">
                <Coins size={16} />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-800">Cash Management</h2>
                <p className="text-slate-400 text-xs">Enter denomination counts and bank cash details</p>
              </div>
            </div>

            <div className="p-4 sm:p-5">
              {/* Date & Line Selectors */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
                <FieldWrapper label="Line No" icon={Hash} required error={errors.lineNo}>
                  <LineSelect
                    value={lineNo}
                    onChange={(e) => {
                      setLineNo(e.target.value);
                      setErrors((p) => ({ ...p, lineNo: undefined }));
                    }}
                    error={errors.lineNo}
                    placeholder="Select Line"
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
                        sx: datePickerSx(errors.collectionDate),
                      },
                    }}
                  />
                </FieldWrapper>
              </div>

              {/* Denomination list */}
              <div className="border border-slate-200 rounded-xl overflow-hidden mb-6">
                <div className="grid grid-cols-12 bg-slate-50 text-slate-500 text-[11px] sm:text-xs font-bold uppercase tracking-wider px-3 py-2 border-b border-slate-200">
                  <div className="col-span-4 flex items-center">Denomination</div>
                  <div className="col-span-3 text-center flex items-center justify-center">Count</div>
                  <div className="col-span-1 text-center flex items-center justify-center"></div>
                  <div className="col-span-4 text-right flex items-center justify-end">Total Amount (₹)</div>
                </div>

                <div className="divide-y divide-slate-100">
                  {DENOMINATIONS.map((d) => {
                    const rowTotal = (parseInt(counts[d.value] || '0', 10) * d.value);
                    return (
                      <div key={d.value} className="grid grid-cols-12 px-3 py-2.5 items-center hover:bg-slate-50/50 transition-colors">
                        <div className="col-span-4 font-semibold text-slate-700 text-xs sm:text-sm">
                          {d.label}
                        </div>
                        <div className="col-span-3">
                          <input
                            type="text"
                            inputMode="numeric"
                            value={counts[d.value]}
                            placeholder="0"
                            onChange={(e) => handleCountChange(d.value, e.target.value)}
                            className="w-full text-center px-2 py-1.5 rounded-lg border border-slate-200 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all text-xs sm:text-sm bg-slate-50/50"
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
                  })}
                </div>
              </div>

              {/* Bank Amount */}
              <div className="mb-6">
                <FieldWrapper label="Bank Cash" icon={Building}>
                  <div className="relative">
                    <input
                      type="text"
                      inputMode="decimal"
                      value={bankAmount}
                      placeholder="0.00"
                      onChange={(e) => {
                        const val = e.target.value.replace(/[^\d.]/g, '');
                        setBankAmount(val);
                      }}
                      className="w-full pl-4 pr-12 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all text-xs sm:text-sm font-semibold bg-slate-50/30"
                    />
                    <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                      ₹
                    </span>
                  </div>
                </FieldWrapper>
              </div>

              {/* Total Summary Panel */}
              <div className="bg-blue-50/60 border border-blue-100 rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row justify-between items-center gap-4 shadow-sm">
                <div className="flex items-center gap-3">
                  <div className="bg-blue-500/10 p-2.5 rounded-xl text-blue-600 border border-blue-200/50">
                    <Calculator size={20} className="stroke-[2.5]" />
                  </div>
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-widest text-slate-500">Total Calculation</h3>
                    <p className="text-[10px] sm:text-xs text-slate-500 mt-0.5 font-medium">Cash: ₹{formatCurrency(cashTotal)} | Bank: ₹{formatCurrency(bankTotal)}</p>
                  </div>
                </div>
                <div className="text-right sm:text-right">
                  <div className="text-[10px] sm:text-xs font-semibold text-slate-400 uppercase tracking-wider">Grand Total</div>
                  <div className="text-xl sm:text-2xl font-black text-blue-600">
                    ₹{formatCurrency(grandTotal)}
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="mt-6 border-t border-slate-100 pt-5 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => navigate(-1)}
                  className="flex items-center justify-center gap-1.5 px-4.5 py-2.5 rounded-xl border border-slate-200 text-slate-700 font-semibold hover:bg-slate-50 transition-all text-xs sm:text-sm cursor-pointer"
                >
                  Back
                </button>
                <button
                  type="button"
                  onClick={handleSave}
                  className="flex items-center justify-center gap-1.5 px-7 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 text-white font-semibold hover:from-emerald-600 hover:to-teal-700 transition-all shadow-md shadow-emerald-500/20 text-xs sm:text-sm cursor-pointer"
                >
                  <Save size={16} />
                  Save
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </LocalizationProvider>
  );
}
