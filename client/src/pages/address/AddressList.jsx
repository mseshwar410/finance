import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Plus,
  Search,
  Edit,
  Trash2,
  Eye,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  MapPin,
  Phone,
  User,
  MoreHorizontal,
  Filter
} from 'lucide-react';

export default function AddressList() {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);
  const [sortConfig, setSortConfig] = useState({ key: 'name', direction: 'asc' });

  // Mock data - in real app this would come from API
  const mockData = [
    {
      id: 1,
      name: 'John Doe',
      mobile: '9876543210',
      address: '123 Main Street, Apartment 4B, Mumbai, Maharashtra',
      area: 'Downtown',
      city: 'Mumbai',
      state: 'Maharashtra',
      pincode: '400001',
      customerId: 'CUST001',
      status: 'Active',
      createdDate: '2024-01-15'
    },
    {
      id: 2,
      name: 'Jane Smith',
      mobile: '9876543211',
      address: '456 Park Avenue, Building C, Delhi',
      area: 'Connaught Place',
      city: 'Delhi',
      state: 'Delhi',
      pincode: '110001',
      customerId: 'CUST002',
      status: 'Active',
      createdDate: '2024-01-14'
    },
    {
      id: 3,
      name: 'Robert Johnson',
      mobile: '9876543212',
      address: '789 Gandhi Road, Chennai, Tamil Nadu',
      area: 'T. Nagar',
      city: 'Chennai',
      state: 'Tamil Nadu',
      pincode: '600017',
      customerId: 'CUST003',
      status: 'Inactive',
      createdDate: '2024-01-13'
    },
    {
      id: 4,
      name: 'Maria Garcia',
      mobile: '9876543213',
      address: '321 Brigade Road, Bangalore, Karnataka',
      area: 'Brigade Road',
      city: 'Bangalore',
      state: 'Karnataka',
      pincode: '560025',
      customerId: 'CUST004',
      status: 'Active',
      createdDate: '2024-01-12'
    },
    {
      id: 5,
      name: 'David Wilson',
      mobile: '9876543214',
      address: '654 MG Road, Pune, Maharashtra',
      area: 'MG Road',
      city: 'Pune',
      state: 'Maharashtra',
      pincode: '411001',
      customerId: 'CUST005',
      status: 'Active',
      createdDate: '2024-01-11'
    },
    {
      id: 6,
      name: 'Sarah Brown',
      mobile: '9876543215',
      address: '987 Lajpat Nagar, Delhi',
      area: 'Lajpat Nagar',
      city: 'Delhi',
      state: 'Delhi',
      pincode: '110024',
      customerId: 'CUST006',
      status: 'Active',
      createdDate: '2024-01-10'
    },
    {
      id: 7,
      name: 'Michael Davis',
      mobile: '9876543216',
      address: '147 Anna Nagar, Chennai, Tamil Nadu',
      area: 'Anna Nagar',
      city: 'Chennai',
      state: 'Tamil Nadu',
      pincode: '600040',
      customerId: 'CUST007',
      status: 'Inactive',
      createdDate: '2024-01-09'
    },
    {
      id: 8,
      name: 'Lisa Anderson',
      mobile: '9876543217',
      address: '258 Koramangala, Bangalore, Karnataka',
      area: 'Koramangala',
      city: 'Bangalore',
      state: 'Karnataka',
      pincode: '560034',
      customerId: 'CUST008',
      status: 'Active',
      createdDate: '2024-01-08'
    },
    {
      id: 9,
      name: 'James Miller',
      mobile: '9876543218',
      address: '369 FC Road, Pune, Maharashtra',
      area: 'FC Road',
      city: 'Pune',
      state: 'Maharashtra',
      pincode: '411004',
      customerId: 'CUST009',
      status: 'Active',
      createdDate: '2024-01-07'
    },
    {
      id: 10,
      name: 'Emily White',
      mobile: '9876543219',
      address: '741 Bandra West, Mumbai, Maharashtra',
      area: 'Bandra',
      city: 'Mumbai',
      state: 'Maharashtra',
      pincode: '400050',
      customerId: 'CUST010',
      status: 'Active',
      createdDate: '2024-01-06'
    },
    {
      id: 11,
      name: 'Christopher Lee',
      mobile: '9876543220',
      address: '852 South Extension, Delhi',
      area: 'South Extension',
      city: 'Delhi',
      state: 'Delhi',
      pincode: '110049',
      customerId: 'CUST011',
      status: 'Active',
      createdDate: '2024-01-05'
    },
    {
      id: 12,
      name: 'Amanda Taylor',
      mobile: '9876543221',
      address: '963 Teynampet, Chennai, Tamil Nadu',
      area: 'Teynampet',
      city: 'Chennai',
      state: 'Tamil Nadu',
      pincode: '600018',
      customerId: 'CUST012',
      status: 'Inactive',
      createdDate: '2024-01-04'
    }
  ];

  // Filter and sort data
  const filteredData = useMemo(() => {
    let filtered = mockData.filter(item =>
      item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.mobile.includes(searchTerm) ||
      item.city.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.customerId.toLowerCase().includes(searchTerm.toLowerCase())
    );

    // Sort data
    filtered.sort((a, b) => {
      const aValue = a[sortConfig.key];
      const bValue = b[sortConfig.key];

      if (sortConfig.direction === 'asc') {
        return aValue > bValue ? 1 : -1;
      }
      return aValue < bValue ? 1 : -1;
    });

    return filtered;
  }, [searchTerm, sortConfig]);

  // Pagination
  const totalPages = Math.ceil(filteredData.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedData = filteredData.slice(startIndex, startIndex + itemsPerPage);

  const handleSort = (key) => {
    setSortConfig(prev => ({
      key,
      direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc'
    }));
  };

  const handlePageChange = (page) => {
    setCurrentPage(page);
  };

  const handleEdit = (id) => {
    navigate(`/address/edit/${id}`);
  };

  const handleView = (id) => {
    // Implement view functionality
    console.log('View address:', id);
  };

  const handleDelete = (id) => {
    // Implement delete functionality
    if (window.confirm('Are you sure you want to delete this address?')) {
      console.log('Delete address:', id);
    }
  };

  return (
    <div className="p-3 sm:p-4 md:p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="bg-white rounded-xl sm:rounded-2xl shadow-sm p-3 sm:p-4 md:p-6 mb-4 sm:mb-6 border border-slate-200">
          {/* Mobile Layout (sm and below) */}
          <div className="block sm:hidden">
            <div className="flex items-center gap-3 mb-3">
              <div className="bg-green-500 p-2.5 rounded-xl flex-shrink-0">
                <MapPin className="text-white" size={20} />
              </div>
              <div className="min-w-0 flex-1">
                <h1 className="text-lg font-bold text-slate-800 truncate">Address List</h1>
                <p className="text-slate-600 text-xs">Manage customer addresses</p>
              </div>
            </div>
            <button
              onClick={() => navigate('/add-address')}
              className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-green-500 to-green-600 text-white font-semibold hover:from-green-600 hover:to-green-700 transition-all duration-200 shadow-lg shadow-green-500/30 text-sm w-full"
            >
              <Plus size={16} />
              Add New
            </button>
          </div>

          {/* Tablet Layout (sm to md) */}
          <div className="hidden sm:flex md:hidden items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="bg-green-500 p-2.5 rounded-xl flex-shrink-0">
                <MapPin className="text-white" size={24} />
              </div>
              <div className="min-w-0 flex-1">
                <h1 className="text-xl font-bold text-slate-800 truncate">Address List</h1>
                <p className="text-slate-600 text-sm">Manage customer addresses</p>
              </div>
            </div>
            <button
              onClick={() => navigate('/add-address')}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-green-500 to-green-600 text-white font-semibold hover:from-green-600 hover:to-green-700 transition-all duration-200 shadow-lg shadow-green-500/30 text-sm"
            >
              <Plus size={16} />
              Add New
            </button>
          </div>

          {/* Desktop Layout (md and above) */}
          <div className="hidden md:flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="bg-green-500 p-3 rounded-xl">
                <MapPin className="text-white" size={28} />
              </div>
              <div>
                <h1 className="text-2xl lg:text-3xl font-bold text-slate-800">Address List</h1>
                <p className="text-slate-600 mt-1">Manage customer addresses</p>
              </div>
            </div>
            <button
              onClick={() => navigate('/add-address')}
              className="flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-green-500 to-green-600 text-white font-semibold hover:from-green-600 hover:to-green-700 transition-all duration-200 shadow-lg shadow-green-500/30"
            >
              <Plus size={18} />
              Add New Address
            </button>
          </div>
        </div>

        {/* Search and Filter */}
        <div className="bg-white rounded-xl sm:rounded-2xl shadow-sm p-3 sm:p-4 md:p-6 mb-4 sm:mb-6 border border-slate-200">
          {/* Mobile Layout (sm and below) */}
          <div className="block sm:hidden space-y-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={16} />
              <input
                type="text"
                placeholder="Search addresses..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-gray-300 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 text-sm"
              />
            </div>
            <button className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-gray-300 text-gray-700 hover:bg-gray-50 transition-all duration-200 text-sm w-full">
              <Filter size={16} />
              Filter
            </button>
          </div>

          {/* Tablet and Desktop Layout (sm and above) */}
          <div className="hidden sm:flex gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
              <input
                type="text"
                placeholder="Search by name, mobile, city, or customer ID..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-3 rounded-xl border border-gray-300 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
              />
            </div>
            <button className="flex items-center gap-2 px-4 py-3 rounded-xl border border-gray-300 text-gray-700 hover:bg-gray-50 transition-all duration-200">
              <Filter size={18} />
              Filter
            </button>
          </div>
        </div>

        {/* Mobile Card Layout (sm and below) */}
        <div className="block sm:hidden">
          {paginatedData.length === 0 ? (
            <div className="text-center py-12">
              <MapPin className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-sm font-medium text-gray-900">No addresses found</h3>
              <p className="mt-1 text-sm text-gray-500">
                {searchTerm ? 'Try adjusting your search terms.' : 'Get started by adding a new address.'}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {paginatedData.map((item) => (
            <div key={item.id} className="bg-white rounded-xl shadow-sm border border-slate-200 p-4">
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-gradient-to-br from-blue-100 to-indigo-100 rounded-lg flex items-center justify-center flex-shrink-0">
                    <User className="text-blue-600" size={18} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-semibold text-gray-900 truncate">{item.name}</div>
                    <div className="text-xs text-gray-500">{item.customerId}</div>
                  </div>
                </div>
                <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full flex-shrink-0 ${
                  item.status === 'Active'
                    ? 'bg-green-100 text-green-800'
                    : 'bg-red-100 text-red-800'
                }`}>
                  {item.status}
                </span>
              </div>

              <div className="space-y-2 mb-3">
                <div className="flex items-center gap-2">
                  <Phone className="text-gray-400 flex-shrink-0" size={14} />
                  <span className="text-sm text-gray-900">{item.mobile}</span>
                </div>
                <div className="flex items-start gap-2">
                  <MapPin className="text-gray-400 flex-shrink-0 mt-0.5" size={14} />
                  <div className="min-w-0 flex-1">
                    <div className="text-sm text-gray-900 break-words">{item.address}</div>
                    <div className="text-xs text-gray-500 mt-1">
                      {item.city}, {item.state} - {item.pincode}
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-1 pt-2 border-t border-gray-100">
                <button
                  onClick={() => handleView(item.id)}
                  className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all duration-200"
                  title="View Details"
                >
                  <Eye size={16} />
                </button>
                <button
                  onClick={() => handleEdit(item.id)}
                  className="p-2 text-gray-400 hover:text-orange-600 hover:bg-orange-50 rounded-lg transition-all duration-200"
                  title="Edit Address"
                >
                  <Edit size={16} />
                </button>
                <button
                  onClick={() => handleDelete(item.id)}
                  className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all duration-200"
                  title="Delete Address"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
          ))}
            </div>
          )}
        </div>

        {/* Table Layout (sm and above) */}
        <div className="hidden sm:block bg-white rounded-xl sm:rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th
                    className="px-4 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider cursor-pointer hover:bg-gray-100 transition-colors duration-200"
                    onClick={() => handleSort('name')}
                  >
                    <div className="flex items-center gap-2">
                      Customer Details
                      {sortConfig.key === 'name' && (
                        <span className="text-gray-400">
                          {sortConfig.direction === 'asc' ? '↑' : '↓'}
                        </span>
                      )}
                    </div>
                  </th>
                  <th className="px-4 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    Contact
                  </th>
                  <th className="px-4 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    Address
                  </th>
                  <th
                    className="px-4 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider cursor-pointer hover:bg-gray-100 transition-colors duration-200"
                    onClick={() => handleSort('status')}
                  >
                    <div className="flex items-center gap-2">
                      Status
                      {sortConfig.key === 'status' && (
                        <span className="text-gray-400">
                          {sortConfig.direction === 'asc' ? '↑' : '↓'}
                        </span>
                      )}
                    </div>
                  </th>
                  <th className="px-4 py-4 text-right text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {paginatedData.map((item) => (
                  <tr key={item.id} className="hover:bg-gray-50 transition-colors duration-200">
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-gradient-to-br from-blue-100 to-indigo-100 rounded-lg flex items-center justify-center">
                          <User className="text-blue-600" size={18} />
                        </div>
                        <div>
                          <div className="text-sm font-semibold text-gray-900">{item.name}</div>
                          <div className="text-xs text-gray-500">{item.customerId}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-2">
                        <Phone className="text-gray-400" size={14} />
                        <span className="text-sm text-gray-900">{item.mobile}</span>
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <div className="max-w-xs">
                        <div className="text-sm text-gray-900 truncate" title={item.address}>
                          {item.address}
                        </div>
                        <div className="text-xs text-gray-500 mt-1">
                          {item.city}, {item.state} - {item.pincode}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                        item.status === 'Active'
                          ? 'bg-green-100 text-green-800'
                          : 'bg-red-100 text-red-800'
                      }`}>
                        {item.status}
                      </span>
                    </td>
                    <td className="px-4 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => handleView(item.id)}
                          className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all duration-200"
                          title="View Details"
                        >
                          <Eye size={16} />
                        </button>
                        <button
                          onClick={() => handleEdit(item.id)}
                          className="p-2 text-gray-400 hover:text-orange-600 hover:bg-orange-50 rounded-lg transition-all duration-200"
                          title="Edit Address"
                        >
                          <Edit size={16} />
                        </button>
                        <button
                          onClick={() => handleDelete(item.id)}
                          className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all duration-200"
                          title="Delete Address"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Empty State - Table Layout */}
          {paginatedData.length === 0 && (
            <div className="text-center py-12">
              <MapPin className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-sm font-medium text-gray-900">No addresses found</h3>
              <p className="mt-1 text-sm text-gray-500">
                {searchTerm ? 'Try adjusting your search terms.' : 'Get started by adding a new address.'}
              </p>
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="bg-white px-3 py-3 border-t border-gray-200 sm:px-6">
              {/* Mobile Layout (sm and below) */}
              <div className="block sm:hidden space-y-3">
                <div className="text-center text-xs text-gray-700">
                  {startIndex + 1}-{Math.min(startIndex + itemsPerPage, filteredData.length)} of {filteredData.length}
                </div>
                <div className="flex items-center justify-center gap-1">
                  <button
                    onClick={() => handlePageChange(currentPage - 1)}
                    disabled={currentPage === 1}
                    className="flex items-center justify-center w-8 h-8 rounded-md border border-gray-300 bg-white text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <ChevronLeft size={14} />
                  </button>

                  <span className="px-2 py-1 text-sm font-medium text-gray-900">
                    {currentPage} of {totalPages}
                  </span>

                  <button
                    onClick={() => handlePageChange(currentPage + 1)}
                    disabled={currentPage === totalPages}
                    className="flex items-center justify-center w-8 h-8 rounded-md border border-gray-300 bg-white text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <ChevronRight size={14} />
                  </button>
                </div>
              </div>

              {/* Desktop/Tablet Layout (sm and above) */}
              <div className="hidden sm:flex items-center justify-between">
                <div className="text-sm text-gray-700">
                  Showing {startIndex + 1} to {Math.min(startIndex + itemsPerPage, filteredData.length)} of {filteredData.length} results
                </div>
                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => handlePageChange(1)}
                    disabled={currentPage === 1}
                    className="relative inline-flex items-center px-2 py-2 rounded-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <ChevronsLeft size={16} />
                  </button>
                  <button
                    onClick={() => handlePageChange(currentPage - 1)}
                    disabled={currentPage === 1}
                    className="relative inline-flex items-center px-2 py-2 rounded-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <ChevronLeft size={16} />
                  </button>

                  {/* Page Numbers */}
                  {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                    const pageNum = Math.max(1, Math.min(totalPages - 4, currentPage - 2)) + i;
                    if (pageNum > totalPages) return null;
                    return (
                      <button
                        key={pageNum}
                        onClick={() => handlePageChange(pageNum)}
                        className={`relative inline-flex items-center px-3 py-2 rounded-md border text-sm font-medium ${
                          currentPage === pageNum
                            ? 'border-blue-500 bg-blue-50 text-blue-600'
                            : 'border-gray-300 bg-white text-gray-500 hover:bg-gray-50'
                        }`}
                      >
                        {pageNum}
                      </button>
                    );
                  })}

                  <button
                    onClick={() => handlePageChange(currentPage + 1)}
                    disabled={currentPage === totalPages}
                    className="relative inline-flex items-center px-2 py-2 rounded-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <ChevronRight size={16} />
                  </button>
                  <button
                    onClick={() => handlePageChange(totalPages)}
                    disabled={currentPage === totalPages}
                    className="relative inline-flex items-center px-2 py-2 rounded-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <ChevronsRight size={16} />
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
