import React, { useState } from 'react';
import { Building, Users, Phone, Calendar, Search, MapPin, Plus, LogIn, Power } from 'lucide-react';
import { Button } from "@/components/ui/button";
import { useNavigate } from 'react-router-dom';
import { useAuth } from '~/authentication/AuthContext';
import { useGetClientsQuery, useToggleClientStatusMutation, useImpersonateClientMutation } from '~services/apiSlice';
import { toast } from "sonner";

const OrganizationsPage = () => {
    const navigate = useNavigate();
    const { impersonate } = useAuth();
    const [searchTerm, setSearchTerm] = useState('');
    const [filterStatus, setFilterStatus] = useState('all');

    const { data: clientsResponse, isLoading: loading } = useGetClientsQuery();
    const [toggleClientStatus] = useToggleClientStatusMutation();
    const [impersonateClient] = useImpersonateClientMutation();

    const organizations = clientsResponse?.data || clientsResponse || [];

    const handleToggleStatus = async (orgId, currentStatus) => {
        const newStatus = currentStatus === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
        try {
            await toggleClientStatus({ id: orgId, status: newStatus }).unwrap();
            toast.success(`Client status updated to ${newStatus}`);
        } catch (err) {
            console.error(err);
            toast.error(err?.data?.message || err.message || 'Failed to update status');
        }
    };

    const handleImpersonate = async (orgId, orgName) => {
        try {
            const resData = await impersonateClient(orgId).unwrap();
            const { accessToken } = resData.data || resData;

            // Decoded JWT payload
            const payload = JSON.parse(atob(accessToken.split('.')[1]));
            const userInfo = {
                id: payload.sub,
                email: payload.email,
                role: payload.role,
                name: payload.email.split('@')[0],
                clientName: payload.clientName || orgName,
                isImpersonated: true,
            };

            impersonate({ accessToken }, userInfo);
            toast.success(`Successfully logged in as ${payload.clientName || orgName}`);
            navigate('/');
        } catch (err) {
            console.error(err);
            toast.error(err?.data?.message || err.message || 'Impersonation failed');
        }
    };

    const filteredOrganizations = organizations.filter(org => {
        const adminName = org.superAdmin?.name || '';
        const orgName = org.name || '';
        const orgPhone = org.phone || '';
        const code = org.uniqueCode || '';

        const matchesSearch = orgName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                            adminName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                            orgPhone.includes(searchTerm) ||
                            code.toLowerCase().includes(searchTerm.toLowerCase());

        const matchesStatus = filterStatus === 'all' || org.status?.toLowerCase() === filterStatus.toLowerCase();

        return matchesSearch && matchesStatus;
    });

    const getStatusBadge = (status) => {
        return status?.toUpperCase() === 'ACTIVE'
            ? 'bg-green-100 text-green-800 border-green-200'
            : 'bg-red-100 text-red-800 border-red-200';
    };

    return (
        <div className="p-4 sm:p-6 space-y-6">
            {/* Header */}
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                <div>
                    <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">Organizations Management</h1>
                    <p className="text-gray-600 mt-1 text-sm sm:text-base">Manage and monitor all registered organizations</p>
                </div>
                <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                    <div className="text-left sm:text-right">
                        <p className="text-sm text-gray-500">Total Organizations</p>
                        <p className="text-2xl font-bold text-gray-900">{organizations.length}</p>
                    </div>
                    <Button
                        onClick={() => navigate('/superadmin/organizations/create')}
                        className="bg-blue-600 hover:bg-blue-700 flex items-center gap-2"
                    >
                        <Plus className="w-4 h-4" />
                        Create Client
                    </Button>
                </div>
            </div>

            {/* Filters */}
            <div className="bg-white rounded-xl shadow-lg border border-gray-100 p-6">
                <div className="flex flex-col md:flex-row gap-4">
                    <div className="flex-1">
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                            <input
                                type="text"
                                placeholder="Search by name, admin, mobile, or unique code..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm"
                            />
                        </div>
                    </div>
                    <div className="flex gap-2">
                        <select
                            value={filterStatus}
                            onChange={(e) => setFilterStatus(e.target.value)}
                            className="px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm bg-white"
                        >
                            <option value="all">All Status</option>
                            <option value="active">Active</option>
                            <option value="inactive">Inactive</option>
                        </select>
                    </div>
                </div>
            </div>

            {/* Organizations List */}
            <div className="bg-white rounded-xl shadow-lg border border-gray-100 overflow-hidden">
                {loading ? (
                    <div className="p-8 text-center">
                        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto"></div>
                        <p className="text-gray-500 mt-4">Loading organization data...</p>
                    </div>
                ) : (
                    <>
                        {/* Mobile Card View */}
                        <div className="block md:hidden">
                            <div className="divide-y divide-gray-200">
                                {filteredOrganizations.length === 0 ? (
                                    <p className="p-4 text-center text-gray-500">No organizations found.</p>
                                ) : (
                                    filteredOrganizations.map((org) => (
                                        <div key={org.id} className="p-4 hover:bg-gray-50">
                                            <div className="flex items-start space-x-3">
                                                <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-blue-600 rounded-full flex items-center justify-center text-white font-medium text-sm flex-shrink-0">
                                                    {org.name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)}
                                                </div>
                                                <div className="flex-1 min-w-0">
                                                    <div className="flex items-center justify-between mb-2">
                                                        <h3 className="text-sm font-medium text-gray-900 truncate">{org.name}</h3>
                                                        <button
                                                            onClick={() => handleToggleStatus(org.id, org.status)}
                                                            className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full border items-center gap-1 cursor-pointer transition-colors duration-150 ${getStatusBadge(org.status)}`}
                                                            title="Toggle Status"
                                                        >
                                                            <Power className="w-3 h-3" />
                                                            {org.status === 'ACTIVE' ? 'Active' : 'Inactive'}
                                                        </button>
                                                    </div>
                                                    <p className="text-xs text-gray-500 mb-2">Admin: {org.superAdmin?.name || 'N/A'}</p>
                                                    <div className="grid grid-cols-2 gap-2 text-xs text-gray-600 mb-3">
                                                        <div className="flex items-center">
                                                            <Phone className="w-3 h-3 mr-1 text-gray-400" />
                                                            {org.phone || 'No phone'}
                                                        </div>
                                                        <div className="flex items-center">
                                                            <Building className="w-3 h-3 mr-1 text-gray-400" />
                                                            Code: <span className="font-bold ml-1">{org.uniqueCode}</span>
                                                        </div>
                                                        <div className="flex items-center">
                                                            <Users className="w-3 h-3 mr-1 text-gray-400" />
                                                            {org.totalUsers || 0} users
                                                        </div>
                                                    </div>
                                                    <div className="flex items-center justify-between mt-2 pt-2 border-t border-gray-100">
                                                        <div className="flex items-center text-xs text-gray-500">
                                                            <Calendar className="w-3 h-3 mr-1 text-gray-400" />
                                                            {new Date(org.createdAt).toLocaleDateString()}
                                                        </div>
                                                        <Button
                                                            onClick={() => handleImpersonate(org.id, org.name)}
                                                            size="xs"
                                                            variant="outline"
                                                            className="text-blue-600 border-blue-200 hover:bg-blue-50 flex items-center gap-1 h-7 text-[11px]"
                                                        >
                                                            <LogIn className="w-3 h-3" />
                                                            Impersonate
                                                        </Button>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>

                        {/* Desktop Table View */}
                        <div className="hidden md:block overflow-x-auto">
                            <table className="w-full">
                                <thead className="bg-gray-50 border-b border-gray-200">
                                    <tr>
                                        <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                            Organization Details
                                        </th>
                                        <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                            Admin Contact
                                        </th>
                                        <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                            Unique Code
                                        </th>
                                        <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                            Status
                                        </th>
                                        <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                            Users
                                        </th>
                                        <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                            Created
                                        </th>
                                        <th className="px-6 py-4 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                                            Actions
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-200">
                                    {filteredOrganizations.length === 0 ? (
                                        <tr>
                                            <td colSpan="7" className="px-6 py-8 text-center text-gray-500">
                                                No organizations found.
                                            </td>
                                        </tr>
                                    ) : (
                                        filteredOrganizations.map((org) => (
                                            <tr key={org.id} className="hover:bg-gray-50">
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    <div className="flex items-center">
                                                        <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-blue-600 rounded-full flex items-center justify-center text-white font-medium text-sm mr-3">
                                                            {org.name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)}
                                                        </div>
                                                        <div>
                                                            <div className="text-sm font-medium text-gray-900">{org.name}</div>
                                                            <div className="text-xs text-gray-500">Admin: {org.superAdmin?.name || 'N/A'}</div>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    <div className="text-sm text-gray-900">
                                                        <div className="flex items-center">
                                                            <Phone className="w-4 h-4 mr-2 text-gray-400" />
                                                            {org.phone || 'N/A'}
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    <span className="text-sm font-bold text-gray-800 font-mono bg-gray-100 px-2 py-1 rounded">
                                                        {org.uniqueCode}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    <button
                                                        onClick={() => handleToggleStatus(org.id, org.status)}
                                                        className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full border items-center gap-1 cursor-pointer transition-all hover:scale-105 active:scale-95 duration-150 ${getStatusBadge(org.status)}`}
                                                        title="Toggle Active/Inactive Status"
                                                    >
                                                        <Power className="w-3.5 h-3.5" />
                                                        {org.status === 'ACTIVE' ? 'Active' : 'Inactive'}
                                                    </button>
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    <div className="flex items-center">
                                                        <Users className="w-4 h-4 mr-2 text-gray-400" />
                                                        <span className="text-sm font-medium text-gray-900">{org.totalUsers || 0}</span>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                                    <div className="flex items-center">
                                                        <Calendar className="w-4 h-4 mr-2 text-gray-400" />
                                                        {new Date(org.createdAt).toLocaleDateString()}
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                                                    <Button
                                                        onClick={() => handleImpersonate(org.id, org.name)}
                                                        variant="ghost"
                                                        size="sm"
                                                        className="text-blue-600 hover:text-blue-700 hover:bg-blue-50 flex items-center gap-1.5 ml-auto"
                                                        title="Login to this client's dashboard"
                                                    >
                                                        <LogIn className="w-4 h-4" />
                                                        <span>Login as Client</span>
                                                    </Button>
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </>
                )}
            </div>

            {/* Summary Stats */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-white rounded-xl shadow-lg border border-gray-100 p-6">
                    <div className="flex items-center">
                        <div className="p-3 bg-blue-100 rounded-lg">
                            <Building className="w-6 h-6 text-blue-600" />
                        </div>
                        <div className="ml-4">
                            <p className="text-sm font-medium text-gray-600">Total Organizations</p>
                            <p className="text-2xl font-bold text-gray-900">{organizations.length}</p>
                        </div>
                    </div>
                </div>
                <div className="bg-white rounded-xl shadow-lg border border-gray-100 p-6">
                    <div className="flex items-center">
                        <div className="p-3 bg-green-100 rounded-lg">
                            <Building className="w-6 h-6 text-green-600" />
                        </div>
                        <div className="ml-4">
                            <p className="text-sm font-medium text-gray-600">Active Organizations</p>
                            <p className="text-2xl font-bold text-gray-900">{organizations.filter(o => o.status === 'ACTIVE').length}</p>
                        </div>
                    </div>
                </div>
                <div className="bg-white rounded-xl shadow-lg border border-gray-100 p-6">
                    <div className="flex items-center">
                        <div className="p-3 bg-purple-100 rounded-lg">
                            <Users className="w-6 h-6 text-purple-600" />
                        </div>
                        <div className="ml-4">
                            <p className="text-sm font-medium text-gray-600">Total Client Users</p>
                            <p className="text-2xl font-bold text-gray-900">{organizations.reduce((sum, org) => sum + (org.totalUsers || 0), 0)}</p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default OrganizationsPage;
