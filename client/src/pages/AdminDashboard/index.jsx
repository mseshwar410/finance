import React, { useState, useEffect } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  Area,
  AreaChart
} from 'recharts';
import {
  DollarSign,
  Users,
  CreditCard,
  Smartphone,
  TrendingUp,
  Calendar,
  RefreshCw
} from 'lucide-react';
import { getDashboardData, getRealtimeUpdates } from '../../lib/dashboardData';
import { useLanguage } from '../../contexts/LanguageContext';
import { useAuth } from '../../authentication/AuthContext';

const AdminDashboard = () => {
  const { user } = useAuth();
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [lastUpdate, setLastUpdate] = useState(new Date());
  const { t, language } = useLanguage();

  useEffect(() => {
    loadDashboardData();

    // Set up real-time updates
    const interval = setInterval(async () => {
      try {
        const updates = await getRealtimeUpdates();
        setLastUpdate(new Date());
        // In a real app, you'd update the data accordingly
      } catch (error) {
        console.error('Failed to get real-time updates:', error);
      }
    }, 30000); // Update every 30 seconds

    return () => clearInterval(interval);
  }, []);

  const loadDashboardData = async () => {
    try {
      const data = await getDashboardData();
      setDashboardData(data);
      setLoading(false);
    } catch (error) {
      console.error('Failed to load dashboard data:', error);
      setLoading(false);
    }
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 0,
    }).format(amount);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-indigo-50/20 p-3 sm:p-4 md:p-6" style={{ fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", system-ui, sans-serif' }}>
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col items-center justify-center h-96">
            <div className="relative">
              <div className="animate-spin rounded-full h-16 w-16 border-4 border-purple-200"></div>
              <div className="animate-spin rounded-full h-16 w-16 border-4 border-purple-600 border-t-transparent absolute top-0 left-0"></div>
            </div>
            <p className="mt-6 text-lg font-semibold text-slate-700 tracking-tight">Loading dashboard...</p>
            <p className="mt-2 text-sm text-slate-500 font-medium">Fetching latest collection data</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-indigo-50/20 p-3 sm:p-4 md:p-6 ${language === 'ta' ? 'tamil-text' : ''}`} style={{ fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", system-ui, sans-serif' }}>
      <div className="max-w-7xl mx-auto space-y-4 sm:space-y-6">
        {/* Content starts here */}

        {/* Header */}
        <div className="bg-white/80 backdrop-blur-xl rounded-2xl sm:rounded-3xl shadow-lg shadow-slate-200/50 p-4 sm:p-6 md:p-8 border border-white/20">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold text-slate-900 tracking-tight" style={{ fontWeight: '700' }}>
                {t('admin-dashboard')}
              </h1>
              <p className="text-slate-600 mt-2 text-sm sm:text-base leading-relaxed">
                {t('today-collection-overview')}
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs sm:text-sm text-slate-500 bg-slate-50/80 px-3 py-2 rounded-full backdrop-blur-sm border border-slate-200/50">
              <RefreshCw size={14} className="animate-spin" />
              <span className="font-medium">{t('updated')} {lastUpdate.toLocaleTimeString('en-US', {
                hour: '2-digit',
                minute: '2-digit',
                hour12: true
              })}</span>
            </div>
          </div>
        </div>

        {/* Key Metrics Cards */}
        <div className={`grid grid-cols-1 sm:grid-cols-2 ${user?.role === 'staff' ? 'lg:grid-cols-3' : 'lg:grid-cols-4'} gap-3 sm:gap-4 md:gap-6`}>
          {/* Today's Collection Total */}
          <div className="group bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-2xl sm:rounded-3xl p-4 sm:p-6 md:p-8 text-white shadow-xl shadow-emerald-500/25 hover:shadow-2xl hover:shadow-emerald-500/30 transition-all duration-300 hover:scale-[1.02] cursor-pointer">
            <div className="flex items-center justify-between mb-4">
              <div className="bg-white/20 backdrop-blur-sm p-2 sm:p-3 rounded-xl sm:rounded-2xl">
                <DollarSign className="text-white" size={20} />
              </div>
              <div className="opacity-80 group-hover:opacity-100 transition-opacity">
                <TrendingUp size={16} />
              </div>
            </div>
            <div>
              <p className="text-xs sm:text-sm font-medium text-emerald-100 mb-1 tracking-wide uppercase">
                {t('today-collection')}
              </p>
              <p className="text-xl sm:text-2xl md:text-3xl font-bold mb-2 tracking-tight">
                {formatCurrency(dashboardData.todayCollection.total)}
              </p>
              <p className="text-xs sm:text-sm text-emerald-100/80">
                {dashboardData.todayCollection.customers} {t('customers')}
              </p>
            </div>
          </div>

          {/* Cash Collection */}
          <div className="group bg-gradient-to-br from-blue-500 to-blue-600 rounded-2xl sm:rounded-3xl p-4 sm:p-6 md:p-8 text-white shadow-xl shadow-blue-500/25 hover:shadow-2xl hover:shadow-blue-500/30 transition-all duration-300 hover:scale-[1.02] cursor-pointer">
            <div className="flex items-center justify-between mb-4">
              <div className="bg-white/20 backdrop-blur-sm p-2 sm:p-3 rounded-xl sm:rounded-2xl">
                <CreditCard className="text-white" size={20} />
              </div>
              <div className="opacity-80 group-hover:opacity-100 transition-opacity">
                <TrendingUp size={16} />
              </div>
            </div>
            <div>
              <p className="text-xs sm:text-sm font-medium text-blue-100 mb-1 tracking-wide uppercase">
                {t('cash-collection')}
              </p>
              <p className="text-xl sm:text-2xl md:text-3xl font-bold mb-2 tracking-tight">
                {formatCurrency(dashboardData.todayCollection.cash)}
              </p>
              <p className="text-xs sm:text-sm text-blue-100/80">
                {Math.round((dashboardData.todayCollection.cash / dashboardData.todayCollection.total) * 100)}% {t('of-total')}
              </p>
            </div>
          </div>

          {/* UPI Collection */}
          <div className="group bg-gradient-to-br from-purple-500 to-purple-600 rounded-2xl sm:rounded-3xl p-4 sm:p-6 md:p-8 text-white shadow-xl shadow-purple-500/25 hover:shadow-2xl hover:shadow-purple-500/30 transition-all duration-300 hover:scale-[1.02] cursor-pointer">
            <div className="flex items-center justify-between mb-4">
              <div className="bg-white/20 backdrop-blur-sm p-2 sm:p-3 rounded-xl sm:rounded-2xl">
                <Smartphone className="text-white" size={20} />
              </div>
              <div className="opacity-80 group-hover:opacity-100 transition-opacity">
                <TrendingUp size={16} />
              </div>
            </div>
            <div>
              <p className="text-xs sm:text-sm font-medium text-purple-100 mb-1 tracking-wide uppercase">
                {t('upi-collection')}
              </p>
              <p className="text-xl sm:text-2xl md:text-3xl font-bold mb-2 tracking-tight">
                {formatCurrency(dashboardData.todayCollection.upi)}
              </p>
              <p className="text-xs sm:text-sm text-purple-100/80">
                {Math.round((dashboardData.todayCollection.upi / dashboardData.todayCollection.total) * 100)}% {t('of-total')}
              </p>
            </div>
          </div>

          {/* Cash in Hand */}
          {user?.role !== 'staff' && (
            <div className="group bg-gradient-to-br from-amber-500 to-orange-500 rounded-2xl sm:rounded-3xl p-4 sm:p-6 md:p-8 text-white shadow-xl shadow-amber-500/25 hover:shadow-2xl hover:shadow-amber-500/30 transition-all duration-300 hover:scale-[1.02] cursor-pointer">
              <div className="flex items-center justify-between mb-4">
                <div className="bg-white/20 backdrop-blur-sm p-2 sm:p-3 rounded-xl sm:rounded-2xl">
                  <Users className="text-white" size={20} />
                </div>
                <div className="opacity-80 group-hover:opacity-100 transition-opacity">
                  <TrendingUp size={16} />
                </div>
              </div>
              <div>
                <p className="text-xs sm:text-sm font-medium text-amber-100 mb-1 tracking-wide uppercase">
                  {t('cash-in-hand')}
                </p>
                <p className="text-xl sm:text-2xl md:text-3xl font-bold mb-2 tracking-tight">
                  {formatCurrency(dashboardData.cashInHand.total)}
                </p>
                <p className="text-xs sm:text-sm text-amber-100/80">
                  {dashboardData.cashInHand.agents.length} {t('agents')}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Charts Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">

          {/* Collection Trend Chart */}
          <div className="bg-white/80 backdrop-blur-xl rounded-2xl sm:rounded-3xl shadow-xl shadow-slate-200/50 p-4 sm:p-6 md:p-8 border border-white/20">
            <div className="flex items-center gap-3 mb-6">
              <div className="bg-gradient-to-br from-purple-500 to-purple-600 p-2 sm:p-3 rounded-xl sm:rounded-2xl shadow-lg">
                <TrendingUp className="text-white" size={20} />
              </div>
              <div>
                <h3 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight">{t('collection-trend')}</h3>
                <p className="text-sm text-slate-600 font-medium">{t('last-7-days')}</p>
              </div>
            </div>
            <div className="h-64 sm:h-72 md:h-80">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={dashboardData.collectionTrend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" strokeOpacity={0.5} />
                  <XAxis
                    dataKey="date"
                    tick={{ fontSize: 11, fill: '#64748b', fontWeight: 500 }}
                    tickFormatter={(value) => new Date(value).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' })}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: '#64748b', fontWeight: 500 }}
                    tickFormatter={(value) => `₹${(value / 1000).toFixed(0)}K`}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    formatter={(value) => [formatCurrency(value), 'Collection']}
                    labelFormatter={(label) => new Date(label).toLocaleDateString('en-IN', { weekday: 'short', month: 'short', day: 'numeric' })}
                    contentStyle={{
                      backgroundColor: 'rgba(255, 255, 255, 0.95)',
                      backdropFilter: 'blur(12px)',
                      border: '1px solid rgba(255, 255, 255, 0.2)',
                      borderRadius: '12px',
                      fontSize: '14px',
                      fontWeight: '500',
                      boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)'
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="amount"
                    stroke="#8b5cf6"
                    fill="url(#colorGradient)"
                    strokeWidth={3}
                  />
                  <defs>
                    <linearGradient id="colorGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0.05}/>
                    </linearGradient>
                  </defs>
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Payment Methods Distribution */}
          <div className="bg-white/80 backdrop-blur-xl rounded-2xl sm:rounded-3xl shadow-xl shadow-slate-200/50 p-4 sm:p-6 md:p-8 border border-white/20">
            <div className="flex items-center gap-3 mb-6">
              <div className="bg-gradient-to-br from-blue-500 to-blue-600 p-2 sm:p-3 rounded-xl sm:rounded-2xl shadow-lg">
                <CreditCard className="text-white" size={20} />
              </div>
              <div>
                <h3 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight">{t('payment-methods')}</h3>
                <p className="text-sm text-slate-600 font-medium">{t('today-breakdown')}</p>
              </div>
            </div>
            <div className="h-64 sm:h-72 md:h-80">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={dashboardData.paymentMethods}
                    cx="50%"
                    cy="50%"
                    outerRadius={70}
                    innerRadius={40}
                    dataKey="value"
                    strokeWidth={0}
                  >
                    {dashboardData.paymentMethods.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value) => formatCurrency(value)}
                    contentStyle={{
                      backgroundColor: 'rgba(255, 255, 255, 0.95)',
                      backdropFilter: 'blur(12px)',
                      border: '1px solid rgba(255, 255, 255, 0.2)',
                      borderRadius: '12px',
                      fontSize: '14px',
                      fontWeight: '500',
                      boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)'
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            {/* Legend */}
            <div className="grid grid-cols-2 gap-3 mt-4">
              {dashboardData.paymentMethods.map((method, index) => (
                <div key={index} className="flex items-center gap-2">
                  <div
                    className="w-3 h-3 rounded-full"
                    style={{ backgroundColor: method.color }}
                  ></div>
                  <span className="text-xs sm:text-sm font-medium text-slate-700">{method.name}</span>
                  <span className="text-xs text-slate-500 ml-auto">
                    {Math.round((method.value / dashboardData.todayCollection.total) * 100)}%
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Cash in Hand Details */}
        {user?.role !== 'staff' && (
          <div className="bg-white/80 backdrop-blur-xl rounded-2xl sm:rounded-3xl shadow-xl shadow-slate-200/50 p-4 sm:p-6 md:p-8 border border-white/20">
            <div className="flex items-center gap-3 mb-6">
              <div className="bg-gradient-to-br from-amber-500 to-orange-500 p-2 sm:p-3 rounded-xl sm:rounded-2xl shadow-lg">
                <Users className="text-white" size={20} />
              </div>
              <div>
                <h3 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight">{t('agent-cash-hand')}</h3>
                <p className="text-sm text-slate-600 font-medium">{t('current-holdings')}</p>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              {dashboardData.cashInHand.agents.map((agent, index) => (
                <div key={index} className="group bg-gradient-to-br from-slate-50 to-slate-100/50 rounded-xl sm:rounded-2xl p-4 sm:p-5 border border-slate-200/60 hover:border-slate-300/80 transition-all duration-300 hover:shadow-lg hover:shadow-slate-200/50 hover:scale-[1.02] cursor-pointer">
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="font-semibold text-slate-900 text-sm sm:text-base">{agent.name}</h4>
                    <span className="text-xs font-medium text-slate-600 bg-white/80 px-2 py-1 rounded-full border border-slate-200/50">
                      {agent.location}
                    </span>
                  </div>
                  <p className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight">
                    {formatCurrency(agent.amount)}
                  </p>
                  <div className="mt-2 flex items-center gap-1">
                    <div className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse"></div>
                    <span className="text-xs text-slate-500 font-medium">{t('active')}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Monthly Collection Target */}
        {user?.role !== 'staff' && (
          <div className="bg-white/80 backdrop-blur-xl rounded-2xl sm:rounded-3xl shadow-xl shadow-slate-200/50 p-4 sm:p-6 md:p-8 border border-white/20">
            <div className="flex items-center gap-3 mb-6">
              <div className="bg-gradient-to-br from-green-500 to-emerald-500 p-2 sm:p-3 rounded-xl sm:rounded-2xl shadow-lg">
                <Calendar className="text-white" size={20} />
              </div>
              <div>
                <h3 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight">{t('monthly-collection')}</h3>
                <p className="text-sm text-slate-600 font-medium">{t('yearly-overview')}</p>
              </div>
            </div>
            <div className="h-64 sm:h-72 md:h-80">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={dashboardData.monthlyCollection} barCategoryGap="25%">
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" strokeOpacity={0.5} />
                  <XAxis
                    dataKey="month"
                    tick={{ fontSize: 11, fill: '#64748b', fontWeight: 500 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: '#64748b', fontWeight: 500 }}
                    tickFormatter={(value) => `₹${(value / 1000).toFixed(0)}K`}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    formatter={(value, name) => [
                      formatCurrency(value),
                      name === 'amount' ? 'Collected' : 'Target'
                    ]}
                    contentStyle={{
                      backgroundColor: 'rgba(255, 255, 255, 0.95)',
                      backdropFilter: 'blur(12px)',
                      border: '1px solid rgba(255, 255, 255, 0.2)',
                      borderRadius: '12px',
                      fontSize: '14px',
                      fontWeight: '500',
                      boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)'
                    }}
                  />
                  <Bar dataKey="target" fill="#e5e7eb" name="target" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="amount" fill="#10b981" name="amount" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminDashboard;