import React from "react";
import { AlertTriangle, RefreshCw, Home, ChevronDown, ChevronUp, Copy, Check } from "lucide-react";

export default function FallbackError({ error, errorInfo, resetErrorBoundary }) {
  const [showDetails, setShowDetails] = React.useState(false);
  const [copied, setCopied] = React.useState(false);

  const handleRefresh = () => {
    if (resetErrorBoundary) {
      resetErrorBoundary();
    }
    window.location.reload();
  };

  const handleGoHome = () => {
    if (resetErrorBoundary) {
      resetErrorBoundary();
    }
    window.location.href = "/";
  };

  const copyToClipboard = () => {
    const errorDetails = `
Error: ${error?.message || "Unknown error"}
Stack: ${error?.stack || ""}
Component Stack: ${errorInfo?.componentStack || ""}
    `.trim();

    navigator.clipboard.writeText(errorDetails).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center p-4 sm:p-6 transition-colors duration-200">
      <div className="max-w-xl w-full bg-white dark:bg-slate-900 rounded-3xl shadow-xl border border-slate-200/80 dark:border-slate-800/80 p-6 sm:p-8 relative overflow-hidden">
        {/* Decorative background blur */}
        <div className="absolute -top-20 -left-20 w-40 h-40 bg-red-500/10 rounded-full blur-3xl pointer-events-none"></div>
        <div className="absolute -bottom-20 -right-20 w-40 h-40 bg-blue-500/10 rounded-full blur-3xl pointer-events-none"></div>

        <div className="flex flex-col items-center text-center">
          {/* Warning Icon Banner */}
          <div className="w-16 h-16 bg-red-50 dark:bg-red-950/20 text-red-500 rounded-2xl flex items-center justify-center border border-red-100 dark:border-red-900/30 shadow-sm mb-6 animate-bounce">
            <AlertTriangle size={32} />
          </div>

          {/* Heading */}
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-800 dark:text-slate-100 tracking-tight mb-3">
            Something went wrong
          </h1>
          
          <p className="text-sm sm:text-base text-slate-500 dark:text-slate-400 max-w-md mb-8">
            An unexpected error occurred in the application. We've logged this issue, and our team is on it. In the meantime, you can try refreshing or returning home.
          </p>

          {/* Error Message Box */}
          {error && (
            <div className="w-full bg-slate-50 dark:bg-slate-950/60 border border-slate-200/60 dark:border-slate-800/65 rounded-2xl p-4 mb-6 text-left">
              <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block mb-1">
                Error Details
              </span>
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-300 break-words leading-relaxed">
                {error.message || "Unknown runtime javascript error"}
              </p>
            </div>
          )}

          {/* Recovery Actions */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full mb-8">
            <button
              onClick={handleRefresh}
              className="flex items-center justify-center gap-2.5 px-5 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 active:scale-[0.98] text-white font-bold text-sm shadow-md shadow-blue-500/10 transition-all duration-200 cursor-pointer"
            >
              <RefreshCw size={16} />
              <span>Refresh Page</span>
            </button>
            <button
              onClick={handleGoHome}
              className="flex items-center justify-center gap-2.5 px-5 py-3 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 active:scale-[0.98] text-slate-700 dark:text-slate-200 font-bold text-sm border border-slate-200/80 dark:border-slate-700/80 transition-all duration-200 cursor-pointer"
            >
              <Home size={16} />
              <span>Go to Dashboard</span>
            </button>
          </div>

          {/* Diagnostic Info for Admins / Developers */}
          {error && (
            <div className="w-full border-t border-slate-100 dark:border-slate-800/80 pt-4 text-left">
              <button
                onClick={() => setShowDetails(!showDetails)}
                className="flex items-center justify-between w-full text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors duration-200 cursor-pointer"
              >
                <span className="text-xs font-semibold">Diagnostic Stack Trace</span>
                {showDetails ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
              </button>

              {showDetails && (
                <div className="mt-3 relative">
                  <div className="absolute right-2 top-2 z-10">
                    <button
                      onClick={copyToClipboard}
                      className="p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 transition-colors shadow-sm cursor-pointer"
                      title="Copy stack trace"
                    >
                      {copied ? <Check size={14} className="text-green-500" /> : <Copy size={14} />}
                    </button>
                  </div>
                  <pre className="w-full bg-slate-950 text-red-400 p-4 rounded-xl text-[11px] font-mono overflow-auto max-h-48 border border-slate-900 shadow-inner leading-relaxed">
                    {error.stack}
                    {"\n\nComponent Stack Trace:\n"}
                    {errorInfo?.componentStack || "No component stack trace available."}
                  </pre>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
