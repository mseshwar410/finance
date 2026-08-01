import React, { useState, useEffect, useMemo } from 'react';
import { Modal, View, Text, TouchableOpacity, FlatList, ActivityIndicator } from 'react-native';
import { X, Banknote, CreditCard, Wallet, ArrowUpDown } from 'lucide-react-native';
import tw from 'twrnc';
import useAppStore from '../../store/useAppStore';
import { fetchCollectionsByDate } from '../../services/api/apiClient';
import { getLocalDateString, formatDateFull } from '../utils/dateUtils';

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

export default function CurrentCollectionModal({ visible, lineNumber, onClose, theme }) {
  const isDark = theme === 'dark';
  const [collections, setCollections] = useState([]);
  const [loading, setLoading] = useState(false);

  const lineCustomers = useAppStore((state) => state.lineCustomers);
  const totalLineAccounts = lineCustomers[lineNumber]?.length || collections.length;

  // Data table sorting state
  const [sortKey, setSortKey] = useState('time'); // 'accountNo', 'time', 'mode', 'amount'
  const [sortDirection, setSortDirection] = useState('desc'); // 'asc' or 'desc'

  const todayStr = getLocalDateString();

  useEffect(() => {
    if (visible && lineNumber) {
      setLoading(true);
      fetchCollectionsByDate(todayStr, lineNumber)
        .then((res) => {
          const list = res?.data || res || [];
          setCollections(Array.isArray(list) ? list : []);
        })
        .catch((err) => {
          console.error('Fetch today collections error:', err);
          setCollections([]);
        })
        .finally(() => setLoading(false));
    }
  }, [visible, lineNumber, todayStr]);

  const handleSort = (key) => {
    if (sortKey === key) {
      setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDirection(key === 'time' || key === 'amount' ? 'desc' : 'asc');
    }
  };

  const getModeWeight = (item) => {
    const mode = String(item.paymentMode || 'CASH').toUpperCase();
    if (mode === 'UPI' || mode === 'ONLINE' || mode === 'BANK') return 1; // UPI first
    return 2; // CASH second
  };

  const sortedCollections = useMemo(() => {
    return [...collections].sort((a, b) => {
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
  }, [collections, sortKey, sortDirection]);

  if (!lineNumber) return null;

  const formatCurrency = (val) => '₹' + Number(val || 0).toLocaleString('en-IN');

  const totalCollectedSum = collections.reduce((sum, col) => sum + Number(col.collectedAmount || col.amount || 0), 0);
  const cashCollectedSum = collections
    .filter((c) => (c.paymentMode || 'CASH').toUpperCase() === 'CASH')
    .reduce((sum, col) => sum + Number(col.collectedAmount || col.amount || 0), 0);
  const upiCollectedSum = collections
    .filter((c) => (c.paymentMode || '').toUpperCase() === 'UPI')
    .reduce((sum, col) => sum + Number(col.collectedAmount || col.amount || 0), 0);
  const paidAccountsCount = collections.filter((c) => Number(c.collectedAmount || c.amount || 0) > 0).length;

  const renderSortArrow = (key) => {
    if (sortKey !== key) return null;
    return <Text style={tw`text-[10px] font-black text-indigo-500`}>{sortDirection === 'asc' ? ' ▲' : ' ▼'}</Text>;
  };

  return (
    <Modal visible={visible} animationType="fade" transparent onRequestClose={onClose}>
      <View style={tw`flex-1 justify-center items-center bg-black/60 px-4`}>
        <View style={tw`w-full max-w-[440px] ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'} rounded-3xl border p-4 max-h-[85%] shadow-xl`}>

          {/* Header */}
          <View style={tw`flex-row justify-between items-center mb-3 pb-3 border-b ${isDark ? 'border-slate-800' : 'border-slate-100'}`}>
            <View style={tw`flex-row items-center gap-2.5 flex-1 mr-2`}>
              <View style={tw`w-10 h-10 rounded-xl bg-emerald-500/20 justify-center items-center`}>
                <Banknote color="#10b981" size={22} />
              </View>
              <View style={tw`flex-1`}>
                <Text style={tw`text-base font-extrabold ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>
                  Today's Collection Summary
                </Text>
                <Text style={tw`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'} font-semibold mt-0.5`}>
                  Line #{lineNumber} • {formatDateFull(todayStr)}
                </Text>
              </View>
            </View>

            <TouchableOpacity style={tw`p-1.5 rounded-full ${isDark ? 'bg-slate-800' : 'bg-slate-100'}`} onPress={onClose}>
              <X color={isDark ? "#94a3b8" : "#64748b"} size={18} />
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
                keyExtractor={(item, idx) => String(item.id || idx)}
                style={tw`max-h-[290px]`}
                renderItem={({ item }) => {
                  const amt = Number(item.collectedAmount || item.amount || 0);
                  const isNotPaid = amt === 0;
                  const mode = String(item.paymentMode || 'CASH').toUpperCase();
                  const isUpi = mode === 'UPI' || mode === 'ONLINE' || mode === 'BANK';
                  const accNo = item.accountNo || item.loanAccount?.accountNo || '—';
                  const name = item.customerName || item.loanAccount?.customer?.name || item.customer?.name || 'Customer';
                  const timeStr = formatTime(item.createdAt || item.collectionDate || item.updatedAt);

                  return (
                    <View style={tw`flex-row justify-between items-center px-3 py-2 border-b ${isDark ? 'border-slate-700/60' : 'border-slate-100'}`}>
                      {/* Account No & Customer Name */}
                      <View style={tw`flex-1 mr-1`}>
                        <Text style={tw`text-xs font-black ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>
                          {accNo}
                        </Text>
                        <Text style={tw`text-[11px] font-semibold ${isDark ? 'text-slate-400' : 'text-slate-500'}`} numberOfLines={1}>
                          {name}
                        </Text>
                      </View>

                      {/* TIME */}
                      <Text style={tw`w-16 text-[11px] font-bold ${isDark ? 'text-slate-300' : 'text-slate-600'} text-center`}>
                        {timeStr}
                      </Text>

                      {/* MODE BADGE */}
                      <View style={tw`w-16 items-center`}>
                        {isNotPaid ? (
                          <View style={tw`flex-row items-center justify-center w-[54px] py-0.5 rounded-md border bg-rose-50 border-rose-200 dark:bg-rose-950/40 dark:border-rose-900/50`}>
                            <Text style={tw`text-[9px] font-extrabold text-rose-600 dark:text-rose-400`}>
                              NOT PAID
                            </Text>
                          </View>
                        ) : (
                          <View style={tw`flex-row items-center justify-center gap-1 w-[52px] py-0.5 rounded-md border ${isUpi
                              ? 'bg-blue-50 border-blue-200 dark:bg-blue-950/40 dark:border-blue-900/50'
                              : 'bg-emerald-50 border-emerald-200 dark:bg-emerald-950/40 dark:border-emerald-900/50'
                            }`}>
                            {isUpi ? (
                              <CreditCard color="#2563eb" size={10} />
                            ) : (
                              <Wallet color="#16a34a" size={10} />
                            )}
                            <Text style={tw`text-[9px] font-extrabold ${isUpi ? 'text-blue-600 dark:text-blue-400' : 'text-emerald-600 dark:text-emerald-400'}`}>
                              {mode}
                            </Text>
                          </View>
                        )}
                      </View>

                      {/* AMOUNT */}
                      <Text style={tw`w-16 text-xs font-black ${isNotPaid ? 'text-rose-600' : 'text-emerald-600'} text-right`}>
                        {isNotPaid ? '₹0' : `${amt}`}
                      </Text>
                    </View>
                  );
                }}
              />
            )}
          </View>

        </View>
      </View>
    </Modal>
  );
}
