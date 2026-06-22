import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Plus,
  Search,
  Edit,
  Eye,
  MapPin,
  Phone,
  User,
  Filter
} from 'lucide-react';
import { useGetAddressesQuery } from '~services/apiSlice';
import { renderAddressWithGpsLink, extractGpsCoords } from '../../utils/mapUtils';

export default function AddressList() {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');
  const [sortConfig, setSortConfig] = useState({ key: 'customerId', direction: 'asc' });

  const { data: addressesResponse, isLoading, error } = useGetAddressesQuery();
  const addresses = addressesResponse?.data || addressesResponse || [];

  const formattedData = useMemo(() => {
    return addresses.map(item => ({
      id: item.id,
      name: [item.title, item.name, item.surname].filter(Boolean).join(' '),
      mobile: item.mobileNumber || item.phone,
      address: item.address,
      area: item.area,
      city: item.city,
      state: item.state,
      pincode: item.pincode,
      customerId: item.customerCode || item.id,
      status: item.status || 'Active',
      createdDate: item.createdAt ? new Date(item.createdAt).toISOString().split('T')[0] : ''
    }));
  }, [addresses]);

  // Filter and sort data
  const filteredData = useMemo(() => {
    let filtered = formattedData.filter(item =>
      (item.name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (item.mobile || '').includes(searchTerm) ||
      (item.city || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (item.customerId || '').toLowerCase().includes(searchTerm.toLowerCase())
    );

    // Sort data
    filtered.sort((a, b) => {
      const aValue = a[sortConfig.key] || '';
      const bValue = b[sortConfig.key] || '';

      if (sortConfig.direction === 'asc') {
        return aValue > bValue ? 1 : -1;
      }
      return aValue < bValue ? 1 : -1;
    });

    return filtered;
  }, [searchTerm, sortConfig, formattedData]);

  const containerRef = React.useRef(null);
  const mobileContainerRef = React.useRef(null);

  const [scrollTop, setScrollTop] = useState(0);
  const [containerHeight, setContainerHeight] = useState(400);

  const [mobileScrollTop, setMobileScrollTop] = useState(0);
  const [mobileContainerHeight, setMobileContainerHeight] = useState(400);

  const handleScroll = (e) => {
    setScrollTop(e.target.scrollTop);
  };

  const handleMobileScroll = (e) => {
    setMobileScrollTop(e.target.scrollTop);
  };

  React.useEffect(() => {
    const tableEl = containerRef.current;
    if (tableEl) {
      setContainerHeight(tableEl.clientHeight);
      const resizeObserver = new ResizeObserver((entries) => {
        for (let entry of entries) {
          setContainerHeight(entry.contentRect.height);
        }
      });
      resizeObserver.observe(tableEl);
      return () => resizeObserver.disconnect();
    }
  }, [containerRef]);

  React.useEffect(() => {
    const mobileEl = mobileContainerRef.current;
    if (mobileEl) {
      setMobileContainerHeight(mobileEl.clientHeight);
      const resizeObserver = new ResizeObserver((entries) => {
        for (let entry of entries) {
          setMobileContainerHeight(entry.contentRect.height);
        }
      });
      resizeObserver.observe(mobileEl);
      return () => resizeObserver.disconnect();
    }
  }, [mobileContainerRef]);

  React.useEffect(() => {
    if (containerRef.current) {
      containerRef.current.scrollTop = 0;
    }
    if (mobileContainerRef.current) {
      mobileContainerRef.current.scrollTop = 0;
    }
    setScrollTop(0);
    setMobileScrollTop(0);
  }, [searchTerm, sortConfig]);

  const rowHeight = 72; // estimated row height
  const tableTotal = filteredData.length;
  const tableStartIndex = Math.max(0, Math.floor(scrollTop / rowHeight) - 3);
  const tableEndIndex = Math.min(tableTotal, Math.ceil((scrollTop + containerHeight) / rowHeight) + 3);
  const tableVisibleData = filteredData.slice(tableStartIndex, tableEndIndex);

  const mobileCardHeight = 180; // estimated mobile card height
  const mobileTotal = filteredData.length;
  const mobileStartIndex = Math.max(0, Math.floor(mobileScrollTop / mobileCardHeight) - 3);
  const mobileEndIndex = Math.min(mobileTotal, Math.ceil((mobileScrollTop + mobileContainerHeight) / mobileCardHeight) + 3);
  const mobileVisibleData = filteredData.slice(mobileStartIndex, mobileEndIndex);

  const handleSort = (key) => {
    setSortConfig(prev => ({
      key,
      direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc'
    }));
  };

  const handleEdit = (id) => {
    navigate(`/address/edit/${id}`);
  };

  const handleView = (id) => {
    navigate(`/address/view/${id}`);
  };

  if (isLoading) {
    return (
      <div className="p-3 sm:p-4 md:p-6 text-center">
        <div className="bg-white rounded-xl sm:rounded-2xl shadow-sm p-8 border border-slate-200">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading addresses...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-3 sm:p-4 md:p-6 text-center">
        <div className="bg-white rounded-xl sm:rounded-2xl shadow-sm p-8 border border-slate-200">
          <div className="text-red-500 text-lg mb-2">Error: {error?.data?.message || error?.message || 'Failed to load addresses'}</div>
          <button onClick={() => window.location.reload()} className="px-4 py-2 bg-blue-500 text-white rounded-xl hover:bg-blue-600 transition-colors">Retry</button>
        </div>
      </div>
    );
  }

  return (
    <div className="p-3 sm:p-4 md:p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header and Search Actions */}
        <div className="bg-white rounded-xl sm:rounded-2xl shadow-sm p-4 sm:p-5 border border-slate-200 mb-4 sm:mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          {/* Title Info */}
          <div className="flex items-center gap-3 w-full md:w-auto">
            <div className="bg-green-500 p-2 rounded-xl flex-shrink-0">
              <MapPin className="text-white" size={20} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between md:justify-start gap-2">
                <h1 className="text-base sm:text-lg font-bold text-slate-800 leading-tight">Address List</h1>
                <span className="bg-green-50 text-green-700 text-xs sm:text-sm font-bold px-3 py-1 rounded-full border border-green-200">
                  {filteredData.length} Total
                </span>
              </div>
              <p className="text-slate-500 text-[11px] sm:text-xs">Manage customer addresses</p>
            </div>
          </div>

          {/* Search, Filter & Action */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 md:max-w-2xl flex-1 justify-end">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={16} />
              <input
                type="text"
                placeholder="Search by name, mobile, city, or ID..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all duration-200 text-xs sm:text-sm bg-slate-50"
              />
            </div>
            <div className="flex items-center gap-2">
              <button className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 transition-all duration-200 text-xs sm:text-sm font-semibold">
                <Filter size={14} />
                Filter
              </button>
              <button
                onClick={() => navigate('/add-address')}
                className="flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-green-500 to-green-600 text-white font-semibold hover:from-green-600 hover:to-green-700 transition-all duration-200 shadow-md shadow-green-500/20 text-xs sm:text-sm whitespace-nowrap"
              >
                <Plus size={16} />
                Add New
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Card Layout (sm and below) */}
        <div className="block sm:hidden">
          {filteredData.length === 0 ? (
            <div className="text-center py-12">
              <MapPin className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-sm font-medium text-gray-900">No addresses found</h3>
              <p className="mt-1 text-sm text-gray-500">
                {searchTerm ? 'Try adjusting your search terms.' : 'Get started by adding a new address.'}
              </p>
            </div>
          ) : (
            <div
              ref={mobileContainerRef}
              onScroll={handleMobileScroll}
              className="space-y-3 min-h-[300px] max-h-[calc(100vh-240px)] overflow-y-auto pb-4 pr-1"
            >
              {mobileStartIndex > 0 && <div style={{ height: mobileStartIndex * mobileCardHeight }} />}
              {mobileVisibleData.map((item) => (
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
                      <a
                        href={`tel:${item.mobile}`}
                        className="flex items-center gap-2 text-sm font-semibold text-blue-600 hover:text-blue-800 hover:underline"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <Phone className="text-blue-500 flex-shrink-0" size={14} />
                        <span>{item.mobile}</span>
                      </a>
                    </div>
                    <div className="flex items-start gap-2">
                      {(() => {
                        const coords = extractGpsCoords(item.address);
                        if (coords) {
                          const mapUrl = `https://www.google.com/maps/search/?api=1&query=${coords.lat},${coords.lng}`;
                          return (
                            <a
                              href={mapUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-red-500 hover:text-red-700 flex-shrink-0 mt-0.5"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <MapPin size={14} />
                            </a>
                          );
                        }
                        return <MapPin className="text-gray-400 flex-shrink-0 mt-0.5" size={14} />;
                      })()}
                      <div className="min-w-0 flex-1">
                        <div className="text-[10px] text-gray-900 break-words">
                          {renderAddressWithGpsLink(item.address)}
                        </div>
                        {/* <div className="text-xs text-gray-500 mt-1">
                          {item.city}, {item.state} - {item.pincode}
                        </div> */}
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
                  </div>
                </div>
              ))}
              {mobileEndIndex < mobileTotal && <div style={{ height: (mobileTotal - mobileEndIndex) * mobileCardHeight }} />}
            </div>
          )}
        </div>

        {/* Table Layout (sm and above) */}
        <div className="hidden sm:block bg-white rounded-xl sm:rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
          <div
            ref={containerRef}
            onScroll={handleScroll}
            className="overflow-x-auto min-h-[300px] max-h-[calc(100vh-280px)] overflow-y-auto"
          >
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200 sticky top-0 z-10 shadow-[0_1px_0_0_rgba(226,232,240,1)]">
                <tr>
                  <th
                    className="px-4 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider cursor-pointer hover:bg-gray-100 transition-colors duration-200"
                    onClick={() => handleSort('customerId')}
                  >
                    <div className="flex items-center gap-2">
                      Customer ID
                      {sortConfig.key === 'customerId' && (
                        <span className="text-gray-400">
                          {sortConfig.direction === 'asc' ? '↑' : '↓'}
                        </span>
                      )}
                    </div>
                  </th>
                  <th
                    className="px-4 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider cursor-pointer hover:bg-gray-100 transition-colors duration-200"
                    onClick={() => handleSort('name')}
                  >
                    <div className="flex items-center gap-2">
                      Customer Name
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
                {tableStartIndex > 0 && (
                  <tr style={{ height: tableStartIndex * rowHeight }}>
                    <td colSpan={6} style={{ padding: 0 }} />
                  </tr>
                )}
                {tableVisibleData.map((item) => (
                  <tr key={item.id} className="hover:bg-gray-50 transition-colors duration-200">
                    <td className="px-4 py-4 whitespace-nowrap">
                      <span className="text-xs font-bold text-slate-800 font-mono bg-slate-100 px-2 py-1 rounded border border-slate-200">
                        {item.customerId}
                      </span>
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-gradient-to-br from-blue-100 to-indigo-100 rounded-lg flex items-center justify-center">
                          <User className="text-blue-600" size={18} />
                        </div>
                        <div className="text-sm font-semibold text-gray-900">{item.name}</div>
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <a
                        href={`tel:${item.mobile}`}
                        className="flex items-center gap-2 text-sm font-semibold text-blue-600 hover:text-blue-800 hover:underline"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <Phone className="text-blue-500" size={14} />
                        <span>{item.mobile}</span>
                      </a>
                    </td>
                    <td className="px-4 py-4">
                      <div className="max-w-xs">
                        <div className="text-[11px] text-gray-900 " title={item.address}>
                          {renderAddressWithGpsLink(item.address)}
                        </div>
                        {/* <div className="text-xs text-gray-500 mt-1">
                          {item.city}, {item.state} - {item.pincode}
                        </div> */}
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
                      </div>
                    </td>
                  </tr>
                ))}
                {tableEndIndex < tableTotal && (
                  <tr style={{ height: (tableTotal - tableEndIndex) * rowHeight }}>
                    <td colSpan={6} style={{ padding: 0 }} />
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Empty State - Table Layout */}
          {filteredData.length === 0 && (
            <div className="text-center py-12">
              <MapPin className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-sm font-medium text-gray-900">No addresses found</h3>
              <p className="mt-1 text-sm text-gray-500">
                {searchTerm ? 'Try adjusting your search terms.' : 'Get started by adding a new address.'}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
