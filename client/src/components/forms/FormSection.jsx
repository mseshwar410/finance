import React from 'react';

const FormSection = ({
  title,
  description,
  icon: Icon,
  iconColor = 'blue',
  children,
  className = '',
  ...props
}) => {
  const iconColorClasses = {
    blue: 'bg-blue-100 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400',
    green: 'bg-green-100 dark:bg-green-950/40 text-green-600 dark:text-green-400',
    purple: 'bg-purple-100 dark:bg-purple-950/40 text-purple-600 dark:text-purple-400',
    orange: 'bg-orange-100 dark:bg-orange-950/40 text-orange-600 dark:text-orange-400',
    cyan: 'bg-cyan-100 dark:bg-cyan-950/40 text-cyan-600 dark:text-cyan-400',
    red: 'bg-red-100 dark:bg-red-950/40 text-red-600 dark:text-red-400',
    yellow: 'bg-yellow-100 dark:bg-yellow-950/40 text-yellow-600 dark:text-yellow-400',
    gray: 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400'
  };

  return (
    <div className={`bg-white dark:bg-slate-900 rounded-xl sm:rounded-2xl shadow-sm p-4 sm:p-6 border border-slate-200 dark:border-slate-800 ${className}`} {...props}>
      {(title || Icon) && (
        <div className="mb-4 sm:mb-6">
          <h2 className="text-lg sm:text-xl font-semibold text-slate-800 dark:text-slate-100 flex items-center gap-2 sm:gap-3">
            {Icon && (
              <div className={`p-1.5 sm:p-2 rounded-lg ${iconColorClasses[iconColor] || iconColorClasses.blue}`}>
                <Icon size={18} />
              </div>
            )}
            {title && <span>{title}</span>}
          </h2>
          {description && (
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">{description}</p>
          )}
        </div>
      )}
      {children}
    </div>
  );
};

export default FormSection;
