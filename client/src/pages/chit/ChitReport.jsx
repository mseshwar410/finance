import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm, FormProvider } from 'react-hook-form';
import { ArrowLeft, Search, PiggyBank, Eye } from 'lucide-react';
import { toast } from 'sonner';
import dayjs from 'dayjs';
import DataTable from '~components/ui/DataTable';
import LineSelect from '~components/forms/LineSelect';
import SelectField from '~components/forms/SelectField';
import { useLazyGetChitsQuery, useLazyGetChitEntriesQuery } from '~services/apiSlice';
import ChitEntriesModal from './components/ChitEntriesModal';

export default function ChitReport() {
  const navigate = useNavigate();

  const methods = useForm({
    defaultValues: {
      statusFilter: 'ALL',
      lineNo: 'all'
    }
  });

  const { handleSubmit } = methods;

  const [appliedFilters, setAppliedFilters] = useState({
    statusFilter: 'ALL',
    lineFilter: 'all'
  });

  const [hasSearched, setHasSearched] = useState(false);
  const [triggerGetChits, { data: chitsResponse, isFetching: isLoading }] = useLazyGetChitsQuery();
  const [triggerGetChitEntries] = useLazyGetChitEntriesQuery();

  const [entriesModal, setEntriesModal] = useState({ open: false, chit: null, entries: [], loading: false });

  const handleBack = () => {
    navigate(-1);
  };

  const chits = useMemo(() => {
    if (Array.isArray(chitsResponse?.data?.data)) {
      return chitsResponse.data.data;
    }
    return Array.isArray(chitsResponse?.data)
      ? chitsResponse.data
      : Array.isArray(chitsResponse)
        ? chitsResponse
        : [];
  }, [chitsResponse]);



  const handleSearchSubmit = async (data) => {
    try {
      await triggerGetChits({
        isCompleted: data.statusFilter === 'RUNNING' ? 'false' : data.statusFilter === 'COMPLETED' ? 'true' : undefined,
        lineNo: data.lineNo && data.lineNo !== 'all' ? data.lineNo : undefined
      }).unwrap();
      setAppliedFilters({
        statusFilter: data.statusFilter,
        lineFilter: data.lineNo
      });
      setHasSearched(true);
      toast.success('Report updated successfully');
    } catch (err) {
      toast.error('Failed to fetch chits records');
    }
  };

  const fmtCurrency = (v) => Number(v).toLocaleString('en-IN');

  const columns = useMemo(() => [
    {
      key: 'index',
      label: 'S.No',
      align: 'center',
      render: (row, idx) => idx + 1
    },
    {
      key: 'chitNameCustId',
      label: 'Cust ID',
      align: 'left',
      sortable: true,
      className: 'font-semibold text-slate-800 dark:text-slate-200'
    },
    {
      key: 'customerName',
      label: 'Name',
      align: 'left',
      sortable: true,
      className: 'text-slate-700 dark:text-slate-350 font-medium'
    }, {
      key: 'lineNo',
      label: 'Line No',
      align: 'center',
      sortable: true,
      render: (row) => ` ${row.lineNo}`
    },
    {
      key: 'chitAmount',
      label: 'Chit Amount',
      align: 'right',
      sortable: true,
      render: (row) => `₹${fmtCurrency(row.chitAmount)}`,
      className: 'font-bold text-emerald-600 dark:text-emerald-400'
    },
    {
      key: 'chitOpenDate',
      label: 'Open Date',
      align: 'center',
      sortable: true,
      render: (row) => dayjs(row.chitOpenDate).format('DD-MM-YYYY'),
      getValue: (row) => row.chitOpenDate ? new Date(row.chitOpenDate).getTime() : 0
    },
    {
      key: 'totalDue',
      label: 'Total Due',
      align: 'center',
      sortable: true,
      render: (row) => `${row.totalDue}`
    },
    {
      key: 'commissionAmount',
      label: 'Commission',
      align: 'right',
      sortable: true,
      render: (row) => {
        const pct = row.chitAmount > 0 ? (row.commissionAmount / row.chitAmount) * 100 : 0;
        return (
          <div className="flex items-center justify-end gap-1.5">
            <span className="font-semibold text-rose-500">₹{fmtCurrency(row.commissionAmount)}</span>
            <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">({pct.toFixed(2)}%)</span>
          </div>
        );
      }
    },
    {
      key: 'paidDues',
      label: 'Paid Dues',
      align: 'center',
      sortable: true,
      render: (row) => (
        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400">
          {row.paidDues || 0} Dues
        </span>
      ),
      getValue: (row) => row.paidDues || 0
    },
    {
      key: 'isCompleted',
      label: 'Status',
      align: 'center',
      sortable: true,
      render: (row) => (
        <span
          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${!row.isCompleted
            ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400'
            : 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400'
            }`}
        >
          {row.isCompleted ? 'Completed' : 'Active  '}
        </span>
      )
    },
    {
      key: 'actions',
      label: 'Actions',
      align: 'center',
      render: (row) => {
        if (!row.paidDues || row.paidDues === 0) {
          return <span className="text-slate-400 dark:text-slate-600">—</span>;
        }
        return (
          <button
            onClick={async (e) => {
              e.stopPropagation();
              setEntriesModal({ open: true, chit: row, entries: [], loading: true });
              try {
                const res = await triggerGetChitEntries(row.id).unwrap();
                const entries = Array.isArray(res?.data?.data) ? res.data.data
                  : Array.isArray(res?.data) ? res.data
                    : Array.isArray(res) ? res : [];
                setEntriesModal((prev) => ({ ...prev, entries, loading: false }));
              } catch {
                toast.error('Failed to fetch chit entries');
                setEntriesModal((prev) => ({ ...prev, loading: false }));
              }
            }}
            className="p-1.5 rounded-lg text-blue-600 hover:text-blue-800 hover:bg-blue-50 dark:hover:bg-blue-950/20 transition-colors cursor-pointer"
            title="View Entries"
          >
            <Eye size={18} />
          </button>
        );
      }
    }
  ], []);

  const statusTypeOptions = [
    { value: 'ALL', label: 'All Chits' },
    { value: 'RUNNING', label: 'Running Chits' },
    { value: 'COMPLETED', label: 'Completed Chits' }
  ];

  return (
    <>
      <div className="bg-slate-50/50 p-3 sm:p-4 md:p-6 print:p-0 print:bg-white min-h-screen">
        <div className="w-full max-w-[calc(100vw-24px)] sm:max-w-[calc(100vw-32px)] md:max-w-[calc(100vw-48px)] lg:max-w-7xl mx-auto space-y-3 sm:space-y-4">
          {/* Header Title Section */}
          <div className="flex items-center justify-between border-b border-slate-100 bg-white dark:bg-slate-900 rounded-xl p-3 sm:p-4 shadow-xs print:hidden border border-slate-200 dark:border-slate-800">
            <div className="flex items-center gap-2.5">
              <div className="bg-gradient-to-br from-purple-500 to-indigo-600 p-2.5 rounded-xl text-white shrink-0 shadow-md shadow-indigo-500/20">
                <PiggyBank size={18} />
              </div>
              <div>
                <h1 className="text-sm sm:text-base font-bold text-slate-800 dark:text-slate-100">Chit Reports</h1>
                <p className="text-slate-400 text-[11px] sm:text-xs hidden sm:block">View and manage active chit groups and client IDs</p>
              </div>
            </div>
            <button
              onClick={handleBack}
              className="flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg bg-slate-500 hover:bg-slate-600 active:bg-slate-700 text-white font-bold text-xs transition cursor-pointer shadow-sm"
            >
              <ArrowLeft size={14} />
              <span>Back</span>
            </button>
          </div>

          {/* Filters Header Section */}
          <FormProvider {...methods}>
            <form
              onSubmit={handleSubmit(handleSearchSubmit)}
              className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-slate-200 dark:border-slate-800 p-3 sm:p-4 print:hidden"
            >
              <div className="flex flex-col md:flex-row items-end gap-3">
                {/* Line No Filter */}
                <div className="w-full sm:w-60 md:w-64">
                  <LineSelect
                    name="lineNo"
                    label="Line No"
                    includeAllOption
                    compact
                    className="w-full text-slate-850 dark:text-slate-100"
                  />
                </div>

                {/* Status Filter */}
                <div className="w-full sm:w-60 md:w-64">
                  <SelectField
                    name="statusFilter"
                    label="Chit Status"
                    options={statusTypeOptions}
                    compact
                  />
                </div>

                {/* Search Button */}
                <div className="flex-shrink-0 w-full md:w-auto">
                  <button
                    type="submit"
                    disabled={isLoading}
                    className="w-full md:w-auto flex items-center justify-center gap-2 px-5 py-2 rounded-lg bg-gradient-to-r from-blue-500 to-indigo-600 text-white font-semibold hover:from-blue-655 hover:to-indigo-700 transition-all shadow-md text-xs sm:text-sm whitespace-nowrap cursor-pointer h-[38px] disabled:from-slate-300 disabled:to-slate-400 disabled:cursor-not-allowed"
                  >
                    <Search size={14} className={isLoading ? 'animate-spin' : ''} />
                    <span>{isLoading ? 'Searching...' : 'Search'}</span>
                  </button>
                </div>
              </div>
            </form>
          </FormProvider>

          {/* Data Table wrapper card */}
          {hasSearched && (
            <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs">
              {/* Table list summary count */}
              <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/40 dark:bg-slate-900/40 print:hidden">
                <div>
                  <h3 className="text-xs font-bold text-slate-800 dark:text-slate-100">Configured Chits ({chits.length})</h3>
                </div>
              </div>

              <div className="p-0">
                <DataTable
                  data={chits}
                  columns={columns}
                  virtualized={false}
                  maxHeight="calc(100vh - 290px)"
                  loading={isLoading}
                  emptyState={
                    <div className="py-12 px-4 text-center">
                      <div className="text-3xl mb-2 text-slate-300">📁</div>
                      <h4 className="text-sm font-bold text-slate-700 dark:text-slate-300">No chits found</h4>
                      <p className="text-xs text-slate-400 mt-0.5">
                        {appliedFilters.statusFilter !== 'ALL' || appliedFilters.lineFilter !== 'all'
                          ? 'Try adjusting your filter criteria'
                          : 'Create a chit in Chit Create page to get started'}
                      </p>
                    </div>
                  }
                />
              </div>
            </div>
          )}
        </div>
      </div>

      <ChitEntriesModal
        isOpen={entriesModal.open}
        onClose={() => setEntriesModal({ open: false, chit: null, entries: [], loading: false })}
        chit={entriesModal.chit}
        entries={entriesModal.entries}
        loading={entriesModal.loading}
      />
    </>
  );
}
