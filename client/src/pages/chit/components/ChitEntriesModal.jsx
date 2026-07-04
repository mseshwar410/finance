import React, { useMemo, useState } from 'react';
import dayjs from 'dayjs';
import { Eye, Search, CheckCircle2, Clock, FileText } from 'lucide-react';
import Modal from '~components/ui/Modal';
import DataTable from '~components/ui/DataTable';

export default function ChitEntriesModal({ isOpen, onClose, chit, entries, loading }) {
  if (!chit) return null;

  const [selectedNarration, setSelectedNarration] = useState(null);

  const columns = useMemo(() => [
    {
      key: 'dueNo',
      label: 'Due No',
      align: 'center',
      sortable: true,
      render: (entry) => (
        <span className="font-bold text-slate-800 dark:text-slate-200">
          {entry.dueNo}
        </span>
      ),
    },
    {
      key: 'paidDate',
      label: 'Paid Date',
      align: 'left',
      sortable: true,
      render: (entry) => (
        <span className="text-slate-700 dark:text-slate-300 whitespace-nowrap">
          {entry.paidDate ? dayjs(entry.paidDate).format('DD-MM-YYYY') : '—'}
        </span>
      ),
      getValue: (entry) => entry.paidDate ? new Date(entry.paidDate).getTime() : 0,
    },
    {
      key: 'dueAmount',
      label: 'Due Amt',
      align: 'left',
      sortable: true,
      render: (entry) => (
        <span className="font-semibold text-emerald-600 dark:text-emerald-400">
          ₹{Number(entry.dueAmount || 0).toLocaleString('en-IN')}
        </span>
      ),
    },
    {
      key: 'kaseerAmount',
      label: 'Kaseer Amt',
      align: 'left',
      sortable: true,
      render: (entry) => (
        <span className="text-amber-600 dark:text-amber-400">
          ₹{Number(entry.kaseerAmount || 0).toLocaleString('en-IN')}
        </span>
      ),
    },
    {
      key: 'netAmount',
      label: 'Net Amt',
      align: 'left',
      sortable: true,
      render: (entry) => (
        <span className="font-semibold text-blue-600 dark:text-blue-400">
          ₹{Number(entry.netAmount || 0).toLocaleString('en-IN')}
        </span>
      ),
    },
    {
      key: 'riPercent',
      label: 'RI %',
      align: 'left',
      sortable: true,
      render: (entry) => (
        <span className="text-slate-600 dark:text-slate-400">
          {entry.riPercent != null ? `${Number(entry.riPercent).toFixed(2)}%` : '—'}
        </span>
      ),
    },
    {
      key: 'picked',
      label: 'Picked',
      align: 'left',
      sortable: true,
      render: (entry) =>
        entry.picked ? (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300">
            <CheckCircle2 size={10} /> Picked
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400">
            <Clock size={10} /> —
          </span>
        ),
    },
    {
      key: 'narration',
      label: 'Narration',
      align: 'left',
      sortable: true,
      render: (entry) => {
        if (!entry.narration) return <span className="text-slate-400 dark:text-slate-600">—</span>;
        const isLong = entry.narration.length > 10;
        if (!isLong) {
          return <span className="text-slate-600 dark:text-slate-400">{entry.narration}</span>;
        }
        return (
          <div className="flex items-center text-slate-600 dark:text-slate-400">
            <span>{entry.narration.slice(0, 10)}</span>
            <button
              onClick={(e) => {
                e.stopPropagation();
                setSelectedNarration(entry.narration);
              }}
              className="p-1 rounded-md text-slate-400 hover:text-indigo-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
              title="View Full Narration"
            >
              <FileText size={13} className="text-blue-600 dark:text-blue-400" />
            </button>
          </div>
        );
      },
    },
  ], []);

  const totalDueAmount = useMemo(() => {
    return entries.reduce((sum, entry) => sum + Number(entry.dueAmount || 0), 0);
  }, [entries]);

  const totalsRow = useMemo(() => {
    if (entries.length === 0) return null;
    return (
      <tr className="bg-slate-50 dark:bg-slate-900 font-bold text-slate-800 dark:text-slate-200 border-t border-slate-200 dark:border-slate-800">
        <td className="px-4 py-3 text-left" colSpan={2}>
          Total ({entries.length} Dues)
        </td>
        <td className="px-4 py-3 text-left text-emerald-600 dark:text-emerald-400 font-semibold">
          ₹{totalDueAmount.toLocaleString('en-IN')}
        </td>
        <td className="px-4 py-3" colSpan={4}></td>
      </tr>
    );
  }, [entries.length, totalDueAmount]);

  const subtitle = (
    <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
      <span className="font-semibold text-slate-700 dark:text-slate-200 text-xs">
        {chit.customerName}
      </span>
      <span className="text-slate-300 dark:text-slate-700 select-none mx-0.5">•</span>
      <span className="inline-flex items-center px-1.5 py-0.5 rounded-md text-[11px] font-semibold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-900/30">
        Chit Amt: ₹{Number(chit.chitAmount || 0).toLocaleString('en-IN')}
      </span>
      <span className="text-slate-300 dark:text-slate-700 select-none mx-0.5">•</span>
      <span className="inline-flex items-center px-1.5 py-0.5 rounded-md text-[11px] font-semibold bg-indigo-50 text-indigo-700 dark:bg-indigo-950/30 dark:text-indigo-400 border border-indigo-100 dark:border-indigo-900/30">
        Total Due: {chit.totalDue}
      </span>
      <span className="text-slate-300 dark:text-slate-700 select-none mx-0.5">•</span>
      <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[11px] font-semibold ${chit.isCompleted
          ? 'bg-green-50 text-green-700 dark:bg-green-950/30 dark:text-green-400 border border-green-100 dark:border-green-900/30'
          : 'bg-blue-50 text-blue-700 dark:bg-blue-950/30 dark:text-blue-400 border border-blue-100 dark:border-blue-900/30'
        }`}>
        {chit.isCompleted ? <CheckCircle2 size={10} /> : <Clock size={10} />}
        {chit.isCompleted ? 'Completed' : 'Active'}
      </span>
    </div>
  );

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        title={`Chit Entries — ${chit.chitNameCustId}`}
        subtitle={subtitle}
        icon={Eye}
        maxWidth="max-w-4xl"
      >
        {/* Loading State */}
        {loading && (
          <div className="flex items-center justify-center py-16 gap-2 text-slate-500 dark:text-slate-400">
            <Search size={18} className="animate-spin" />
            <span className="text-sm font-medium">Loading entries...</span>
          </div>
        )}

        {/* Empty State */}
        {!loading && entries.length === 0 && (
          <div className="py-14 text-center">
            <div className="text-4xl mb-2">📭</div>
            <p className="text-sm font-semibold text-slate-600 dark:text-slate-400">No entries recorded yet</p>
            <p className="text-xs text-slate-400 mt-1">Save a voucher for this chit to see entries here.</p>
          </div>
        )}

        {/* Entries Table */}
        {!loading && entries.length > 0 && (
          <>
            <DataTable
              data={entries}
              columns={columns}
              virtualized={false}
              maxHeight="400px"
              totalsRow={totalsRow}
            />
          </>
        )}
      </Modal>

      {/* Narration Card / Modal */}
      <Modal
        isOpen={!!selectedNarration}
        onClose={() => setSelectedNarration(null)}
        title="Narration Detail"
        icon={FileText}
        maxWidth="max-w-md"
      >
        <div className="text-sm text-slate-600 dark:text-slate-300 whitespace-pre-wrap break-words leading-relaxed bg-slate-50 dark:bg-slate-950 p-4 rounded-xl border border-slate-100 dark:border-slate-800">
          {selectedNarration}
        </div>
        <div className="flex justify-end mt-4">
          <button
            onClick={() => setSelectedNarration(null)}
            className="px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold rounded-lg text-xs transition cursor-pointer"
          >
            Close
          </button>
        </div>
      </Modal>
    </>
  );
}
