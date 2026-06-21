import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { 
  GripVertical, 
  Save, 
  ArrowLeft, 
  Info, 
  AlertTriangle,
  RefreshCw,
  User,
  Hash,
  Wallet
} from 'lucide-react';
import { 
  useGetLinesQuery, 
  useGetCollectionOrderQuery, 
  useSaveCollectionOrderMutation 
} from '../../services/apiSlice';
import { LineSelect } from '~components/forms';

export default function CollectionOrder() {
  const navigate = useNavigate();
  const { data: dbLines } = useGetLinesQuery();
  const [lineNo, setLineNo] = useState('');
  
  // ── Query & Mutation ──
  const { 
    data: accounts, 
    isFetching, 
    refetch 
  } = useGetCollectionOrderQuery(lineNo ? parseInt(lineNo, 10) : undefined, { 
    skip: !lineNo 
  });
  
  const [saveOrder, { isLoading: isSaving }] = useSaveCollectionOrderMutation();

  // ── Local State ──
  const [items, setItems] = useState([]);
  const [draggedIndex, setDraggedIndex] = useState(null);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  // Parse lines for dropdown
  const rawLines = dbLines?.data || dbLines;
  const lineOptions = Array.isArray(rawLines)
    ? rawLines.map((l) => ({
        value: String(l.lineNumber),
        label: `${l.lineName} (${l.lineNumber})`,
      }))
    : [];

  // Default set first line option when options load
  useEffect(() => {
    if (lineOptions.length > 0 && !lineNo) {
      setLineNo(lineOptions[0].value);
    }
  }, [lineOptions, lineNo]);

  // Sync state when accounts fetch finishes
  useEffect(() => {
    if (accounts) {
      const accountsList = Array.isArray(accounts)
        ? accounts
        : Array.isArray(accounts?.data)
        ? accounts.data
        : [];
      setItems(accountsList);
      setHasUnsavedChanges(false);
    }
  }, [accounts]);

  // Warn on tab close if unsaved
  useEffect(() => {
    const handleBeforeUnload = (e) => {
      if (hasUnsavedChanges) {
        e.preventDefault();
        e.returnValue = 'You have unsaved changes. Are you sure you want to leave?';
        return e.returnValue;
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [hasUnsavedChanges]);

  // ── HTML5 Drag & Drop handlers ──
  const handleDragStart = (e, index) => {
    setDraggedIndex(index);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', String(index));
  };

  const handleDragOver = (e, index) => {
    e.preventDefault();
    if (draggedIndex === null || draggedIndex === index) return;
    
    const newItems = [...items];
    const draggedItem = newItems[draggedIndex];
    newItems.splice(draggedIndex, 1);
    newItems.splice(index, 0, draggedItem);
    
    setDraggedIndex(index);
    setItems(newItems);
    setHasUnsavedChanges(true);
  };

  const handleDragEnd = () => {
    setDraggedIndex(null);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDraggedIndex(null);
  };

  // ── Save handler ──
  const handleSave = async () => {
    if (!lineNo) {
      toast.error('Please select a line first.');
      return;
    }
    try {
      const accountNumbers = items.map(item => item.accountNumber);
      await saveOrder({ accounts: accountNumbers }).unwrap();
      toast.success('Collection order saved successfully!');
      setHasUnsavedChanges(false);
      refetch();
    } catch (err) {
      toast.error(err?.data?.message || 'Failed to save collection order.');
    }
  };

  // ── Reset handler ──
  const handleReset = () => {
    if (accounts) {
      const accountsList = Array.isArray(accounts)
        ? accounts
        : Array.isArray(accounts?.data)
        ? accounts.data
        : [];
      setItems(accountsList);
      setHasUnsavedChanges(false);
      toast.info('Order changes reset.');
    }
  };

  // ── Sort by Account Number handler ──
  const handleSortByAccountNo = () => {
    if (items.length > 0) {
      const sorted = [...items].sort((a, b) => {
        return a.accountNumber.localeCompare(b.accountNumber, undefined, { numeric: true, sensitivity: 'base' });
      });
      setItems(sorted);
      setHasUnsavedChanges(true);
      toast.success('Accounts sorted by Account Number. Click "Save Order" below to save this sequence.');
    }
  };

  return (
    <div className="p-4 sm:p-6 max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <button
            onClick={() => {
              if (hasUnsavedChanges) {
                if (window.confirm('You have unsaved changes. Are you sure you want to discard them?')) {
                  navigate('/collection/entry');
                }
              } else {
                navigate('/collection/entry');
              }
            }}
            className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800 transition-colors mb-2 cursor-pointer"
          >
            <ArrowLeft size={14} />
            Back to Collection Entry
          </button>
          <h1 className="text-xl sm:text-2xl font-bold bg-gradient-to-r from-slate-800 to-slate-900 bg-clip-text text-transparent">
            Collection Order Management
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Configure custom display and collection sequence order for your branch accounts.
          </p>
        </div>

        {/* Toolbar Line Selector & Quick Action */}
        <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
          <div className="w-full sm:w-60">
            <LineSelect
              value={lineNo}
              onChange={(e) => {
                if (hasUnsavedChanges) {
                  if (window.confirm('You have unsaved changes. Changing line will discard these changes. Proceed?')) {
                    setLineNo(e.target.value);
                  }
                } else {
                  setLineNo(e.target.value);
                }
              }}
              compact
            />
          </div>
          {items.length > 0 && (
            <button
              type="button"
              onClick={handleSortByAccountNo}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-700 font-semibold hover:bg-slate-100/70 transition-all text-xs cursor-pointer focus:outline-none"
              title="Align order by Account Number"
            >
              <RefreshCw size={13} />
              Reset by A/C No
            </button>
          )}
        </div>
      </div>

      {/* Unsaved Warning Banner */}
      {hasUnsavedChanges && (
        <div className="flex items-start gap-3 bg-amber-50 border border-amber-200 text-amber-800 p-3.5 rounded-xl text-sm animate-pulse">
          <AlertTriangle size={18} className="mt-0.5 flex-shrink-0 text-amber-600" />
          <div className="flex-1">
            <span className="font-semibold">Unsaved changes detected.</span> Make sure to click <strong className="font-semibold text-amber-950">Save Order</strong> below before exiting or reloading.
          </div>
          <button 
            onClick={handleReset}
            className="flex items-center gap-1 text-xs font-bold text-amber-700 hover:text-amber-950 transition-colors ml-2 cursor-pointer"
          >
            <RefreshCw size={12} />
            Reset
          </button>
        </div>
      )}

      {/* Main Content List Container */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {/* List Header */}
        <div className="bg-slate-50 border-b border-slate-200 px-5 py-4 flex items-center justify-between text-xs font-bold text-slate-600 tracking-wider">
          <div className="flex items-center gap-8">
            <span className="w-8 text-center">POS</span>
            <span>ACCOUNT NO / CUSTOMER NAME</span>
          </div>
          <div>STATUS</div>
        </div>

        {/* List Items */}
        {isFetching ? (
          <div className="py-20 text-center text-slate-500 flex flex-col items-center justify-center gap-3">
            <div className="w-8 h-8 border-4 border-slate-200 border-t-indigo-600 rounded-full animate-spin"></div>
            <span className="text-sm font-semibold">Loading accounts sequence...</span>
          </div>
        ) : items.length === 0 ? (
          <div className="py-20 text-center text-slate-500 flex flex-col items-center justify-center p-6">
            <div className="text-5xl mb-4">📋</div>
            <h3 className="text-base font-semibold text-slate-700 mb-1">No Active Accounts Found</h3>
            <p className="text-xs text-slate-500 max-w-sm">
              {lineNo ? 'There are no active accounts on this line to order.' : 'Select a branch line above to manage collection orders.'}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {items.map((item, index) => {
              const isDragged = draggedIndex === index;
              return (
                <div
                  key={item.id}
                  draggable
                  onDragStart={(e) => handleDragStart(e, index)}
                  onDragOver={(e) => handleDragOver(e, index)}
                  onDragEnd={handleDragEnd}
                  onDrop={handleDrop}
                  className={`flex items-center justify-between px-5 py-4 transition-all duration-150 cursor-grab active:cursor-grabbing hover:bg-slate-50/60 ${
                    isDragged ? 'bg-indigo-50/70 border-y border-indigo-100 opacity-60' : ''
                  }`}
                >
                  <div className="flex items-center gap-4 flex-1 min-w-0">
                    {/* Grip Icon */}
                    <div className="text-slate-400 hover:text-slate-600 transition-colors">
                      <GripVertical size={18} />
                    </div>

                    {/* Order Index */}
                    <div className="w-8 text-center font-mono text-sm font-bold text-slate-500">
                      {index + 1}
                    </div>

                    {/* Account Info */}
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-mono font-bold text-slate-800 text-sm">
                        {item.accountNumber}
                      </span>
                      <span className="text-slate-300">|</span>
                      <span className="font-semibold text-slate-700 text-sm truncate">
                        {item.customerName}
                      </span>
                    </div>
                  </div>

                  {/* Status */}
                  <div>
                    <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold bg-green-50 text-green-700 border border-green-200 uppercase">
                      {item.status || 'ACTIVE'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Footer Save Banner */}
      {items.length > 0 && (
        <div className="flex justify-end gap-3 mt-4">
          <button
            type="button"
            onClick={handleReset}
            disabled={!hasUnsavedChanges || isSaving}
            className="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-semibold hover:bg-slate-50 transition-all text-sm disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            Reset
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={isSaving || !hasUnsavedChanges}
            className="flex items-center gap-2 px-7 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 text-white font-semibold hover:from-emerald-600 hover:to-teal-700 transition-all shadow-lg shadow-emerald-500/20 disabled:opacity-50 text-sm cursor-pointer focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2"
          >
            <Save size={16} />
            {isSaving ? 'Saving...' : 'Save Order'}
          </button>
        </div>
      )}

      {/* Instructions Help Panel */}
      <div className="flex items-start gap-3 bg-slate-50 border border-slate-100 p-4 rounded-xl text-slate-600 text-xs sm:text-sm leading-relaxed">
        <Info size={16} className="mt-0.5 flex-shrink-0 text-slate-400" />
        <div>
          <span className="font-semibold text-slate-700">How ordering works:</span> Drag any account by the left grip icon <GripVertical size={12} className="inline mx-0.5 text-slate-500" /> and drop it at its new position. Click <strong className="font-semibold text-slate-800">Save Order</strong> to apply changes. Prev/Next buttons in the Collection Entry flow will follow this exact order.
        </div>
      </div>
    </div>
  );
}
