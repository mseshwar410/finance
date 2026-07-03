import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Home, ArrowLeft, AlertTriangle } from 'lucide-react';

export default function NotFound() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen w-full bg-slate-50 dark:bg-slate-900 flex items-center justify-center p-4 relative overflow-hidden font-sans transition-colors duration-200">
      
      {/* Background Decorative Ambient Glows */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute -top-40 -left-40 w-96 h-96 bg-blue-500/5 dark:bg-blue-500/10 rounded-full blur-3xl"></div>
        <div className="absolute -bottom-40 -right-40 w-96 h-96 bg-purple-500/5 dark:bg-purple-500/10 rounded-full blur-3xl"></div>
        
        {/* Soft Grid Lines Pattern */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#e2e8f0_1px,transparent_1px),linear-gradient(to_bottom,#e2e8f0_1px,transparent_1px)] dark:bg-[linear-gradient(to_right,#1e293b_1px,transparent_1px),linear-gradient(to_bottom,#1e293b_1px,transparent_1px)] bg-[size:4rem_4rem] opacity-40 dark:opacity-20"></div>
      </div>

      {/* Main Glassmorphic Card Container */}
      <div className="relative w-full max-w-md bg-white/80 dark:bg-slate-800/40 backdrop-blur-xl border border-slate-200/80 dark:border-slate-700/50 rounded-3xl p-8 text-center shadow-xl dark:shadow-2xl animate-in fade-in zoom-in-95 duration-500">
        
        {/* Icon Header */}
        <div className="inline-flex p-4 bg-amber-500/10 text-amber-600 dark:text-amber-400 rounded-2xl border border-amber-500/20 mb-6 shadow-inner">
          <AlertTriangle size={32} className="animate-pulse" />
        </div>

        {/* 404 Gradient Text */}
        <h1 className="text-7xl sm:text-8xl font-black tracking-tight bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 dark:from-blue-400 dark:via-indigo-400 dark:to-purple-500 bg-clip-text text-transparent select-none">
          404
        </h1>

        {/* Error Info */}
        <h2 className="text-xl sm:text-2xl font-bold text-slate-800 dark:text-slate-100 mt-4 leading-tight">
          Page Not Found
        </h2>
        <p className="text-slate-550 dark:text-slate-400 text-xs sm:text-sm mt-3 leading-relaxed">
          The page you are looking for might have been removed, had its name changed, or is temporarily unavailable.
        </p>

        {/* Action Button Row */}
        <div className="mt-8 flex flex-col sm:flex-row items-center gap-3 w-full">
          <button
            onClick={() => navigate(-1)}
            className="w-full sm:w-1/2 flex items-center justify-center gap-2 px-5 py-3 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/60 text-slate-700 dark:text-slate-300 font-semibold hover:bg-slate-50 dark:hover:bg-slate-850 hover:text-slate-900 dark:hover:text-white transition-all text-sm cursor-pointer shadow-sm active:scale-98"
          >
            <ArrowLeft size={16} />
            Go Back
          </button>
          
          <button
            onClick={() => navigate('/')}
            className="w-full sm:w-1/2 flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-semibold transition-all text-sm cursor-pointer shadow-lg shadow-indigo-500/25 active:scale-98"
          >
            <Home size={16} />
            Dashboard
          </button>
        </div>

        {/* Footer */}
        <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-8 tracking-wider uppercase font-semibold">
          Loan Management System
        </p>
      </div>

    </div>
  );
}
