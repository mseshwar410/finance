import React, { useState } from 'react';
import { toast } from 'sonner';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import dayjs from 'dayjs';
import customParseFormat from 'dayjs/plugin/customParseFormat';

dayjs.extend(customParseFormat);

import {
  Search,
  AlertCircle,
  Printer,
  FileText,
  Activity
} from 'lucide-react';

import { FormContainer, SelectField, LineSelect } from '~components/forms';
import {
  useLazyGetAccountsQuery,
  useLazyGetCollectionsByDateQuery
} from '~services/apiSlice';

import DatePickerField from '../account/components/DatePickerField';

export default function CollectionEnquiry() {
  const [triggerGetAccounts, { isFetching: isFetchingAccounts }] = useLazyGetAccountsQuery();
  const [triggerGetCollections, { isFetching: isFetchingCollections }] = useLazyGetCollectionsByDateQuery();

  const [results, setResults] = useState(null);
  const [hasSearched, setHasSearched] = useState(false);
  const [searchParams, setSearchParams] = useState({ searchType: 'PAID', lineNo: '', date: '' });

  const searchTypeOptions = [
    { value: 'PAID', label: 'Paid List' },
    { value: 'UNPAID', label: 'Unpaid List' }
  ];

  const defaultValues = {
    searchType: 'PAID',
    lineNo: '',
    date: dayjs().format('DD-MM-YYYY')
  };

  const handleSearchSubmit = async (data) => {
    try {
      const { searchType, lineNo, date } = data;
      if (!lineNo) {
        toast.error("Please select a line number");
        return;
      }

      setSearchParams({ searchType, lineNo, date });

      // Fetch accounts for the selected line
      const accountsRaw = await triggerGetAccounts({ lineNumber: parseInt(lineNo, 10) }).unwrap();
      const accounts = accountsRaw?.data || accountsRaw || [];

      // Fetch collections for the selected date
      const collectionsRaw = await triggerGetCollections(date).unwrap();
      const collections = collectionsRaw?.data || collectionsRaw || [];

      if (searchType === 'PAID') {
        // Find collections recorded on this date for the selected line with collectedAmount > 0
        const paidCollections = collections.filter(
          (c) => String(c.lineNumber) === String(lineNo) && c.collectedAmount > 0
        );

        setResults(
          paidCollections.map((c) => ({
            accountNo: c.accountNo,
            customerName: c.customerName,
            collectionAmt: c.collectedAmount,
            status: c.status || 'ACTIVE'
          }))
        );
      } else {
        // Find ACTIVE accounts on this line that do NOT have a collection entry (or collectedAmount === 0) on this date
        const activeAccounts = accounts.filter((a) => a.status === 'ACTIVE');

        const unpaidAccounts = activeAccounts.filter((acc) => {
          const hasPaid = collections.some(
            (c) => String(c.accountNo) === String(acc.accountNo) && c.collectedAmount > 0
          );
          return !hasPaid;
        });

        setResults(
          unpaidAccounts.map((acc) => ({
            accountNo: acc.accountNo,
            customerName: acc.customer?.name || 'N/A',
            collectionAmt: 0,
            status: acc.status
          }))
        );
      }
      setHasSearched(true);
      toast.success('Search completed successfully.');
    } catch (err) {
      toast.error('Search failed. Please try again.');
      console.error(err);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const isSearching = isFetchingAccounts || isFetchingCollections;

  const totalCollected = results?.reduce((sum, r) => sum + (r.collectionAmt || 0), 0) || 0;

  return (
    <LocalizationProvider dateAdapter={AdapterDayjs}>
      {/* Print-specific style helper */}
      <style>{`
        @media print {
          body * { visibility: hidden; }
          #print-area, #print-area * { visibility: visible; }
          #print-area { position: absolute; left: 0; top: 0; width: 100%; }
          .no-print { display: none !important; }
        }
      `}</style>

      <div className="bg-gradient-to-br from-slate-50 to-slate-100 p-3 sm:p-4 min-h-screen">
        <div className="max-w-7xl mx-auto">
          {/* ── Main Card ── */}
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">

            {/* Sub-header */}
            <div className="flex items-center justify-between px-5 py-3 border-b border-slate-100 bg-slate-50/60">
              <div className="flex items-center gap-2.5">
                <div className="bg-gradient-to-r from-blue-500 to-indigo-500 p-2 rounded-xl text-white">
                  <FileText size={16} />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-slate-800">Collection Enquiry</h2>
                  <p className="text-slate-400 text-xs">View paid or unpaid collections by line & date</p>
                </div>
              </div>
              {hasSearched && results && results.length > 0 && (
                <div className="flex items-center gap-2">
             
                  <button
                    onClick={handlePrint}
                    className="no-print flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 font-semibold hover:bg-slate-50 transition-all text-xs"
                  >
                    <Printer size={12} />
                    Print
                  </button>
                </div>
              )}
            </div>

            {/* ── Filter Form ── */}
            <div className="p-4 sm:p-5 no-print border-b border-slate-100">
              <FormContainer
                defaultValues={defaultValues}
                onSubmit={handleSearchSubmit}
              >
                <div className="flex flex-col sm:flex-row items-end gap-3">
                  <div className="flex-1 w-full">
                    <SelectField
                      name="searchType"
                      label="Search Type"
                      options={searchTypeOptions}
                      compact
                      required
                    />
                  </div>
                  <div className="flex-1 w-full">
                    <LineSelect
                      name="lineNo"
                      label="Line Number"
                      compact
                      required
                    />
                  </div>
                  <div className="flex-1 w-full">
                    <DatePickerField
                      name="date"
                      label="Select Date"
                      compact
                    />
                  </div>
                  <div className="flex-shrink-0">
                    <button
                      type="submit"
                      disabled={isSearching}
                      className="flex items-center gap-2 px-5 py-2 rounded-lg bg-gradient-to-r from-blue-500 to-indigo-600 text-white font-semibold hover:from-blue-600 hover:to-indigo-700 transition-all shadow-md text-sm disabled:from-slate-300 disabled:to-slate-400 disabled:cursor-not-allowed whitespace-nowrap cursor-pointer"
                    >
                      <Search size={15} />
                      {isSearching ? 'Searching...' : 'Search'}
                    </button>
                  </div>
                </div>
              </FormContainer>
            </div>

            {/* ── Results Area ── */}
            <div id="print-area">
              {!hasSearched ? (
                <div className="p-10 text-center">
                  <Search className="mx-auto text-slate-300 mb-2" size={36} />
                  <p className="text-sm text-slate-400 font-medium">Select filters and click Search to view results</p>
                </div>
              ) : !results || results.length === 0 ? (
                <div className="p-10 text-center space-y-2">
                  <AlertCircle className="mx-auto text-slate-300" size={36} />
                  <h3 className="font-semibold text-slate-600 text-sm">No Records Found</h3>
                  <p className="text-xs text-slate-400 max-w-sm mx-auto">
                    No {searchParams.searchType === 'PAID' ? 'paid' : 'unpaid'} accounts found for Line {searchParams.lineNo} on {searchParams.date}.
                  </p>
                </div>
              ) : (
                <>
                  {/* Table */}
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm border-collapse">
                      <thead className="sticky top-0 bg-slate-50 z-10 shadow-[0_1px_0_0_rgba(226,232,240,1)]">
                        <tr className="text-slate-600 font-semibold text-xs">
                          <th className="px-4 py-3 border-r border-slate-200">S.No</th>
                          <th className="px-4 py-3 border-r border-slate-200">Account No</th>
                          <th className="px-4 py-3 border-r border-slate-200">Customer Name</th>
                          <th className="px-4 py-3 border-r border-slate-200 text-right">Amount</th>
                          <th className="px-4 py-3 text-center">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {results.map((row, index) => (
                          <tr key={index} className="hover:bg-slate-50/50">
                            <td className="px-4 py-2.5 border-r border-slate-200 font-medium text-slate-500">{index + 1}</td>
                            <td className="px-4 py-2.5 border-r border-slate-200 font-mono font-bold text-slate-800">{row.accountNo}</td>
                            <td className="px-4 py-2.5 border-r border-slate-200 font-semibold text-slate-700">{row.customerName}</td>
                            <td className="px-4 py-2.5 border-r border-slate-200 text-right font-bold text-emerald-600">
                              {row.collectionAmt > 0 ? `₹${row.collectionAmt.toLocaleString('en-IN')}` : '0'}
                            </td>
                            <td className="px-4 py-2.5 text-center">
                              <span
                                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                                  row.status === 'ACTIVE'
                                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                    : 'bg-red-50 text-red-700 border-red-200'
                                }`}
                              >
                                <span className={`h-1.5 w-1.5 rounded-full ${row.status === 'ACTIVE' ? 'bg-emerald-500' : 'bg-red-500'}`}></span>
                                {row.status}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                      {results.length > 0 && (
                        <tfoot className="bg-slate-100 font-bold text-slate-800 border-t border-slate-200">
                          <tr>
                            <td className="px-4 py-3" colSpan={3}>Total Summary ({results.length} records)</td>
                            <td className="px-4 py-3 text-right text-emerald-700">
                              ₹{totalCollected.toLocaleString('en-IN')}
                            </td>
                            <td className="px-4 py-3"></td>
                          </tr>
                        </tfoot>
                      )}
                    </table>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </LocalizationProvider>
  );
}
