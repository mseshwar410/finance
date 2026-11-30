import React from 'react';
import { useController } from 'react-hook-form';
import { useGetLinesQuery } from '~services/apiSlice';
import { ChevronDown, AlertCircle, CheckCircle2 } from 'lucide-react';

export default function LineSelect({
  name,
  label,
  value,
  onChange,
  error,
  required = false,
  disabled = false,
  placeholder = 'Select Line',
  includeAllOption = false,
  className = '',
  icon: Icon,
  compact = false,
  onlyActive = false,
  ...props
}) {
  const { data: dbLines, isLoading } = useGetLinesQuery(undefined, { skip: disabled });

  const rawLines = dbLines?.data || dbLines;
  const filteredLines = Array.isArray(rawLines)
    ? rawLines.filter((l) => !onlyActive || (l.status || 'ACTIVE') === 'ACTIVE')
    : [];
  const lineOptions = filteredLines.map((l) => ({
    value: String(l.lineNumber),
    label: `${l.lineName} (${l.lineNumber})`,
  }));

  let field = { value, onChange };
  let hasError = !!error;
  let errorMsg = typeof error === 'string' ? error : '';
  let hasSuccess = false;

  // If name is provided, hook into react-hook-form controller context
  if (name) {
    try {
      const controller = useController({
        name,
        rules: { required }
      });
      field = controller.field;
      const isTouched = controller.fieldState.isTouched;
      const isSubmitted = controller.formState.isSubmitted;
      hasError = controller.fieldState.error && (isTouched || isSubmitted);
      errorMsg = controller.fieldState.error?.message || '';
      hasSuccess = !controller.fieldState.error && field.value && field.value !== '';
    } catch (e) {
      console.warn('LineSelect useController failed. Using standard props.', e);
    }
  }

  return (
    <div className={className}>
      {label && (
        <label className={`block font-medium text-slate-700 dark:text-slate-300 flex items-center gap-1.5 ${compact ? 'text-xs mb-1.5' : 'text-sm mb-2 gap-2'}`}>
          {Icon && <Icon className="text-slate-400 dark:text-slate-500" size={compact ? 13 : 16} />}
          <span>{label}</span>
          {required && <span className="text-red-500">*</span>}
          {hasSuccess && <CheckCircle2 className="text-green-500" size={compact ? 13 : 16} />}
          {hasError && <AlertCircle className="text-red-500" size={compact ? 13 : 16} />}
        </label>
      )}

      <div className="relative">
        <select
          {...field}
          {...props}
          disabled={disabled || isLoading}
          className={`w-full ${compact ? 'px-3 py-2 pr-8 rounded-lg text-sm' : 'px-4 py-3 pr-10 rounded-xl'} border text-slate-800 dark:text-slate-100 transition-all duration-200 appearance-none ${
            hasError
              ? 'border-red-200 dark:border-red-500/80 bg-red-50/30 dark:bg-red-500/10 focus:ring-2 focus:ring-red-500/20 focus:border-red-500'
              : hasSuccess
              ? 'border-green-200 dark:border-green-950/40 bg-green-50/50 dark:bg-green-950/15 focus:ring-2 focus:ring-green-500/20 focus:border-green-500'
              : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500'
          } ${disabled || isLoading ? 'bg-gray-100 dark:bg-slate-800 cursor-not-allowed opacity-70' : ''}`}
        >
          <option value="" disabled hidden className="bg-white dark:bg-slate-900 text-slate-500 dark:text-slate-400">{isLoading ? 'Loading Lines...' : placeholder}</option>
          {includeAllOption && <option value="all" className="bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100">All Lines</option>}
          {lineOptions.map((o) => (
            <option className="bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100" key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <ChevronDown className="absolute right-3 top-1/2 transform -translate-y-1/2 text-slate-400 pointer-events-none" size={16} />
        {compact && hasError && errorMsg && (
          <span className="absolute top-full left-0 mt-0.5 text-[11px] text-red-500 font-semibold whitespace-nowrap bg-white dark:bg-slate-900 px-1.5 py-0.5 rounded-md shadow-xs border border-red-100 dark:border-red-900/30 z-10 flex items-center gap-1">
            <AlertCircle size={10} />
            {errorMsg}
          </span>
        )}
      </div>

      {!compact && hasError && errorMsg && (
        <p className="mt-1 text-xs text-red-600 dark:text-red-400 flex items-center gap-1">
          <AlertCircle size={14} />
          {errorMsg}
        </p>
      )}
    </div>
  );
}
