import { Outlet } from "react-router-dom";
import Sidebar from "../components/Sidebar";
import Topbar from "../components/Topbar";

export default function AdminEmployeeLayout() {
  return (
    <div className="flex h-screen overflow-hidden">
      
      {/* Sidebar - FIXED */}
      <div className="w-64 fixed left-0 top-0 bottom-0 z-50">
        <Sidebar />
      </div>

      {/* Main Content */}
      <main className="flex-1 ml-64 flex flex-col bg-slate-100">
        
        <Topbar />

        {/* Scrollable content area */}
        <div className="flex-1 overflow-auto p-6">
          <Outlet />
        </div>

      </main>
    </div>
  );
}
