import React, { useState, useEffect } from 'react';
import { Users, Phone, Building, Calendar, Search, Filter } from 'lucide-react';

const AdminsPage = () => {
    const [admins, setAdmins] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [filterStatus, setFilterStatus] = useState('all');

    useEffect(() => {
        // Mock API call to get admin data
        const fetchAdmins = async () => {
            setLoading(true);
            // Simulate API call delay
            await new Promise(resolve => setTimeout(resolve, 1000));

            // Mock admin data - in real app, this would come from API
            const mockAdmins = [
                {
                    id: 1,
                    name: 'Super Admin',
                    mobile: '9750781040',
                    companyName: 'Loan Management System',
                    role: 'superadmin',
                    status: 'active',
                    createdAt: '2024-01-15',
                    lastLogin: '2024-12-14'
                },
                {
                    id: 2,
                    name: 'RV Enterprise',
                    mobile: '9916666385',
                    companyName: 'RV Enterprise',
                    role: 'admin',
                    status: 'active',
                    createdAt: '2024-02-20',
                    lastLogin: '2024-12-13'
                },
                // Additional mock admins for demonstration
                {
                    id: 3,
                    name: 'ABC Finance',
                    mobile: '9876543210',
                    companyName: 'ABC Finance Ltd',
                    role: 'admin',
                    status: 'active',
                    createdAt: '2024-03-10',
                    lastLogin: '2024-12-12'
                },
                {
                    id: 4,
                    name: 'XYZ Loans',
                    mobile: '9123456789',
                    companyName: 'XYZ Loans Pvt Ltd',
                    role: 'admin',
                    status: 'inactive',
                    createdAt: '2024-04-05',
                    lastLogin: '2024-11-28'
                }
            ];

            setAdmins(mockAdmins);
            setLoading(false);
        };

        fetchAdmins();
    }, []);

    const filteredAdmins = admins.filter(admin => {
        const matchesSearch = admin.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                            admin.mobile.includes(searchTerm) ||
                            admin.companyName.toLowerCase().includes(searchTerm.toLowerCase());

        const matchesStatus = filterStatus === 'all' || admin.status === filterStatus;

        return matchesSearch && matchesStatus;
    });

    const getStatusBadge = (status) => {
        return status === 'active'
            ? 'bg-green-100 text-green-800 border-green-200'
            : 'bg-red-100 text-red-800 border-red-200';
    };

    const getRoleBadge = (role) => {
        return role === 'superadmin'
            ? 'bg-purple-100 text-purple-800 border-purple-200'
            : 'bg-blue-100 text-blue-800 border-blue-200';
    };

    return (
        <div className="p-4 sm:p-6 space-y-6">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">Admin Management</h1>
                    <p className="text-gray-600 mt-1 text-sm sm:text-base">Manage and monitor all admin accounts</p>
                </div>
                <div className="text-left sm:text-right">
                    <p className="text-sm text-gray-500">Total Admins</p>
                    <p className="text-2xl font-bold text-gray-900">{admins.length}</p>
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
                                placeholder="Search by name, mobile, or company..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                            />
                        </div>
                    </div>
                    <div className="flex gap-2">
                        <select
                            value={filterStatus}
                            onChange={(e) => setFilterStatus(e.target.value)}
                            className="px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        >
                            <option value="all">All Status</option>
                            <option value="active">Active</option>
                            <option value="inactive">Inactive</option>
                        </select>
                    </div>
                </div>
            </div>

            {/* Admins List */}
            <div className="bg-white rounded-xl shadow-lg border border-gray-100 overflow-hidden">
                {loading ? (
                    <div className="p-8 text-center">
                        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto"></div>
                        <p className="text-gray-500 mt-4">Loading admin data...</p>
                    </div>
                ) : (
                    <>
                        {/* Mobile Card View */}
                        <div className="block md:hidden">
                            <div className="divide-y divide-gray-200">
                                {filteredAdmins.map((admin) => (
                                    <div key={admin.id} className="p-4 hover:bg-gray-50">
                                        <div className="flex items-start space-x-3">
                                            <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-white font-medium text-sm flex-shrink-0">
                                                {admin.name.split(' ').map(n => n[0]).join('').toUpperCase()}
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <div className="flex items-center justify-between mb-2">
                                                    <h3 className="text-sm font-medium text-gray-900 truncate">{admin.name}</h3>
                                                    <div className="flex gap-2">
                                                        <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full border ${getRoleBadge(admin.role)}`}>
                                                            {admin.role === 'superadmin' ? 'Super Admin' : 'Admin'}
                                                        </span>
                                                        <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full border ${getStatusBadge(admin.status)}`}>
                                                            {admin.status.charAt(0).toUpperCase() + admin.status.slice(1)}
                                                        </span>
                                                    </div>
                                                </div>
                                                <p className="text-xs text-gray-500 mb-2">{admin.companyName}</p>
                                                <div className="grid grid-cols-2 gap-2 text-xs text-gray-600">
                                                    <div className="flex items-center">
                                                        <Phone className="w-3 h-3 mr-1 text-gray-400" />
                                                        {admin.mobile}
                                                    </div>
                                                    <div className="flex items-center">
                                                        <Calendar className="w-3 h-3 mr-1 text-gray-400" />
                                                        Created {new Date(admin.createdAt).toLocaleDateString()}
                                                    </div>
                                                    <div className="col-span-2 flex items-center">
                                                        <span className="text-gray-500">Last Login:</span>
                                                        <span className="ml-1">{new Date(admin.lastLogin).toLocaleDateString()}</span>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Desktop Table View */}
                        <div className="hidden md:block overflow-x-auto">
                            <table className="w-full">
                                <thead className="bg-gray-50 border-b border-gray-200">
                                    <tr>
                                        <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                            Admin Details
                                        </th>
                                        <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                            Contact
                                        </th>
                                        <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                            Role
                                        </th>
                                        <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                            Status
                                        </th>
                                        <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                            Created
                                        </th>
                                        <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                            Last Login
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-200">
                                    {filteredAdmins.map((admin) => (
                                        <tr key={admin.id} className="hover:bg-gray-50">
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <div className="flex items-center">
                                                    <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-white font-medium text-sm mr-3">
                                                        {admin.name.split(' ').map(n => n[0]).join('').toUpperCase()}
                                                    </div>
                                                    <div>
                                                        <div className="text-sm font-medium text-gray-900">{admin.name}</div>
                                                        <div className="text-sm text-gray-500">{admin.companyName}</div>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <div className="flex items-center text-sm text-gray-900">
                                                    <Phone className="w-4 h-4 mr-2 text-gray-400" />
                                                    {admin.mobile}
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full border ${getRoleBadge(admin.role)}`}>
                                                    {admin.role === 'superadmin' ? 'Super Admin' : 'Admin'}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full border ${getStatusBadge(admin.status)}`}>
                                                    {admin.status.charAt(0).toUpperCase() + admin.status.slice(1)}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                                <div className="flex items-center">
                                                    <Calendar className="w-4 h-4 mr-2 text-gray-400" />
                                                    {new Date(admin.createdAt).toLocaleDateString()}
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                                {new Date(admin.lastLogin).toLocaleDateString()}
                                            </td>
                                        </tr>
                                    ))}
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
                            <Users className="w-6 h-6 text-blue-600" />
                        </div>
                        <div className="ml-4">
                            <p className="text-sm font-medium text-gray-600">Total Admins</p>
                            <p className="text-2xl font-bold text-gray-900">{admins.length}</p>
                        </div>
                    </div>
                </div>
                <div className="bg-white rounded-xl shadow-lg border border-gray-100 p-6">
                    <div className="flex items-center">
                        <div className="p-3 bg-green-100 rounded-lg">
                            <Building className="w-6 h-6 text-green-600" />
                        </div>
                        <div className="ml-4">
                            <p className="text-sm font-medium text-gray-600">Active Admins</p>
                            <p className="text-2xl font-bold text-gray-900">{admins.filter(a => a.status === 'active').length}</p>
                        </div>
                    </div>
                </div>
                <div className="bg-white rounded-xl shadow-lg border border-gray-100 p-6">
                    <div className="flex items-center">
                        <div className="p-3 bg-purple-100 rounded-lg">
                            <Building className="w-6 h-6 text-purple-600" />
                        </div>
                        <div className="ml-4">
                            <p className="text-sm font-medium text-gray-600">Organizations</p>
                            <p className="text-2xl font-bold text-gray-900">{new Set(admins.map(a => a.companyName)).size}</p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default AdminsPage;
