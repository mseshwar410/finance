import React, { useState, useMemo } from 'react';
import { toast } from 'sonner';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import dayjs from 'dayjs';
import customParseFormat from 'dayjs/plugin/customParseFormat';

dayjs.extend(customParseFormat);

import { Search, AlertCircle, Printer, FileText, Activity, ArrowUpDown } from 'lucide-react';

import { FormContainer, SelectField, LineSelect } from '~components/forms';
import { useLazyGetAccountsQuery, useLazyGetCollectionsByDateQuery } from '~services/apiSlice';

import DatePickerField from '../account/components/DatePickerField';
import { useLanguage } from '../../contexts/LanguageContext';

export default function CollectionEnquiry() {
  const { t } = useLanguage();
  const [triggerGetAccounts, { isFetching: isFetchingAccounts }] = useLazyGetAccountsQuery();
  const [triggerGetCollections, { isFetching: isFetchingCollections }] = useLazyGetCollectionsByDateQuery();

  const [results, setResults] = useState(null);
  const [hasSearched, setHasSearched] = useState(false);
  const [searchParams, setSearchParams] = useState({ searchType: 'PAID', lineNo: '', date: '' });

  const [sortConfig, setSortConfig] = useState({ key: 'accountNo', direction: 'asc' });

  // Handle Sort
  const handleSort = (key) => {
    setSortConfig(prev => ({
      key,
      direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc'
    }));
  };

  const sortedResults = useMemo(() => {
    if (!results) return null;
    let sorted = [...results];
    sorted.sort((a, b) => {
      let aVal = a[sortConfig.key];
      let bVal = b[sortConfig.key];

      if (sortConfig.key === 'collectionAmt') {
        aVal = Number(aVal) || 0;
        bVal = Number(bVal) || 0;
      } else if (sortConfig.key === 'lineNumber' || sortConfig.key === 'accountNo') {
        aVal = Number(aVal) || 0;
        bVal = Number(bVal) || 0;
      } else {
        aVal = String(aVal || '').toLowerCase();
        bVal = String(bVal || '').toLowerCase();
      }

      if (aVal === bVal) return 0;
      if (sortConfig.direction === 'asc') {
        return aVal > bVal ? 1 : -1;
      }
      return aVal < bVal ? 1 : -1;
    });
    return sorted;
  }, [results, sortConfig]);

  const searchTypeOptions = [
    { value: 'PAID', label: t('paid-list') || 'Paid List' },
    { value: 'UNPAID', label: t('unpaid-list') || 'Unpaid List' }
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
        toast.error(t('select-line-first') || "Please select a line number");
        return;
      }

      setSearchParams({ searchType, lineNo, date });

      // Fetch accounts for the selected line (or all lines if 'all' is chosen)
      const accountsRaw = await triggerGetAccounts(
        lineNo === 'all' ? { status: 'ACTIVE' } : { lineNumber: parseInt(lineNo, 10), status: 'ACTIVE' }
      ).unwrap();
      const accounts = accountsRaw?.data || accountsRaw || [];

      // Fetch collections for the selected date (filtered by line number unless 'all' is chosen)
      const collectionsRaw = await triggerGetCollections(
        lineNo === 'all' ? { date } : { date, lineNumber: lineNo }
      ).unwrap();
      const collections = collectionsRaw?.data || collectionsRaw || [];

      if (searchType === 'PAID') {
        // Find collections recorded on this date with collectedAmount > 0
        const paidCollections = collections.filter(
          (c) => (lineNo === 'all' || String(c.lineNumber) === String(lineNo)) && c.collectedAmount > 0
        );

        setResults(
          paidCollections.map((c) => ({
            accountNo: c.accountNo,
            customerName: c.customerName,
            lineNumber: c.lineNumber,
            collectionAmt: c.collectedAmount,
            status: c.status || 'ACTIVE'
          }))
        );
      } else {
        // Find ACTIVE accounts that do NOT have a collection entry (or collectedAmount === 0) on this date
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
            lineNumber: acc.lineNumber,
            collectionAmt: 0,
            status: acc.status
          }))
        );
      }
      setHasSearched(true);
    } catch (err) {
      toast.error('Failed to load report. Please try again.');
      console.error(err);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const isSearching = isFetchingAccounts || isFetchingCollections;

  const totalCollected = results?.reduce((sum, r) => sum + (r.collectionAmt || 0), 0) || 0;

  const statusCounts = useMemo(() => {
    let active = 0;
    let closed = 0;
    if (results) {
      for (const r of results) {
        if (r.status === 'ACTIVE') {
          active++;
        } else if (r.status === 'CLOSED') {
          closed++;
        }
      }
    }
    return { active, closed };
  }, [results]);

  return (
    <LocalizationProvider dateAdapter={AdapterDayjs}>
      {/* Styles for clean PDF printing */}
      <style dangerouslySetInnerHTML={{
        __html: `
        @media print {
          /* Hide all UI layout elements */
          aside, nav, header, .no-print, button, input, select, .topbar-class {
            display: none !important;
          }
          
          /* Full page utilization */
          body, html, #root, main, .print-container, div {
            overflow: visible !important;
            height: auto !important;
            margin: 0 !important;
            padding: 0 !important;
            background: white !important;
            box-shadow: none !important;
            border: none !important;
          }
          
          main {
            margin-left: 0 !important;
            padding: 0 !important;
          }

          .print-header {
            display: block !important;
            margin-bottom: 20px;
          }

          table {
            border-collapse: collapse !important;
            width: 100% !important;
          }

          th, td {
            border: 1px solid #cbd5e1 !important;
            padding: 6px 8px !important;
            font-size: 11px !important;
          }

          tfoot {
            background-color: #f1f5f9 !important;
            font-weight: bold !important;
          }
        }
      `}} />

      {/* Print-Only Header */}
      <div className="hidden print-header text-center border-b pb-4">
        <h2 className="text-xl font-bold text-slate-900">{t('collection-enquiry-report') || 'COLLECTION ENQUIRY REPORT'}</h2>
        <p className="text-xs text-slate-500">
          {t('generated-on') || 'Generated on'}: {new Date().toLocaleDateString('en-GB')} {new Date().toLocaleTimeString()}
        </p>
        <div className="mt-2 text-xs flex justify-center gap-6">
          <span><strong>{t('search-type') || 'Type'}:</strong> {searchParams.searchType === 'PAID' ? t('paid-list') : t('unpaid-list')}</span>
          <span><strong>{t('line-number') || 'Line No'}:</strong> {searchParams.lineNo === 'all' ? t('all-lines') : `${t('line')} ${searchParams.lineNo}`}</span>
          <span><strong>{t('select-date') || 'Date'}:</strong> {searchParams.date}</span>
        </div>
      </div>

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
                  <h2 className="text-sm font-bold text-slate-800">{t('collection-enquiry') || 'Collection Enquiry'}</h2>
                  <p className="text-slate-400 text-xs">{t('view-paid-unpaid-desc')}</p>
                </div>
              </div>
              {hasSearched && results && results.length > 0 && (
                <div className="flex items-center gap-2">
                  <button
                    onClick={handlePrint}
                    className="no-print flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 font-semibold hover:bg-slate-50 transition-all text-xs"
                  >
                    <Printer size={12} />
                    {t('print') || 'Print'}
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
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 items-end">
                  <div className="w-full min-w-0">
                    <LineSelect
                      name="lineNo"
                      label={t('line-number') || 'Line Number'}
                      compact
                      includeAllOption
                      required
                    />
                  </div>
                  <div className="w-full min-w-0">
                    <SelectField
                      name="searchType"
                      label={t('search-type') || 'Search Type'}
                      options={searchTypeOptions}
                      compact
                      required
                    />
                  </div>
                  <div className="w-full min-w-0">
                    <DatePickerField
                      name="date"
                      label={t('select-date') || 'Select Date'}
                      compact
                    />
                  </div>
                  <div className="w-full min-w-0">
                    <button
                      type="submit"
                      disabled={isSearching}
                      className="w-full h-[38px] flex items-center justify-center gap-2 px-5 py-2 rounded-lg bg-gradient-to-r from-blue-500 to-indigo-600 text-white font-semibold hover:from-blue-600 hover:to-indigo-700 transition-all shadow-md text-sm disabled:from-slate-300 disabled:to-slate-400 disabled:cursor-not-allowed whitespace-nowrap cursor-pointer"
                    >
                      <Search size={15} />
                      {isSearching ? (t('saving') || 'Searching...') : (t('search') || 'Search')}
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
                  <p className="text-sm text-slate-400 font-medium">{t('select-filters-search')}</p>
                </div>
              ) : !results || results.length === 0 ? (
                <div className="p-10 text-center space-y-2">
                  <AlertCircle className="mx-auto text-slate-300" size={36} />
                  <h3 className="font-semibold text-slate-600 text-sm">{t('no-records-found')}</h3>
                  <p className="text-xs text-slate-400 max-w-sm mx-auto">
                    {t('no-records-found-detail', {
                      type: searchParams.searchType === 'PAID' ? t('paid-list') : t('unpaid-list'),
                      line: searchParams.lineNo === 'all' ? t('all-lines') : `${t('line')} ${searchParams.lineNo}`,
                      date: searchParams.date
                    })}
                  </p>
                </div>
              ) : (
                <>
                  {/* Mobile Card/Row View (No horizontal clipping or text overflow) */}
                  <div className="block sm:hidden divide-y divide-slate-100 rounded-xl border border-slate-200 overflow-hidden bg-white no-print">
                    {sortedResults.map((row, index) => (
                      <div key={index} className="px-3.5 py-3 hover:bg-slate-50/70 transition space-y-1.5">
                        <div className="flex items-center justify-between gap-2 min-w-0">
                          <div className="flex items-center gap-2 min-w-0 flex-wrap">
                            <span className="text-[11px] font-semibold text-slate-400 tabular-nums shrink-0">
                              #{index + 1}
                            </span>
                            <span className="font-mono text-sm font-bold text-slate-900 shrink-0">
                              {row.accountNo}
                            </span>
                            {searchParams.lineNo === 'all' && (
                              <span className="text-[10px] font-semibold text-slate-600 bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200 whitespace-nowrap shrink-0">
                                {t('line')} {row.lineNumber}
                              </span>
                            )}
                          </div>
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border whitespace-nowrap shrink-0 ${row.status === 'ACTIVE'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-red-50 text-red-700 border-red-200'
                              }`}
                          >
                            <span className={`h-1.5 w-1.5 rounded-full ${row.status === 'ACTIVE' ? 'bg-emerald-500' : 'bg-red-500'}`}></span>
                            {row.status === 'ACTIVE' ? t('active') : row.status === 'CLOSED' ? t('inactive') : row.status}
                          </span>
                        </div>

                        <div className="flex items-center justify-between gap-3 min-w-0">
                          <p className="text-sm font-semibold text-slate-800 break-words leading-snug min-w-0 flex-1">
                            {row.customerName}
                          </p>
                          <span className="text-sm font-extrabold text-emerald-600 tabular-nums whitespace-nowrap shrink-0">
                            {row.collectionAmt > 0 ? `₹${row.collectionAmt.toLocaleString('en-IN')}` : '₹0'}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Desktop / Print Responsive Table */}
                  <div
                    className="hidden sm:block w-full max-w-full overflow-x-auto overscroll-x-contain rounded-xl border border-slate-200/80"
                    style={{ WebkitOverflowScrolling: 'touch' }}
                  >
                    <table className="w-full min-w-[680px] text-left text-sm border-collapse">
                      <thead>
                        <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600 uppercase tracking-wider">
                          <th className="px-3 py-3 sm:px-4 sm:py-3.5 border-r border-slate-200 w-16 whitespace-nowrap">{t('sno') || 'S.No'}</th>

                          {searchParams.lineNo === 'all' && (
                            <th className="px-3 py-3 sm:px-4 sm:py-3.5 cursor-pointer hover:bg-slate-100 border-r border-slate-200 whitespace-nowrap" onClick={() => handleSort('lineNumber')}>
                              <div className="flex items-center gap-1">
                                {t('line') || 'Line'} <ArrowUpDown size={12} className="no-print" />
                              </div>
                            </th>
                          )}

                          <th className="px-3 py-3 sm:px-4 sm:py-3.5 cursor-pointer hover:bg-slate-100 border-r border-slate-200 whitespace-nowrap" onClick={() => handleSort('accountNo')}>
                            <div className="flex items-center gap-1">
                              {t('account-number') || 'Account No'} <ArrowUpDown size={12} className="no-print" />
                            </div>
                          </th>

                          <th className="px-3 py-3 sm:px-4 sm:py-3.5 cursor-pointer hover:bg-slate-100 border-r border-slate-200" onClick={() => handleSort('customerName')}>
                            <div className="flex items-center gap-1">
                              {t('name') || 'Customer Name'} <ArrowUpDown size={12} className="no-print" />
                            </div>
                          </th>

                          <th className="px-3 py-3 sm:px-4 sm:py-3.5 cursor-pointer hover:bg-slate-100 text-right border-r border-slate-200 whitespace-nowrap" onClick={() => handleSort('collectionAmt')}>
                            <div className="flex items-center gap-1 justify-end">
                              {t('total-collected-label') || 'Amount'} <ArrowUpDown size={12} className="no-print" />
                            </div>
                          </th>

                          <th className="px-3 py-3 sm:px-4 sm:py-3.5 cursor-pointer hover:bg-slate-100 text-center whitespace-nowrap" onClick={() => handleSort('status')}>
                            <div className="flex items-center gap-1 justify-center">
                              {t('status') || 'Status'} <ArrowUpDown size={12} className="no-print" />
                            </div>
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-sm text-slate-700">
                        {sortedResults.map((row, index) => (
                          <tr key={index} className="hover:bg-slate-50/50 transition">
                            <td className="px-3 py-3 sm:px-4 sm:py-3.5 border-r border-slate-200 font-medium text-slate-500 tabular-nums whitespace-nowrap">{index + 1}</td>
                            {searchParams.lineNo === 'all' && (
                              <td className="px-3 py-3 sm:px-4 sm:py-3.5 border-r border-slate-200 font-medium text-slate-700 whitespace-nowrap">{t('line')} {row.lineNumber}</td>
                            )}
                            <td className="px-3 py-3 sm:px-4 sm:py-3.5 border-r border-slate-200 font-mono font-bold text-slate-900 whitespace-nowrap">{row.accountNo}</td>
                            <td className="px-3 py-3 sm:px-4 sm:py-3.5 border-r border-slate-200 font-semibold text-slate-800 max-w-[260px] break-words">{row.customerName}</td>
                            <td className="px-3 py-3 sm:px-4 sm:py-3.5 border-r border-slate-200 text-right font-bold text-emerald-600 tabular-nums whitespace-nowrap">
                              {row.collectionAmt > 0 ? `₹${row.collectionAmt.toLocaleString('en-IN')}` : '₹0'}
                            </td>
                            <td className="px-3 py-3 sm:px-4 sm:py-3.5 text-center whitespace-nowrap">
                              <span
                                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${row.status === 'ACTIVE'
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                  : 'bg-red-50 text-red-700 border-red-200'
                                  }`}
                              >
                                <span className={`h-1.5 w-1.5 rounded-full ${row.status === 'ACTIVE' ? 'bg-emerald-500' : 'bg-red-500'}`}></span>
                                {row.status === 'ACTIVE' ? t('active') : row.status === 'CLOSED' ? t('inactive') : row.status}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Responsive Bottom Summary Bar (Always visible without clipping) */}
                  {results.length > 0 && (
                    <div className="mt-3 rounded-xl bg-slate-100/90 border border-slate-200 px-3.5 py-3 sm:px-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
                      <div className="flex items-center justify-between sm:justify-start gap-3">
                        <span className="text-xs sm:text-sm font-bold text-slate-700">
                          {t('total-collected') || 'Total Collected'}
                        </span>
                        <span className="text-sm sm:text-base font-black text-emerald-700 tabular-nums">
                          ₹{totalCollected.toLocaleString('en-IN')}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center justify-between sm:justify-end gap-1.5 text-xs font-semibold pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-200/80">
                        <span className="text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200/70 text-[11px] font-bold tabular-nums">
                          {statusCounts.active} {t('active')}
                        </span>
                        <span className="text-slate-400 font-normal">+</span>
                        <span className="text-red-700 bg-red-50 px-2 py-0.5 rounded border border-red-200/70 text-[11px] font-bold tabular-nums">
                          {statusCounts.closed} {t('inactive')}
                        </span>
                        <span className="text-slate-400 font-normal">=</span>
                        <span className="bg-slate-200 text-slate-800 px-2 py-0.5 rounded border border-slate-300 text-[11px] font-bold tabular-nums">
                          {results.length}
                        </span>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </LocalizationProvider>
  );
}
