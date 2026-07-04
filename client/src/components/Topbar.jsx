import { useNavigate } from "react-router-dom";
import Sidebar from "./Sidebar";
import { useAuth } from "../authentication/AuthContext";
import { useLanguage } from "../contexts/LanguageContext";
import { useTheme } from "../contexts/ThemeContext";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { User, Settings, LogOut, ChevronDown, Bell, Sun, Moon, Languages, Home } from "lucide-react";

export default function Topbar() {
  const { user, logout, isImpersonating, exitImpersonation } = useAuth();
  const { language, toggleLanguage, t } = useLanguage();
  const { isDarkMode, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const handleProfileClick = () => {
    navigate('/profile');
  };

  const handleSettingsClick = () => {
    // For now, just navigate to profile - can add separate settings page later
    navigate('/profile');
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const getRoleDisplayName = (role) => {
    switch (role) {
      case 'superadmin': return 'Super Admin';
      case 'super_admin': return 'Super Admin';
      case 'admin': return 'Admin';
      default: return 'User';
    }
  };

  return (
    <>
      {isImpersonating && (
        <div className="w-full bg-gradient-to-r from-amber-500 via-orange-600 to-amber-600 text-white py-2.5 px-4 flex items-center justify-between text-xs sm:text-sm font-semibold shadow-md z-[100] relative">
          <div className="flex items-center gap-2">
            <span className="flex h-2 w-2 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-white"></span>
            </span>
            <span>
              You are currently viewing as client: <span className="font-bold underline">{user?.clientName || user?.name}</span> (Impersonation Mode)
            </span>
          </div>
          <button
            onClick={() => {
              exitImpersonation();
              navigate('/superadmin/organizations');
            }}
            className="bg-white text-orange-700 hover:bg-orange-50 active:scale-95 font-bold px-3 py-1 rounded-lg shadow-sm transition-all duration-200"
          >
            Exit View
          </button>
        </div>
      )}
      <header className={`w-full border-b px-4 py-2 sticky top-0 z-50 ${isDarkMode
        ? 'bg-gray-900 border-gray-700'
        : 'bg-white border-gray-200'
        }`}>
        <div className="flex items-center justify-between">
          {/* Left Section - Mobile Menu */}
          <div className="flex items-center gap-2">
            <Sidebar isMobile={true} />
            <h1 className={`text-lg font-semibold hidden sm:block ${isDarkMode ? 'text-gray-100' : 'text-gray-800'
              }`}>
              {t('loan-manager')}
            </h1>
          </div>

          {/* Right Section - Actions & User Menu */}
          <div className="flex items-center gap-2">
            {/* Home Button */}
            <button
              type="button"
              onClick={() => navigate('/')}
              className={`p-2 rounded-lg transition-colors cursor-pointer ${isDarkMode ? 'hover:bg-gray-800 text-gray-400' : 'hover:bg-gray-100 text-gray-600'
                }`}
              title="Dashboard"
            >
              <Home className="w-5 h-5" />
            </button>

            {/* Action buttons - Hidden on mobile */}
            <div className="hidden lg:flex items-center gap-2">
              {/* Notifications */}
              <button className={`p-2 rounded-lg transition-colors relative ${isDarkMode ? 'hover:bg-gray-800' : 'hover:bg-gray-100'
                }`}>
                <Bell className={`w-5 h-5 ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`} />
                <span className="absolute -top-1 -right-1 w-2 h-2 bg-red-500 rounded-full"></span>
              </button>

              {/* Language Toggle */}
              <button
                onClick={toggleLanguage}
                className={`p-2 rounded-lg transition-colors ${isDarkMode ? 'hover:bg-gray-800' : 'hover:bg-gray-100'
                  }`}
                title={language === 'en' ? t('switch-to-tamil') : t('switch-to-english')}
              >
                <span className={`text-sm font-medium ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                  {language === 'en' ? 'தமிழ்' : 'EN'}
                </span>
              </button>

              {/* Theme Toggle */}
              <button
                onClick={toggleTheme}
                className={`p-2 rounded-lg transition-colors ${isDarkMode ? 'hover:bg-gray-800' : 'hover:bg-gray-100'
                  }`}
                title={isDarkMode ? t('switch-to-light') : t('switch-to-dark')}
              >
                {isDarkMode ? (
                  <Sun className={`w-5 h-5 ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`} />
                ) : (
                  <Moon className={`w-5 h-5 ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`} />
                )}
              </button>
            </div>

            {/* User Menu Dropdown */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="flex items-center gap-3 pl-3 border-l border-gray-200 dark:border-gray-700 text-right outline-none cursor-pointer focus:outline-none select-none max-w-full">
                  <div className="flex flex-col text-right max-w-[80px] xs:max-w-[120px] sm:max-w-[180px] md:max-w-[240px] min-w-0">
                    <span className={`text-xs font-bold uppercase tracking-wide truncate w-full block ${isDarkMode ? 'text-gray-100' : 'text-gray-800'}`}>
                      {user.name}
                    </span>
                    <span className={`text-[10px] leading-tight font-medium truncate w-full block ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                      {getRoleDisplayName(user.role) || user.companyName}
                    </span>
                  </div>
                  <div className="w-8 h-8 rounded-full flex items-center justify-center bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-gray-700 shadow-sm flex-shrink-0 transition-all hover:scale-105">
                    <User className="w-4 h-4" />
                  </div>
                </button>
              </DropdownMenuTrigger>

              <DropdownMenuContent align="end" className={`w-56 ${isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'
                }`}>
                <DropdownMenuLabel className="font-normal">
                  <div className="flex flex-col space-y-1">
                    <p className="text-sm font-medium leading-none">{user.name}</p>
                    <p className="text-xs leading-none text-muted-foreground">{getRoleDisplayName(user.role)}</p>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleProfileClick} className="cursor-pointer">
                  <User className="mr-2 h-4 w-4" />
                  <span>{t('profile')}</span>
                </DropdownMenuItem>
                <DropdownMenuItem onClick={handleSettingsClick} className="cursor-pointer">
                  <Settings className="mr-2 h-4 w-4" />
                  <span>{t('settings')}</span>
                </DropdownMenuItem>

                {/* Mobile-only items for notifications, theme and language */}
                <div className="lg:hidden">
                  <DropdownMenuSeparator />
                  <DropdownMenuItem className="cursor-pointer flex items-center justify-between">
                    <div className="flex items-center">
                      <Bell className="mr-2 h-4 w-4" />
                      <span>Notifications</span>
                    </div>
                    <span className="w-2 h-2 bg-red-500 rounded-full"></span>
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={toggleLanguage} className="cursor-pointer">
                    <Languages className="mr-2 h-4 w-4" />
                    <span>{language === 'en' ? t('switch-to-tamil') : t('switch-to-english')}</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={toggleTheme} className="cursor-pointer">
                    {isDarkMode ? (
                      <>
                        <Sun className="mr-2 h-4 w-4" />
                        <span>{t('switch-to-light')}</span>
                      </>
                    ) : (
                      <>
                        <Moon className="mr-2 h-4 w-4" />
                        <span>{t('switch-to-dark')}</span>
                      </>
                    )}
                  </DropdownMenuItem>
                </div>

                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleLogout} className="cursor-pointer text-red-600">
                  <LogOut className="mr-2 h-4 w-4" />
                  <span>{t('logout')}</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </header>
    </>
  );
}