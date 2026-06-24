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

export function MobileCollectionCardSkeleton() {
  return (
    <div className="flex-1 flex flex-col rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden animate-pulse min-h-[400px]">
      {/* Card header skeleton */}
      <div className="bg-slate-200 px-5 pt-5 pb-7 flex items-start gap-4">
        <div className="w-16 h-20 bg-slate-300 rounded-xl flex-shrink-0" />
        <div className="flex-1 pt-1 space-y-2">
          <div className="h-7 w-20 bg-slate-300 rounded-lg" />
          <div className="h-5 w-40 bg-slate-300 rounded-lg" />
          <div className="h-4 w-24 bg-slate-300 rounded-lg" />
        </div>
      </div>

      {/* Amount summary skeleton */}
      <div className="grid grid-cols-3 border-b border-slate-100 bg-slate-50/50 flex-shrink-0">
        <div className="py-3 px-2 flex flex-col items-center gap-1 border-r border-slate-100">
          <div className="h-2 w-12 bg-slate-200 rounded-full" />
          <div className="h-4 w-16 bg-slate-300 rounded-md" />
        </div>
        <div className="py-3 px-2 flex flex-col items-center gap-1 border-r border-slate-100">
          <div className="h-2 w-12 bg-slate-200 rounded-full" />
          <div className="h-4 w-16 bg-slate-300 rounded-md" />
        </div>
        <div className="py-3 px-2 flex flex-col items-center gap-1">
          <div className="h-2 w-12 bg-slate-200 rounded-full" />
          <div className="h-4 w-16 bg-slate-300 rounded-md" />
        </div>
      </div>

      {/* Info rows skeleton */}
      <div className="flex-1 px-4 py-3 space-y-4 overflow-y-auto">
        {/* Mobile & Line No Row */}
        <div className="flex items-center gap-3 border-b border-slate-100/70 pb-2.5">
          <div className="w-7 h-7 bg-slate-100 rounded-lg flex-shrink-0" />
          <div className="flex-1 grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <div className="h-2 w-10 bg-slate-200 rounded-full" />
              <div className="h-4 w-20 bg-slate-300 rounded-md" />
            </div>
            <div className="space-y-1 flex flex-col items-end">
              <div className="h-2 w-10 bg-slate-200 rounded-full" />
              <div className="h-4 w-12 bg-slate-300 rounded-md" />
            </div>
          </div>
        </div>

        {/* Dates Row */}
        <div className="flex items-center gap-3 border-b border-slate-100/70 pb-2.5">
          <div className="w-7 h-7 bg-slate-100 rounded-lg flex-shrink-0" />
          <div className="flex-1 grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <div className="h-2 w-12 bg-slate-200 rounded-full" />
              <div className="h-4 w-20 bg-slate-300 rounded-md" />
            </div>
            <div className="space-y-1 flex flex-col items-end">
              <div className="h-2 w-12 bg-slate-200 rounded-full" />
              <div className="h-4 w-20 bg-slate-300 rounded-md" />
            </div>
          </div>
        </div>

        {/* Duration Row */}
        <div className="flex items-center gap-3 border-b border-slate-100/70 pb-2.5">
          <div className="w-7 h-7 bg-slate-100 rounded-lg flex-shrink-0" />
          <div className="flex-1 grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <div className="h-2 w-14 bg-slate-200 rounded-full" />
              <div className="h-6 w-24 bg-slate-300 rounded-lg" />
            </div>
            <div className="space-y-1 flex flex-col items-end">
              <div className="h-2 w-16 bg-slate-200 rounded-full" />
              <div className="h-4 w-12 bg-slate-300 rounded-md" />
            </div>
          </div>
        </div>

        {/* Opening/Due Bal Row */}
        <div className="flex items-center gap-3 border-b border-slate-100/70 pb-2.5">
          <div className="w-7 h-7 bg-slate-100 rounded-lg flex-shrink-0" />
          <div className="flex-1 grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <div className="h-2 w-14 bg-slate-200 rounded-full" />
              <div className="h-4 w-16 bg-slate-300 rounded-md" />
            </div>
            <div className="space-y-1 flex flex-col items-end">
              <div className="h-2 w-12 bg-slate-200 rounded-full" />
              <div className="h-4 w-14 bg-slate-300 rounded-md" />
            </div>
          </div>
        </div>

        {/* Weekly Payments status grid skeleton */}
        <div className="py-2 space-y-2">
          <div className="h-2.5 w-24 bg-slate-200 rounded-full" />
          <div className="flex justify-between items-center bg-slate-50/50 p-2.5 rounded-xl border border-slate-100">
            {Array.from({ length: 7 }).map((_, idx) => (
              <div key={idx} className="flex flex-col items-center gap-1.5 flex-1">
                <div className="h-2.5 w-3 bg-slate-200 rounded-full" />
                <div className="w-7 h-7 rounded-full bg-slate-200" />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Collection input strip skeleton */}
      <div className="border-t border-slate-200 bg-slate-50/60 px-4 pt-3 pb-3 space-y-2.5 flex-shrink-0">
        <div className="space-y-1.5">
          <div className="h-2.5 w-20 bg-slate-200 rounded-full" />
          <div className="h-10 w-full bg-slate-200 rounded-xl" />
        </div>
        <div className="flex gap-2">
          <div className="h-8 flex-1 bg-slate-200 rounded-xl" />
          <div className="h-8 flex-1 bg-slate-200 rounded-xl" />
        </div>
      </div>
    </div>
  );
}

