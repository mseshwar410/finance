import React from 'react';

export function InfoRow({ label, value, accent = false, large = false }) {
  return (
    <div className="flex items-center justify-between py-2 border-b border-slate-100 last:border-0">
      <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">{label}</span>
      <span className={`font-bold ${large ? 'text-base' : 'text-sm'} ${accent ? 'text-emerald-600' : 'text-slate-800'}`}>
        {value}
      </span>
    </div>
  );
}

export function FieldWrapper({ label, icon: Icon, required, error, id, children }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
        {Icon && <Icon className="text-slate-400" size={13} />}
        <span>{label}</span>
        {required && <span className="text-red-500">*</span>}
      </label>
      {children}
      {error && (
        <p className="text-xs text-red-500 flex items-center gap-1 mt-0.5">
          <span>⚠</span> {error}
        </p>
      )}
    </div>
  );
}

export const inputClass = (error, disabled = false) =>
  `w-full px-4 py-3 rounded-xl border text-slate-800 text-sm transition-all duration-200 outline-none focus:ring-2 focus:border-transparent ${
    disabled
      ? 'border-slate-200 bg-slate-50 text-slate-400 cursor-not-allowed select-none'
      : error
      ? 'border-red-300 bg-red-50 focus:ring-red-400'
      : 'border-slate-300 bg-white focus:ring-blue-500'
  }`;

export const datePickerSx = (error, disabled = false) => ({
  '& .MuiOutlinedInput-root': {
    borderRadius: '12px',
    height: '48px',
    fontFamily: 'inherit',
    backgroundColor: disabled ? '#f8fafc' : error ? '#fef2f2' : '#ffffff',
    transition: 'all 200ms ease',
    '& fieldset': {
      borderColor: error ? '#fca5a5' : '#cbd5e1',
      borderRadius: '12px',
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
    padding: '12px 16px',
    fontSize: '0.875rem',
    color: disabled ? '#94a3b8' : '#1e293b',
    fontFamily: 'inherit',
  },
  '& .MuiInputAdornment-root .MuiIconButton-root': {
    color: '#64748b',
    padding: '4px',
    marginRight: '4px',
    '&:hover': { backgroundColor: 'transparent' },
  },
});
