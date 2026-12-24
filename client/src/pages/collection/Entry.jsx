import React, { useState, useEffect, useCallback, useRef } from 'react';
import { toast } from 'sonner';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import dayjs from 'dayjs';
import customParseFormat from 'dayjs/plugin/customParseFormat';
import { Banknote, Search, Save, ReceiptText, MapPin, Calendar, Hash, CreditCard, Wallet, Activity, TrendingUp, ChevronLeft, ChevronRight, ChevronDown, User, Phone } from 'lucide-react';
import { useDispatch, useSelector } from 'react-redux';
import { setLineCollections, setLineOrder, setLineCustomerEntryData, setBulkLineCustomerEntryData, addCollectionToQueue, updateQueueStatus, removeQueueItem } from '~store/slices/collectionSlice';
import { useLazySearchAccountByNumberQuery, useGetLinesQuery, useLazyGetAccountCollectionsHistoryQuery, useLazyGetCollectionsByDateQuery, useSaveBulkCollectionEntriesMutation, useGetCollectionOrderQuery, useLazyGetAccountsQuery } from '~services/apiSlice';

// Modular child components
import { FieldWrapper, inputClass, datePickerSx } from './components/Shared';
import { isValidAccountNo, getAccountNoRangeErrorMessage } from '../../utils/accountNoValidator';
import HistoryModal from './components/HistoryModal';
import CurrentCollectionModal from './components/CurrentCollectionModal';
import LoanSummary from './components/LoanSummary';
import CurrentCollectionPanel from './components/CurrentCollectionPanel';
import CollectionConfirmModal from './components/CollectionConfirmModal';
import { LineSelect } from '~components/forms';
import { CustomerInfoSkeleton, LoanSummarySkeleton, InputSkeleton, ActionButtonsSkeleton } from './components/SkeletonLoader';
import { AddressMapPin } from '~/components/ui/AddressMapPin';
import { renderAddressWithGpsLink } from '~/utils/mapUtils';
import MobileCollectionCard from './components/MobileCollectionCard';
import { useLanguage } from '../../contexts/LanguageContext';

dayjs.extend(customParseFormat);

