import Sidebar from "../components/Sidebar";
import Topbar from "../components/Topbar";
import ErrorBoundary from "../components/ErrorBoundary";
import FallbackError from "../components/FallbackError";
import { useState } from "react";
import { Outlet } from "react-router-dom";

export default function SuperAdminLayout() {
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 transition-colors duration-300">
      {/* Desktop Sidebar - Only visible on lg and up */}
      <div className={`hidden lg:block fixed left-0 top-0 bottom-0 z-40 transition-all duration-300 ${
        isSidebarCollapsed ? 'w-16' : 'w-72'
      }`}>
        <Sidebar onToggle={setIsSidebarCollapsed} />
      </div>

      <main className={`flex-1 flex flex-col bg-slate-50 dark:bg-slate-950 transition-all duration-300 min-h-0 ${
        isSidebarCollapsed ? 'lg:ml-16' : 'lg:ml-72'
      }`}>
        <Topbar />
        {/* Scrollable content area */}
        <div className="flex-1 overflow-auto">
          <ErrorBoundary
            fallbackRender={(props) => (
              <FallbackError {...props} compact={true} />
            )}
          >
            <Outlet />
          </ErrorBoundary>
        </div>
      </main>
    </div>
  );
}
