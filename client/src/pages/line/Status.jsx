import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, 
  BarChart2, 
  Activity, 
  Wallet, 
  Calendar, 
  AlertCircle,
  Search,
  Filter,
  TrendingUp,
  FileText,
  DollarSign
} from 'lucide-react';
import { useGetLinesQuery } from '~services/apiSlice';

export default function LineStatus() {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);
  const [sortConfig, setSortConfig] = useState({ key: 'lineNumber', direction: 'asc' });

  const { data: linesResponse, isLoading, error, refetch } = useGetLinesQuery();

  const lines = useMemo(() => {
    return Array.isArray(linesResponse) ? linesResponse : (linesResponse?.data || []);
  }, [linesResponse]);

  // Handle Sort
  const handleSort = (key) => {
    setSortConfig(prev => ({
      key,
      direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc'
    }));
  };

  // Filter and Sort data
  const processedData = useMemo(() => {
    let filtered = lines.filter(item => 
      (item.lineName || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      String(item.lineNumber).includes(searchTerm) ||
      (item.lineType || '').toLowerCase().includes(searchTerm.toLowerCase())
    );

    // Sort data
    filtered.sort((a, b) => {
      let aValue = a[sortConfig.key];
      let bValue = b[sortConfig.key];

      if (sortConfig.key === 'lineOpenDate' || sortConfig.key === 'updatedAt') {
        aValue = aValue ? new Date(aValue).getTime() : 0;
        bValue = bValue ? new Date(bValue).getTime() : 0;
      }

      if (aValue === undefined || aValue === null) return 1;
      if (bValue === undefined || bValue === null) return -1;

      if (sortConfig.direction === 'asc') {
        return aValue > bValue ? 1 : -1;
      }
      return aValue < bValue ? 1 : -1;
    });

    return filtered;
  }, [lines, searchTerm, sortConfig]);

  // Pagination
  const totalPages = Math.ceil(processedData.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedData = processedData.slice(startIndex, startIndex + itemsPerPage);

  const handlePageChange = (page) => {
    setCurrentPage(page);
  };

  const handleBack = () => {
    navigate(-1);
  };

  if (isLoading) {
    return (
      <div className="p-3 sm:p-4 md:p-6 text-center">
        <div className="bg-white rounded-xl sm:rounded-2xl shadow-sm p-8 border border-slate-200 max-w-7xl mx-auto">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading line status information...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-3 sm:p-4 md:p-6 text-center">
        <div className="bg-white rounded-xl sm:rounded-2xl shadow-sm p-8 border border-slate-200 max-w-7xl mx-auto">
          <div className="text-red-500 text-lg mb-4 flex items-center justify-center gap-2">
            <AlertCircle size={24} />
            <span>Error: {error?.data?.message || error?.message || 'Failed to load lines'}</span>
          </div>
          <button onClick={() => refetch()} className="px-4 py-2 bg-blue-500 text-white rounded-xl hover:bg-blue-600 transition-colors">
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="p-3 sm:p-4 md:p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header Actions */}
        <div className="bg-white rounded-xl sm:rounded-2xl shadow-sm p-4 sm:p-5 border border-slate-200 mb-4 sm:mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button 
              onClick={handleBack}
              className="p-2 hover:bg-slate-100 rounded-xl transition-colors text-slate-600"
              title="Back"
            >
              <ArrowLeft size={20} />
            </button>
            <div className="bg-blue-500 p-2 rounded-xl flex-shrink-0">
              <BarChart2 className="text-white" size={20} />
            </div>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-bold text-slate-800 leading-tight">Line Status</h1>
              <p className="text-slate-500 text-[11px] sm:text-xs">Monitor line transaction metrics and statuses</p>
            </div>
          </div>

          {/* Search bar & filter */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 md:max-w-xl flex-1 justify-end">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={16} />
              <input
                type="text"
                placeholder="Search by line name or number..."
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full pl-9 pr-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all duration-200 text-xs sm:text-sm bg-slate-50"
              />
            </div>
            <button className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 transition-all duration-200 text-xs sm:text-sm font-semibold">
              <Filter size={14} />
              Filter
            </button>
          </div>
        </div>

        {/* Info/Stats Row */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-4 sm:mb-6">
          <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-100 rounded-xl p-4 flex items-center gap-3">
            <div className="p-2.5 bg-blue-500 rounded-lg text-white">
              <Activity size={20} />
            </div>
            <div>
              <div className="text-[11px] sm:text-xs text-blue-600 font-semibold uppercase tracking-wider">Total Lines</div>
              <div className="text-lg sm:text-2xl font-bold text-slate-800">{lines.length}</div>
            </div>
          </div>
          <div className="bg-gradient-to-r from-green-50 to-emerald-50 border border-green-100 rounded-xl p-4 flex items-center gap-3">
            <div className="p-2.5 bg-green-500 rounded-lg text-white">
              <TrendingUp size={20} />
            </div>
            <div>
              <div className="text-[11px] sm:text-xs text-green-600 font-semibold uppercase tracking-wider">Active Lines</div>
              <div className="text-lg sm:text-2xl font-bold text-slate-800">
                {lines.filter(l => (l.status || 'Active') === 'Active').length}
              </div>
            </div>
          </div>
          <div className="bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-100 rounded-xl p-4 flex items-center gap-3">
            <div className="p-2.5 bg-amber-500 rounded-lg text-white">
              <Wallet size={20} />
            </div>
            <div>
              <div className="text-[11px] sm:text-xs text-amber-600 font-semibold uppercase tracking-wider">Collection</div>
              <div className="text-lg sm:text-2xl font-bold text-slate-800">Nil</div>
            </div>
          </div>
          <div className="bg-gradient-to-r from-purple-50 to-pink-50 border border-purple-100 rounded-xl p-4 flex items-center gap-3">
            <div className="p-2.5 bg-purple-500 rounded-lg text-white">
              <Calendar size={20} />
            </div>
            <div>
              <div className="text-[11px] sm:text-xs text-purple-600 font-semibold uppercase tracking-wider">Latest Scheme</div>
              <div className="text-sm sm:text-base font-bold text-slate-800 truncate max-w-[120px]">
                {lines.length > 0 ? lines[lines.length - 1].lineType : 'None'}
              </div>
            </div>
          </div>
        </div>

        {/* Mobile Card Layout (sm and below) */}
        <div className="block sm:hidden">
          {paginatedData.length === 0 ? (
            <div className="bg-white rounded-xl border border-slate-200 p-8 text-center">
              <BarChart2 className="mx-auto h-12 w-12 text-slate-300" />
              <h3 className="mt-2 text-sm font-medium text-slate-800 font-semibold">No lines found</h3>
              <p className="mt-1 text-xs text-slate-500">
                {searchTerm ? 'Try adjusting your search criteria.' : 'Create a line first to see status updates.'}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {paginatedData.map((item) => (
                <div key={item.id} className="bg-white rounded-xl shadow-sm border border-slate-200 p-4">
                  <div className="flex items-center justify-between mb-3 border-b border-slate-100 pb-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-slate-800 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                        Line {item.lineNumber}
                      </span>
                      <div className="text-xs font-semibold text-slate-700 truncate max-w-[150px]">{item.lineName}</div>
                    </div>
                    <span className={`inline-flex px-2 py-0.5 text-[10px] font-bold rounded-full ${
                      (item.status || 'Active') === 'Active'
                        ? 'bg-green-50 text-green-700 border border-green-200'
                        : 'bg-red-50 text-red-700 border border-red-200'
                    }`}>
                      {item.status || 'Active'}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-y-2 gap-x-4 text-xs">
                    <div>
                      <span className="text-slate-400 block text-[10px]">Thittam Date</span>
                      <span className="text-slate-700 font-medium">
                        {item.lineOpenDate ? new Date(item.lineOpenDate).toLocaleDateString() : 'N/A'}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px]">Latest Update</span>
                      <span className="text-slate-700 font-medium">
                        {item.updatedAt ? new Date(item.updatedAt).toLocaleDateString() : 'N/A'}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px]">Collection Amount</span>
                      <span className="text-slate-500 italic">Nil</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px]">Expense Amount</span>
                      <span className="text-slate-500 italic">Nil</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px]">Loan Amount</span>
                      <span className="text-slate-500 italic">Nil</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px]">Interest Amount</span>
                      <span className="text-slate-500 italic">Nil</span>
                    </div>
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
                    onClick={() => handleSort('lineNumber')}
                  >
                    <div className="flex items-center gap-1.5">
                      Line Number
                      {sortConfig.key === 'lineNumber' && (
                        <span className="text-gray-400">{sortConfig.direction === 'asc' ? '↑' : '↓'}</span>
                      )}
                    </div>
                  </th>
                  <th 
                    className="px-4 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider cursor-pointer hover:bg-gray-100 transition-colors duration-200"
                    onClick={() => handleSort('lineOpenDate')}
                  >
                    <div className="flex items-center gap-1.5">
                      Thittam Date
                      {sortConfig.key === 'lineOpenDate' && (
                        <span className="text-gray-400">{sortConfig.direction === 'asc' ? '↑' : '↓'}</span>
                      )}
                    </div>
                  </th>
                  <th className="px-4 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    Line Status
                  </th>
                  <th 
                    className="px-4 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider cursor-pointer hover:bg-gray-100 transition-colors duration-200"
                    onClick={() => handleSort('updatedAt')}
                  >
                    <div className="flex items-center gap-1.5">
                      Latest Update
                      {sortConfig.key === 'updatedAt' && (
                        <span className="text-gray-400">{sortConfig.direction === 'asc' ? '↑' : '↓'}</span>
                      )}
                    </div>
                  </th>
                  <th className="px-4 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    Collection Amount
                  </th>
                  <th className="px-4 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    Expense Amount
                  </th>
                  <th className="px-4 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    Loan Amount
                  </th>
                  <th className="px-4 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    Interest Amount
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {paginatedData.length === 0 ? (
                  <tr>
                    <td colSpan="8" className="px-4 py-8 text-center text-gray-500 text-sm">
                      No line records found
                    </td>
                  </tr>
                ) : (
                  paginatedData.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50 transition-colors duration-150">
                      <td className="px-4 py-4 whitespace-nowrap">
                        <span className="text-xs font-bold text-slate-800 font-mono bg-slate-100 px-2 py-1 rounded border border-slate-200">
                          {item.lineNumber}
                        </span>
                        <span className="ml-2 text-sm font-semibold text-slate-700">{item.lineName}</span>
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-700">
                        {item.lineOpenDate ? new Date(item.lineOpenDate).toLocaleDateString() : 'N/A'}
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap">
                        <span className={`inline-flex px-2.5 py-1 text-xs font-semibold rounded-full ${
                          (item.status || 'Active') === 'Active'
                            ? 'bg-green-100 text-green-800'
                            : 'bg-red-100 text-red-800'
                        }`}>
                          {item.status || 'Active'}
                        </span>
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-700">
                        {item.updatedAt ? new Date(item.updatedAt).toLocaleDateString() : 'N/A'}
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-400 italic">
                        Nil
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-400 italic">
                        Nil
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-400 italic">
                        Nil
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-400 italic">
                        Nil
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Pagination Controls */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between mt-4 bg-white px-4 py-3 rounded-xl border border-slate-200">
            <div className="flex flex-1 justify-between sm:hidden">
              <button
                onClick={() => handlePageChange(currentPage - 1)}
                disabled={currentPage === 1}
                className="relative inline-flex items-center rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                Previous
              </button>
              <button
                onClick={() => handlePageChange(currentPage + 1)}
                disabled={currentPage === totalPages}
                className="relative ml-3 inline-flex items-center rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                Next
              </button>
            </div>
            <div className="hidden sm:flex sm:flex-1 sm:items-center sm:justify-between">
              <div>
                <p className="text-xs sm:text-sm text-slate-600">
                  Showing <span className="font-semibold">{startIndex + 1}</span> to{' '}
                  <span className="font-semibold">
                    {Math.min(startIndex + itemsPerPage, processedData.length)}
                  </span>{' '}
                  of <span className="font-semibold">{processedData.length}</span> results
                </p>
              </div>
              <div>
                <nav className="isolate inline-flex -space-x-px rounded-lg shadow-sm" aria-label="Pagination">
                  <button
                    onClick={() => handlePageChange(currentPage - 1)}
                    disabled={currentPage === 1}
                    className="relative inline-flex items-center rounded-l-lg border border-slate-200 bg-white px-2 py-2 text-xs sm:text-sm font-semibold text-slate-500 hover:bg-slate-50 disabled:opacity-50"
                  >
                    Previous
                  </button>
                  {Array.from({ length: totalPages }).map((_, index) => (
                    <button
                      key={index}
                      onClick={() => handlePageChange(index + 1)}
                      className={`relative inline-flex items-center px-3 sm:px-4 py-2 text-xs sm:text-sm font-semibold border-t border-b border-slate-200 ${
                        currentPage === index + 1
                          ? 'z-10 bg-blue-500 text-white border-blue-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500'
                          : 'bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {index + 1}
                    </button>
                  ))}
                  <button
                    onClick={() => handlePageChange(currentPage + 1)}
                    disabled={currentPage === totalPages}
                    className="relative inline-flex items-center rounded-r-lg border border-slate-200 bg-white px-2 py-2 text-xs sm:text-sm font-semibold text-slate-500 hover:bg-slate-50 disabled:opacity-50"
                  >
                    Next
                  </button>
                </nav>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
