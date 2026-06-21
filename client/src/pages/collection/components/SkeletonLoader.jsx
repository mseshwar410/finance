import React from 'react';

export function CustomerInfoSkeleton() {
  return (
    <div className="bg-slate-50/60 dark:bg-slate-900/40 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 mt-4 max-w-2xl h-[180px] animate-pulse">
      <div className="flex gap-4 items-start h-full">
        {/* Left Side Details */}
        <div className="flex-1 flex flex-col justify-between h-full">
          <div>
            <div className="h-3 bg-slate-200 dark:bg-slate-800 rounded w-28 mb-4"></div>
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <div className="h-3 bg-slate-200 dark:bg-slate-800 rounded w-16"></div>
                <div className="h-3 bg-slate-200 dark:bg-slate-800 rounded w-32"></div>
              </div>
              <div className="flex items-center gap-2">
                <div className="h-3 bg-slate-200 dark:bg-slate-800 rounded w-16"></div>
                <div className="h-3 bg-slate-200 dark:bg-slate-800 rounded w-20"></div>
              </div>
              <div className="flex items-center gap-2">
                <div className="h-3 bg-slate-200 dark:bg-slate-800 rounded w-16"></div>
                <div className="h-3 bg-slate-200 dark:bg-slate-800 rounded w-24"></div>
              </div>
              <div className="flex items-center gap-2">
                <div className="h-3 bg-slate-200 dark:bg-slate-800 rounded w-16"></div>
                <div className="h-3 bg-slate-200 dark:bg-slate-800 rounded w-40"></div>
              </div>
            </div>
          </div>
        </div>
        {/* Right Side Photo Box */}
        <div className="w-24 h-28 bg-slate-200 dark:bg-slate-800 rounded-xl self-center"></div>
      </div>
    </div>
  );
}

export function LoanSummarySkeleton() {
  return (
    <div className="border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-4 animate-pulse bg-slate-50/30 dark:bg-slate-900/10 h-full min-h-[320px] flex flex-col justify-between">
      <div>
        {/* Top 3 Columns */}
        <div className="grid grid-cols-3 gap-2 pb-4 border-b border-slate-200 dark:border-slate-800">
          <div className="space-y-2">
            <div className="h-2 bg-slate-200 dark:bg-slate-800 rounded mx-auto w-12"></div>
            <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded mx-auto w-16"></div>
          </div>
          <div className="space-y-2">
            <div className="h-2 bg-slate-200 dark:bg-slate-800 rounded mx-auto w-12"></div>
            <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded mx-auto w-16"></div>
          </div>
          <div className="space-y-2">
            <div className="h-2 bg-slate-200 dark:bg-slate-800 rounded mx-auto w-12"></div>
            <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded mx-auto w-16"></div>
          </div>
        </div>

        {/* Rows */}
        <div className="py-4 space-y-4">
          <div className="flex justify-between">
            <div className="h-3 bg-slate-200 dark:bg-slate-800 rounded w-20"></div>
            <div className="h-3 bg-slate-200 dark:bg-slate-800 rounded w-16"></div>
          </div>
          <div className="flex justify-between">
            <div className="h-3 bg-slate-200 dark:bg-slate-800 rounded w-24"></div>
            <div className="h-3 bg-slate-200 dark:bg-slate-800 rounded w-12"></div>
          </div>
          <div className="flex justify-between">
            <div className="h-3 bg-slate-200 dark:bg-slate-800 rounded w-16"></div>
            <div className="h-3 bg-slate-200 dark:bg-slate-800 rounded w-16"></div>
          </div>
        </div>
      </div>

      {/* Footer Dues/Progress */}
      <div className="space-y-3">
        <div className="h-3 bg-slate-200 dark:bg-slate-800 rounded w-24"></div>
        <div className="flex items-center gap-3">
          <div className="flex-1 bg-slate-200 dark:bg-slate-800 rounded-full h-2"></div>
          <div className="h-3 bg-slate-200 dark:bg-slate-800 rounded w-12"></div>
        </div>
      </div>
    </div>
  );
}

export function InputSkeleton() {
  return (
    <div className="h-[48px] bg-slate-200 dark:bg-slate-800 rounded-xl w-full animate-pulse"></div>
  );
}

export function ActionButtonsSkeleton() {
  return (
    <div className="w-full flex justify-between items-center animate-pulse">
      <div className="flex gap-2">
        <div className="h-8 bg-slate-200 dark:bg-slate-800 rounded-xl w-16"></div>
        <div className="h-8 bg-slate-200 dark:bg-slate-800 rounded-xl w-16"></div>
      </div>
      <div className="h-9 bg-slate-200 dark:bg-slate-800 rounded-xl w-24"></div>
    </div>
  );
}

