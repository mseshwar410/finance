import React from 'react';
import { Users, UserCheck, TrendingUp, Building } from 'lucide-react';
import { useGetClientStatsQuery, useGetClientsQuery } from '~services/apiSlice';

const StatCard = ({ title, value, icon: Icon, color, subtitle, loading }) => (
    <div className="bg-white rounded-xl shadow-lg border border-gray-100 p-6 hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1">
        <div className="flex items-center justify-between">
            <div className="flex-1">
                <p className="text-sm font-medium text-gray-600 mb-1">{title}</p>
                <p className="text-3xl font-bold text-gray-900">{loading ? '...' : value}</p>
                {subtitle && <p className="text-xs text-gray-500 mt-1">{subtitle}</p>}
            </div>
            <div className={`p-3 rounded-full ${color} bg-opacity-10`}>
                <Icon className={`w-6 h-6 ${color.replace('bg-', 'text-')}`} />
            </div>
        </div>
    </div>
);

const SuperAdminDashboard = () => {
    const { data: statsResponse, isLoading: isLoadingStats, refetch: refetchStats } = useGetClientStatsQuery();
    const { data: clientsResponse, isLoading: isLoadingClients, refetch: refetchClients } = useGetClientsQuery();

    const stats = statsResponse?.data || statsResponse || {
        totalAdmins: 0,
        activeAdmins: 0,
        totalOrganizations: 0,
        growthRate: 0
    };
    const clients = clientsResponse?.data || clientsResponse || [];
    const recentClients = clients.slice(0, 5);
    const loading = isLoadingStats || isLoadingClients;

    return (

        <div className="p-4 sm:p-6 space-y-6">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">Super Admin Dashboard</h1>
                    <p className="text-gray-600 mt-1 text-sm sm:text-base">Welcome back! Here's what's happening with your platform.</p>
                </div>
                <div className="text-left sm:text-right">
                    <p className="text-sm text-gray-500">Last updated</p>
                    <p className="text-sm font-medium text-gray-900">{new Date().toLocaleString()}</p>
                </div>
            </div>

            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <StatCard
                    title="Total Admins"
                    value={stats.totalAdmins}
                    icon={Users}
                    color="bg-blue-500"
                    subtitle="Across all organizations"
                    loading={loading}
                />
                <StatCard
                    title="Active Admins"
                    value={stats.activeAdmins}
                    icon={UserCheck}
                    color="bg-green-500"
                    subtitle="Currently active"
                    loading={loading}
                />
                <StatCard
                    title="Organizations"
                    value={stats.totalOrganizations}
                    icon={Building}
                    color="bg-purple-500"
                    subtitle="Total registered"
                    loading={loading}
                />
                <StatCard
                    title="Growth Rate"
                    value={`${stats.growthRate}%`}
                    icon={TrendingUp}
                    color="bg-orange-500"
                    subtitle="Monthly growth"
                    loading={loading}
                />
            </div>

            {/* Recent Activity Section */}
            <div className="bg-white rounded-xl shadow-lg border border-gray-100 p-6">
                <h2 className="text-xl font-semibold text-gray-900 mb-4">Recent Admin Registrations</h2>
                <div className="space-y-4">
                    {loading ? (
                        <div className="text-center py-8">
                            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500 mx-auto"></div>
                            <p className="text-gray-500 mt-2">Loading recent activity...</p>
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {recentClients.length === 0 ? (
                                <p className="text-gray-500 text-center py-4">No recent registrations found.</p>
                            ) : (
                                recentClients.map((client) => (
                                    <div key={client.id} className="flex flex-col sm:flex-row sm:items-center sm:justify-between p-3 bg-gray-50 rounded-lg gap-2">
                                        <div className="flex items-center space-x-3">
                                            <div className="w-10 h-10 bg-blue-500 rounded-full flex items-center justify-center flex-shrink-0 text-white font-medium text-sm">
                                                {client.name.substring(0, 2).toUpperCase()}
                                            </div>
                                            <div className="min-w-0 flex-1">
                                                <p className="font-medium text-gray-900">{client.name}</p>
                                                <p className="text-sm text-gray-500">{client.phone || client.email}</p>
                                            </div>
                                        </div>
                                        <span className={`text-xs font-semibold px-2 py-1 rounded-full ${client.status === 'ACTIVE'
                                            ? 'bg-green-100 text-green-800'
                                            : 'bg-red-100 text-red-800'
                                            }`}>
                                            {client.status}
                                        </span>
                                    </div>
                                ))
                            )}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default SuperAdminDashboard;
