import { useAuth } from "../authentication/AuthContext";
import {
  Menu,
  ChevronRight,
  LogOut,
} from "lucide-react";

import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import {
  Accordion,
  AccordionItem,
  AccordionTrigger,
  AccordionContent,
} from "@/components/ui/accordion";
import { ScrollArea } from "@/components/ui/scroll-area";

import { adminMenu } from "./AdminMenu";
import { NavLink } from "react-router-dom";

export default function Sidebar({ isMobile = false }) {
  const { user, logout } = useAuth();

  const employeeMenu = [
    { label: "Dashboard", link: "/employee-dashboard" },
    { label: "My Customers", link: "/customers/my" },
    { label: "Collections", link: "/collections" },
  ];

  const superadminMenu = [
    { label: "Dashboard", link: "/superadmin-dashboard" },
    { label: "Organizations", link: "/organizations" },
    { label: "Admins", link: "/admins" },
  ];

  const menuData =
    user.role === "superadmin"
      ? superadminMenu
      : user.role === "admin"
      ? adminMenu
      : employeeMenu;

  // ------------------- DESKTOP -------------------
  const DesktopSidebar = (
    <aside className="hidden md:flex flex-col w-64 h-screen bg-slate-900 text-white shadow-lg">

      {/* Branding */}
      <div className="p-6 border-b border-slate-800">
        <h2 className="text-2xl font-bold text-blue-400 tracking-wide">LMS Panel</h2>
        <p className="text-slate-400 text-sm">Welcome, {user.name}</p>
      </div>

      {/* Scrollable Menu */}
      <ScrollArea className="flex-1 px-3 py-4">

        {/* ADMIN ACCORDION */}
        {user.role === "admin" ? (
          <Accordion type="single" collapsible className="w-full">
            {menuData.map((group, index) => (
              <AccordionItem key={index} value={`group-${index}`}>

                <AccordionTrigger className="px-4 py-3 font-medium flex items-center justify-between hover:bg-slate-800 rounded-lg">
                  {group.title}
                </AccordionTrigger>

                <AccordionContent>
                  {group.items.map((item, i) => (
                    <NavLink
                      key={i}
                      to={item.link}
                      className={({ isActive }) =>
                        `flex items-center gap-2 px-4 py-2 rounded-md transition ${
                          isActive
                            ? "bg-blue-600 text-white"
                            : "text-slate-300 hover:bg-slate-700 hover:text-white"
                        }`
                      }
                    >
                      <ChevronRight size={16} />
                      {item.label}
                    </NavLink>
                  ))}
                </AccordionContent>

              </AccordionItem>
            ))}
          </Accordion>
        ) : (
          /* EMPLOYEE + SUPERADMIN */
          menuData.map((item, i) => (
            <NavLink
              key={i}
              to={item.link}
              className={({ isActive }) =>
                `flex items-center gap-2 px-4 py-3 rounded-lg transition ${
                  isActive
                    ? "bg-blue-600 text-white"
                    : "text-slate-200 hover:bg-slate-800 hover:text-white"
                }`
              }
            >
              <ChevronRight size={16} />
              {item.label}
            </NavLink>
          ))
        )}
      </ScrollArea>

      {/* FIXED LOGOUT */}
      <div className="p-4 border-t border-slate-800">
        <Button
          onClick={logout}
          className="w-full bg-red-600 hover:bg-red-700 text-white flex items-center justify-center gap-2"
        >
          <LogOut size={18} /> Logout
        </Button>
      </div>
    </aside>
  );

  // ------------------- MOBILE -------------------
  const MobileSidebar = (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="ghost" className="md:hidden p-2 text-white">
          <Menu size={26} />
        </Button>
      </SheetTrigger>

      <SheetContent side="left" className="w-64 bg-slate-900 text-white p-0">

        {/* Header */}
        <div className="p-6 border-b border-slate-800">
          <h2 className="text-xl font-bold text-blue-400">LMS Panel</h2>
          <p className="text-slate-400 text-sm">Welcome, {user.name}</p>
        </div>

        {/* SCROLLABLE MENU */}
        <ScrollArea className="h-[78%] px-3 py-4">
          {user.role === "admin" ? (
            <Accordion type="single" collapsible>
              {menuData.map((group, i) => (
                <AccordionItem key={i} value={`m-group-${i}`}>
                  <AccordionTrigger className="px-4 py-3 hover:bg-slate-800 rounded-lg">
                    {group.title}
                  </AccordionTrigger>

                  <AccordionContent>
                    {group.items.map((item, j) => (
                      <NavLink
                        key={j}
                        to={item.link}
                        className={({ isActive }) =>
                          `block py-2 px-4 rounded-lg transition ${
                            isActive
                              ? "bg-blue-600 text-white"
                              : "text-slate-300 hover:bg-slate-700"
                          }`
                        }
                      >
                        {item.label}
                      </NavLink>
                    ))}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          ) : (
            menuData.map((item, i) => (
              <NavLink
                key={i}
                to={item.link}
                className={({ isActive }) =>
                  `flex items-center gap-2 px-4 py-3 rounded-lg ${
                    isActive
                      ? "bg-blue-600 text-white"
                      : "hover:bg-slate-800 text-slate-300"
                  }`
                }
              >
                <ChevronRight size={16} /> {item.label}
              </NavLink>
            ))
          )}
        </ScrollArea>

        {/* Fixed Logout */}
        <div className="p-4 border-t border-slate-800">
          <Button
            onClick={logout}
            className="w-full bg-red-600 hover:bg-red-700 text-white"
          >
            <LogOut size={18} /> Logout
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );

  return isMobile ? MobileSidebar : DesktopSidebar;
}
