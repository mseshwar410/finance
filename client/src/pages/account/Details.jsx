import React, { useState, useMemo, useEffect } from 'react';
import { useForm, FormProvider } from 'react-hook-form';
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
  Download,
  CheckCircle2
} from 'lucide-react';
import { useLazySearchAccountDetailsQuery } from '~services/apiSlice';
import PaymentHistoryModal from '~components/PaymentHistoryModal';
import { useAuth } from '../../authentication/AuthContext';
import { LineSelect } from '~components/forms';
import { validateAndFormatSearchQuery, fmt, formatDate } from '~/utils';
import DataTable from '~components/ui/DataTable';

export default function AccountDetails() {
  const { user } = useAuth();
  const orgCode = user?.uniqueCode || 'RVE';
  const [triggerSearch, { data: searchResults, isFetching }] = useLazySearchAccountDetailsQuery();

  const resultsArray = Array.isArray(searchResults?.data)
    ? searchResults.data
    : Array.isArray(searchResults)
    ? searchResults
    : [];

  const methods = useForm({
    defaultValues: {
      searchType: 'accountNo',
      query: '',
      lineNumber: ''
    }
  });

  const { register, handleSubmit: hookSubmit, watch, setValue, setError, clearErrors, formState: { errors, touchedFields, isSubmitted } } = methods;

  const { searchType, query, lineNumber } = watch();
  
  const hasQueryError = !!errors.query;
  const isQuerySuccess = !hasQueryError && query && query !== '';

  const isSearchTypeSuccess = searchType && searchType !== '';

  const [searched, setSearched] = useState(false);
  const [selectedAccount, setSelectedAccount] = useState(null);

  useEffect(() => {
    setSearched(false);
  }, [searchType, lineNumber, query]);

  const columns = useMemo(() => [
    {
      key: 'sno',
      label: 'S No',
      render: (_, index) => index + 1,
      className: 'font-semibold text-slate-500'
    },
    {
      key: 'customerCode',
      label: 'Customer ID',
      sortable: true,
      className: 'font-semibold text-slate-500'
    },
    {
      key: 'accountNo',
      label: 'Account No',
      sortable: true,
      className: 'font-bold text-slate-800 cursor-pointer hover:bg-slate-100/50 transition-colors',
      render: (row) => (
        <span className="flex items-center gap-1 text-blue-600 hover:text-blue-700" onClick={(e) => {
          e.stopPropagation();
          setSelectedAccount(row);
        }}>
          <CreditCard className="text-blue-500 flex-shrink-0 hover:scale-110 transition-transform" size={13} />
          <span className="hover:underline">{row.accountNo}</span>
        </span>
      )
    },
    {
      key: 'customerName',
      label: 'Customer Name',
      sortable: true,
      className: 'font-semibold text-slate-700'
    },
    {
      key: 'lineNumber',
      label: 'Line No',
      sortable: true,
      className: 'font-medium text-slate-500'
    },
    {
      key: 'openDate',
      label: 'Open Date',
      sortable: true,
      className: 'text-slate-500 font-medium',
      render: (row) => (
        <span className="flex items-center gap-1 justify-start">
          <Calendar size={12} className="text-slate-400 flex-shrink-0" />
          <span>{formatDate(row.openDate)}</span>
        </span>
      )
    },
    {
      key: 'closeDate',
      label: 'Close Date',
      sortable: true,
      className: 'text-slate-500 font-medium',
      render: (row) => (
        <span className="flex items-center gap-1 justify-start">
          <Calendar size={12} className="text-slate-400 flex-shrink-0" />
          <span>{formatDate(row.closeDate)}</span>
        </span>
      )
    },
    {
      key: 'loanAmount',
      label: 'Loan Amt',
      sortable: true,
      align: 'right',
      className: 'font-medium text-slate-600',
      render: (row) => `₹${row.loanAmount ? fmt(row.loanAmount) : '0.00'}`
    },
    {
      key: 'interestAmount',
      label: 'Interest',
      sortable: true,
      align: 'right',
      className: 'font-medium text-slate-500',
      render: (row) => `₹${row.interestAmount ? fmt(row.interestAmount) : '0.00'}`
    },
    {
      key: 'diffAmount',
      label: 'Diff Amt',
      sortable: true,
      align: 'right',
      getValue: (row) => {
        const totalL = (row.loanAmount ?? 0) + (row.interestAmount ?? 0);
        return (row.paidAmount ?? 0) - totalL;
      },
      render: (row) => {
        const totalL = (row.loanAmount ?? 0) + (row.interestAmount ?? 0);
        const diffAmount = (row.paidAmount ?? 0) - totalL;
        return (
          <span className={`font-bold ${diffAmount >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
            ₹{fmt(diffAmount)}
          </span>
        );
      }
    },
    {
      key: 'paidDues',
      label: 'Paid Dues',
      sortable: true,
      align: 'right',
      className: 'font-semibold text-slate-600',
      render: (row) => row.paidDues ?? 0
    },
    {
      key: 'totalDays',
      label: 'Total Days',
      sortable: true,
      align: 'right',
      className: 'font-semibold text-slate-600',
      getValue: (row) => {
        const openD = dayjs(row.openDate);
        const closeD = row.closeDate ? dayjs(row.closeDate) : dayjs();
        return Math.max(0, closeD.diff(openD, 'day'));
      },
      render: (row) => {
        const openD = dayjs(row.openDate);
        const closeD = row.closeDate ? dayjs(row.closeDate) : dayjs();
        return Math.max(0, closeD.diff(openD, 'day'));
      }
    },
    {
      key: 'status',
      label: 'Status',
      sortable: true,
      align: 'center',
      render: (row) => {
        const isClosed = row.status === 'CLOSED';
        const isDelinquent = row.status === 'DEFAULTED';
        return (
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
        );
      }
    }
  ], []);

  const handleSearch = async (data) => {
    const result = validateAndFormatSearchQuery(data.searchType, data.query, orgCode, data.lineNumber || 1);
    const finalQuery = result.query || data.query;
    setValue('query', finalQuery);

    try {
      await triggerSearch({
        type: data.searchType,
        query: finalQuery,
        lineNumber: data.searchType === 'accountNo' ? parseInt(data.lineNumber, 10) : undefined
      }).unwrap();
      setSearched(true);
    } catch (err) {
      setError('query', { type: 'manual', message: err?.data?.message || 'Failed to fetch details.' });
    }
  };

  return (
    <div className="bg-gradient-to-br from-slate-50 to-slate-100 p-3 sm:p-4 md:p-6 min-h-screen">
      <div className="w-full max-w-[calc(100vw-24px)] sm:max-w-[calc(100vw-32px)] md:max-w-[calc(100vw-48px)] lg:max-w-7xl mx-auto bg-white rounded-xl sm:rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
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
        <FormProvider {...methods}>
          <form onSubmit={hookSubmit(handleSearch)} className="p-5 border-b border-slate-100 bg-slate-50/30">
            <div className={`grid grid-cols-1 ${searchType === 'accountNo' ? 'sm:grid-cols-4' : 'sm:grid-cols-3'} gap-3 items-start`}>
              {/* Search Type */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-slate-600 flex items-center gap-1.5">
                  <Hash className="text-slate-400" size={13} />
                  <span>Search Type</span>
                  {isSearchTypeSuccess && <CheckCircle2 className="text-green-500" size={13} />}
                </label>
                <select
                  {...register('searchType', {
                    onChange: (e) => {
                      setValue('query', '');
                      setValue('lineNumber', '');
                      clearErrors();
                      setSearched(false);
                    }
                  })}
                  className={`w-full px-3 py-2 rounded-lg border transition-all ${
                    isSearchTypeSuccess
                      ? 'border-green-200 bg-green-50/50 focus:ring-2 focus:ring-green-500/20 focus:border-green-500'
                      : 'border-slate-300 bg-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500'
                  } text-slate-800 text-sm outline-none`}
                >
                  <option value="accountNo">Account No</option>
                  <option value="customerId">Customer ID</option>
                  <option value="mobileNumber">Mobile Number</option>
                </select>
              </div>

              {/* Line Number Dropdown (Only for Account No search type) */}
              {searchType === 'accountNo' && (
                <LineSelect
                  name="lineNumber"
                  label="Line Number"
                  icon={Activity}
                  compact
                  required="Please select a line number."
                />
              )}

              {/* Query string */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-slate-600 flex items-center gap-1.5">
                  {searchType === 'mobileNumber' ? (
                    <Phone className="text-slate-400" size={13} />
                  ) : searchType === 'accountNo' ? (
                    <CreditCard className="text-slate-400" size={13} />
                  ) : (
                    <User className="text-slate-400" size={13} />
                  )}
                  <span>
                    {searchType === 'accountNo' ? 'Account No' :
                     searchType === 'customerId' ? 'Customer ID' :
                     'Mobile Number'}
                  </span>
                  <span className="text-red-500">*</span>
                  {isQuerySuccess && <CheckCircle2 className="text-green-500" size={13} />}
                  {hasQueryError && <AlertCircle className="text-red-500" size={13} />}
                </label>
                <input
                  type={searchType === 'mobileNumber' ? 'tel' : 'text'}
                  autoComplete="off"
                  {...register('query', {
                    required: searchType === 'accountNo' ? 'Please enter Account No.' :
                              searchType === 'customerId' ? 'Please enter Customer ID.' :
                              'Please enter Mobile Number.',
                    validate: (val) => {
                      const result = validateAndFormatSearchQuery(searchType, val, orgCode, lineNumber || 1);
                      return result.isValid || result.error;
                    },
                    onChange: (e) => {
                      const val = e.target.value;
                      let sanitized = val;
                      if (searchType === 'mobileNumber') {
                        sanitized = val.replace(/\D/g, '').slice(0, 10);
                      } else if (searchType === 'accountNo') {
                        sanitized = val.replace(/\D/g, '').slice(0, 3);
                      } else if (searchType === 'customerId') {
                        sanitized = val.slice(0, orgCode.length + 4);
                      }
                      setValue('query', sanitized);
                      clearErrors('query');
                    }
                  })}
                  placeholder={
                    searchType === 'accountNo' ? 'e.g. 7' :
                    searchType === 'customerId' ? `e.g. ${orgCode}0001` :
                    'e.g. 9876543210'
                  }
                  className={`w-full px-3 py-2 rounded-lg border transition-all ${
                    hasQueryError
                      ? 'border-red-200 bg-red-50/30 focus:ring-2 focus:ring-red-500/20 focus:border-red-500'
                      : isQuerySuccess
                      ? 'border-green-200 bg-green-50/50 focus:ring-2 focus:ring-green-500/20 focus:border-green-500'
                      : 'border-slate-300 bg-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500'
                  } text-slate-800 text-sm outline-none`}
                />
                {hasQueryError && errors.query && (
                  <p className="mt-1 text-xs text-red-500 flex items-center gap-1">
                    <AlertCircle size={14} className="flex-shrink-0" />
                    <span>{errors.query.message}</span>
                  </p>
                )}
              </div>

              {/* Submit */}
              <div className="flex flex-col gap-1.5 w-full">
                <span className="text-xs font-semibold select-none text-transparent hidden sm:block">&nbsp;</span>
                <button
                  type="submit"
                  disabled={isFetching}
                  className="w-full px-5 py-2 rounded-lg bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-bold text-sm transition-all shadow-md shadow-blue-500/10 flex items-center justify-center gap-2 h-[38px]"
                >
                  <Search size={16} />
                  {isFetching ? 'Searching...' : 'Search'}
                </button>
              </div>
            </div>
          </form>
        </FormProvider>

        {/* Results List */}
        <div className="p-5 w-full min-w-0">
          {searched && resultsArray.length > 0 && (
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Search Results ({resultsArray.length})
              </span>
            </div>
          )}

          {(isFetching || searched) ? (
            <DataTable
              data={resultsArray}
              columns={columns}
              loading={isFetching}
              virtualized={true}
              selectedId={selectedAccount?.id}
              onRowClick={(row) => {
                if (!row) setSelectedAccount(null);
              }}
              emptyState={
                searched ? (
                  <div className="flex flex-col items-center justify-center py-16 text-slate-400">
                    <svg className="w-16 h-16 text-slate-300 animate-bounce duration-1000 mb-3" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M20.25 7.5l-.625 10.632a2.25 2.25 0 01-2.247 2.118H6.622a2.25 2.25 0 01-2.247-2.118L3.75 7.5m8.25-3v13.5m0-13.5L8.25 7.5m3.75-3L15.75 7.5M12 17.25h.008v.008H12v-.008z" />
                    </svg>
                    <p className="font-semibold text-slate-500 text-sm">No Data Available</p>
                  </div>
                ) : null
              }
              loadingState={
                <div className="flex flex-col items-center justify-center py-16 text-slate-400">
                  <div className="w-8 h-8 border-4 border-slate-200 border-t-blue-500 rounded-full animate-spin mb-3"></div>
                  <p className="text-sm font-medium">Fetching accounts details...</p>
                </div>
              }
            />
          ) : (
            /* Idle State */
            <div className="flex flex-col items-center justify-center py-16 text-center border-2 border-dashed border-slate-200 rounded-2xl p-5">
              <div className="w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center mb-3">
                <ClipboardList className="text-slate-400" size={22} />
              </div>
              <p className="font-semibold text-slate-600 text-sm">Query Criteria Required</p>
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
