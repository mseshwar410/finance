import React from 'react';
import { useController } from 'react-hook-form';
import { AlertCircle, CheckCircle2, ChevronDown } from 'lucide-react';

const SelectField = ({
  name,
  label,
  required = false,
  disabled = false,
  className = '',
  icon: Icon,
  children,
  options = [],
  compact = false,
  ...props
}) => {
  const {
    field,
    fieldState: { error, isTouched },
    formState: { isSubmitted }
  } = useController({
    name,
    rules: { required }
  });

  const hasError = error && (isTouched || isSubmitted);
  const hasSuccess = !error && field.value && field.value !== '' && (isTouched || isSubmitted);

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
          disabled={disabled}
          className={`w-full ${compact ? 'px-3 py-2 pr-8 rounded-lg text-sm' : 'px-4 py-3 pr-10 rounded-xl'} border text-slate-800 dark:text-slate-100 bg-white dark:bg-slate-900 transition-all duration-200 appearance-none ${
            hasError
              ? 'border-red-300 dark:border-red-500/80 bg-red-50 dark:bg-red-500/10 focus:ring-2 focus:ring-red-500 focus:border-red-500'
              : hasSuccess
              ? 'border-green-300 dark:border-green-950/40 bg-green-50 dark:bg-green-950/15 focus:ring-2 focus:ring-green-500 focus:border-green-500'
              : 'border-slate-300 dark:border-slate-700 focus:ring-2 focus:ring-blue-500 focus:border-transparent'
          } ${disabled ? 'bg-gray-100 dark:bg-slate-800 cursor-not-allowed opacity-70' : ''}`}
        >
          {options.map((option, index) => (
            <option className="bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100" key={index} value={option.value || option}>
              {option.label || option}
            </option>
          ))}
          {children}
        </select>

        <ChevronDown className="absolute right-3 top-1/2 transform -translate-y-1/2 text-slate-400 pointer-events-none" size={16} />
      </div>

      {hasError && error.message && (
        <p className="mt-1 text-sm text-red-600 dark:text-red-400 flex items-center gap-1">
          <AlertCircle size={14} />
          {error.message}
        </p>
      )}
    </div>
  );
};

export default SelectField;
