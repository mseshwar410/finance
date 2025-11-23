import Sidebar from "../components/Sidebar";
import Topbar from "../components/Topbar";

export default function AdminEmployeeLayout({ children }) {
  return (
    <div className="flex">
      <Sidebar />

      <main className="flex-1 min-h-screen bg-slate-100">
        <Topbar />
        <div className="p-6">{children}</div>
      </main>
    </div>
  );
}
