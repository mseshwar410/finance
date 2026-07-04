import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, ChevronRight, Sparkles } from 'lucide-react';
import { useAdminMenu } from '../../components/AdminMenu';
import { useLanguage } from '../../contexts/LanguageContext';
import { useAuth } from '../../authentication/AuthContext';

const AdminDashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const menuData = useAdminMenu();
  const { t, language } = useLanguage();
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (user) {
      if (user.role === "superadmin" || user.role === "super_admin") {
        navigate("/superadmin", { replace: true });
      } else if (user.role === "employee") {
        navigate("/employee", { replace: true });
      }
    }
  }, [user, navigate]);

  // Filter categories and their sub-items based on search query
  const filteredMenu = menuData
    .map(category => {
      // Skip dashboard link as we are already on dashboard
      if (category.link === "/") {
        return null;
      }

      // If category itself has a direct link (like Dashboard or Auth)
      if (category.link) {
        const matches = category.title.toLowerCase().includes(searchQuery.toLowerCase());
        return matches ? category : null;
      }

      // If category has sub-items
      const filteredItems = category.items.filter(item =>
        item.label.toLowerCase().includes(searchQuery.toLowerCase()) ||
        category.title.toLowerCase().includes(searchQuery.toLowerCase())
      );

      if (filteredItems.length > 0) {
        return {
          ...category,
          items: filteredItems
        };
      }
      return null;
    })
    .filter(Boolean);

  return (
    <div className={`min-h-screen bg-slate-50/50 p-4 sm:p-6 md:p-8 ${language === 'ta' ? 'tamil-text' : ''}`}>
      <div className="max-w-7xl mx-auto space-y-6">

        {/* Welcome Banner */}
        <div className="relative overflow-hidden bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-700 rounded-3xl p-6 sm:p-8 md:p-10 text-white shadow-xl shadow-indigo-500/10">
          <div className="absolute top-0 right-0 -mt-4 -mr-4 w-56 h-56 bg-white/10 rounded-full blur-3xl pointer-events-none"></div>
          <div className="absolute bottom-0 left-0 -mb-6 -ml-6 w-72 h-72 bg-indigo-500/20 rounded-full blur-3xl pointer-events-none"></div>

          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6 w-full max-w-full">
            <div className="space-y-2 w-full min-w-0 max-w-full">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md text-xs font-semibold tracking-wide text-blue-100 border border-white/10">
                <Sparkles size={12} className="text-amber-300" />
                {t('welcome-back')}
              </div>
              <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight break-all">
                {user?.name || user?.clientName || 'Admin'}
              </h1>
              <p className="text-blue-100/90 text-sm sm:text-base max-w-xl">
                Quickly access all control panels, account entries, reports, and system configurations from the main menu below.
              </p>
            </div>

            {/* Quick Search */}
            <div className="relative w-full md:w-80">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
              <input
                type="text"
                placeholder="Search menu options..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-11 pr-4 py-3 bg-white text-slate-800 rounded-2xl border-none outline-none shadow-lg focus:ring-2 focus:ring-indigo-500 transition-all font-medium placeholder:text-slate-450"
              />
            </div>
          </div>
        </div>

        {/* Dashboard Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredMenu.map((category, idx) => {
            const IconComponent = category.icon;

            // Render category card
            return (
              <div
                key={idx}
                className="bg-white rounded-3xl border border-slate-100 shadow-sm hover:shadow-md transition-all duration-300 flex flex-col overflow-hidden"
              >
                {/* Header */}
                <div className="p-5 border-b border-slate-100 bg-slate-50/50 flex items-center gap-4">
                  <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-2xl flex items-center justify-center text-white shadow-md shadow-indigo-500/10">
                    <IconComponent size={20} />
                  </div>
                  <div>
                    <h2 className="font-bold text-slate-800 tracking-tight text-base sm:text-lg">
                      {category.title}
                    </h2>
                    <p className="text-xs text-slate-500 font-medium">
                      {category.link ? 'Main Screen' : `${category.items.length} Actions`}
                    </p>
                  </div>
                </div>

                {/* Submenu Items / Links */}
                <div className="flex-1 p-4">
                  {category.link ? (
                    <Link
                      to={category.link}
                      className="flex items-center justify-between p-3.5 rounded-2xl hover:bg-slate-50 text-slate-700 hover:text-indigo-600 font-semibold text-sm transition-all duration-200"
                    >
                      <span>Open {category.title}</span>
                      <ChevronRight size={16} className="text-slate-400 hover:text-indigo-600" />
                    </Link>
                  ) : (
                    <div className="grid grid-cols-1 gap-1">
                      {category.items.map((item, itemIdx) => (
                        <Link
                          key={itemIdx}
                          to={item.link}
                          className="flex items-center justify-between p-3 rounded-2xl hover:bg-indigo-50/50 text-slate-600 hover:text-indigo-700 font-semibold text-sm transition-all duration-200 group"
                        >
                          <span>{item.label}</span>
                          <ChevronRight size={16} className="text-slate-400 group-hover:translate-x-0.5 group-hover:text-indigo-600 transition-all" />
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Empty State when no search results */}
        {filteredMenu.length === 0 && (
          <div className="flex flex-col items-center justify-center p-12 bg-white rounded-3xl border border-slate-100 shadow-sm text-center">
            <p className="text-slate-400 font-medium mb-1">No menu options found matching "{searchQuery}"</p>
            <button
              onClick={() => setSearchQuery('')}
              className="text-indigo-600 font-bold text-sm hover:underline"
            >
              Clear search query
            </button>
          </div>
        )}

      </div>
    </div>
  );
};

export default AdminDashboard;