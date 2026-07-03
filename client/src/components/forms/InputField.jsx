import React from 'react';
import { useController } from 'react-hook-form';
import { AlertCircle, CheckCircle2, Loader2 } from 'lucide-react';

const InputField = ({
  name,
  label,
  type = 'text',
  placeholder = '',
  required = false,
  disabled = false,
  className = '',
  icon: Icon,
  isLoading = false,
  compact = false,
  onChange,
  sanitize,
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
  const hasSuccess = !error && field.value && (isTouched || isSubmitted);

  const handleChange = (e) => {
    let val = e.target.value;
    if (type === 'tel') {
      let digits = val.replace(/\D/g, '');
      if (digits.length > 10) {
        if (digits.startsWith('91')) {
          digits = digits.slice(2);
        } else if (digits.startsWith('0')) {
          digits = digits.slice(1);
        }
      }
      val = digits.slice(0, 10);
    } else if (sanitize) {
      val = sanitize(val);
    }
    e.target.value = val;
    field.onChange(val);
    if (onChange) {
      onChange(e);
    }
  };

  return (
    <div className={className}>
      {label && (
        <label className={`block font-medium text-slate-700 dark:text-slate-300 flex items-center gap-1.5 ${compact ? 'text-xs mb-1.5' : 'text-sm mb-2 gap-2'}`}>
          {Icon && <Icon className="text-slate-400 dark:text-slate-500" size={compact ? 13 : 16} />}
          <span>{label}</span>
          {required && <span className="text-red-500">*</span>}
          {hasSuccess && !isLoading && <CheckCircle2 className="text-green-500" size={compact ? 13 : 16} />}
          {hasError && !isLoading && <AlertCircle className="text-red-500" size={compact ? 13 : 16} />}
        </label>
      )}

      <div className="relative">
        <input
          {...field}
          onChange={handleChange}
          autoComplete="off"
          {...props}
          onBlur={(e) => {
            field.onBlur();
            if (props.onBlur) {
              props.onBlur(e);
            }
          }}
          onKeyDown={(e) => {
            if (type === 'number' && ['e', 'E', '+', '-'].includes(e.key)) {
              e.preventDefault();
            }
            if (props.onKeyDown) {
              props.onKeyDown(e);
            }
          }}
          onWheel={(e) => {
            if (type === 'number') {
              e.target.blur();
            }
            if (props.onWheel) {
              props.onWheel(e);
            }
          }}
          type={type}
          placeholder={placeholder}
          disabled={disabled}
          className={`w-full ${compact ? 'px-3 py-2 rounded-lg text-sm' : 'px-4 py-3 rounded-xl'} border text-slate-800 dark:text-slate-100 bg-white dark:bg-slate-900 transition-all duration-200 ${
            hasError
              ? 'border-red-300 dark:border-red-500/80 bg-red-50 dark:bg-red-500/10 focus:ring-2 focus:ring-red-500 focus:border-red-500'
              : hasSuccess
              ? 'border-green-300 dark:border-green-950/40 bg-green-50 dark:bg-green-950/15 focus:ring-2 focus:ring-green-500 focus:border-green-500'
              : 'border-slate-300 dark:border-slate-700 focus:ring-2 focus:ring-blue-500 focus:border-transparent'
          } ${disabled ? 'bg-gray-100 dark:bg-slate-800 cursor-not-allowed opacity-70' : ''} ${isLoading ? 'pr-10' : ''}`}
        />

        {isLoading && (
          <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center justify-center">
            <Loader2 className="animate-spin text-blue-500" size={20} />
          </div>
        )}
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

export default InputField;
