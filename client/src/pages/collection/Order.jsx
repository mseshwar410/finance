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
  Wallet,
  ChevronUp,
  ChevronDown
} from 'lucide-react';
import { 
  useGetLinesQuery, 
  useGetCollectionOrderQuery, 
  useSaveCollectionOrderMutation 
} from '../../services/apiSlice';
import { LineSelect } from '~components/forms';
import { useLanguage } from '../../contexts/LanguageContext';

export default function CollectionOrder() {
  const { t } = useLanguage();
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
        e.returnValue = t('unsaved-warning') || 'You have unsaved changes. Are you sure you want to leave?';
        return e.returnValue;
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [hasUnsavedChanges, t]);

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
      toast.error(t('select-line-first') || 'Please select a line first.');
      return;
    }
    try {
      const accountNumbers = items.map(item => item.accountNumber);
      await saveOrder({ accounts: accountNumbers }).unwrap();
      toast.success(t('reorder-success') || 'Collection order saved successfully!');
      setHasUnsavedChanges(false);
      refetch();
    } catch (err) {
      toast.error(err?.data?.message || t('reorder-failed') || 'Failed to save collection order.');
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
      toast.info(t('reset-changes') || 'Order changes reset.');
    }
  };

  // ── Sort by Account Number handler ──
  const handleSortByAccountNo = () => {
    if (items.length > 0) {
      const sorted = [...items].sort((a, b) => {
        return String(a.accountNumber).localeCompare(String(b.accountNumber), undefined, { numeric: true, sensitivity: 'base' });
      });
      setItems(sorted);
      setHasUnsavedChanges(true);
      toast.success(t('reorder-success') || 'Accounts sorted by Account Number. Click "Save Order" below to save this sequence.');
    }
  };

  // ── Touch/Click Reordering Fallback for Mobile ──
  const handleMoveUp = (index) => {
    if (index === 0) return;
    const newItems = [...items];
    const temp = newItems[index];
    newItems[index] = newItems[index - 1];
    newItems[index - 1] = temp;
    setItems(newItems);
    setHasUnsavedChanges(true);
  };

  const handleMoveDown = (index) => {
    if (index === items.length - 1) return;
    const newItems = [...items];
    const temp = newItems[index];
    newItems[index] = newItems[index + 1];
    newItems[index + 1] = temp;
    setItems(newItems);
    setHasUnsavedChanges(true);
  };

  return (
    <div className="p-4 sm:p-6 max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <button
            onClick={() => {
              if (hasUnsavedChanges) {
                if (window.confirm(t('unsaved-warning') || 'You have unsaved changes. Are you sure you want to discard them?')) {
                  navigate('/collection/entry');
                }
              } else {
                navigate('/collection/entry');
              }
            }}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-all mb-2 cursor-pointer -ml-2"
          >
            <ArrowLeft size={14} />
            {t('back') || 'Back'}
          </button>
          <h1 className="text-xl sm:text-2xl font-bold bg-gradient-to-r from-slate-800 to-slate-900 bg-clip-text text-transparent">
            {t('collection-order-mgmt') || 'Collection Order Management'}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            {t('collection-order-desc') || 'Configure custom display and collection sequence order for your branch accounts.'}
          </p>
        </div>

        {/* Toolbar Line Selector & Quick Action */}
        <div className="flex flex-row items-center gap-2.5 w-full sm:w-auto">
          <div className="flex-1 sm:w-60 min-w-0">
            <LineSelect
              value={lineNo}
              onChange={(e) => {
                if (hasUnsavedChanges) {
                  if (window.confirm(t('unsaved-warning') || 'You have unsaved changes. Changing line will discard these changes. Proceed?')) {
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
              className="flex items-center justify-center gap-1.5 px-3 py-2 h-[38px] rounded-xl bg-slate-50 border border-slate-200 text-slate-700 font-semibold hover:bg-slate-100/70 transition-all text-xs cursor-pointer focus:outline-none flex-shrink-0"
              title="Align order by Account Number"
            >
              <RefreshCw size={13} />
              <span className="hidden sm:inline">{t('reset-by-ac-no') || 'Reset by A/C No'}</span>
              <span className="inline sm:hidden">{t('reset-ac') || 'Reset A/C'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Unsaved Warning Banner */}
      {hasUnsavedChanges && (
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-amber-50 border border-amber-200 text-amber-800 p-3.5 rounded-xl text-sm animate-pulse">
          <div className="flex items-start gap-3 flex-1 min-w-0">
            <AlertTriangle size={18} className="mt-0.5 flex-shrink-0 text-amber-600" />
            <div className="text-xs sm:text-sm">
              {t('unsaved-warning') || 'Unsaved changes detected.'}
            </div>
          </div>
          <button 
            onClick={handleReset}
            className="flex items-center gap-1 text-xs font-bold text-amber-700 hover:text-amber-950 transition-colors ml-2 sm:ml-0 mt-1 sm:mt-0 cursor-pointer self-end sm:self-auto bg-amber-100 hover:bg-amber-200/80 px-2.5 py-1.5 rounded-lg flex-shrink-0"
          >
            <RefreshCw size={12} />
            {t('reset-changes') || 'Reset Changes'}
          </button>
        </div>
      )}

      {/* Main Content List Container */}
      <div className="bg-white rounded-xl sm:rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {/* List Header (Desktop Only) */}
        <div className="hidden sm:flex bg-slate-50 border-b border-slate-200 px-5 py-4 items-center justify-between text-xs font-bold text-slate-500 sm:text-slate-600 tracking-wider">
          <div className="flex items-center gap-4 flex-1 min-w-0">
            {/* Grip offset */}
            <div className="w-[18px] flex-shrink-0" />
            <span className="w-8 text-center flex-shrink-0">{t('pos') || 'POS'}</span>
            <span>{t('acc-no-cust-name-header') || 'ACCOUNT NO & CUSTOMER NAME'}</span>
          </div>
          <div className="flex-shrink-0">{t('status') || 'STATUS'}</div>
        </div>

        {/* List Items */}
        {isFetching ? (
          <div className="py-20 text-center text-slate-500 flex flex-col items-center justify-center gap-3">
            <div className="w-8 h-8 border-4 border-slate-200 border-t-indigo-600 rounded-full animate-spin"></div>
            <span className="text-sm font-semibold">{t('loading') || 'Loading accounts sequence...'}</span>
          </div>
        ) : items.length === 0 ? (
          <div className="py-20 text-center text-slate-500 flex flex-col items-center justify-center p-6">
            <div className="text-5xl mb-4">📋</div>
            <h3 className="text-base font-semibold text-slate-700 mb-1">{t('no-records-found') || 'No Active Accounts Found'}</h3>
            <p className="text-xs text-slate-500 max-w-sm">
              {lineNo ? t('select-filters-search') : t('select-line-first')}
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
                  className={`transition-all duration-150 hover:bg-slate-50/30 ${
                    isDragged ? 'bg-indigo-50/70 border-y border-indigo-100 opacity-60' : ''
                  }`}
                >
                  {/* Mobile Card View (visible only on mobile) */}
                  <div className="sm:hidden flex flex-col gap-3 p-4">
                    <div className="flex items-center justify-between">
                      {/* Left: Position and Status */}
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-slate-600 bg-slate-100 border border-slate-200/60 px-2 py-0.5 rounded-lg">
                          {t('pos') || 'POS'} #{index + 1}
                        </span>
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-green-50 text-green-700 border border-green-200 uppercase">
                          {item.status === 'ACTIVE' ? t('active') : item.status === 'CLOSED' ? t('inactive') : item.status || t('active')}
                        </span>
                      </div>

                      {/* Right: Touch Reordering Arrows */}
                      <div className="flex items-center gap-0.5 border border-slate-200 rounded-lg p-0.5 bg-slate-50">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleMoveUp(index);
                          }}
                          disabled={index === 0}
                          className="p-1 text-slate-500 hover:text-slate-800 disabled:opacity-30 disabled:hover:text-slate-500 transition-colors cursor-pointer flex items-center justify-center bg-white rounded shadow-sm h-7 w-7 border border-slate-100"
                          title="Move Up"
                        >
                          <ChevronUp size={16} />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleMoveDown(index);
                          }}
                          disabled={index === items.length - 1}
                          className="p-1 text-slate-500 hover:text-slate-800 disabled:opacity-30 disabled:hover:text-slate-500 transition-colors cursor-pointer flex items-center justify-center bg-white rounded shadow-sm h-7 w-7 border border-slate-100"
                          title="Move Down"
                        >
                          <ChevronDown size={16} />
                        </button>
                      </div>
                    </div>

                    {/* Account Info */}
                    <div className="grid grid-cols-2 gap-2 bg-slate-50/50 border border-slate-100 rounded-xl p-3">
                      <div>
                        <div className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">{t('account-number') || 'Account No'}</div>
                        <div className="font-mono font-bold text-slate-800 text-sm mt-0.5">{item.accountNumber}</div>
                      </div>
                      <div className="min-w-0">
                        <div className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">{t('name') || 'Customer'}</div>
                        <div className="font-semibold text-slate-700 text-sm mt-0.5 truncate">{item.customerName}</div>
                      </div>
                    </div>
                  </div>

                  {/* Desktop Row View (visible only on tablet and desktop) */}
                  <div className="hidden sm:flex items-center justify-between px-5 py-4 cursor-grab active:cursor-grabbing hover:bg-slate-50/40">
                    <div className="flex items-center gap-4 flex-1 min-w-0">
                      {/* Grip Icon */}
                      <div className="text-slate-400 hover:text-slate-600 transition-colors flex-shrink-0">
                        <GripVertical size={18} />
                      </div>

                      {/* Order Index */}
                      <div className="w-8 text-center font-mono text-sm font-bold text-slate-500 flex-shrink-0">
                        {index + 1}
                      </div>

                      {/* Account Info */}
                      <div className="flex items-center gap-2 min-w-0 flex-1">
                        <span className="font-mono font-bold text-slate-800 text-sm">
                          {item.accountNumber}
                        </span>
                        <span className="text-slate-300">|</span>
                        <span className="font-semibold text-slate-700 text-sm truncate">
                          {item.customerName}
                        </span>
                      </div>
                    </div>

                    {/* Reorder Buttons & Status */}
                    <div className="flex items-center gap-3 flex-shrink-0 ml-2">
                      <div className="flex items-center gap-0.5 border border-slate-200/80 rounded-lg p-0.5 bg-slate-50/80">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleMoveUp(index);
                          }}
                          disabled={index === 0}
                          className="p-1 text-slate-500 hover:text-slate-800 disabled:opacity-30 disabled:hover:text-slate-500 transition-colors cursor-pointer flex items-center justify-center"
                          title="Move Up"
                        >
                          <ChevronUp size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleMoveDown(index);
                          }}
                          disabled={index === items.length - 1}
                          className="p-1 text-slate-500 hover:text-slate-800 disabled:opacity-30 disabled:hover:text-slate-500 transition-colors cursor-pointer flex items-center justify-center"
                          title="Move Down"
                        >
                          <ChevronDown size={14} />
                        </button>
                      </div>

                      <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold bg-green-50 text-green-700 border border-green-200 uppercase">
                        {item.status === 'ACTIVE' ? t('active') : item.status === 'CLOSED' ? t('inactive') : item.status || t('active')}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Footer Save Banner */}
      {items.length > 0 && (
        <div className="sticky bottom-0 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 p-4 flex justify-end gap-3 z-30 shadow-[0_-10px_30px_rgba(0,0,0,0.05)] rounded-t-xl -mx-4 mt-6 sm:relative sm:bottom-auto sm:bg-transparent sm:dark:bg-transparent sm:backdrop-blur-none sm:border-t-0 sm:p-0 sm:shadow-none sm:rounded-none sm:mx-0 sm:mt-4 sm:z-auto">
          <button
            type="button"
            onClick={handleReset}
            disabled={!hasUnsavedChanges || isSaving}
            className="flex-1 sm:flex-none px-5 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-semibold hover:bg-slate-50 transition-all text-sm disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer text-center"
          >
            {t('reset-changes') || 'Reset'}
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={isSaving || !hasUnsavedChanges}
            className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-7 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 text-white font-semibold hover:from-emerald-600 hover:to-teal-700 transition-all shadow-lg shadow-emerald-500/20 disabled:opacity-50 text-sm cursor-pointer focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2"
          >
            <Save size={16} />
            {isSaving ? (t('saving') || 'Saving...') : (t('save-order') || 'Save Order')}
          </button>
        </div>
      )}

      {/* Instructions Help Panel */}
      <div className="flex items-start gap-3 bg-slate-50 border border-slate-100 p-4 rounded-xl text-slate-600 text-xs sm:text-sm leading-relaxed">
        <Info size={16} className="mt-0.5 flex-shrink-0 text-slate-400" />
        <div>
          <span className="font-semibold text-slate-700">{t('how-ordering-works') ? t('how-ordering-works').split(':')[0] + ':' : 'How ordering works:'}</span> {t('how-ordering-works') ? t('how-ordering-works').split(':').slice(1).join(':').trim() : 'On desktop, drag any account by the left grip icon to reorder. On mobile/touch devices, use the up/down arrows next to the status. Click Save Order to apply changes.'}
        </div>
      </div>
    </div>
  );
}
