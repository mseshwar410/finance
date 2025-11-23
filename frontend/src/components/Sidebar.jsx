import { useAuth } from "../authentication/AuthContext";
import { 
  Menu, LayoutDashboard, Users, UserPlus, FileText, Banknote,
  UserCog, Building2, LogOut
} from "lucide-react";

import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";

export default function Sidebar({ isMobile = false }) {
  const { user, logout } = useAuth();

  const adminMenu = [
    { icon: <LayoutDashboard size={18} />, label: "Dashboard", link: "/admin-dashboard" },
    { icon: <Users size={18} />, label: "Employees", link: "/employees" },
    { icon: <UserPlus size={18} />, label: "Create Customer", link: "/customers/create" },
    { icon: <Banknote size={18} />, label: "Create Loan", link: "/loans/create" },
    { icon: <FileText size={18} />, label: "Reports", link: "/reports" },
  ];

  const employeeMenu = [
    { icon: <LayoutDashboard size={18} />, label: "Dashboard", link: "/employee-dashboard" },
    { icon: <Users size={18} />, label: "My Customers", link: "/customers/my" },
    { icon: <Banknote size={18} />, label: "Collections", link: "/collections" },
  ];

  const superadminMenu = [
    { icon: <LayoutDashboard size={18} />, label: "Dashboard", link: "/superadmin-dashboard" },
    { icon: <Building2 size={18} />, label: "Organizations", link: "/organizations" },
    { icon: <UserCog size={18} />, label: "Admins", link: "/admins" },
  ];

  let menuData = user.role === "superadmin"
    ? superadminMenu
    : user.role === "admin"
    ? adminMenu
    : employeeMenu;

  // -------- DESKTOP SIDEBAR ----------
  const DesktopSidebar = (
    <aside className="hidden md:flex flex-col w-64 h-screen bg-slate-900 text-white shadow-xl">
      <div className="p-6 text-xl font-bold tracking-wide text-blue-400">
        LMS Panel
      </div>

      <ScrollArea className="flex-1 px-3">
        {menuData.map((item, i) => (
          <a
            key={i}
            href={item.link}
            className="flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-slate-800 transition-all"
          >
            {item.icon}
            {item.label}
          </a>
        ))}
      </ScrollArea>

      <Separator className="bg-slate-700" />

      <button
        onClick={logout}
        className="m-4 bg-red-600 hover:bg-red-700 text-white py-2 rounded-md flex items-center justify-center gap-2"
      >
        <LogOut size={18} /> Logout
      </button>
    </aside>
  );

  // -------- MOBILE DRAWER ----------
  const MobileSidebar = (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="ghost" className="md:hidden p-2">
          <Menu size={24} />
        </Button>
      </SheetTrigger>

      <SheetContent side="left" className="w-64 bg-slate-900 text-white p-0">
        <div className="p-6 text-xl font-bold tracking-wide text-blue-400">
          LMS Panel
        </div>

        <ScrollArea className="h-[80%] px-3">
          {menuData.map((item, i) => (
            <a
              key={i}
              href={item.link}
              className="flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-slate-800 transition-all"
            >
              {item.icon}
              {item.label}
            </a>
          ))}
        </ScrollArea>

        <Separator className="bg-slate-700" />
        <button
          onClick={logout}
          className="m-4 bg-red-600 hover:bg-red-700 text-white py-2 rounded-md flex items-center justify-center gap-2"
        >
          <LogOut size={18} /> Logout
        </button>
      </SheetContent>
    </Sheet>
  );

  return isMobile ? MobileSidebar : DesktopSidebar;
}
