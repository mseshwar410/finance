import Sidebar from "../components/Sidebar";
import Topbar from "../components/Topbar";
import ErrorBoundary from "../components/ErrorBoundary";
import FallbackError from "../components/FallbackError";
import { useState } from "react";
import { Outlet } from "react-router-dom";

export default function SuperAdminLayout() {
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50">
      {/* Desktop Sidebar - Only visible on md and up */}
      <div className={`hidden md:block fixed left-0 top-0 bottom-0 z-40 transition-all duration-300 ${
        isSidebarCollapsed ? 'w-16' : 'w-72'
      }`}>
        <Sidebar onToggle={setIsSidebarCollapsed} />
      </div>

      <main className={`flex-1 flex flex-col bg-gray-50 transition-all duration-300 min-h-0 ${
        isSidebarCollapsed ? 'md:ml-16' : 'md:ml-72'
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
