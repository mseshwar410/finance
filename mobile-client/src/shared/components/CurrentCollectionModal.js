import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { Modal, View, Text, TouchableOpacity, FlatList, ActivityIndicator, useWindowDimensions, Platform } from 'react-native';
import { X, Banknote, CreditCard, Wallet, ArrowUpDown } from 'lucide-react-native';
import tw from 'twrnc';
import useAppStore from '../../store/useAppStore';
import { fetchCollectionsByDate } from '../../services/api/apiClient';
import { getLocalDateString, formatDateFull } from '../utils/dateUtils';
import { getCleanDate } from '../../features/lines/utils/lineDataUtils';

const formatTime = (dateStr) => {
  if (!dateStr) return '—';
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return '—';
    let hours = d.getHours();
    const minutes = String(d.getMinutes()).padStart(2, '0');
    const ampm = hours >= 12 ? 'PM' : 'AM';
    hours = hours % 12;
    hours = hours ? hours : 12;
    return `${hours}.${minutes}${ampm}`;
  } catch (_) {
    return '—';
  }
};

const COLLECTION_ROW_HEIGHT = 54;

const CollectionSummaryRow = React.memo(function CollectionSummaryRow({ item, lineCustList, targetDate, isDark }) {
  const amt = Number(item.collectedAmount || item.amount || 0);
  const mode = String(item.paymentMode || 'CASH').toUpperCase();
  const isSplit = mode === 'SPLIT';
  const isUpi = mode === 'UPI' || mode === 'ONLINE' || mode === 'BANK';
  const cashPart = Number(item.cashAmount || 0);
  const upiPart = Number(item.upiAmount || 0);
  const accNo = item.accountNo || item.loanAccount?.accountNo || '—';
  const name = item.customerName || item.loanAccount?.customer?.name || item.customer?.name || 'Customer';
  const timeStr = formatTime(item.createdAt || item.collectionDate || item.updatedAt);
  const matchedCust = item.loanAccountId
    ? lineCustList.find((c) => String(c.id) === String(item.loanAccountId))
    : null;
  const accStatus = String(item.loanAccount?.status || item.accountStatus || item.status || matchedCust?.accountStatus || '').toUpperCase();
  const closedDateRaw = item.closedDate || item.loanAccount?.closedDate || matchedCust?.cleanClosedDate || matchedCust?.closedDate || null;
  const cleanClosedDate = getCleanDate(closedDateRaw);
  const isClosedOnTargetDate = Boolean(cleanClosedDate && targetDate && cleanClosedDate === targetDate);
  const isClosedAccount = accStatus === 'CLOSED' || Boolean(matchedCust?.isClosed) || (accStatus === 'RENEWED' && isClosedOnTargetDate) || isClosedOnTargetDate;

  return (
    <View
      style={[
        tw`flex-row justify-between items-center px-3 py-2 border-b ${isClosedAccount
          ? (isDark ? 'bg-rose-950/35 border-rose-900/60' : 'bg-rose-50/90 border-rose-200/80')
          : (isDark ? 'border-slate-700/60' : 'border-slate-100')
          }`,
        { height: COLLECTION_ROW_HEIGHT },
      ]}
    >
      <View style={tw`flex-1 mr-1`}>
        <Text
          style={tw`text-xs font-black ${isClosedAccount
            ? (isDark ? 'text-rose-300' : 'text-rose-700')
            : (isDark ? 'text-slate-100' : 'text-slate-900')
            }`}
        >
          {accNo}
        </Text>
        <Text
          style={tw`text-[11px] font-semibold ${isClosedAccount
            ? (isDark ? 'text-rose-400' : 'text-rose-600')
            : (isDark ? 'text-slate-400' : 'text-slate-500')
            }`}
          numberOfLines={1}
        >
          {name}
        </Text>
      </View>

      <Text
        style={tw`w-16 text-[11px] font-bold ${isClosedAccount
          ? (isDark ? 'text-rose-300' : 'text-rose-600')
          : (isDark ? 'text-slate-300' : 'text-slate-600')
          } text-center`}
      >
        {timeStr}
      </Text>

      <View style={tw`w-16 items-center`}>
        <View
          style={tw`flex-row items-center justify-center gap-1 w-[52px] py-0.5 rounded-md border ${isClosedAccount
            ? (isDark ? 'bg-rose-950/60 border-rose-800/70' : 'bg-rose-100 border-rose-300')
            : isSplit
              ? (isDark ? 'bg-amber-950/40 border-amber-800/60' : 'bg-amber-50 border-amber-300')
              : isUpi
                ? 'bg-blue-50 border-blue-200 dark:bg-blue-950/40 dark:border-blue-900/50'
                : 'bg-emerald-50 border-emerald-200 dark:bg-emerald-950/40 dark:border-emerald-900/50'
            }`}
        >
          {isUpi ? (
            <CreditCard color={isClosedAccount ? (isDark ? '#fda4af' : '#be123c') : '#2563eb'} size={10} />
          ) : (
            <Wallet color={isClosedAccount ? (isDark ? '#fda4af' : '#be123c') : (isSplit ? '#d97706' : '#16a34a')} size={10} />
          )}
          <Text
            style={tw`text-[9px] font-extrabold ${isClosedAccount
              ? (isDark ? 'text-rose-300' : 'text-rose-700')
              : isSplit
                ? (isDark ? 'text-amber-300' : 'text-amber-700')
                : isUpi
                  ? 'text-blue-600 dark:text-blue-400'
                  : 'text-emerald-600 dark:text-emerald-400'
              }`}
          >
            {mode}
          </Text>
        </View>
      </View>

      <View style={tw`w-20 items-end justify-center`}>
        <Text
          style={tw`text-xs font-black ${isClosedAccount
            ? (isDark ? 'text-rose-300' : 'text-rose-700')
            : 'text-emerald-600'
            } text-right`}
        >
          ₹{amt.toLocaleString('en-IN')}
        </Text>
        {isSplit && (cashPart > 0 || upiPart > 0) && (
          <Text style={tw`text-[9px] font-bold ${isClosedAccount ? (isDark ? 'text-rose-300' : 'text-rose-600') : (isDark ? 'text-slate-400' : 'text-slate-500')}`}>
            C:₹{cashPart} U:₹{upiPart}
          </Text>
        )}
      </View>
    </View>
  );
});

