import React, { useState } from 'react';
import { toast } from 'sonner';
import dayjs from 'dayjs';
import {
  Search,
  ClipboardList,
  User,
  Phone,
  Hash,
  Activity,
  CreditCard,
  Calendar,
  AlertCircle,
  HelpCircle,
  TrendingUp,
  Download
} from 'lucide-react';
import { useLazySearchAccountDetailsQuery } from '~services/apiSlice';
import PaymentHistoryModal from '~components/PaymentHistoryModal';
import { useAuth } from '../../authentication/AuthContext';

export default function AccountDetails() {
  const { user } = useAuth();
  const orgCode = user?.uniqueCode || 'RVE';
  const [triggerSearch, { data: searchResults, isFetching }] = useLazySearchAccountDetailsQuery();

  const resultsArray = Array.isArray(searchResults?.data)
    ? searchResults.data
    : Array.isArray(searchResults)
    ? searchResults
    : [];

  // ── Form State ──
  const [searchType, setSearchType] = useState('accountNo');
  const [query, setQuery] = useState('');
  const [searched, setSearched] = useState(false);
  const [selectedAccount, setSelectedAccount] = useState(null);

  const handleSearch = async (e) => {
    e.preventDefault();
    let finalQuery = query.trim();
    if (!finalQuery) {
      toast.error('Please enter a search query.');
      return;
    }

    if (searchType === 'accountNo') {
      if (!/^\d+$/.test(finalQuery)) {
        toast.error('Account number must contain digits only.');
        return;
      }
      const numVal = parseInt(finalQuery, 10);
      if (isNaN(numVal) || numVal < 1 || numVal > 999) {
        toast.error('Account number must be between 1 and 999.');
        return;
      }
    } else if (searchType === 'customerId') {
      const regex = new RegExp(`^${orgCode}\\d{4}$`, 'i');
      if (/^\d+$/.test(finalQuery)) {
        finalQuery = `${orgCode}${finalQuery.padStart(4, '0')}`;
        setQuery(finalQuery);
      } else {
        if (!regex.test(finalQuery)) {
          toast.error(`Customer ID must be in format ${orgCode}0001 or numeric (e.g. 1).`);
          return;
        }
        finalQuery = finalQuery.toUpperCase();
        setQuery(finalQuery);
      }
    } else if (searchType === 'mobileNumber') {
      if (!/^\d{10}$/.test(finalQuery)) {
        toast.error('Mobile number must be exactly 10 digits.');
        return;
      }
    }

    try {
      await triggerSearch({ type: searchType, query: finalQuery }).unwrap();
      setSearched(true);
    } catch (err) {
      toast.error(err?.data?.message || 'Failed to fetch details.');
    }
  };

  const fmt = (v) => (v !== undefined && v !== null ? Number(v).toLocaleString('en-IN') : '0');
  const formatDate = (dateStr) => (dateStr ? dayjs(dateStr).format('DD/MM/YYYY') : '—');

  return (
    <div className="bg-gradient-to-br from-slate-50 to-slate-100 p-3 sm:p-4 min-h-screen">
      <div className="max-w-7xl mx-auto bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        {/* Header Banner */}
        <div className="flex items-center gap-3 px-5 py-4 border-b border-slate-100 bg-slate-50">
          <div className="bg-gradient-to-r from-purple-500 to-indigo-500 p-2.5 rounded-xl text-white">
            <ClipboardList size={18} />
          </div>
          <div>
            <h1 className="text-base font-bold text-slate-800">Account Details Lookup</h1>
            <p className="text-slate-500 text-xs">Search for customer active or closed loans and view summary statistics</p>
          </div>
        </div>

        {/* Search Form */}
        <form onSubmit={handleSearch} className="p-5 border-b border-slate-100 bg-slate-50/30">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
            {/* Search Type */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-slate-600 flex items-center gap-1.5">
                <Hash className="text-slate-400" size={13} />
                <span>Search Type</span>
              </label>
              <select
                value={searchType}
                onChange={(e) => {
                  setSearchType(e.target.value);
                  setQuery('');
                  setSearched(false);
                }}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-800 text-sm outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
              >
                <option value="accountNo">Account No</option>
                <option value="customerId">Customer ID</option>
                <option value="mobileNumber">Mobile Number</option>
              </select>
            </div>

            {/* Query string */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-slate-600 flex items-center gap-1.5">
                <Search className="text-slate-400" size={13} />
                <span>Search Details</span>
              </label>
              <input
                type={searchType === 'mobileNumber' ? 'tel' : 'text'}
                value={query}
                placeholder={
                  searchType === 'accountNo' ? 'e.g. 7' :
                  searchType === 'customerId' ? `e.g. ${orgCode}0001` :
                  'e.g. 9876543210'
                }
                onChange={(e) => {
                  const val = e.target.value;
                  if (searchType === 'mobileNumber') {
                    setQuery(val.replace(/\D/g, '').slice(0, 10));
                  } else if (searchType === 'accountNo') {
                    setQuery(val.replace(/\D/g, '').slice(0, 3));
                  } else if (searchType === 'customerId') {
                    setQuery(val.slice(0, orgCode.length + 4));
                  } else {
                    setQuery(val);
                  }
                }}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-800 text-sm outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
              />
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={isFetching}
              className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-bold text-sm transition-all shadow-md shadow-blue-500/10 flex items-center justify-center gap-2 h-[42px]"
            >
              <Search size={16} />
              {isFetching ? 'Searching...' : 'Search'}
            </button>
          </div>
        </form>

        {/* Results List */}
        <div className="p-5">
          {isFetching ? (
            <div className="flex flex-col items-center justify-center py-16 text-slate-400">
              <div className="w-8 h-8 border-4 border-slate-200 border-t-blue-500 rounded-full animate-spin mb-3"></div>
              <p className="text-sm font-medium">Fetching accounts details...</p>
            </div>
          ) : searched && resultsArray.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-slate-400 border border-dashed border-slate-200 rounded-2xl p-5">
              <AlertCircle className="mb-2" size={32} />
              <p className="font-semibold text-slate-600 text-sm">No accounts found</p>
              <p className="text-xs text-slate-400 mt-1 max-w-sm leading-relaxed text-center">
                We couldn't find any active or closed accounts matching "{query}" under search type {searchType === 'accountNo' ? 'Account No' : searchType === 'customerId' ? 'Customer ID' : 'Mobile Number'}.
              </p>
            </div>
          ) : searched && resultsArray.length > 0 ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Search Results ({resultsArray.length})
                </span>
              </div>

              {/* Table Container */}
              <div className="border border-slate-200 rounded-xl overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                      <th className="px-2 py-3 text-xs uppercase tracking-wide border-r border-slate-200">S No</th>
                      <th className="px-2 py-3 text-xs uppercase tracking-wide border-r border-slate-200">Customer ID</th>
                      <th className="px-2 py-3 text-xs uppercase tracking-wide border-r border-slate-200">Account No</th>
                      <th className="px-2 py-3 text-xs uppercase tracking-wide border-r border-slate-200">Customer Name</th>
                      <th className="px-2 py-3 text-xs uppercase tracking-wide border-r border-slate-200">Line No</th>
                      <th className="px-2 py-3 text-xs uppercase tracking-wide border-r border-slate-200">Open Date</th>
                      <th className="px-2 py-3 text-xs uppercase tracking-wide border-r border-slate-200">Close Date</th>
                      <th className="px-2 py-3 text-xs uppercase tracking-wide border-r border-slate-200 text-right">Loan Amt</th>
                      <th className="px-2 py-3 text-xs uppercase tracking-wide border-r border-slate-200 text-right">Interest</th>
                      <th className="px-2 py-3 text-xs uppercase tracking-wide border-r border-slate-200 text-right">Diff Amt</th>
                      <th className="px-2 py-3 text-xs uppercase tracking-wide border-r border-slate-200 text-right">Paid Dues</th>
                      <th className="px-2 py-3 text-xs uppercase tracking-wide border-r border-slate-200 text-right">Total Days</th>
                      <th className="px-2 py-3 text-xs uppercase tracking-wide text-center">Status</th>
                    </tr>
                  </thead> 
                  <tbody className="divide-y divide-slate-100">
                    {resultsArray.map((row, index) => {
                      const totalL = (row.loanAmount ?? 0) + (row.interestAmount ?? 0);
                      const isClosed = row.status === 'CLOSED';
                      const isDelinquent = row.status === 'DEFAULTED';

                      const diffAmount = (row.paidAmount ?? 0) - totalL;
                      const openD = dayjs(row.openDate);
                      const closeD = row.closeDate ? dayjs(row.closeDate) : dayjs();
                      const totalDays = Math.max(0, closeD.diff(openD, 'day'));
                      
                      return (
                        <tr key={row.id} className="hover:bg-slate-50/50 text-slate-700">
                          <td className="px-2 py-2.5 font-semibold text-slate-500 border-r border-slate-200">{index + 1}</td>
                          <td className="px-2 py-2.5 font-semibold text-slate-500 border-r border-slate-200">{row.customerCode}</td>
                          <td 
                            className="px-2 py-2.5 font-bold text-slate-800 border-r border-slate-200 cursor-pointer hover:bg-slate-100/50 transition-colors"
                            onClick={() => setSelectedAccount(row)}
                          >
                            <span className="flex items-center gap-1 text-blue-600 hover:text-blue-700">
                              <CreditCard className="text-blue-500 flex-shrink-0 hover:scale-110 transition-transform" size={13} />
                              <span className="hover:underline">{row.accountNo}</span>
                            </span>
                          </td>
                          <td className="px-2 py-2.5 font-semibold text-slate-700 border-r border-slate-200">{row.customerName}</td>
                          <td className="px-2 py-2.5 font-medium text-slate-500 border-r border-slate-200">{row.lineNumber}</td>
                          <td className="px-2 py-2.5 text-slate-500 font-medium border-r border-slate-200">
                            <span className="flex items-center gap-1 justify-start">
                              <Calendar size={12} className="text-slate-400 flex-shrink-0" />
                              <span>{formatDate(row.openDate)}</span>
                            </span>
                          </td>
                          <td className="px-2 py-2.5 text-slate-500 font-medium border-r border-slate-200">
                            <span className="flex items-center gap-1 justify-start">
                              <Calendar size={12} className="text-slate-400 flex-shrink-0" />
                              <span>{formatDate(row.closeDate)}</span>
                            </span>
                          </td>
                          <td className="px-2 py-2.5 text-right font-medium text-slate-600 border-r border-slate-200">₹{fmt(row.loanAmount)}</td>
                          <td className="px-2 py-2.5 text-right font-medium text-slate-500 border-r border-slate-200">₹{fmt(row.interestAmount)}</td>
                          <td className={`px-2 py-2.5 text-right font-bold border-r border-slate-200 ${diffAmount >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                            ₹{fmt(diffAmount)}
                          </td>
                          <td className="px-2 py-2.5 text-right font-semibold text-slate-600 border-r border-slate-200">
                            {row.paidDues ?? 0}
                          </td>
                          <td className="px-2 py-2.5 text-right font-semibold text-slate-600 border-r border-slate-200">
                            {totalDays} 
                          </td>
                          <td className="px-2 py-2.5 text-center">
                            <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                              isClosed
                                ? 'bg-slate-100 text-slate-600 border-slate-200'
                                : isDelinquent
                                ? 'bg-rose-50 text-rose-700 border-rose-200'
                                : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            }`}>
                              <Activity size={10} />
                              {row.status}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            /* Idle State */
            <div className="flex flex-col items-center justify-center py-16 text-center border-2 border-dashed border-slate-200 rounded-2xl p-5">
              <div className="w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center mb-3">
                <ClipboardList className="text-slate-400" size={22} />
              </div>
              <p className="font-semibold text-slate-600 text-sm">Query Criteria Required</p>
              <p className="text-xs text-slate-400 mt-1 max-w-sm leading-relaxed">
                Choose a search type (Account No, Customer ID, or Mobile Number), enter the keyword above and click search.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Payment History Modal */}
      <PaymentHistoryModal
        isOpen={!!selectedAccount}
        onClose={() => setSelectedAccount(null)}
        account={selectedAccount}
      />
    </div>
  );
}
