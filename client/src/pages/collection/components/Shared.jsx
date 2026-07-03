import React from 'react';

export function InfoRow({ label, value, accent = false, large = false }) {
  return (
    <div className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-slate-800 last:border-0">
      <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide">{label}</span>
      <span className={`font-bold ${large ? 'text-base' : 'text-sm'} ${accent ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-800 dark:text-slate-200'}`}>
        {value}
      </span>
    </div>
  );
}

export function FieldWrapper({ label, icon: Icon, required, error, id, children }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
        {Icon && <Icon className="text-slate-400 dark:text-slate-500" size={13} />}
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
  `w-full px-4 py-3 rounded-xl border text-slate-800 dark:text-slate-100 text-sm transition-all duration-200 outline-none focus:ring-2 focus:border-transparent ${
    disabled
      ? 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 text-slate-400 dark:text-slate-500 cursor-not-allowed select-none'
      : error
      ? 'border-red-300 dark:border-red-500/80 bg-red-50 dark:bg-red-500/10 focus:ring-red-500/30'
      : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 focus:ring-blue-500'
  }`;

export const datePickerSx = (error, disabled = false) => ({
  '& .MuiOutlinedInput-root': {
    borderRadius: '12px',
    height: '48px',
    fontFamily: 'inherit',
    backgroundColor: disabled ? 'var(--bg-secondary)' : error ? '#fef2f2' : 'var(--bg-primary)',
    transition: 'all 200ms ease',
    '& fieldset': {
      borderColor: error ? '#fca5a5' : 'var(--border-primary)',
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
    '&.Mui-disabled': {
      backgroundColor: 'var(--bg-secondary)',
      '& fieldset': {
        borderColor: 'var(--border-primary) !important',
      },
    },
  },
  '& .MuiInputBase-input': {
    padding: '12px 16px',
    fontSize: '0.875rem',
    color: 'var(--text-primary)',
    WebkitTextFillColor: 'var(--text-primary)',
    fontFamily: 'inherit',
    '&.Mui-disabled': {
      WebkitTextFillColor: 'var(--text-muted) !important',
      color: 'var(--text-muted) !important',
    },
  },
  '& .MuiInputAdornment-root .MuiIconButton-root': {
    color: 'var(--text-muted)',
    padding: '4px',
    marginRight: '4px',
    '&:hover': { backgroundColor: 'transparent' },
    '&.Mui-disabled': {
      color: 'var(--text-muted)',
      opacity: 0.5,
    },
  },
});
