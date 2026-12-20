import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Modal, View, Text, TouchableOpacity, FlatList, ActivityIndicator } from 'react-native';
import { X, ReceiptText, Banknote, CreditCard } from 'lucide-react-native';
import tw from 'twrnc';
import { fetchCollectionsByAccount } from '../../services/api/apiClient';
import { formatDateFull } from '../utils/dateUtils';

const HISTORY_ROW_HEIGHT = 40;

const PaymentHistoryRow = React.memo(function PaymentHistoryRow({ item, sno, isDark, formatCurrency }) {
  const mode = String(item.paymentMode || 'CASH').toUpperCase();
  const isSplit = mode === 'SPLIT';
  const isUpi = mode === 'UPI' || mode === 'ONLINE' || mode === 'BANK';
  const cashPart = Number(item.cashAmount || 0);
  const upiPart = Number(item.upiAmount || 0);

  return (
    <View
      style={[
        tw`flex-row justify-between items-center px-3 py-2 border-b ${isDark ? 'border-slate-700/60' : 'border-slate-100'}`,
        { height: HISTORY_ROW_HEIGHT },
      ]}
    >
      <Text style={tw`w-10 text-xs font-bold ${isDark ? 'text-slate-400' : 'text-slate-400'}`}>
        {sno}
      </Text>
      <Text style={tw`flex-1 text-xs font-bold ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>
        {formatDateFull(item.collectionDate || item.date)}
      </Text>
      <View style={tw`w-20 items-center`}>
        <View style={tw`flex-row items-center justify-center gap-1 w-[60px] py-0.5 rounded-md border ${isSplit
          ? 'bg-amber-50 border-amber-200 dark:bg-amber-950/40 dark:border-amber-900/50'
          : isUpi
            ? 'bg-blue-50 border-blue-200 dark:bg-blue-950/40 dark:border-blue-900/50'
            : 'bg-emerald-50 border-emerald-200 dark:bg-emerald-950/40 dark:border-emerald-900/50'
          }`}>
          {isUpi ? <CreditCard color="#2563eb" size={10} /> : <Banknote color={isSplit ? '#d97706' : '#16a34a'} size={10} />}
          <Text style={tw`text-[10px] font-extrabold ${isSplit
            ? 'text-amber-700 dark:text-amber-400'
            : isUpi
              ? 'text-blue-600 dark:text-blue-400'
              : 'text-emerald-600 dark:text-emerald-400'
            }`}>
            {mode}
          </Text>
        </View>
      </View>
      <View style={tw`w-24 items-end justify-center`}>
        <Text style={tw`text-xs font-extrabold ${isDark ? 'text-slate-100' : 'text-slate-900'} text-right`}>
          {formatCurrency(item.collectedAmount || item.amount)}
        </Text>
        {isSplit && (cashPart > 0 || upiPart > 0) && (
          <Text style={tw`text-[9px] font-bold ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
            C:{cashPart} + U:{upiPart}
          </Text>
        )}
      </View>
    </View>
  );
});

const formatCurrency = (val) => '₹' + Number(val || 0).toLocaleString('en-IN');

const PaymentHistoryModalContent = React.memo(function PaymentHistoryModalContent({ visible, customer, onClose, theme }) {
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

  const keyExtractor = useCallback((item, idx) => String(item.id || idx), []);
  const getItemLayout = useCallback((_, index) => ({
    length: HISTORY_ROW_HEIGHT,
    offset: HISTORY_ROW_HEIGHT * index,
    index,
  }), []);
  const renderHistoryItem = useCallback(({ item, index }) => (
    <PaymentHistoryRow
      item={item}
      sno={history.length - index}
      isDark={isDark}
      formatCurrency={formatCurrency}
    />
  ), [history.length, isDark]);

  const totalPaid = customer.paidAmount ?? customer.collectedAmount ?? 0;

  return (
    <Modal visible={visible} animationType="none" transparent onRequestClose={onClose}>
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
                keyExtractor={keyExtractor}
                getItemLayout={getItemLayout}
                style={tw`max-h-[350px]`}
                showsVerticalScrollIndicator={true}
                initialNumToRender={15}
                maxToRenderPerBatch={15}
                updateCellsBatchingPeriod={16}
                windowSize={11}
                removeClippedSubviews={false}
                renderItem={renderHistoryItem}
              />
            )}
          </View>

        </View>
      </View>
    </Modal>
  );
});

function PaymentHistoryModal({ visible, customer, onClose, theme }) {
  if (!visible || !customer) return null;
  return (
    <PaymentHistoryModalContent
      visible={visible}
      customer={customer}
      onClose={onClose}
      theme={theme}
    />
  );
}

export default React.memo(PaymentHistoryModal);
