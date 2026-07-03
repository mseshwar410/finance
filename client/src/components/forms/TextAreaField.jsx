import React from 'react';
import { useController } from 'react-hook-form';
import { AlertCircle, CheckCircle2 } from 'lucide-react';

const TextAreaField = ({
  name,
  label,
  placeholder = '',
  required = false,
  disabled = false,
  rows = 3,
  className = '',
  icon: Icon,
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
  const hasSuccess = !error && field.value && field.value.trim() && (isTouched || isSubmitted);

  return (
    <div className={className}>
      {label && (
        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2 flex items-center gap-2">
          {Icon && <Icon className="text-slate-500 dark:text-slate-400" size={16} />}
          <span>{label}</span>
          {required && <span className="text-red-500">*</span>}
          {hasSuccess && <CheckCircle2 className="text-green-500" size={16} />}
          {hasError && <AlertCircle className="text-red-500" size={16} />}
        </label>
      )}

      <textarea
        {...field}
        {...props}
        rows={rows}
        placeholder={placeholder}
        disabled={disabled}
        className={`w-full px-4 py-3 rounded-xl border text-slate-800 dark:text-slate-100 bg-white dark:bg-slate-900 transition-all duration-200 resize-none ${
          hasError
            ? 'border-red-300 dark:border-red-500/80 bg-red-50 dark:bg-red-500/10 focus:ring-2 focus:ring-red-500 focus:border-red-500'
            : hasSuccess
            ? 'border-green-300 dark:border-green-950/40 bg-green-50 dark:bg-green-950/15 focus:ring-2 focus:ring-green-500 focus:border-green-500'
            : 'border-slate-300 dark:border-slate-700 focus:ring-2 focus:ring-blue-500 focus:border-transparent'
        } ${disabled ? 'bg-gray-100 dark:bg-slate-800 cursor-not-allowed opacity-70' : ''}`}
      />

      {hasError && (
        <p className="mt-1 text-sm text-red-600 dark:text-red-400 flex items-center gap-1">
          <AlertCircle size={14} />
          {error.message}
        </p>
      )}
    </div>
  );
};

export default TextAreaField;
