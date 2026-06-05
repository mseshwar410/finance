import React from 'react';
import { useController } from 'react-hook-form';
import { AlertCircle, CheckCircle2, ChevronDown } from 'lucide-react';

const SelectField = ({
  name,
  label,
  placeholder = 'Select...',
  required = false,
  disabled = false,
  className = '',
  icon: Icon,
  children,
  options = [],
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
        <label className="block text-sm font-medium text-slate-700 mb-2 flex items-center gap-2">
          {Icon && <Icon className="text-slate-500" size={16} />}
          <span>{label}</span>
          {required && <span className="text-red-500">*</span>}
          {hasSuccess && <CheckCircle2 className="text-green-500" size={16} />}
          {hasError && <AlertCircle className="text-red-500" size={16} />}
        </label>
      )}

      <div className="relative">
        <select
          {...field}
          {...props}
          disabled={disabled}
          className={`w-full px-4 py-3 pr-10 rounded-xl border text-slate-800 transition-all duration-200 appearance-none ${
            hasError
              ? 'border-red-300 bg-red-50 focus:ring-2 focus:ring-red-500 focus:border-red-500'
              : hasSuccess
              ? 'border-green-300 bg-green-50 focus:ring-2 focus:ring-green-500 focus:border-green-500'
              : 'border-slate-300 focus:ring-2 focus:ring-blue-500 focus:border-transparent'
          } ${disabled ? 'bg-gray-100 cursor-not-allowed' : ''}`}
        >
          <option value="" className='text-slate-800 '>{placeholder}</option>
          {options.map((option, index) => (
            <option className='text-slate-800 ' key={index} value={option.value || option}>
              {option.label || option}
            </option>
          ))}
          {children}
        </select>

        <ChevronDown className="absolute right-3 top-1/2 transform -translate-y-1/2 text-slate-400 pointer-events-none" size={16} />
      </div>

      {hasError && (
        <p className="mt-1 text-sm text-red-600 flex items-center gap-1">
          <AlertCircle size={14} />
          {error.message}
        </p>
      )}
    </div>
  );
};

export default SelectField;