const EMPTY_LIST = [];
const formatCurrency = (val) => '₹' + Number(val || 0).toLocaleString('en-IN');

const CurrentCollectionModalContent = React.memo(function CurrentCollectionModalContent({ visible, lineNumber, selectedDate, onClose, theme }) {
  const isDark = theme === 'dark';
  const { height: screenHeight, width: screenWidth } = useWindowDimensions();
  const [collections, setCollections] = useState([]);
  const [loading, setLoading] = useState(false);

  const maxModalHeight = useMemo(() => {
    return Math.min(Math.round(screenHeight * 0.88), 860);
  }, [screenHeight]);

  const maxListHeight = useMemo(() => {
    return Math.max(220, maxModalHeight - 215);
  }, [maxModalHeight]);

  const lineCustList = useAppStore((state) => state.lineCustomers[lineNumber]) || EMPTY_LIST;
  const totalLineAccounts = useMemo(
    () => lineCustList.filter((c) => !c.isClosed && c.accountStatus !== 'CLOSED' && c.accountStatus !== 'RENEWED').length || collections.length,
    [lineCustList, collections.length]
  );

  // Data table sorting state
  const [sortKey, setSortKey] = useState('time'); // 'accountNo', 'time', 'mode', 'amount'
  const [sortDirection, setSortDirection] = useState('desc'); // 'asc' or 'desc'

  const targetDate = selectedDate || getLocalDateString();
  const isFetchingRef = useRef(false);

  useEffect(() => {
    if (visible && lineNumber) {
      if (isFetchingRef.current) return;
      isFetchingRef.current = true;
      setLoading(true);
      fetchCollectionsByDate(targetDate, lineNumber)
        .then((res) => {
          const list = res?.data || res || [];
          setCollections(Array.isArray(list) ? list : []);
        })
        .catch((err) => {
          console.error('Fetch collections error:', err);
          setCollections([]);
        })
        .finally(() => {
          isFetchingRef.current = false;
          setLoading(false);
        });
    }
  }, [visible, lineNumber, targetDate]);

  const handleSort = useCallback((key) => {
    if (sortKey === key) {
      setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDirection(key === 'time' || key === 'amount' ? 'desc' : 'asc');
    }
  }, [sortKey]);

  const getModeWeight = (item) => {
    const mode = String(item.paymentMode || 'CASH').toUpperCase();
    if (mode === 'UPI' || mode === 'ONLINE' || mode === 'BANK') return 1; // UPI first
    return 2; // CASH second
  };

  const paidOnlyCollections = useMemo(() => {
    return collections.filter((c) => Number(c.collectedAmount || c.amount || 0) > 0);
  }, [collections]);

  const sortedCollections = useMemo(() => {
    return [...paidOnlyCollections].sort((a, b) => {
      if (sortKey === 'mode') {
        const wA = getModeWeight(a);
        const wB = getModeWeight(b);
        return sortDirection === 'asc' ? wA - wB : wB - wA;
      }
      let valA, valB;
      if (sortKey === 'accountNo') {
        valA = Number(a.accountNo || a.loanAccount?.accountNo || 0);
        valB = Number(b.accountNo || b.loanAccount?.accountNo || 0);
      } else if (sortKey === 'time') {
        valA = new Date(a.createdAt || a.collectionDate || a.updatedAt || 0).getTime();
        valB = new Date(b.createdAt || b.collectionDate || b.updatedAt || 0).getTime();
      } else if (sortKey === 'amount') {
        valA = Number(a.collectedAmount || a.amount || 0);
        valB = Number(b.collectedAmount || b.amount || 0);
      }

      if (valA < valB) return sortDirection === 'asc' ? -1 : 1;
      if (valA > valB) return sortDirection === 'asc' ? 1 : -1;
      return 0;
    });
  }, [paidOnlyCollections, sortKey, sortDirection]);

  const { totalCollectedSum, cashCollectedSum, upiCollectedSum } = useMemo(() => {
    return paidOnlyCollections.reduce(
      (acc, col) => {
        const amt = Number(col.collectedAmount || col.amount || 0);
        acc.totalCollectedSum += amt;
        const cash = Number(col.cashAmount || 0);
        const upi = Number(col.upiAmount || 0);
        if (cash > 0 || upi > 0) {
          acc.cashCollectedSum += cash;
          acc.upiCollectedSum += upi;
        } else if ((col.paymentMode || 'CASH').toUpperCase() === 'UPI') {
          acc.upiCollectedSum += amt;
        } else {
          acc.cashCollectedSum += amt;
        }
        return acc;
      },
      { totalCollectedSum: 0, cashCollectedSum: 0, upiCollectedSum: 0 }
    );
  }, [paidOnlyCollections]);
  const paidAccountsCount = paidOnlyCollections.length;

  const keyExtractor = useCallback((item, idx) => String(item.id || idx), []);
  const getItemLayout = useCallback((_, index) => ({
    length: COLLECTION_ROW_HEIGHT,
    offset: COLLECTION_ROW_HEIGHT * index,
    index,
  }), []);
  const renderCollectionRow = useCallback(({ item }) => (
    <CollectionSummaryRow item={item} lineCustList={lineCustList} targetDate={targetDate} isDark={isDark} />
  ), [lineCustList, targetDate, isDark]);

  const renderSortArrow = (key) => {
    if (sortKey !== key) return null;
    return <Text style={tw`text-[10px] font-black text-indigo-500`}>{sortDirection === 'asc' ? ' ▲' : ' ▼'}</Text>;
  };

  return (
    <Modal visible={visible} animationType="none" transparent onRequestClose={onClose}>
      <View style={tw`flex-1 justify-center items-center bg-black/60 px-3.5 py-6`}>
        <View
          style={[
            tw`w-full ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'} rounded-3xl border p-4 shadow-2xl`,
            { maxHeight: maxModalHeight, maxWidth: Math.min(Math.round(screenWidth * 0.92), 480) }
          ]}
        >

          {/* Header */}
          <View style={tw`flex-row justify-between items-center mb-3 pb-3 border-b ${isDark ? 'border-slate-800' : 'border-slate-100'}`}>
            <View style={tw`flex-row items-center gap-2.5 flex-1 mr-2`}>
              <View style={tw`w-10 h-10 rounded-xl bg-emerald-500/20 justify-center items-center`}>
                <Banknote color="#10b981" size={22} />
              </View>
              <View style={tw`flex-1`}>
                <Text style={tw`text-base font-extrabold ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>
                  Collection Summary
                </Text>
                <Text style={tw`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'} font-semibold mt-0.5`}>
                  Line #{lineNumber} • {formatDateFull(targetDate)}
                </Text>
              </View>
            </View>

            <TouchableOpacity style={tw`w-7 h-7 rounded-full bg-rose-500 justify-center items-center shadow-sm`} onPress={onClose}>
              <X color="#ffffff" size={16} />
            </TouchableOpacity>

          </View>

          {/* Quick Summary Cards */}
          <View style={tw`flex-row gap-2 mb-3.5`}>
            <View style={tw`flex-1 ${isDark ? 'bg-emerald-950/40 border-emerald-900/50' : 'bg-emerald-50/80 border-emerald-200'} rounded-xl p-2 border items-center`}>
              <Text style={tw`text-[8px] font-extrabold text-emerald-600 uppercase`}>TOTAL</Text>
              <Text style={tw`text-xs font-black ${isDark ? 'text-slate-100' : 'text-slate-900'} mt-0.5`}>
                {formatCurrency(totalCollectedSum)}
              </Text>
            </View>

            <View style={tw`flex-1 ${isDark ? 'bg-slate-800/80 border-slate-700' : 'bg-slate-50 border-slate-200'} rounded-xl p-2 border items-center`}>
              <Text style={tw`text-[8px] font-extrabold text-emerald-700 dark:text-emerald-400 uppercase`}>CASH</Text>
              <Text style={tw`text-xs font-black ${isDark ? 'text-slate-100' : 'text-slate-900'} mt-0.5`}>
                {formatCurrency(cashCollectedSum)}
              </Text>
            </View>

            <View style={tw`flex-1 ${isDark ? 'bg-blue-950/40 border-blue-900/50' : 'bg-blue-50/80 border-blue-200'} rounded-xl p-2 border items-center`}>
              <Text style={tw`text-[8px] font-extrabold text-blue-600 uppercase`}>UPI</Text>
              <Text style={tw`text-xs font-black ${isDark ? 'text-slate-100' : 'text-slate-900'} mt-0.5`}>
                {formatCurrency(upiCollectedSum)}
              </Text>
            </View>

            <View style={tw`flex-1 ${isDark ? 'bg-slate-800/80 border-slate-700' : 'bg-slate-50 border-slate-200'} rounded-xl p-2 border items-center`}>
              <Text style={tw`text-[8px] font-extrabold ${isDark ? 'text-slate-400' : 'text-slate-500'} uppercase`}>PAID</Text>
              <Text style={tw`text-xs font-black ${isDark ? 'text-slate-100' : 'text-slate-900'} mt-0.5`}>
                {paidAccountsCount}/{totalLineAccounts}
              </Text>
            </View>
          </View>

          {/* Table List Container */}
          <View style={tw`${isDark ? 'bg-slate-800/60 border-slate-700' : 'bg-white border-slate-200'} rounded-2xl border overflow-hidden`}>
            {/* Interactive Data Table Headers with Column Sorting */}
            <View style={tw`flex-row justify-between items-center ${isDark ? 'bg-slate-900/80 border-slate-700' : 'bg-slate-50/80 border-slate-200'} px-3 py-2.5 border-b`}>
              <TouchableOpacity style={tw`flex-1 flex-row items-center`} onPress={() => handleSort('accountNo')}>
                <Text style={tw`text-[10px] font-extrabold ${isDark ? 'text-slate-400' : 'text-slate-500'} uppercase text-left`}>
                  ACC / NAME{renderSortArrow('accountNo')}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity style={tw`w-16 flex-row items-center justify-center`} onPress={() => handleSort('time')}>
                <Text style={tw`text-[10px] font-extrabold ${isDark ? 'text-slate-400' : 'text-slate-500'} uppercase text-center`}>
                  TIME{renderSortArrow('time')}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity style={tw`w-16 flex-row items-center justify-center`} onPress={() => handleSort('mode')}>
                <Text style={tw`text-[10px] font-extrabold ${isDark ? 'text-slate-400' : 'text-slate-500'} uppercase text-center`}>
                  MODE{renderSortArrow('mode')}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity style={tw`w-16 flex-row items-center justify-end`} onPress={() => handleSort('amount')}>
                <Text style={tw`text-[10px] font-extrabold ${isDark ? 'text-slate-400' : 'text-slate-500'} uppercase text-right`}>
                  AMOUNT{renderSortArrow('amount')}
                </Text>
              </TouchableOpacity>
            </View>

            {/* Table Body */}
            {loading ? (
              <View style={tw`py-10 items-center justify-center`}>
                <ActivityIndicator size="small" color="#10b981" />
                <Text style={tw`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'} mt-2`}>
                  Loading today's collection data...
                </Text>
              </View>
            ) : sortedCollections.length === 0 ? (
              <View style={tw`py-8 items-center justify-center`}>
                <Text style={tw`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  No collections logged today yet.
                </Text>
              </View>
            ) : (
              <FlatList
                data={sortedCollections}
                keyExtractor={keyExtractor}
                getItemLayout={getItemLayout}
                style={{ maxHeight: maxListHeight }}
                contentContainerStyle={tw`pb-1`}
                showsVerticalScrollIndicator={true}
                persistentScrollbar={true}
                nestedScrollEnabled={true}
                keyboardShouldPersistTaps="handled"
                decelerationRate={Platform.OS === 'ios' ? 'normal' : 0.995}
                initialNumToRender={16}
                maxToRenderPerBatch={20}
                updateCellsBatchingPeriod={16}
                windowSize={15}
                removeClippedSubviews={false}
                renderItem={renderCollectionRow}
              />
            )}
          </View>

        </View>
      </View>
    </Modal>
  );
});

function CurrentCollectionModal({ visible, lineNumber, selectedDate, onClose, theme }) {
  if (!visible || !lineNumber) return null;
  return (
    <CurrentCollectionModalContent
      visible={visible}
      lineNumber={lineNumber}
      selectedDate={selectedDate}
      onClose={onClose}
      theme={theme}
    />
  );
}

export default React.memo(CurrentCollectionModal);
