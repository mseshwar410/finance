import React, { useState, useEffect, useCallback } from 'react';
import { ScrollView, Text, View, TouchableOpacity, RefreshControl } from 'react-native';
import { ChevronRight } from 'lucide-react-native';
import tw from 'twrnc';
import { useNavigation } from '@react-navigation/native';
import useAppStore from '../../../store/useAppStore';
import Loader from '../../../shared/components/Loader';
import { fetchLinesRequest, fetchAccountsByLine, fetchCollectionsByDate } from '../../../services/api/apiClient';
import { getLocalDateString } from '../../../shared/utils/dateUtils';

export default function LinesScreen() {
  const navigation = useNavigation();
  const lines = useAppStore((state) => state.lines);
  const setLines = useAppStore((state) => state.setLines);
  const lineCustomers = useAppStore((state) => state.lineCustomers);
  const demoMode = useAppStore((state) => state.demoMode);
  const theme = useAppStore((state) => state.theme);
  const setLineCustomers = useAppStore((state) => state.setLineCustomers);

  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const isDark = theme === 'dark';
  const formatCurrency = (val) => '₹' + Number(val || 0).toLocaleString('en-IN');

  const loadLines = useCallback(async (isRefresh = false) => {
    if (demoMode) return;
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    try {
      const res = await fetchLinesRequest();
      if (res && res.statusCode === 200) {
        const rawLines = res.data || res;
        if (Array.isArray(rawLines)) {
          const processed = rawLines.map((l) => ({
            ...l,
            borrowersCount: l.borrowersCount || 0,
            collectedCount: l.collectedCount || 0,
            totalDue: l.totalDue || 0,
            totalCollected: l.totalCollected || 0,
          }));
          setLines(processed);
        }
      }
    } catch (err) {
      console.error('loadLines error:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [demoMode, setLines]);

  useEffect(() => {
    loadLines(false);
  }, [loadLines]);

  const fetchLineCustomers = async (lineNumber) => {
    if (demoMode) return;
    try {
      const today = getLocalDateString();
      const [accountsRes, collectionsRes] = await Promise.all([
        fetchAccountsByLine(lineNumber),
        fetchCollectionsByDate(today, lineNumber),
      ]);
      const accounts = accountsRes?.data || accountsRes || [];
      const collections = collectionsRes?.data || collectionsRes || [];
      if (!Array.isArray(accounts)) return;

      const paidMap = {};
      collections.forEach((col) => { paidMap[col.accountNo] = col; });

      const customers = accounts.map((acc) => {
        const paid = paidMap[acc.accountNo];
        return {
          id: acc.id,
          name: acc.customer?.name || acc.customerName || 'Unknown',
          accountNo: acc.accountNo,
          areaName: acc.customer?.address || acc.areaName || '—',
          lineId: acc.lineNumber,
          loanAmount: acc.loanAmount || 0,
          dueAmount: acc.dueAmount || 0,
          collectedAmount: paid ? paid.collectedAmount : 0,
          status: paid ? 'PAID' : 'PENDING',
          phone: acc.customer?.mobileNumber || acc.customer?.phone || '',
          paymentMode: paid ? paid.paymentMode : undefined,
        };
      });
      setLineCustomers(lineNumber, customers);
    } catch (err) {
      console.error('fetchLineCustomers error:', err);
    }
  };

  if (loading && lines.length === 0) {
    return <Loader message="Fetching Collection Routes..." theme={theme} />;
  }

  return (
    <ScrollView
      contentContainerStyle={tw`${isDark ? 'bg-slate-900' : 'bg-slate-50'} p-4 pb-10 flex-grow`}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => loadLines(true)}
          colors={['#818cf8', '#4f46e5']}
          tintColor={isDark ? '#818cf8' : '#4f46e5'}
        />
      }
    >
      <View style={tw`flex-row justify-between items-center mb-3`}>
        <Text style={tw`text-[13px] ${isDark ? 'text-slate-400' : 'text-slate-600'} font-semibold uppercase`}>
          Route Lines / Collections Lists
        </Text>
      </View>

      {lines.length === 0 ? (
        <Text style={tw`${isDark ? 'text-slate-400' : 'text-slate-500'} text-xs text-center py-4`}>
          No routes configured in database.
        </Text>
      ) : (
        lines.map((line) => {
            const customers = lineCustomers[line.lineNumber];
            // Live computed stats from store (same source as CurrentCollectionModal)
            const liveTotal = customers ? customers.length : null;
            const livePaid = customers ? customers.filter((c) => Number(c.collectedAmount || 0) > 0).length : null;
            const liveTotalDue = customers ? customers.reduce((s, c) => s + Number(c.dueAmount || 0), 0) : null;
            const liveTotalCollected = customers ? customers.reduce((s, c) => s + Number(c.collectedAmount || 0), 0) : null;

            // Fall back to API values if customers not yet loaded
            const displayTotal = liveTotal !== null ? liveTotal : (line.borrowersCount || 0);
            const displayPaid = livePaid !== null ? livePaid : (line.collectedCount || 0);
            const displayTotalDue = liveTotalDue !== null ? liveTotalDue : (line.totalDue || 0);
            const displayTotalCollected = liveTotalCollected !== null ? liveTotalCollected : (line.totalCollected || 0);
            const displayPending = Math.max(0, displayTotalDue - displayTotalCollected);
            const lineProgress = displayTotal > 0 ? Math.round((displayPaid / displayTotal) * 100) : 0;
          const isDaily = line.lineType === 'DAILY';
          return (
            <TouchableOpacity
              key={line.id || line.lineNumber}
              style={tw`${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'} rounded-xl border p-4 mb-3 shadow-sm`}
              onPress={() => {
                fetchLineCustomers(line.lineNumber);
                navigation.navigate('LineDetails', { lineNumber: line.lineNumber, name: line.lineName });
              }}
            >
              <View style={tw`flex-row justify-between items-center mb-3`}>
                <View style={tw`flex-1`}>
                  <Text style={tw`text-xs font-bold text-indigo-500`}>Line #{line.lineNumber}</Text>
                  <Text style={tw`text-base font-bold ${isDark ? 'text-slate-50' : 'text-slate-800'} mt-0.5`}>{line.lineName}</Text>
                </View>
                <View style={tw`px-2 py-1 rounded-md ${isDaily ? 'bg-indigo-500/10' : 'bg-pink-500/10'}`}>
                  <Text style={tw`text-[9px] font-bold ${isDaily ? 'text-indigo-500' : 'text-pink-500'}`}>{line.lineType}</Text>
                </View>
              </View>

              <View style={tw`flex-row justify-between items-center mb-1.5`}>
                <Text style={tw`text-[10px] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Collection Progress</Text>
                <View style={tw`flex-row items-baseline gap-0.5`}>
                  <Text style={tw`text-xs font-extrabold text-indigo-500`}>{displayPaid}</Text>
                  <Text style={tw`text-[9px] ${isDark ? 'text-slate-400' : 'text-slate-500'} font-semibold`}>/</Text>
                  <Text style={tw`text-xs font-extrabold ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>{displayTotal}</Text>
                  <Text style={tw`text-[9px] ${isDark ? 'text-slate-400' : 'text-slate-500'} ml-0.5`}>Accounts</Text>
                </View>
              </View>

              <View style={tw`h-1.5 rounded-full ${isDark ? 'bg-slate-900' : 'bg-slate-100'} w-full mb-3`}>
                <View style={[tw`h-full rounded-full bg-indigo-500`, { width: `${lineProgress}%` }]} />
              </View>

              <View style={tw`flex-row justify-between items-end border-t ${isDark ? 'border-slate-700' : 'border-slate-100'} pt-2.5`}>
                <View>
                  <Text style={tw`text-[9px] ${isDark ? 'text-slate-400' : 'text-slate-500'} uppercase font-bold mb-0.5`}>Collected / Total Due</Text>
                  <View style={tw`flex-row items-baseline gap-1`}>
                    <Text style={tw`text-[14px] font-extrabold text-emerald-500`}>{formatCurrency(displayTotalCollected)}</Text>
                    <Text style={tw`text-[11px] font-bold ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>/</Text>
                    <Text style={tw`text-[14px] font-extrabold ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>{formatCurrency(displayTotalDue)}</Text>
                  </View>
                </View>
                <View style={tw`items-end`}>
                  <Text style={tw`text-[9px] ${isDark ? 'text-slate-400' : 'text-slate-500'} uppercase font-bold mb-0.5`}>Pending</Text>
                  <Text style={tw`text-[13px] font-extrabold text-rose-500`}>
                    {formatCurrency(displayPending)}
                  </Text>
                </View>
              </View>

              <View style={tw`flex-row justify-end items-center mt-2.5`}>
                <Text style={tw`text-xs text-indigo-500 font-bold mr-1`}>Open Sheet</Text>
                <ChevronRight color={isDark ? "#818cf8" : "#4f46e5"} size={16} />
              </View>
            </TouchableOpacity>
          );
        })
      )}
    </ScrollView>
  );
}
