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
    blue: 'bg-blue-100 text-blue-600',
    green: 'bg-green-100 text-green-600',
    purple: 'bg-purple-100 text-purple-600',
    orange: 'bg-orange-100 text-orange-600',
    cyan: 'bg-cyan-100 text-cyan-600',
    red: 'bg-red-100 text-red-600',
    yellow: 'bg-yellow-100 text-yellow-600',
    gray: 'bg-gray-100 text-gray-600'
  };

  return (
    <div className={`bg-white rounded-xl sm:rounded-2xl shadow-sm p-4 sm:p-6 border border-slate-200 ${className}`} {...props}>
      {(title || Icon) && (
        <div className="mb-4 sm:mb-6">
          <h2 className="text-lg sm:text-xl font-semibold text-slate-800 flex items-center gap-2 sm:gap-3">
            {Icon && (
              <div className={`p-1.5 sm:p-2 rounded-lg ${iconColorClasses[iconColor] || iconColorClasses.blue}`}>
                <Icon size={18} />
              </div>
            )}
            {title && <span>{title}</span>}
          </h2>
          {description && (
            <p className="text-sm text-slate-600 mt-1">{description}</p>
          )}
        </div>
      )}
      {children}
    </div>
  );
};

export default FormSection;
