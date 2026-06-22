import React, { useState, useMemo, useRef, useEffect } from 'react';
import { ArrowUpDown, ArrowUp, ArrowDown, AlertCircle } from 'lucide-react';
import { useVirtual } from '~components/useVirtual';
import { cn } from '@/lib/utils';

export default function DataTable({
  data = [],
  columns = [],
  onRowClick,
  selectedId,
  virtualized = true,
  rowHeight = 52,
  maxHeight = '600px',
  isPrinting = false,
  emptyState,
  loading = false,
  loadingState,
  totalsRow,
  className = '',
  tableClassName = '',
}) {
  const [sortConfig, setSortConfig] = useState({ key: null, direction: 'asc' });
  const tableWrapperRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        tableWrapperRef.current &&
        !tableWrapperRef.current.contains(event.target)
      ) {
        if (onRowClick && selectedId !== undefined && selectedId !== null) {
          onRowClick(null);
        }
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [onRowClick, selectedId]);

  // Handle column sorting
  const handleSort = (column) => {
    if (!column.sortable) return;
    const key = column.key;
    setSortConfig((prev) => ({
      key,
      direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc',
    }));
  };

  // Process data (sorting)
  const processedData = useMemo(() => {
    if (!sortConfig.key) return data;

    const column = columns.find((c) => c.key === sortConfig.key);
    const sorted = [...data];

    sorted.sort((a, b) => {
      let aValue = column?.getValue ? column.getValue(a) : a[sortConfig.key];
      let bValue = column?.getValue ? column.getValue(b) : b[sortConfig.key];

      // Handle dates
      if (sortConfig.key.toLowerCase().includes('date')) {
        aValue = aValue ? new Date(aValue).getTime() : 0;
        bValue = bValue ? new Date(bValue).getTime() : 0;
      }

      if (aValue === undefined || aValue === null) return 1;
      if (bValue === undefined || bValue === null) return -1;

      if (typeof aValue === 'string' && typeof bValue === 'string') {
        return sortConfig.direction === 'asc'
          ? aValue.localeCompare(bValue)
          : bValue.localeCompare(aValue);
      }

      if (sortConfig.direction === 'asc') {
        return aValue > bValue ? 1 : -1;
      }
      return aValue < bValue ? 1 : -1;
    });

    return sorted;
  }, [data, sortConfig, columns]);

  // Virtualization setup
  const {
    containerRef,
    handleScroll,
    visibleItems,
    topSpacerHeight,
    bottomSpacerHeight,
  } = useVirtual({
    items: processedData,
    rowHeight,
    buffer: 8,
    isPrinting,
    initialContainerHeight: 500,
  });

  const displayItems = virtualized ? visibleItems : processedData;
  const colSpanCount = columns.length;

  return (
    <div
      ref={tableWrapperRef}
      className={`w-full bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden print:border-0 print:shadow-none ${className}`}
    >
      <div
        ref={virtualized ? containerRef : null}
        onScroll={virtualized ? handleScroll : null}
        style={!isPrinting && virtualized ? { maxHeight } : undefined}
        className="w-full overflow-auto print:max-h-none print:overflow-visible"
      >
        <table className={`w-full text-left border-collapse whitespace-nowrap md:whitespace-normal print:w-full print:border-collapse ${tableClassName}`}>
          <thead className="sticky top-0 bg-slate-50 z-10 shadow-xs print:static print:bg-white">
            <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600 uppercase tracking-wider print:bg-white">
              {columns.map((col) => {
                const alignClass =
                  col.align === 'right'
                    ? 'text-right'
                    : col.align === 'center'
                    ? 'text-center'
                    : 'text-left';

                const isSorted = sortConfig.key === col.key;
                
                const SortIcon = () => {
                  if (!col.sortable) return null;
                  if (isSorted) {
                    return sortConfig.direction === 'asc' ? (
                      <ArrowUp size={12} className="print:hidden text-blue-600 font-bold shrink-0" />
                    ) : (
                      <ArrowDown size={12} className="print:hidden text-blue-600 font-bold shrink-0" />
                    );
                  }
                  return (
                    <ArrowUpDown size={12} className="print:hidden text-slate-400 opacity-50 shrink-0 group-hover:opacity-100 transition-opacity" />
                  );
                };

                return (
                  <th
                    key={col.key || col.label}
                    onClick={() => handleSort(col)}
                    className={cn(
                      'px-2.5 py-3 border-r border-slate-200 print:border print:border-slate-300 print:p-1.5 print:text-[11px]',
                      col.sortable ? 'cursor-pointer hover:bg-slate-100 group' : '',
                      alignClass,
                      col.headerClassName
                    )}
                  >
                    {col.sortable ? (
                      col.align === 'right' ? (
                        <div className="flex items-center justify-end gap-1.5 w-full">
                          <SortIcon />
                          <span>{col.label}</span>
                        </div>
                      ) : col.align === 'center' ? (
                        <div className="flex items-center justify-center gap-1.5 w-full">
                          <span>{col.label}</span>
                          <SortIcon />
                        </div>
                      ) : (
                        <div className="flex items-center justify-between w-full gap-2">
                          <span>{col.label}</span>
                          <SortIcon />
                        </div>
                      )
                    ) : (
                      <span>{col.label}</span>
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-xs md:text-sm text-slate-700">
            {loading ? (
              <tr>
                <td colSpan={colSpanCount} className="p-12 text-center text-slate-400 print:hidden">
                  {loadingState || (
                    <>
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500 mx-auto mb-3"></div>
                      <p className="text-sm text-slate-600 font-medium">Fetching records...</p>
                    </>
                  )}
                </td>
              </tr>
            ) : processedData.length === 0 ? (
              <tr>
                <td colSpan={colSpanCount} className="p-8 text-center text-slate-400 print:border-0">
                  {emptyState || (
                    <div className="flex flex-col items-center justify-center py-8">
                      <AlertCircle className="mb-2 text-slate-300" size={32} />
                      <p className="font-semibold text-slate-600">No matching records found.</p>
                    </div>
                  )}
                </td>
              </tr>
            ) : (
              <>
                {virtualized && topSpacerHeight > 0 && (
                  <tr style={{ height: `${topSpacerHeight}px` }}>
                    <td colSpan={colSpanCount} className="p-0 border-0" />
                  </tr>
                )}
                {displayItems.map((row, index) => {
                  const actualIndex = virtualized ? (processedData.indexOf(row) !== -1 ? processedData.indexOf(row) : index) : index;
                  const isSelected = selectedId !== undefined && selectedId !== null && row.id === selectedId;
                  return (
                    <tr
                      key={row.id || actualIndex}
                      onClick={() => onRowClick && onRowClick(row)}
                      className={`hover:bg-emerald-200 transition print:break-inside-avoid ${
                        onRowClick ? 'cursor-pointer' : ''
                      } ${
                        isSelected ? 'bg-emerald-100/80 hover:bg-emerald-200/70 font-medium' : ''
                      }`}
                    >
                      {columns.map((col) => {
                        const alignClass =
                          col.align === 'right'
                            ? 'text-right'
                            : col.align === 'center'
                            ? 'text-center'
                            : 'text-left';

                        return (
                          <td
                            key={col.key || col.label}
                            className={cn(
                              'px-2.5 py-3 border-r border-slate-200 print:border print:border-slate-300 print:p-1.5 print:text-[11px]',
                              alignClass,
                              col.className
                            )}
                          >
                            {col.render ? col.render(row, actualIndex) : row[col.key]}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
                {virtualized && bottomSpacerHeight > 0 && (
                  <tr style={{ height: `${bottomSpacerHeight}px` }}>
                    <td colSpan={colSpanCount} className="p-0 border-0" />
                  </tr>
                )}
              </>
            )}
          </tbody>
          {processedData.length > 0 && totalsRow && (
            <tfoot className="bg-slate-100 font-bold text-slate-800 border-t border-slate-200 sticky bottom-0 z-10 print:static print:bg-slate-50 text-xs md:text-sm">
              {typeof totalsRow === 'function' ? totalsRow(processedData) : totalsRow}
            </tfoot>
          )}
        </table>
      </div>
    </div>
  );
}
