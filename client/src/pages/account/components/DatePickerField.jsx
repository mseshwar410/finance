import React from 'react';
import { Controller } from 'react-hook-form';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import dayjs from 'dayjs';
import { Calendar } from 'lucide-react';

export default function DatePickerField({ name, label, disabled, compact = false, disableFuture = true, ...props }) {
  const height = compact ? '38px' : '48px';
  const radius = compact ? '8px' : '12px';
  const inputPadding = compact ? '8px 12px' : '12px 16px';
  const fontSize = compact ? '0.8125rem' : '0.875rem';

  return (
    <div className="flex flex-col gap-1.5">
      <label className={`font-semibold text-slate-600 flex items-center gap-1.5 ${compact ? 'text-xs' : 'text-xs'}`}>
        <Calendar className="text-slate-400" size={compact ? 12 : 14} />
        <span>{label}</span>
        <span className="text-red-500">*</span>
      </label>
      <Controller
        name={name}
        render={({ field: { onChange, value }, fieldState: { error } }) => {
          const dayjsValue = value ? dayjs(value, 'DD-MM-YYYY') : null;
          return (
            <DatePicker
              value={dayjsValue}
              disabled={disabled}
              format="DD/MM/YYYY"
              disableFuture={disableFuture}
              onChange={(newValue) => {
                if (newValue && newValue.isValid()) {
                  onChange(newValue.format('DD-MM-YYYY'));
                } else {
                  onChange('');
                }
              }}
              {...props}
              slotProps={{
                actionBar: {
                  actions: ['today'],
                },
                textField: {
                  size: 'small',
                  fullWidth: true,
                  error: !!error,
                  helperText: error?.message,
                  sx: {
                    '& .MuiOutlinedInput-root': {
                      borderRadius: radius,
                      height,
                      fontFamily: 'inherit',
                      backgroundColor: disabled
                        ? '#f3f4f6'
                        : error
                        ? '#fef2f2'
                        : '#ffffff',
                      transition: 'all 200ms ease',
                      '& fieldset': {
                        borderColor: error ? '#fca5a5' : '#cbd5e1',
                        borderRadius: radius,
                        transition: 'all 200ms ease',
                      },
                      '&:hover fieldset': {
                        borderColor: error ? '#ef4444' : '#3b82f6',
                      },
                      '&.Mui-focused': {
                        boxShadow: error
                          ? '0 0 0 2px rgba(239, 68, 68, 0.5)'
                          : '0 0 0 2px rgba(59, 130, 246, 0.5)',
                      },
                      '&.Mui-focused fieldset': {
                        borderColor: error ? '#ef4444' : 'transparent',
                        borderWidth: '1px',
                      },
                      '&.Mui-disabled': {
                        backgroundColor: '#f3f4f6',
                        cursor: 'not-allowed',
                        '& fieldset': {
                          borderColor: '#cbd5e1',
                        }
                      }
                    },
                    '& .MuiInputBase-input': {
                      padding: inputPadding,
                      fontSize,
                      color: disabled ? '#94a3b8' : '#1e293b',
                      fontFamily: 'inherit',
                    },
                    '& .MuiInputAdornment-root .MuiIconButton-root': {
                      color: '#64748b',
                      padding: '4px',
                      marginRight: compact ? '0px' : '4px',
                      '&:hover': {
                        backgroundColor: 'transparent',
                      }
                    }
                  }
                }
              }}
            />
          );
        }}
      />
    </div>
  );
}
