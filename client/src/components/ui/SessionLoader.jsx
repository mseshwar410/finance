import React from 'react';

export default function SessionLoader({ dark = false }) {
  return (
    <div className={`min-h-screen w-full flex items-center justify-center ${
      dark 
        ? 'bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 text-white' 
        : 'bg-slate-50 text-slate-800'
    }`}>
      <div className="flex flex-col items-center gap-2">
        <div className={`w-8 h-8 border-4 rounded-full animate-spin ${
          dark 
            ? 'border-blue-500 border-t-transparent' 
            : 'border-indigo-600 border-t-transparent'
        }`}></div>
        <span className={`text-sm font-semibold tracking-wide ${
          dark ? 'text-slate-350' : 'text-slate-500'
        }`}>
          Verifying session...
        </span>
      </div>
    </div>
  );
}
