import React, { useState, useEffect, useRef } from 'react';
import { Modal, View, Text, TouchableOpacity, FlatList, ActivityIndicator } from 'react-native';
import { X, ReceiptText, Banknote, CreditCard } from 'lucide-react-native';
import tw from 'twrnc';
import { fetchCollectionsByAccount } from '../../services/api/apiClient';
import { formatDateFull } from '../utils/dateUtils';

export default function PaymentHistoryModal({ visible, customer, onClose, theme }) {
  const isDark = theme === 'dark';
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const isFetchingRef = useRef(false);

  const targetId = customer?.id || customer?.accountNo;

  useEffect(() => {
    if (visible && targetId) {
      if (isFetchingRef.current) return;
      isFetchingRef.current = true;
      setLoading(true);
      fetchCollectionsByAccount(targetId)
        .then((res) => {
          const list = res?.data || res || [];
          const validPaidList = Array.isArray(list)
            ? list.filter((item) => Number(item.collectedAmount || item.amount || 0) > 0)
            : [];
          const sorted = validPaidList.sort(
            (a, b) => new Date(b.collectionDate || b.createdAt || b.date || 0) - new Date(a.collectionDate || a.createdAt || a.date || 0)
          );
          setHistory(sorted);
        })
        .catch((err) => {
          console.error('History fetch error:', err);
          if (customer?.collectedAmount > 0) {
            setHistory([
              {
                id: 'today',
                collectionDate: new Date().toISOString(),
                collectedAmount: customer.collectedAmount,
                paymentMode: customer.paymentMode || 'CASH',
              },
            ]);
          } else {
            setHistory([]);
          }
        })
        .finally(() => {
          isFetchingRef.current = false;
          setLoading(false);
        });
    }
  }, [visible, targetId]);

  if (!customer) return null;

  const formatCurrency = (val) => '₹' + Number(val || 0).toLocaleString('en-IN');
  const totalPaid = customer.paidAmount ?? customer.collectedAmount ?? 0;

  return (
    <Modal visible={visible} animationType="fade" transparent onRequestClose={onClose}>
      <View style={tw`flex-1 justify-center items-center bg-black/60 px-4`}>
        <View style={tw`w-full max-w-[420px] ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'} rounded-3xl border p-4 max-h-[80%] shadow-xl`}>

          {/* Header */}
          <View style={tw`flex-row justify-between items-start mb-3 pb-3 border-b ${isDark ? 'border-slate-800' : 'border-slate-100'}`}>
            <View style={tw`flex-row items-center gap-2.5 flex-1 mr-2`}>
              <View style={tw`w-10 h-10 rounded-xl ${isDark ? 'bg-slate-800' : 'bg-slate-100'} justify-center items-center`}>
                <ReceiptText color={isDark ? "#94a3b8" : "#64748b"} size={22} />
              </View>
              <View style={tw`flex-1`}>
                <View style={tw`flex-row items-center gap-1.5 flex-wrap`}>
                  <Text style={tw`text-base font-extrabold ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>
                    {customer.accountNo} - {customer.name}
                  </Text>
                  {(customer.isClosed || customer.accountStatus === 'CLOSED') && (
                    <View style={tw`bg-slate-500/20 border border-slate-500/40 px-1.5 py-0.5 rounded`}>
                      <Text style={tw`text-[9px] font-black text-slate-400 uppercase`}>
                        CLOSED (Read-only)
                      </Text>
                    </View>
                  )}
                </View>
                <Text style={tw`text-xs ${isDark ? 'text-slate-400' : 'text-slate-600'} font-semibold mt-0.5`} numberOfLines={1}>
                  ID: {customer.accountNo}  • <Text style={tw`text-emerald-600 font-extrabold`}>Total Paid: {formatCurrency(totalPaid)}</Text>
                </Text>
              </View>
            </View>

            <TouchableOpacity style={tw`w-7 h-7 rounded-full bg-rose-500 justify-center items-center shadow-sm`} onPress={onClose}>
              <X color="#ffffff" size={16} />
            </TouchableOpacity>

          </View>

          {/* Table Container */}
          <View style={tw`${isDark ? 'bg-slate-800/60 border-slate-700' : 'bg-white border-slate-200'} rounded-2xl border overflow-hidden`}>

            {/* Table Header */}
            <View style={tw`flex-row justify-between items-center ${isDark ? 'bg-slate-900/80 border-slate-700' : 'bg-slate-50/80 border-slate-200'} px-3 py-2.5 border-b`}>
              <Text style={tw`w-10 text-[10px] font-extrabold ${isDark ? 'text-slate-400' : 'text-slate-500'} uppercase`}>SNO</Text>
              <Text style={tw`flex-1 text-[10px] font-extrabold ${isDark ? 'text-slate-400' : 'text-slate-500'} uppercase text-left`}>PAID DATE</Text>
              <Text style={tw`w-20 text-[10px] font-extrabold ${isDark ? 'text-slate-400' : 'text-slate-500'} uppercase text-center`}>MODE</Text>
              <Text style={tw`w-24 text-[10px] font-extrabold ${isDark ? 'text-slate-400' : 'text-slate-500'} uppercase text-right`}>TOTAL COLLECTED</Text>
            </View>

            {/* Table Body */}
            {loading ? (
              <View style={tw`py-10 items-center justify-center`}>
                <ActivityIndicator size="small" color="#6366f1" />
                <Text style={tw`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'} mt-2`}>
                  Loading payment history...
                </Text>
              </View>
            ) : history.length === 0 ? (
              <View style={tw`py-8 items-center justify-center`}>
                <Text style={tw`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  No payment history recorded yet.
                </Text>
              </View>
            ) : (
              <FlatList
                data={history}
                keyExtractor={(item, idx) => String(item.id || idx)}
                style={tw`max-h-[350px]`}
                renderItem={({ item, index }) => {
                  const sno = history.length - index;
                  const mode = String(item.paymentMode || 'CASH').toUpperCase();
                  const isUpi = mode === 'UPI' || mode === 'ONLINE' || mode === 'BANK';

                  return (
                    <View style={tw`flex-row justify-between items-center px-3 py-2.5 border-b ${isDark ? 'border-slate-700/60' : 'border-slate-100'}`}>
                      {/* SNO */}
                      <Text style={tw`w-10 text-xs font-bold ${isDark ? 'text-slate-400' : 'text-slate-400'}`}>
                        {sno}
                      </Text>

                      {/* PAID DATE */}
                      <Text style={tw`flex-1 text-xs font-bold ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>
                        {formatDateFull(item.collectionDate || item.date)}
                      </Text>

                      {/* MODE BADGE */}
                      <View style={tw`w-20 items-center`}>
                        <View style={tw`flex-row items-center justify-center gap-1 w-[60px] py-0.5 rounded-md border ${isUpi
                          ? 'bg-blue-50 border-blue-200 dark:bg-blue-950/40 dark:border-blue-900/50'
                          : 'bg-emerald-50 border-emerald-200 dark:bg-emerald-950/40 dark:border-emerald-900/50'
                          }`}>
                          {isUpi ? (
                            <CreditCard color="#2563eb" size={10} />
                          ) : (
                            <Banknote color="#16a34a" size={10} />
                          )}
                          <Text style={tw`text-[10px] font-extrabold ${isUpi ? 'text-blue-600 dark:text-blue-400' : 'text-emerald-600 dark:text-emerald-400'}`}>
                            {mode}
                          </Text>
                        </View>
                      </View>

                      {/* TOTAL COLLECTED */}
                      <Text style={tw`w-24 text-xs font-extrabold ${isDark ? 'text-slate-100' : 'text-slate-900'} text-right`}>
                        {formatCurrency(item.collectedAmount || item.amount)}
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
