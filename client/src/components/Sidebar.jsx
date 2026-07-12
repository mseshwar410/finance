import { useAuth } from "../authentication/AuthContext";
import { useState } from "react";
import { Menu, ChevronRight, ChevronLeft, LogOut, PanelLeftClose, PanelLeftOpen, Coins } from "lucide-react";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from "@/components/ui/accordion";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useAdminMenu } from "./AdminMenu";
import { NavLink } from "react-router-dom";
import { useLanguage } from "../contexts/LanguageContext";

export default function Sidebar({ isMobile = false, onToggle }) {
  const { user, logout } = useAuth();
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [open, setOpen] = useState(false);
  const menuData = useAdminMenu();
  const { t } = useLanguage();

  const handleToggle = () => {
    const newCollapsed = !isCollapsed;
    setIsCollapsed(newCollapsed);
    if (onToggle) {
      onToggle(newCollapsed);
    }
  };

  const employeeMenu = [
    { label: t("collection-entry"), link: "/collection/entry" },
    { label: t("account-details"), link: "/account/details" },
    { label: t("my-profile"), link: "/users/add" },
  ];

  const superadminMenu = [
    { label: t("dashboard"), link: "/superadmin" },
    { label: t("organizations"), link: "/superadmin/organizations" },
    { label: t("admins"), link: "/superadmin/admins" },
  ];

  const getMenuData = () => {
    if (user.role === "superadmin" || user.role === "super_admin") return superadminMenu;
    if (user.role === "admin") return menuData;
    return employeeMenu;
  };

  // ------------------- DESKTOP -------------------
  const DesktopSidebar = (
    <aside className={`hidden lg:flex flex-col h-screen bg-white dark:bg-slate-900 border-r border-gray-200/60 dark:border-slate-800/80 shadow-xl transition-all duration-300 ease-in-out backdrop-blur-sm ${
      isCollapsed ? 'w-16' : 'w-72'
    }`}>

      {/* Branding Header */}
      <div className="flex-shrink-0 px-4 py-5 border-b border-slate-100/80 dark:border-slate-800/80 bg-white dark:bg-slate-900">
        <div className={`flex items-center ${isCollapsed ? 'justify-center' : 'gap-3'}`}>
          <div className="w-10 h-10 bg-blue-600/10 text-blue-600 rounded-xl flex items-center justify-center border border-blue-500/20 shadow-inner flex-shrink-0">
            <Coins size={20} className="stroke-[2.5]" />
          </div>
          {!isCollapsed && (
            <div className="min-w-0 flex-1 pl-1">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-0.5">LMS Portal</span>
              <h2 className="text-sm font-extrabold text-slate-800 dark:text-slate-200 uppercase tracking-wider truncate">
                {user.uniqueCode || user.companyName || 'RVE'}
              </h2>
            </div>
          )}
          <Button
            variant="ghost"
            size="sm"
            onClick={handleToggle}
            className="h-8 w-8 p-0 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 flex-shrink-0 rounded-lg transition-all duration-200"
          >
            {isCollapsed ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}
          </Button>
        </div>
      </div>

      {/* Scrollable Menu Content - Fixed Height Calculation */}
      <div className="flex-1 overflow-hidden" style={{ height: 'calc(100vh - 140px)' }}>
        <ScrollArea className="h-full px-3 py-4">
          {/* ADMIN ACCORDION */}
          {user.role === "admin" ? (
            <Accordion type="single" collapsible className="w-full space-y-1">
              {getMenuData().map((group, index) => {
                const IconComponent = group.icon;

                // If group has a direct link, render as NavLink instead of AccordionItem
                if (group.link) {
                  return (
                    <NavLink
                      key={index}
                      to={group.link}
                      className={({ isActive }) =>
                        `flex items-center px-3 py-3 font-medium rounded-xl transition-all duration-200 ${
                          isActive
                            ? "bg-gradient-to-r from-blue-500 via-indigo-500 to-purple-600 text-white shadow-lg"
                            : "text-gray-700 dark:text-slate-300 hover:bg-gradient-to-r hover:from-blue-50/50 dark:hover:from-slate-800/50 hover:to-indigo-50/50 dark:hover:to-indigo-950/20 hover:text-gray-900 dark:hover:text-slate-100 hover:shadow-md"
                        } ${isCollapsed ? 'justify-center px-2' : 'gap-3'}`
                      }
                    >
                      <div className="w-9 h-9 bg-gradient-to-br from-blue-100 via-indigo-100 to-purple-100 dark:from-blue-950/30 dark:via-indigo-950/30 dark:to-purple-950/30 rounded-xl flex items-center justify-center flex-shrink-0 shadow-sm border border-white/50 dark:border-slate-800">
                        <IconComponent size={17} className="text-blue-600 dark:text-blue-400" />
                      </div>
                      {!isCollapsed && (
                        <span className="text-sm font-semibold truncate">{group.title}</span>
                      )}
                    </NavLink>
                  );
                }

                // Otherwise render as AccordionItem with sub-items
                return (
                  <AccordionItem key={index} value={`group-${index}`} className="border-none">
                    <AccordionTrigger className={`px-3 py-3 font-medium flex items-center hover:bg-gradient-to-r hover:from-blue-50/50 dark:hover:from-slate-800/50 hover:to-indigo-50/50 dark:hover:to-indigo-950/20 rounded-xl transition-all duration-200 text-gray-700 dark:text-slate-300 hover:text-gray-900 dark:hover:text-slate-100 border-none shadow-sm hover:shadow-md no-underline hover:no-underline focus:no-underline active:no-underline decoration-none hover:decoration-none focus:decoration-none active:decoration-none underline-transparent hover:underline-transparent focus:underline-transparent active:underline-transparent group cursor-pointer ${
                      isCollapsed ? 'justify-center px-2' : ''
                    }`}>
                      <span className={`flex items-center ${isCollapsed ? '' : 'gap-3'}`}>
                        <div className="w-9 h-9 bg-gradient-to-br from-blue-100 via-indigo-100 to-purple-100 dark:from-blue-950/30 dark:via-indigo-950/30 dark:to-purple-950/30 rounded-xl flex items-center justify-center flex-shrink-0 shadow-sm border border-white/50 dark:border-slate-800 group-hover:shadow-md group-hover:scale-105 transition-all duration-200">
                          <IconComponent size={17} className="text-blue-600 dark:text-blue-400" />
                        </div>
                        {!isCollapsed && (
                          <span className="text-sm font-semibold truncate">{group.title}</span>
                        )}
                      </span>
                    </AccordionTrigger>

                    <AccordionContent className={`${isCollapsed ? 'px-1 pb-2' : 'px-3 pb-2'}`}>
                      {!isCollapsed && (
                        <div className="space-y-1 pt-2 pl-5">
                          {group.items.map((item, i) => (
                            <NavLink
                              key={i}
                              to={item.link}
                              className={({ isActive }) =>
                                `flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 group ${
                                  isActive
                                    ? "bg-gradient-to-r from-blue-500 via-indigo-500 to-purple-600 text-white shadow-lg"
                                    : "text-gray-600 dark:text-slate-400 hover:bg-gradient-to-r hover:from-blue-50/50 dark:hover:from-slate-800/50 hover:to-indigo-50/50 dark:hover:to-indigo-950/20 hover:text-gray-900 dark:hover:text-slate-200 hover:shadow-sm"
                                }`
                              }
                            >
                              <div className="w-1.5 h-1.5 bg-gray-400 dark:bg-slate-600 rounded-full flex-shrink-0 group-hover:bg-blue-400 transition-colors duration-200"></div>
                              <span className="text-sm font-medium truncate">{item.label}</span>
                            </NavLink>
                          ))}
                        </div>
                      )}
                    </AccordionContent>
                  </AccordionItem>
                );
              })}
            </Accordion>
          ) : (
            /* EMPLOYEE + SUPERADMIN */
            <div className="space-y-1">
              {getMenuData().map((item, i) => (
                <NavLink
                  key={i}
                  to={item.link}
                  end={item.link === '/superadmin' || item.link === '/'} // Only exact match for dashboards
                  className={({ isActive }) =>
                    `flex items-center px-3 py-3 rounded-xl transition-all duration-200 ${
                      isActive
                        ? "bg-gradient-to-r from-blue-500 via-indigo-500 to-purple-600 text-white shadow-lg"
                        : "text-gray-600 dark:text-slate-400 hover:bg-gradient-to-r hover:from-blue-50/50 dark:hover:from-slate-800/50 hover:to-indigo-50/50 dark:hover:to-indigo-950/20 hover:text-gray-900 dark:hover:text-slate-200 hover:shadow-sm"
                    } ${isCollapsed ? 'justify-center px-2' : 'gap-3'}`
                  }
                  title={isCollapsed ? item.label : ''}
                >
                  <div className="w-9 h-9 bg-gradient-to-br from-gray-100 to-gray-200 dark:from-slate-800 dark:to-slate-700 rounded-xl flex items-center justify-center flex-shrink-0 shadow-sm border border-white/50 dark:border-slate-800">
                    <ChevronRight size={17} className="text-gray-500 dark:text-slate-400" />
                  </div>
                  {!isCollapsed && (
                    <span className="text-sm font-semibold truncate">{item.label}</span>
                  )}
                </NavLink>
              ))}
            </div>
          )}
        </ScrollArea>
      </div>

      {/* Fixed Logout Footer */}
      <div className="flex-shrink-0 px-4 py-3 border-t border-gray-100 dark:border-slate-800 bg-gray-50 dark:bg-slate-900/50">
        <Button
          onClick={logout}
          className={`w-full bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white transition-all duration-200 hover:shadow-lg ${
            isCollapsed ? 'px-2 py-2' : 'px-4 py-2.5'
          } rounded-lg`}
          title={isCollapsed ? t('logout') : ''}
        >
          <LogOut size={16} />
          {!isCollapsed && (
            <span className="font-medium ml-2">{t('logout')}</span>
          )}
        </Button>
      </div>
    </aside>
  );

  // ------------------- MOBILE -------------------
  const MobileSidebar = (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" className="lg:hidden p-2 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-all duration-200">
          <Menu size={24} />
        </Button>
      </SheetTrigger>

      <SheetContent side="left" className="w-80 bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-200 p-0 flex flex-col border-r border-gray-200 dark:border-slate-800">

        {/* Header */}
        <div className="flex-shrink-0 px-6 py-5 border-b border-slate-100/80 dark:border-slate-800 bg-white dark:bg-slate-900">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-600/10 text-blue-600 rounded-xl flex items-center justify-center border border-blue-500/20 shadow-inner flex-shrink-0">
              <Coins size={20} className="stroke-[2.5]" />
            </div>
            <div>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-0.5">LMS Portal</span>
              <h2 className="text-sm font-extrabold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
                {user.uniqueCode || user.companyName || 'RVE'}
              </h2>
            </div>
          </div>
        </div>

        {/* Scrollable Menu Content - Fixed Height */}
        <div className="flex-1 overflow-hidden" style={{ height: 'calc(100vh - 140px)' }}>
          <ScrollArea className="h-full px-3 py-4">
            {user.role === "admin" ? (
              <Accordion type="single" collapsible className="w-full space-y-1">
                {getMenuData().map((group, i) => {
                  const IconComponent = group.icon;

                  // If group has a direct link, render as NavLink instead of AccordionItem
                  if (group.link) {
                    return (
                      <NavLink
                        key={i}
                        to={group.link}
                        onClick={() => setOpen(false)}
                        className={({ isActive }) =>
                          `flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 ${
                            isActive
                              ? "bg-gradient-to-r from-blue-500 via-indigo-500 to-purple-600 text-white shadow-lg"
                              : "text-gray-700 dark:text-slate-300 hover:bg-gradient-to-r hover:from-blue-50/50 dark:hover:from-slate-800/50 hover:to-indigo-50/50 dark:hover:to-indigo-950/20 hover:text-gray-900 dark:hover:text-slate-100 hover:shadow-md"
                          }`
                        }
                      >
                        <div className="w-9 h-9 bg-gradient-to-br from-blue-100 via-indigo-100 to-purple-100 dark:from-blue-950/30 dark:via-indigo-950/30 dark:to-purple-950/30 rounded-xl flex items-center justify-center shadow-sm border border-white/50 dark:border-slate-800">
                          <IconComponent size={17} className="text-blue-600 dark:text-blue-400" />
                        </div>
                        <span className="font-semibold">{group.title}</span>
                      </NavLink>
                    );
                  }

                  // Otherwise render as AccordionItem with sub-items
                  return (
                    <AccordionItem key={i} value={`m-group-${i}`} className="border-none">
                      <AccordionTrigger className="px-4 py-3 hover:bg-gradient-to-r hover:from-blue-50/50 dark:hover:from-slate-800/50 hover:to-indigo-50/50 dark:hover:to-indigo-950/20 rounded-xl text-left transition-all duration-200 text-gray-700 dark:text-slate-300 hover:text-gray-900 dark:hover:text-slate-100 [&[data-state=open]]:bg-gradient-to-r [&[data-state=open]]:from-blue-50/50 dark:[&[data-state=open]]:from-blue-950/20 [&[data-state=open]]:to-indigo-50/50 dark:[&[data-state=open]]:to-indigo-950/20 shadow-sm hover:shadow-md no-underline hover:no-underline focus:no-underline active:no-underline decoration-none hover:decoration-none focus:decoration-none active:decoration-none underline-transparent hover:underline-transparent focus:underline-transparent active:underline-transparent group cursor-pointer">
                        <span className="flex items-center gap-3">
                          <div className="w-9 h-9 bg-gradient-to-br from-blue-100 via-indigo-100 to-purple-100 dark:from-blue-950/30 dark:via-indigo-950/30 dark:to-purple-950/30 rounded-xl flex items-center justify-center shadow-sm border border-white/50 dark:border-slate-800 group-hover:shadow-md group-hover:scale-105 transition-all duration-200">
                            <IconComponent size={17} className="text-blue-600 dark:text-blue-400" />
                          </div>
                          <span className="font-semibold">{group.title}</span>
                        </span>
                      </AccordionTrigger>

                      <AccordionContent className="pb-2">
                        <div className="space-y-1 ml-12">
                          {group.items.map((item, j) => (
                            <NavLink
                              key={j}
                              to={item.link}
                              onClick={() => setOpen(false)}
                              className={({ isActive }) =>
                                `flex items-center gap-3 px-4 py-2.5 rounded-xl transition-all duration-200 ${
                                  isActive
                                    ? "bg-gradient-to-r from-blue-500 via-indigo-500 to-purple-600 text-white shadow-lg"
                                    : "text-gray-600 dark:text-slate-400 hover:bg-gradient-to-r hover:from-blue-50/50 dark:hover:from-slate-800/50 hover:to-indigo-50/50 dark:hover:to-indigo-950/20 hover:text-gray-900 dark:hover:text-slate-200 hover:shadow-sm"
                                }`
                              }
                            >
                              <div className="w-1.5 h-1.5 bg-gray-400 dark:bg-slate-600 rounded-full flex-shrink-0"></div>
                              <span className="text-sm font-medium">{item.label}</span>
                            </NavLink>
                          ))}
                        </div>
                      </AccordionContent>
                    </AccordionItem>
                  );
                })}
              </Accordion>
            ) : (
              <div className="space-y-2">
                {getMenuData().map((item, i) => (
                  <NavLink
                    key={i}
                    to={item.link}
                    end={item.link === '/superadmin' || item.link === '/'} // Only exact match for dashboard
                    onClick={() => setOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 ${
                        isActive
                          ? "bg-gradient-to-r from-blue-500 via-indigo-500 to-purple-600 text-white shadow-lg"
                          : "text-gray-600 dark:text-slate-400 hover:bg-gradient-to-r hover:from-blue-50/50 dark:hover:from-slate-800/50 hover:to-indigo-50/50 dark:hover:to-indigo-950/20 hover:text-gray-900 dark:hover:text-slate-200 hover:shadow-sm"
                      }`
                    }
                  >
                    <ChevronRight size={17} className="text-gray-400 dark:text-slate-500" />
                    <span className="font-semibold">{item.label}</span>
                  </NavLink>
                ))}
              </div>
            )}
          </ScrollArea>
        </div>

        {/* Fixed Logout Footer */}
        <div className="flex-shrink-0 p-4 border-t border-gray-100 dark:border-slate-800 bg-gray-50 dark:bg-slate-900/50">
          <Button
            onClick={() => {
              logout();
              setOpen(false);
            }}
            className="w-full bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white flex items-center justify-center gap-2 py-3 rounded-lg shadow-md transition-all duration-200 hover:shadow-lg"
          >
            <LogOut size={18} />
            <span className="font-semibold">{t('logout')}</span>
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );

  return (
    <>
      {isMobile ? MobileSidebar : DesktopSidebar}
    </>
  );
}
