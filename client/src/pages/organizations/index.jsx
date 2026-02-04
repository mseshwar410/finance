import React, { useState, useEffect } from 'react';
import { Building, Users, Phone, Calendar, Search, Filter, MapPin, Plus } from 'lucide-react';
import { Button } from "@/components/ui/button";
import { useNavigate } from 'react-router-dom';

const OrganizationsPage = () => {
    const navigate = useNavigate();
    const [organizations, setOrganizations] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [filterStatus, setFilterStatus] = useState('all');

    useEffect(() => {
        // Mock API call to get organization data
        const fetchOrganizations = async () => {
            setLoading(true);
            // Simulate API call delay
            await new Promise(resolve => setTimeout(resolve, 1000));

            // Mock organization data - in real app, this would come from API
            const mockOrganizations = [
                {
                    id: 1,
                    name: 'RV Enterprise',
                    adminName: 'RV Enterprise',
                    mobile: '9916666385',
                    location: 'Mumbai, Maharashtra',
                    status: 'active',
                    createdAt: '2024-02-20',
                    totalUsers: 15,
                    totalCollections: 125000.00
                },
                {
                    id: 2,
                    name: 'ABC Finance Ltd',
                    adminName: 'ABC Finance',
                    mobile: '9876543210',
                    location: 'Delhi, NCR',
                    status: 'active',
                    createdAt: '2024-03-10',
                    totalUsers: 8,
                    totalCollections: 87500.00
                },
                {
                    id: 3,
                    name: 'XYZ Loans Pvt Ltd',
                    adminName: 'XYZ Loans',
                    mobile: '9123456789',
                    location: 'Bangalore, Karnataka',
                    status: 'inactive',
                    createdAt: '2024-04-05',
                    totalUsers: 5,
                    totalCollections: 45000.00
                },
                {
                    id: 4,
                    name: 'Finance Solutions',
                    adminName: 'Finance Solutions',
                    mobile: '9988776655',
                    location: 'Chennai, Tamil Nadu',
                    status: 'active',
                    createdAt: '2024-05-15',
                    totalUsers: 12,
                    totalCollections: 95000.00
                }
            ];

            setOrganizations(mockOrganizations);
            setLoading(false);
        };

        fetchOrganizations();
    }, []);

    const filteredOrganizations = organizations.filter(org => {
        const matchesSearch = org.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                            org.adminName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                            org.mobile.includes(searchTerm) ||
                            org.location.toLowerCase().includes(searchTerm.toLowerCase());

        const matchesStatus = filterStatus === 'all' || org.status === filterStatus;

        return matchesSearch && matchesStatus;
    });

    const getStatusBadge = (status) => {
        return status === 'active'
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
                                placeholder="Search by name, admin, mobile, or location..."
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
                                {filteredOrganizations.map((org) => (
                                    <div key={org.id} className="p-4 hover:bg-gray-50">
                                        <div className="flex items-start space-x-3">
                                            <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-blue-600 rounded-full flex items-center justify-center text-white font-medium text-sm flex-shrink-0">
                                                {org.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)}
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <div className="flex items-center justify-between mb-2">
                                                    <h3 className="text-sm font-medium text-gray-900 truncate">{org.name}</h3>
                                                    <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full border ${getStatusBadge(org.status)}`}>
                                                        {org.status.charAt(0).toUpperCase() + org.status.slice(1)}
                                                    </span>
                                                </div>
                                                <p className="text-xs text-gray-500 mb-2">Admin: {org.adminName}</p>
                                                <div className="grid grid-cols-2 gap-2 text-xs text-gray-600">
                                                    <div className="flex items-center">
                                                        <Phone className="w-3 h-3 mr-1 text-gray-400" />
                                                        {org.mobile}
                                                    </div>
                                                    <div className="flex items-center">
                                                        <MapPin className="w-3 h-3 mr-1 text-gray-400" />
                                                        <span className="truncate">{org.location}</span>
                                                    </div>
                                                    <div className="flex items-center">
                                                        <Users className="w-3 h-3 mr-1 text-gray-400" />
                                                        {org.totalUsers} users
                                                    </div>
                                                    <div className="flex items-center">
                                                        <span className="font-medium text-green-600">₹{org.totalCollections.toLocaleString()}</span>
                                                    </div>
                                                </div>
                                                <div className="flex items-center mt-2 text-xs text-gray-500">
                                                    <Calendar className="w-3 h-3 mr-1 text-gray-400" />
                                                    Created {new Date(org.createdAt).toLocaleDateString()}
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
                                            Organization Details
                                        </th>
                                        <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                            Admin Contact
                                        </th>
                                        <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                            Location
                                        </th>
                                        <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                            Status
                                        </th>
                                        <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                            Users
                                        </th>
                                        <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                            Collections
                                        </th>
                                        <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                            Created
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-200">
                                    {filteredOrganizations.map((org) => (
                                        <tr key={org.id} className="hover:bg-gray-50">
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <div className="flex items-center">
                                                    <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-blue-600 rounded-full flex items-center justify-center text-white font-medium text-sm mr-3">
                                                        {org.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)}
                                                    </div>
                                                    <div>
                                                        <div className="text-sm font-medium text-gray-900">{org.name}</div>
                                                        <div className="text-sm text-gray-500">Admin: {org.adminName}</div>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <div className="text-sm text-gray-900">
                                                    <div className="flex items-center">
                                                        <Phone className="w-4 h-4 mr-2 text-gray-400" />
                                                        {org.mobile}
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <div className="text-sm text-gray-900">
                                                    <div className="flex items-center">
                                                        <MapPin className="w-4 h-4 mr-2 text-gray-400" />
                                                        {org.location}
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full border ${getStatusBadge(org.status)}`}>
                                                    {org.status.charAt(0).toUpperCase() + org.status.slice(1)}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <div className="flex items-center">
                                                    <Users className="w-4 h-4 mr-2 text-gray-400" />
                                                    <span className="text-sm font-medium text-gray-900">{org.totalUsers}</span>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                                                <span className="font-medium">₹{org.totalCollections.toLocaleString()}</span>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                                <div className="flex items-center">
                                                    <Calendar className="w-4 h-4 mr-2 text-gray-400" />
                                                    {new Date(org.createdAt).toLocaleDateString()}
                                                </div>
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
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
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
                            <p className="text-2xl font-bold text-gray-900">{organizations.filter(o => o.status === 'active').length}</p>
                        </div>
                    </div>
                </div>
                <div className="bg-white rounded-xl shadow-lg border border-gray-100 p-6">
                    <div className="flex items-center">
                        <div className="p-3 bg-purple-100 rounded-lg">
                            <Users className="w-6 h-6 text-purple-600" />
                        </div>
                        <div className="ml-4">
                            <p className="text-sm font-medium text-gray-600">Total Users</p>
                            <p className="text-2xl font-bold text-gray-900">{organizations.reduce((sum, org) => sum + org.totalUsers, 0)}</p>
                        </div>
                    </div>
                </div>
                <div className="bg-white rounded-xl shadow-lg border border-gray-100 p-6">
                    <div className="flex items-center">
                        <div className="p-3 bg-orange-100 rounded-lg">
                            <span className="text-orange-600 font-bold text-lg">₹</span>
                        </div>
                        <div className="ml-4">
                            <p className="text-sm font-medium text-gray-600">Total Collections</p>
                            <p className="text-2xl font-bold text-gray-900">₹{organizations.reduce((sum, org) => sum + org.totalCollections, 0).toLocaleString()}</p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default OrganizationsPage;
