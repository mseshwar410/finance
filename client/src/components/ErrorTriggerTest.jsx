import React from "react";
import { Bug, AlertCircle } from "lucide-react";

export default function ErrorTriggerTest() {
  const [shouldCrash, setShouldCrash] = React.useState(false);

  if (shouldCrash) {
    // Purposely throw an error during React rendering phase so Error Boundary catches it
    throw new Error("Simulated React Runtime Crash: The component failed to render due to a simulated exception.");
  }

  return (
    <div className="bg-white dark:bg-slate-900 rounded-xl sm:rounded-2xl shadow-sm p-4 sm:p-6 border border-red-200 dark:border-red-950/40">
      <div className="flex items-center gap-2 mb-3">
        <Bug className="text-red-500 w-5 h-5" />
        <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200">
          ErrorBoundary Testing
        </h3>
      </div>
      
      <p className="text-xs text-slate-500 dark:text-slate-400 mb-4 leading-relaxed">
        Click the button below to simulate a JavaScript runtime crash during the render phase. This will trigger the nearest Error Boundary.
      </p>

      <button
        onClick={() => setShouldCrash(true)}
        className="w-full flex items-center justify-center gap-2 p-2.5 bg-red-50 hover:bg-red-100 active:scale-[0.98] dark:bg-red-950/20 dark:hover:bg-red-950/30 text-red-600 dark:text-red-400 rounded-xl border border-red-200/60 dark:border-red-900/30 font-bold text-xs transition-all duration-200 cursor-pointer"
      >
        <AlertCircle size={14} />
        <span>Trigger Page Crash</span>
      </button>
    </div>
  );
}