export default function CollectionEntry() {
  const { t } = useLanguage();
  const [triggerSearch, { isFetching: isSearchingQuery }] = useLazySearchAccountByNumberQuery();
  const [localSearching, setLocalSearching] = useState(false);
  const isSearching = isSearchingQuery || localSearching;
  const { data: dbLines } = useGetLinesQuery();

  // Set document title and meta description on mount
  useEffect(() => {
    document.title = (t('collection-entry') || "Collection Entry") + " - Loan Management System";
    let metaDesc = document.querySelector('meta[name="description"]');
    if (!metaDesc) {
      metaDesc = document.createElement('meta');
      metaDesc.name = "description";
      document.head.appendChild(metaDesc);
    }
    metaDesc.content = "Record and manage daily/weekly loan collections, view loan summaries, pay details history, and keep track of cash in hand.";
  }, [t]);

  const saveBtnRef = useRef(null);
  const accountInputRef = useRef(null);
  const lastSearchedRef = useRef('');
  const lastAutoFilledLineRef = useRef('');

  // ── form state ──
  const [lineNo, setLineNo] = useState('');
  const [accountNoSuffix, setAccountNoSuffix] = useState('');
  const [collectionDate, setCollectionDate] = useState(dayjs());
  const [cashAmount, setCashAmount] = useState('');
  const [upiAmount, setUpiAmount] = useState('');
  const [collectedAmount, setCollectedAmount] = useState('0.00');

  const cashNum = Math.max(0, parseFloat(cashAmount) || 0);
  const upiNum = Math.max(0, parseFloat(upiAmount) || 0);
  const totalCollectionNum = Number((cashNum + upiNum).toFixed(2));
  const paymentMode = cashNum > 0 && upiNum > 0 ? 'SPLIT' : (upiNum > 0 ? 'UPI' : 'CASH');

  // ── confirmation modal state ──
  const [confirmModal, setConfirmModal] = useState({
    isOpen: false,
    mode: 'info',
    existingAmount: '0.00',
    newAmount: '0.00',
    onConfirm: null
  });

  // ── read-only loan details & history ──
  const [accountDetails, setAccountDetails] = useState(null);
  const [errors, setErrors] = useState({});

  // ── panel state ──
  const [showCurColPanel, setShowCurColPanel] = useState(false);
  const [showCustomerInfo, setShowCustomerInfo] = useState(false);

  const [triggerHistory, { data: historyData, isFetching: isFetchingHistory }] = useLazyGetAccountCollectionsHistoryQuery();
  const historyList = Array.isArray(historyData)
    ? historyData
    : Array.isArray(historyData?.data)
      ? historyData.data
      : [];

  const [triggerCurCol, { data: curColData, isFetching: isFetchingCurCol }] = useLazyGetCollectionsByDateQuery();
  const [saveBulkCollection] = useSaveBulkCollectionEntriesMutation();
  const isSaving = false;
  const [triggerGetAccounts] = useLazyGetAccountsQuery();

  const dispatch = useDispatch();
  const cachedCollections = useSelector((state) => state.collection.lineCollections);
  const cachedOrders = useSelector((state) => state.collection.lineOrder);
  const queue = useSelector((state) => state.collection.queue);
  const lineCustomerEntryData = useSelector((state) => state.collection.lineCustomerEntryData);
  const syncingIdsRef = useRef(new Set());

  // ── custom collection order query ──
  const { data: activeOrderData } = useGetCollectionOrderQuery(
    lineNo ? parseInt(lineNo, 10) : undefined,
    { skip: !lineNo }
  );

  const activeAccountsFromRedux = cachedOrders[lineNo] || [];
  const activeAccounts = Array.isArray(activeOrderData)
    ? activeOrderData
    : Array.isArray(activeOrderData?.data)
      ? activeOrderData.data
      : activeAccountsFromRedux;

  // Find index of currently loaded account in the order sequence
  const currentIdx = activeAccounts.findIndex(
    (acc) => acc.accountNumber === accountDetails?.accountNo
  );

  // ── modals state ──
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);
  const [isCurColModalOpen, setIsCurColModalOpen] = useState(false);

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

  // ── Date formats helper ──
  const formatDate = (dateStr) => {
    if (!dateStr) return '—';
    return dayjs(dateStr).format('DD/MM/YYYY');
  };

  // Parse collection date list
  const cacheKey = `${lineNo}_${collectionDate ? collectionDate.format('YYYY-MM-DD') : ''}`;
  const curColListFromRedux = cachedCollections[cacheKey] || [];
  const curColList = Array.isArray(curColData)
    ? curColData
    : Array.isArray(curColData?.data)
      ? curColData.data
      : curColListFromRedux;

  // ── Fetch collection on selected date/line automatically ──
  useEffect(() => {
    if (collectionDate && lineNo) {
      triggerCurCol({ date: collectionDate.format('YYYY-MM-DD'), lineNumber: lineNo });
    }
  }, [collectionDate, lineNo, triggerCurCol]);

  // Sync active accounts order to Redux cache
  useEffect(() => {
    if (activeOrderData && lineNo) {
      const dataToCache = Array.isArray(activeOrderData)
        ? activeOrderData
        : Array.isArray(activeOrderData.data)
          ? activeOrderData.data
          : [];
      dispatch(setLineOrder({
        lineNumber: lineNo,
        data: dataToCache
      }));
    }
  }, [activeOrderData, lineNo, dispatch]);

  // Sync collections by date/line to Redux cache
  useEffect(() => {
    if (curColData && lineNo && collectionDate) {
      const dataToCache = Array.isArray(curColData)
        ? curColData
        : Array.isArray(curColData.data)
          ? curColData.data
          : [];
      dispatch(setLineCollections({
        lineNumber: lineNo,
        date: collectionDate.format('YYYY-MM-DD'),
        data: dataToCache
      }));
    }
  }, [curColData, lineNo, collectionDate, dispatch]);

  // Fetch all active accounts for the selected line number and store them in Redux cache
  useEffect(() => {
    if (!lineNo) return;

    const fetchAndCacheLineAccounts = async () => {
      try {
        const raw = await triggerGetAccounts({ status: 'ACTIVE', lineNumber: parseInt(lineNo, 10) }).unwrap();
        const accountsList = raw?.data || raw;

        if (Array.isArray(accountsList)) {
          const today = new Date();
          const dayOfWeek = today.getDay();
          const startOfWeek = new Date(today);
          startOfWeek.setDate(today.getDate() - dayOfWeek);
          startOfWeek.setHours(0, 0, 0, 0);
          const endOfWeek = new Date(startOfWeek);
          endOfWeek.setDate(startOfWeek.getDate() + 8);
          endOfWeek.setHours(0, 0, 0, 0);

          const dataMap = {};
          accountsList.forEach(acc => {
            const collections = acc.collections || [];
            const paidAmount = collections.reduce((sum, col) => sum + col.collectedAmount, 0);
            const paidDues = collections.filter(col => col.collectedAmount > 0).length;

            const weeklyCollections = collections
              .filter(col => {
                const cDate = new Date(col.collectionDate);
                return cDate >= startOfWeek && cDate < endOfWeek && !col.deletedAt;
              })
              .map(col => ({
                date: new Date(col.collectionDate).toISOString().split('T')[0],
                amount: col.collectedAmount
              }));

            dataMap[String(acc.accountNo)] = {
              id: acc.id,
              accountNo: acc.accountNo,
              customerCode: acc.customerCode,
              customerId: acc.customer?.id,
              customerName: acc.customer?.name,
              address: acc.customer?.address,
              phone: acc.customer?.mobileNumber || acc.customer?.phone,
              guarantorCode: acc.customer?.guarantorCode,
              creditLimit: acc.customer?.creditLimit || 0,
              lineNumber: acc.lineNumber,
              loanAmount: acc.loanAmount,
              interestAmount: acc.interestAmount,
              processingAmount: acc.processingAmount,
              noOfDue: acc.noOfDue,
              dueAmount: acc.dueAmount,
              previousCustomerAcNo: acc.previousCustomerAcNo,
              paidAmount,
              paidDues,
              status: acc.status,
              openDate: acc.openDate,
              loanType: acc.loanType,
              weeklyDay: acc.weeklyDay,
              balanceAmount: acc.loanAmount + acc.interestAmount - paidAmount,
              noOfDays: Math.floor((today.getTime() - new Date(acc.openDate).getTime()) / (1000 * 60 * 60 * 24)),
              overDueDays: acc.overDueDays,
              weeklyCollections
            };
          });

          dispatch(setBulkLineCustomerEntryData({
            lineNumber: lineNo,
            dataMap
          }));
        }
      } catch (err) {
        console.error('Failed to fetch and cache line accounts:', err);
      }
    };

    fetchAndCacheLineAccounts();
  }, [lineNo, triggerGetAccounts, dispatch]);

  // Background Sync Worker
  useEffect(() => {
    const pendingItems = queue.filter(item => item.status === 'pending' && !syncingIdsRef.current.has(item.id));
    if (pendingItems.length === 0) return;

    if (!navigator.onLine) {
      pendingItems.forEach(item => {
        dispatch(updateQueueStatus({ id: item.id, status: 'failed', error: 'Offline' }));
      });
      return;
    }

    const processSync = async () => {
      pendingItems.forEach(item => syncingIdsRef.current.add(item.id));
      try {
        const payload = pendingItems.map(item => ({
          loanAccountId: item.loanAccountId,
          collectionDate: item.date,
          collectionAmount: item.collectionAmount,
          cashAmount: item.cashAmount ?? 0,
          upiAmount: item.upiAmount ?? 0,
          collectedAmount: item.collectedAmount,
        }));
        await saveBulkCollection(payload).unwrap();

        pendingItems.forEach(item => {
          dispatch(updateQueueStatus({ id: item.id, status: 'success' }));
        });

        // Trigger curCol fetch for unique combinations of date/lineNumber
        const uniqueKeys = new Set();
        pendingItems.forEach(item => {
          const key = `${item.date}_${item.lineNumber}`;
          if (!uniqueKeys.has(key)) {
            uniqueKeys.add(key);
            triggerCurCol({ date: item.date, lineNumber: item.lineNumber });
          }
        });
      } catch (err) {
        const errMsg = err?.data?.message || err?.message || 'Sync failed';
        pendingItems.forEach(item => {
          dispatch(updateQueueStatus({ id: item.id, status: 'failed', error: errMsg }));
        });
        toast.error(errMsg);
      } finally {
        pendingItems.forEach(item => syncingIdsRef.current.delete(item.id));
      }
    };

    processSync();
  }, [queue, saveBulkCollection, triggerCurCol, dispatch]);

  // Clean up successful queue items once they appear in the server-loaded collection list
  useEffect(() => {
    if (curColList.length > 0 && queue.length > 0) {
      const successfulItems = queue.filter(item => item.status === 'success');
      successfulItems.forEach(item => {
        const found = curColList.some(col => col.accountNo === item.accountNo);
        if (found) {
          dispatch(removeQueueItem(item.id));
        }
      });
    }
  }, [curColList, queue, dispatch]);

  // Watch for coming online to automatically retry failed queue items
  useEffect(() => {
    const handleOnline = () => {
      const failedItems = queue.filter(item => item.status === 'failed');
      if (failedItems.length > 0) {
        toast.info(t('syncing-queued-collections') || 'Device online. Retrying failed collections...');
        failedItems.forEach(item => {
          dispatch(updateQueueStatus({ id: item.id, status: 'pending', error: '' }));
        });
      }
    };
    window.addEventListener('online', handleOnline);
    return () => {
      window.removeEventListener('online', handleOnline);
    };
  }, [queue, dispatch, t]);

  // Actions for reuploading
  const handleReuploadSingle = useCallback((item) => {
    dispatch(updateQueueStatus({ id: item.id, status: 'pending', error: '' }));
  }, [dispatch]);

  const handleReuploadAll = useCallback(() => {
    const failedItems = queue.filter(item => item.status === 'failed');
    if (failedItems.length === 0) return;
    toast.info(t('locating-failed-retry') || `Retrying ${failedItems.length} failed collections...`);
    failedItems.forEach(item => {
      dispatch(updateQueueStatus({ id: item.id, status: 'pending', error: '' }));
    });
  }, [queue, dispatch, t]);

  // Update collectedAmount and Cash/UPI inputs when curColList or accountDetails changes
  useEffect(() => {
    if (accountDetails && accountDetails.accountNo) {
      const match = curColList.find(
        (col) => col.accountNo === accountDetails.accountNo
      );
      if (match) {
        const total = Number(match.collectedAmount || 0);
        setCollectedAmount(total.toFixed(2));
        const storedCash = Number(match.cashAmount || 0);
        const storedUpi = Number(match.upiAmount || 0);
        if (storedCash > 0 || storedUpi > 0) {
          setCashAmount(storedCash > 0 ? String(storedCash) : '');
          setUpiAmount(storedUpi > 0 ? String(storedUpi) : '');
        } else if (total > 0) {
          const isUpi = String(match.paymentMode || 'CASH').toUpperCase() === 'UPI';
          setCashAmount(isUpi ? '' : String(total));
          setUpiAmount(isUpi ? String(total) : '');
        } else {
          setCashAmount('0');
          setUpiAmount('');
        }
      } else {
        setCollectedAmount('0.00');
        setCashAmount(String(accountDetails.dueAmount ?? ''));
        setUpiAmount('');
      }
    } else {
      setCollectedAmount('0.00');
      setCashAmount('');
      setUpiAmount('');
    }
  }, [curColList, accountDetails]);

  // ── Load Account details ──
  const loadAccount = useCallback(async (fullAccNo, skipToast = false) => {
    const searchKey = `${lineNo}-${fullAccNo}`;
    if (lastSearchedRef.current === searchKey && accountDetails) {
      return accountDetails;
    }
    lastSearchedRef.current = searchKey;

    // Check if account details exist in Redux cache first
    const cachedDetails = lineCustomerEntryData[lineNo]?.[fullAccNo];
    if (cachedDetails) {
      setAccountDetails(cachedDetails);
      setCashAmount(String(cachedDetails.dueAmount ?? ''));
      setUpiAmount('');
      setErrors((p) => ({ ...p, accountNo: undefined }));
      if (cachedDetails.accountNo) {
        setAccountNoSuffix(cachedDetails.accountNo);
      }
      if (!skipToast) {
        toast.success(t('nearest-customer-loaded', { name: fullAccNo, distance: 0 }) || `Account ${fullAccNo} loaded from cache successfully!`);
      }
      return cachedDetails;
    }

    setLocalSearching(true);
    try {
      const raw = await triggerSearch({ accountNo: fullAccNo, lineNumber: lineNo }).unwrap();
      const res = raw?.data || raw;

      if (res.status !== 'ACTIVE') {
        setAccountDetails(null);
        setCashAmount('');
        setUpiAmount('');
        lastSearchedRef.current = '';
        setErrors((p) => ({
          ...p,
          accountNo: t('val-invalid-status') || 'Account is not active.',
        }));
        if (!skipToast) {
          toast.error(t('val-invalid-status') || 'Account is not active.');
        }
        return null;
      }

      // Store fetched account details in Redux cache
      dispatch(setLineCustomerEntryData({
        lineNumber: lineNo,
        accountNo: fullAccNo,
        data: res
      }));

      setAccountDetails(res);
      setCashAmount(String(res.dueAmount ?? ''));
      setUpiAmount('');
      setErrors((p) => ({ ...p, accountNo: undefined }));

      if (res.accountNo) {
        setAccountNoSuffix(res.accountNo);
      }

      if (!skipToast) {
        toast.success(t('nearest-customer-loaded', { name: fullAccNo, distance: 0 }) || `Account ${fullAccNo} loaded successfully!`);
      }
      return res;
    } catch (err) {
      setAccountDetails(null);
      setCashAmount('');
      setUpiAmount('');
      lastSearchedRef.current = '';
      setErrors((p) => ({
        ...p,
        accountNo: err?.data?.message || t('not-found') || 'Account not found.',
      }));
      if (!skipToast) {
        toast.error(t('not-found') || 'Account not found.');
      }
      return null;
    } finally {
      setLocalSearching(false);
    }
  }, [lineNo, accountDetails, lineCustomerEntryData, triggerSearch, dispatch, t]);

  // ── fetch account on blur ──
  const handleAccountSearch = useCallback(() => {
    if (!lineNo) {
      setErrors((p) => ({ ...p, lineNo: t('select-line-first') || 'Select Line No first' }));
      return Promise.resolve(null);
    }
    if (!accountNoSuffix) {
      setErrors((p) => ({ ...p, accountNo: t('val-first-name-req') || 'Required' }));
      return Promise.resolve(null);
    }

    if (!isValidAccountNo(null, accountNoSuffix)) {
      setErrors((p) => ({
        ...p,
        accountNo: t('val-acc-no-range') || getAccountNoRangeErrorMessage()
      }));
      return Promise.resolve(null);
    }

    return loadAccount(accountNoSuffix);
  }, [lineNo, accountNoSuffix, loadAccount, t]);

  const hasLoadedDefaultRef = useRef(false);

  // Reset default load tracker when line changes
  useEffect(() => {
    hasLoadedDefaultRef.current = false;
  }, [lineNo]);

  // Default load the first active account when activeAccounts changes or lineNo changes
  useEffect(() => {
    if (lineNo && activeAccounts && activeAccounts.length > 0 && !hasLoadedDefaultRef.current) {
      if (!accountDetails) {
        hasLoadedDefaultRef.current = true;
        const firstAccount = activeAccounts[0];
        const firstAccNo = String(firstAccount.accountNumber);
        loadAccount(firstAccNo, true).catch((err) => {
          console.error('Failed to auto-load first account:', err);
        });
      }
    }
  }, [lineNo, activeAccounts, accountDetails, loadAccount]);

  // ── handle Line Change ──
  const handleLineChange = (e) => {
    const selected = e.target.value;
    setLineNo(selected);
    setAccountNoSuffix('');
    setAccountDetails(null);
    setCashAmount('');
    setUpiAmount('');
    setCollectedAmount('0.00');
    setErrors({});
    lastSearchedRef.current = '';
    if (!selected) {
      lastAutoFilledLineRef.current = '';
    }
  };

  // ── handle Navigation ──
  const handlePrev = () => {
    if (currentIdx > 0) {
      const prevAccount = activeAccounts[currentIdx - 1];
      setAccountNoSuffix(prevAccount.accountNumber);
      loadAccount(prevAccount.accountNumber, true);
      setTimeout(() => {
        accountInputRef.current?.focus();
        accountInputRef.current?.select();
      }, 50);
    }
  };

  const handleNext = () => {
    if (currentIdx !== -1 && currentIdx < activeAccounts.length - 1) {
      const nextAccount = activeAccounts[currentIdx + 1];
      setAccountNoSuffix(nextAccount.accountNumber);
      loadAccount(nextAccount.accountNumber, true);
      setTimeout(() => {
        accountInputRef.current?.focus();
        accountInputRef.current?.select();
      }, 50);
    }
  };

  // ── Save collection entry ──
  const handleSave = async () => {
    const newErrors = {};
    const hasAnyInput = (cashAmount !== '' && cashAmount !== null) || (upiAmount !== '' && upiAmount !== null);
    if (!lineNo) newErrors.lineNo = t('val-first-name-req') || 'Required';
    if (!accountNoSuffix) newErrors.accountNo = t('val-first-name-req') || 'Required';
    if (!collectionDate) newErrors.collectionDate = t('val-first-name-req') || 'Required';
    if (!hasAnyInput || Number(cashAmount || 0) < 0 || Number(upiAmount || 0) < 0) {
      newErrors.cashAmount = t('val-due-amt-pos') || 'Enter a valid amount';
    }
    if (!accountDetails) newErrors.accountNo = t('no-customer-loaded') || 'Load account first';

    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return;

    const executeSave = async () => {
      const queueItem = {
        id: `col_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        loanAccountId: accountDetails.id,
        accountNo: accountDetails.accountNo,
        customerName: accountDetails.customerName,
        lineNumber: lineNo,
        date: collectionDate.format('YYYY-MM-DD'),
        collectionAmount: accountDetails.dueAmount,
        cashAmount: cashNum,
        upiAmount: upiNum,
        collectedAmount: totalCollectionNum,
        paymentMode
      };

      dispatch(addCollectionToQueue(queueItem));

      // Auto-advance to next account in custom collection order
      if (currentIdx !== -1 && currentIdx < activeAccounts.length - 1) {
        const nextAccount = activeAccounts[currentIdx + 1];
        setAccountNoSuffix(nextAccount.accountNumber);
        lastSearchedRef.current = '';
        loadAccount(nextAccount.accountNumber, true);
        setTimeout(() => {
          accountInputRef.current?.focus();
          accountInputRef.current?.select();
        }, 50);
      } else {
        // Reset and refocus for next account entry
        setAccountNoSuffix('');
        setAccountDetails(null);
        setCashAmount('');
        setUpiAmount('');
        setCollectedAmount('0.00');
        lastSearchedRef.current = '';
        setTimeout(() => {
          accountInputRef.current?.focus();
        }, 50);
      }
    };

    const parsedCollected = parseFloat(collectedAmount || '0');
    const parsedEntered = totalCollectionNum;
    const enteredStr = totalCollectionNum.toFixed(2);

    if (parsedCollected > 0) {
      if (parsedCollected === parsedEntered) {
        setConfirmModal({
          isOpen: true,
          mode: 'info',
          existingAmount: collectedAmount,
          newAmount: enteredStr,
          onConfirm: null
        });
      } else {
        setConfirmModal({
          isOpen: true,
          mode: 'confirm',
          existingAmount: collectedAmount,
          newAmount: enteredStr,
          onConfirm: executeSave
        });
      }
    } else {
      executeSave();
    }
  };

  // ── Modals Triggers ──
  const handleOpenHistory = () => {
    if (!accountDetails) {
      toast.error(t('no-customer-loaded') || 'Please load an account first.');
      return;
    }
    triggerHistory(accountDetails.id);
    setIsHistoryModalOpen(true);
  };

  // ── formatting helpers ──
  const fmt = (v) => (v !== undefined && v !== null ? Number(v).toLocaleString('en-IN') : '—');

  const totalLoan = accountDetails
    ? (accountDetails.loanAmount ?? 0) + (accountDetails.interestAmount ?? 0)
    : 0;

  const paidAmountVal = accountDetails?.paidAmount ?? 0;
  const balanceVal = accountDetails?.balanceAmount ?? 0;

  // close date: openDate + noOfDue days
  const closeDateStr = accountDetails?.openDate
    ? dayjs(accountDetails.openDate).add(accountDetails.noOfDue, 'day').format('DD/MM/YYYY')
    : '—';

  return (
    <LocalizationProvider dateAdapter={AdapterDayjs}>
      <div className="bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-950 dark:to-slate-900 p-3 sm:p-4 min-h-screen transition-colors duration-300">
        <div className="max-w-7xl mx-auto">
          {/* ── Body ── */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 overflow-hidden">
            {/* Sub-header */}
            <div className="flex items-center justify-between px-5 py-3 border-b border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/40 flex-wrap gap-3">
              <div className="hidden lg:flex items-center gap-2.5">
                <div className="bg-gradient-to-r from-emerald-500 to-teal-500 p-2 rounded-xl text-white">
                  <ReceiptText size={16} />
                </div>
                <div>
                  <h1 className="text-sm font-bold text-slate-800 dark:text-slate-200">{t('collection-entry')}</h1>
                  <p className="text-slate-400 dark:text-slate-500 text-xs">{t('no-account-loaded-desc')}</p>
                </div>
              </div>

              <div className="hidden lg:flex items-center gap-2 flex-wrap">

                <button
                  type="button"
                  onClick={handleOpenHistory}
                  disabled={!accountDetails}
                  className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl font-semibold transition-all text-xs border ${accountDetails
                    ? 'bg-amber-600 hover:bg-amber-700 text-white border-amber-600 shadow-md shadow-amber-600/20 cursor-pointer'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 border-slate-200 dark:border-slate-800 opacity-50 cursor-not-allowed'
                    }`}
                >
                  <ReceiptText size={14} />
                  {t('history') || 'Pay Details'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const isMobile = window.innerWidth < 1024;
                    if (isMobile) {
                      setIsCurColModalOpen(true);
                      if (collectionDate && lineNo) {
                        triggerCurCol({ date: collectionDate.format('YYYY-MM-DD'), lineNumber: lineNo });
                      }
                    } else {
                      const nextVal = !showCurColPanel;
                      setShowCurColPanel(nextVal);
                      if (nextVal && collectionDate && lineNo) {
                        triggerCurCol({ date: collectionDate.format('YYYY-MM-DD'), lineNumber: lineNo });
                      }
                    }
                  }}
                  className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl font-semibold transition-all text-xs cursor-pointer border ${(showCurColPanel || isCurColModalOpen)
                    ? 'bg-emerald-600 text-white border-emerald-600 hover:bg-emerald-700 shadow-md shadow-emerald-600/20'
                    : 'bg-emerald-50 dark:bg-emerald-950/20 text-emerald-700 dark:text-emerald-400 border-emerald-100 dark:border-emerald-900/30 hover:bg-emerald-100/70 dark:hover:bg-emerald-955/30'
                    }`}
                >
                  <Banknote size={14} />
                  {t('current-collection') || 'Cur Col'}
                </button>

                {accountDetails && (
                  <button
                    type="button"
                    onClick={() => setShowCustomerInfo(!showCustomerInfo)}
                    className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl font-semibold transition-all text-xs cursor-pointer border lg:hidden ${showCustomerInfo
                      ? 'bg-blue-600 text-white border-blue-600 hover:bg-blue-700 shadow-md shadow-blue-600/20'
                      : 'bg-blue-50 dark:bg-blue-955/20 text-blue-700 dark:text-blue-400 border-blue-100 dark:border-blue-900/30 hover:bg-blue-100/70 dark:hover:bg-blue-955/30'
                      }`}
                  >
                    <User size={14} />
                    {t('personal-info') || 'Cust Info'}
                  </button>
                )}
              </div>
            </div>

            {/* ── MOBILE CARD VIEW: only visible on mobile (<lg), hides entire form ── */}

            <div className="block lg:hidden p-3">
              <MobileCollectionCard
                accountDetails={accountDetails}
                activeAccounts={activeAccounts}
                currentIdx={currentIdx}
                cashAmount={cashAmount}
                onCashAmountChange={(val) => {
                  setCashAmount(val);
                  setErrors((p) => ({ ...p, cashAmount: undefined }));
                }}
                upiAmount={upiAmount}
                onUpiAmountChange={(val) => {
                  setUpiAmount(val);
                  setErrors((p) => ({ ...p, cashAmount: undefined }));
                }}
                totalCollectionAmount={totalCollectionNum}
                paymentMode={paymentMode}
                collectedAmount={collectedAmount}
                collectionDate={collectionDate}
                onCollectionDateChange={(v) => {
                  setCollectionDate(v);
                  setErrors((p) => ({ ...p, collectionDate: undefined }));
                }}
                onSave={handleSave}
                onPrev={handlePrev}
                onNext={handleNext}
                isSaving={isSaving}
                isSearching={isSearching}
                fmt={fmt}
                formatDate={formatDate}
                closeDateStr={closeDateStr}
                lineNo={lineNo}
                lineOptions={lineOptions}
                accountNoSuffix={accountNoSuffix}
                onAccountNoChange={(val) => {
                  setAccountNoSuffix(val.replace(/\D/g, ''));
                  setErrors((p) => ({ ...p, accountNo: undefined }));
                  setAccountDetails(null);
                  lastSearchedRef.current = '';
                }}
                onLineChange={handleLineChange}
                onSearch={handleAccountSearch}
                errors={errors}
                accountInputRef={accountInputRef}
                onPayDetails={handleOpenHistory}
                onCurCol={() => {
                  setIsCurColModalOpen(true);
                  if (collectionDate && lineNo) {
                    triggerCurCol({ date: collectionDate.format('YYYY-MM-DD'), lineNumber: lineNo });
                  }
                }}
                showCustomerInfo={showCustomerInfo}
                onCustomerInfoToggle={() => setShowCustomerInfo(!showCustomerInfo)}
              />
            </div>

            {/* ── DESKTOP FORM: only visible on desktop (lg+) ── */}
            <div className="hidden lg:block p-4 sm:p-5">
              {/* ── Three-column layout ── */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
                {/* ── COLUMN 1: Input Fields (spans 5 columns if panel open, otherwise 7) ── */}
                <div className={`${showCurColPanel ? 'lg:col-span-5' : 'lg:col-span-7'} space-y-3 flex flex-col justify-between transition-all duration-300`}>
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500 border-b border-slate-100 dark:border-slate-800 pb-1.5">
                      {t('collection-amount-label') || 'Collection Input'}
                    </h3>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-3.5 mt-3 max-w-2xl">
                      {/* Line No */}
                      <FieldWrapper label={t('line-number') || 'Line No'} icon={Hash} required error={errors.lineNo} id="line-select">
                        <LineSelect
                          id="line-select"
                          value={lineNo}
                          onChange={handleLineChange}
                          error={errors.lineNo}
                          placeholder={t('select-line')}
                        />
                      </FieldWrapper>

                      {/* Account No */}
                      <FieldWrapper label={t('account-number') || 'Account Number'} icon={CreditCard} required error={errors.accountNo} id="account-no-input">
                        <div className="flex gap-2">
                          <input
                            id="account-no-input"
                            ref={accountInputRef}
                            type="text"
                            value={accountNoSuffix}
                            maxLength={3}
                            autoComplete='off'
                            placeholder={lineNo ? t('enter-ac-number') : t('select-line-first')}
                            disabled={!lineNo}
                            onChange={(e) => {
                              setAccountNoSuffix(e.target.value.replace(/\D/g, ''));
                              setErrors((p) => ({ ...p, accountNo: undefined }));
                              setAccountDetails(null);
                              lastSearchedRef.current = '';
                            }}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                handleAccountSearch();
                              } else if (e.key === 'Tab' && !e.shiftKey) {
                                e.preventDefault();
                                handleAccountSearch().then(() => {
                                  setTimeout(() => {
                                    saveBtnRef.current?.focus();
                                  }, 100);
                                });
                              }
                            }}
                            className={`${inputClass(errors.accountNo, !lineNo)} flex-1`}
                          />
                          <button
                            type="button"
                            onClick={handleAccountSearch}
                            disabled={isSearching || !lineNo}
                            className="flex items-center gap-1.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold transition-all shadow-md shadow-blue-500/20 disabled:opacity-50 select-none cursor-pointer text-xs"
                          >
                            <Search size={14} />
                            {t('search') || 'Search'}
                          </button>
                        </div>
                      </FieldWrapper>

                      {/* Collection Date */}
                      <FieldWrapper label={t('select-date') || 'Collection Date'} icon={Calendar} required error={errors.collectionDate} id="collection-date-input">
                        {isSearching ? (
                          <InputSkeleton />
                        ) : (
                          <DatePicker
                            value={collectionDate}
                            format="DD-MM-YYYY"
                            disabled={isSaving || !accountDetails}
                            onChange={(v) => {
                              setCollectionDate(v);
                              setErrors((p) => ({ ...p, collectionDate: undefined }));
                            }}
                            slotProps={{
                              textField: {
                                id: 'collection-date-input',
                                size: 'small',
                                fullWidth: true,
                                error: !!errors.collectionDate,
                                sx: datePickerSx(errors.collectionDate, isSaving || !accountDetails),
                              },
                            }}
                          />
                        )}
                      </FieldWrapper>

                      {/* Independent Cash & UPI Collection Inputs */}
                      <FieldWrapper label={t('cash') || 'Cash Amount'} icon={Wallet} error={errors.cashAmount} id="cash-amount-input">
                        {isSearching ? (
                          <InputSkeleton />
                        ) : (
                          <input
                            id="cash-amount-input"
                            type="number"
                            disabled={isSaving || !accountDetails}
                            value={cashAmount}
                            placeholder="0.00"
                            step="0.01"
                            min="0"
                            onChange={(e) => {
                              setCashAmount(e.target.value);
                              setErrors((p) => ({ ...p, cashAmount: undefined }));
                            }}
                            onKeyDown={(e) => ['e', 'E', '+', '-'].includes(e.key) && e.preventDefault()}
                            onWheel={(e) => e.target.blur()}
                            className={inputClass(errors.cashAmount, isSaving || !accountDetails)}
                          />
                        )}
                      </FieldWrapper>

                      <FieldWrapper label={t('upi') || 'UPI Amount'} icon={CreditCard} error={errors.upiAmount} id="upi-amount-input">
                        {isSearching ? (
                          <InputSkeleton />
                        ) : (
                          <input
                            id="upi-amount-input"
                            type="number"
                            disabled={isSaving || !accountDetails}
                            value={upiAmount}
                            placeholder="0.00"
                            step="0.01"
                            min="0"
                            onChange={(e) => {
                              setUpiAmount(e.target.value);
                              setErrors((p) => ({ ...p, cashAmount: undefined, upiAmount: undefined }));
                            }}
                            onKeyDown={(e) => ['e', 'E', '+', '-'].includes(e.key) && e.preventDefault()}
                            onWheel={(e) => e.target.blur()}
                            className={inputClass(errors.upiAmount, isSaving || !accountDetails)}
                          />
                        )}
                      </FieldWrapper>

                      {/* Total Entry & Derived Payment Mode Summary */}
                      <FieldWrapper label={t('total-collected-label') || 'Total & Existing on Date'} icon={TrendingUp} id="collected-amount-input">
                        {isSearching ? (
                          <InputSkeleton />
                        ) : (
                          <div className="relative flex items-center">
                            <input
                              id="collected-amount-input"
                              type="text"
                              readOnly
                              disabled={isSaving || !accountDetails}
                              value={
                                accountDetails
                                  ? `₹${fmt(totalCollectionNum)}${Number(collectedAmount) > 0 ? ` (Saved: ₹${fmt(collectedAmount)})` : ''}`
                                  : ''
                              }
                              placeholder="₹0.00"
                              className={`${inputClass(undefined, isSaving || !accountDetails)} pr-20 font-bold`}
                            />
                            {accountDetails && (
                              <span
                                className={`absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] font-extrabold px-2 py-0.5 rounded-md uppercase border ${paymentMode === 'SPLIT'
                                  ? 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/50'
                                  : paymentMode === 'UPI'
                                    ? 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-800/50'
                                    : 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/50'
                                  }`}
                              >
                                {paymentMode}
                              </span>
                            )}
                          </div>
                        )}
                      </FieldWrapper>
                    </div>

                    {isSearching ? (
                      <CustomerInfoSkeleton />
                    ) : accountDetails ? (
                      <div className={`${showCustomerInfo ? 'block' : 'hidden lg:block'} bg-emerald-50/60 dark:bg-emerald-955/10 border border-emerald-100 dark:border-emerald-900/30 rounded-2xl p-4 mt-4 max-w-2xl min-h-[180px] h-auto animate-in fade-in duration-200`}>
                        {/* Header Row: Title on Left, Photo Box on Right */}
                        <div className="flex justify-between items-center border-b border-emerald-100/60 dark:border-emerald-900/30 pb-2 mb-3">
                          <p className="text-xs font-bold text-emerald-700 dark:text-emerald-450 uppercase tracking-wide flex items-center gap-1.5">
                            <User size={13} className="text-emerald-600" /> {t('personal-info') || 'Customer Info'}
                          </p>
                          {/* Photo Box */}
                          <div className="w-12 h-14 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg flex flex-col items-center justify-center text-slate-400 dark:text-slate-500 gap-0.5 shadow-xs select-none flex-none">
                            <User size={14} className="text-slate-300 dark:text-slate-650" />
                            <span className="text-[7px] font-bold uppercase tracking-wider">{t('no-photo') || 'No Photo'}</span>
                          </div>
                        </div>

                        {/* Details List (spans full width) */}
                        <div className="space-y-1.5 text-xs">
                          {accountDetails.customerName && (
                            <div className="flex items-start">
                              <span className="w-20 font-semibold text-slate-500 dark:text-slate-400 flex-none">{t('name') || 'Name:'}</span>
                              <span className="flex-1 font-bold text-slate-800 dark:text-slate-200">{accountDetails.customerName}</span>
                            </div>
                          )}
                          {accountDetails.customerCode && (
                            <div className="flex items-start">
                              <span className="w-20 font-semibold text-slate-500 dark:text-slate-400 flex-none">{t('id-code') || 'ID:'}</span>
                              <span className="flex-1 font-semibold text-emerald-800 dark:text-emerald-400">{accountDetails.customerCode}</span>
                            </div>
                          )}
                          {accountDetails.phone && (
                            <div className="flex items-start">
                              <span className="w-20 font-semibold text-slate-500 dark:text-slate-400 flex-none">{t('mobile-number') || 'Mobile:'}</span>
                              <a
                                href={`tel:${accountDetails.phone}`}
                                className="flex-1 font-semibold text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 hover:underline flex items-center gap-1"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <Phone size={13} className="text-blue-500 dark:text-blue-400 flex-none" />
                                <span>{accountDetails.phone}</span>
                              </a>
                            </div>
                          )}
                          {accountDetails.guarantorCode && (
                            <div className="flex items-start">
                              <span className="w-20 font-semibold text-slate-500 flex-none">{t('supporting-cus-id') || 'Guarantor:'}</span>
                              <span className="flex-1 font-semibold text-slate-700">{accountDetails.guarantorCode}</span>
                            </div>
                          )}
                          {accountDetails.address && (
                            <div className="flex items-start pt-0.5">
                              <span className="w-20 font-semibold text-slate-500 flex-none flex items-center gap-1">
                                <AddressMapPin address={accountDetails.address} size={13} className="mt-0.5" />
                                <span>{t('address') || 'Address:'}</span>
                              </span>
                              <span className="flex-1 font-medium text-slate-600 leading-normal max-h-[120px] overflow-y-auto pr-1 scrollbar-thin">
                                {renderAddressWithGpsLink(accountDetails.address)}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                    ) : null}
                  </div>

                  {/* ── Action Buttons ── */}
                  <div className="mt-6 border-t border-slate-100 dark:border-slate-800 pt-4 flex justify-between items-center gap-4 max-w-2xl">
                    {isSearching ? (
                      <ActionButtonsSkeleton />
                    ) : (
                      <>
                        {/* Prev/Next buttons on the left */}
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={handlePrev}
                            disabled={isSearching || isSaving || !accountDetails || currentIdx <= 0}
                            className="flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 transition-all text-xs disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                          >
                            <ChevronLeft size={14} />
                            {t('back') || 'Prev'}
                          </button>
                          <button
                            type="button"
                            onClick={handleNext}
                            disabled={isSearching || isSaving || !accountDetails || currentIdx === -1 || currentIdx >= activeAccounts.length - 1}
                            className="flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 transition-all text-xs disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                          >
                            {t('next') || 'Next'}
                            <ChevronRight size={14} />
                          </button>
                        </div>

                        <div className="flex gap-2">
                          <button
                            ref={saveBtnRef}
                            type="button"
                            onClick={handleSave}
                            disabled={isSaving || isSearching || !accountDetails}
                            className="flex items-center gap-2 px-6 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 text-white font-semibold hover:from-emerald-600 hover:to-teal-700 transition-all shadow-lg shadow-emerald-500/20 disabled:opacity-50 text-sm cursor-pointer focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 focus:scale-[1.02] active:scale-[0.98]"
                          >
                            <Save size={16} />
                            {isSaving ? t('saving') || 'Saving...' : t('save') || 'Save'}
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                </div>

                {/* ── COLUMN 2: Loan Detail Summary (spans 3 columns if panel open, otherwise 5) ── */}
                <div className={`${showCurColPanel ? 'lg:col-span-3' : 'lg:col-span-5'} space-y-3 flex flex-col transition-all duration-300`}>

                  <div className="flex-1 mt-3">
                    {isSearching ? (
                      <LoanSummarySkeleton />
                    ) : (
                      <LoanSummary
                        accountDetails={accountDetails}
                        totalLoan={totalLoan}
                        paidAmountVal={paidAmountVal}
                        balanceVal={balanceVal}
                        formatDate={formatDate}
                        closeDateStr={closeDateStr}
                        fmt={fmt}
                      />
                    )}
                  </div>
                </div>

                {/* ── COLUMN 3 (RIGHT): Current Collection Inline Panel (spans 4 columns, renders only if open) ── */}
                {showCurColPanel && (
                  <div className="lg:col-span-4 space-y-3 flex flex-col animate-in slide-in-from-right duration-300">
                    <div className="flex-1">
                      <CurrentCollectionPanel
                        isFetching={isFetchingCurCol}
                        curColData={curColData}
                        collectionDate={collectionDate}
                        fmt={fmt}
                        totalActiveCount={activeAccounts.length}
                        onRefetch={() => {
                          if (collectionDate && lineNo) {
                            triggerCurCol({ date: collectionDate.format('YYYY-MM-DD'), lineNumber: lineNo });
                          }
                        }}
                        queue={queue.filter(item => item.lineNumber === lineNo && item.date === (collectionDate ? collectionDate.format('YYYY-MM-DD') : ''))}
                        onReuploadSingle={handleReuploadSingle}
                        onReuploadAll={handleReuploadAll}
                      />
                    </div>
                  </div>
                )}

              </div>


            </div>
          </div>
        </div>
      </div>

      {/* ─────────────────────────────── PAY DETAILS HISTORY MODAL ─────────────────────────────── */}
      <HistoryModal
        isOpen={isHistoryModalOpen}
        onClose={() => setIsHistoryModalOpen(false)}
        isFetching={isFetchingHistory}
        historyList={historyList}
        accountDetails={accountDetails}
        formatDate={formatDate}
        fmt={fmt}
      />

      {/* ─────────────────────────────── CURRENT COLLECTION MODAL (MOBILE) ─────────────────────────────── */}
      <CurrentCollectionModal
        isOpen={isCurColModalOpen}
        onClose={() => setIsCurColModalOpen(false)}
        isFetching={isFetchingCurCol}
        curColData={curColData}
        collectionDate={collectionDate}
        fmt={fmt}
        totalActiveCount={activeAccounts.length}
        onRefetch={() => {
          if (collectionDate && lineNo) {
            triggerCurCol({ date: collectionDate.format('YYYY-MM-DD'), lineNumber: lineNo });
          }
        }}
        queue={queue.filter(item => item.lineNumber === lineNo && item.date === (collectionDate ? collectionDate.format('YYYY-MM-DD') : ''))}
        onReuploadSingle={handleReuploadSingle}
        onReuploadAll={handleReuploadAll}
      />

      {/* ─────────────────────────────── COLLECTION CONFIRM MODAL ─────────────────────────────── */}
      <CollectionConfirmModal
        isOpen={confirmModal.isOpen}
        onClose={() => setConfirmModal((p) => ({ ...p, isOpen: false }))}
        mode={confirmModal.mode}
        existingAmount={confirmModal.existingAmount}
        newAmount={confirmModal.newAmount}
        onConfirm={confirmModal.onConfirm}
        fmt={fmt}
      />
    </LocalizationProvider>
  );
}
