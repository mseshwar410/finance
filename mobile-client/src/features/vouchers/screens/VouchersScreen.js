import React from 'react';
import { Text, View, ScrollView, TouchableOpacity, TextInput, Alert } from 'react-native';
import { DollarSign, Route, PlusCircle, AlertTriangle } from 'lucide-react-native';
import tw from 'twrnc';
import useAppStore from '../../../store/useAppStore';
import CashCounter from '../../../shared/components/CashCounter';
import { addVoucherRequest } from '../../../services/api/apiClient';
import { getLocalDateString } from '../../../shared/utils/dateUtils';

export default function VouchersScreen() {
  const theme = useAppStore((state) => state.theme);
  const vouchers = useAppStore((state) => state.vouchers);
  const cashCounts = useAppStore((state) => state.cashCounts);
  const setCashCounts = useAppStore((state) => state.setCashCounts);
  const dashboard = useAppStore((state) => state.dashboard);
  const demoMode = useAppStore((state) => state.demoMode);
  const loading = useAppStore((state) => state.loading);
  const setLoading = useAppStore((state) => state.setLoading);
  const addVoucher = useAppStore((state) => state.addVoucher);

  const expenseCategory = useAppStore((state) => state.expenseCategory);
  const expenseAmount = useAppStore((state) => state.expenseAmount);
  const expenseLine = useAppStore((state) => state.expenseLine);
  const expenseDesc = useAppStore((state) => state.expenseDesc);
  const setExpenseCategory = useAppStore((state) => state.setExpenseCategory);
  const setExpenseAmount = useAppStore((state) => state.setExpenseAmount);
  const setExpenseLine = useAppStore((state) => state.setExpenseLine);
  const setExpenseDesc = useAppStore((state) => state.setExpenseDesc);

  const isDark = theme === 'dark';
  const formatCurrency = (val) => '₹' + Number(val || 0).toLocaleString('en-IN');

  const handlePostVoucher = async () => {
    const amountNum = parseFloat(expenseAmount);
    if (isNaN(amountNum) || amountNum <= 0 || !expenseDesc) {
      Alert.alert('Form Error', 'Fill all expense voucher details.');
      return;
    }

    setLoading(true);
    if (demoMode) {
      setTimeout(() => {
        addVoucher({ id: Date.now(), categoryName: expenseCategory, amount: amountNum, description: expenseDesc, date: getLocalDateString() });
        setExpenseAmount('');
        setExpenseDesc('');
        setLoading(false);
        Alert.alert('Success', 'Expense voucher saved locally.');
      }, 500);
      return;
    }

    try {
      const res = await addVoucherRequest({ amount: amountNum, description: expenseDesc, lineNumber: parseInt(expenseLine), categoryId: 1 });
      if (res && res.statusCode === 201) {
        Alert.alert('Success', 'Voucher saved to server database.');
        setExpenseAmount('');
        setExpenseDesc('');
      } else {
        Alert.alert('Failed', res.message || 'Error occurred');
      }
    } catch (err) {
      Alert.alert('Voucher Submission Failed', err.response?.data?.message || err.message || 'API error.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={tw`${isDark ? 'bg-slate-900' : 'bg-slate-50'} p-4 pb-10 flex-grow`}>
      {/* Expense Logger Form */}
      <View style={tw`${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'} rounded-2xl p-5 border mb-4 shadow-sm`}>
        <Text style={tw`text-sm font-bold ${isDark ? 'text-slate-50' : 'text-slate-800'} mb-3`}>Log Route Expense Voucher</Text>

        <Text style={tw`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'} font-semibold mt-3 mb-1.5`}>Expense Category</Text>
        <View style={tw`flex-row items-center ${isDark ? 'bg-slate-900/40 border-slate-700' : 'bg-slate-100 border-slate-200'} rounded-lg border px-3 h-[46px]`}>
          <TextInput
            style={tw`flex-1 ${isDark ? 'text-slate-50' : 'text-slate-800'} text-sm h-full`}
            value={expenseCategory}
            onChangeText={setExpenseCategory}
            placeholder="e.g. Fuel, Stationery, Refreshments"
            placeholderTextColor={isDark ? "#94a3b8" : "#64748b"}
          />
        </View>

        <Text style={tw`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'} font-semibold mt-3 mb-1.5`}>Expense Amount (INR)</Text>
        <View style={tw`flex-row items-center ${isDark ? 'bg-slate-900/40 border-slate-700' : 'bg-slate-100 border-slate-200'} rounded-lg border px-3 h-[46px]`}>
          <DollarSign color={isDark ? "#94a3b8" : "#64748b"} size={18} style={tw`mr-2.5`} />
          <TextInput
            style={tw`flex-1 ${isDark ? 'text-slate-50' : 'text-slate-800'} text-sm h-full`}
            value={expenseAmount}
            onChangeText={setExpenseAmount}
            placeholder="e.g. 250"
            placeholderTextColor={isDark ? "#94a3b8" : "#64748b"}
            keyboardType="numeric"
          />
        </View>

        <Text style={tw`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'} font-semibold mt-3 mb-1.5`}>Expense Line Route Number</Text>
        <View style={tw`flex-row items-center ${isDark ? 'bg-slate-900/40 border-slate-700' : 'bg-slate-100 border-slate-200'} rounded-lg border px-3 h-[46px]`}>
          <Route color={isDark ? "#94a3b8" : "#64748b"} size={18} style={tw`mr-2.5`} />
          <TextInput
            style={tw`flex-1 ${isDark ? 'text-slate-50' : 'text-slate-800'} text-sm h-full`}
            value={expenseLine}
            onChangeText={setExpenseLine}
            placeholder="e.g. 1"
            placeholderTextColor={isDark ? "#94a3b8" : "#64748b"}
            keyboardType="numeric"
          />
        </View>

        <Text style={tw`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'} font-semibold mt-3 mb-1.5`}>Remarks / Description</Text>
        <View style={tw`flex-row items-center ${isDark ? 'bg-slate-900/40 border-slate-700' : 'bg-slate-100 border-slate-200'} rounded-lg border px-3 h-[46px]`}>
          <TextInput
            style={tw`flex-1 ${isDark ? 'text-slate-50' : 'text-slate-800'} text-sm h-full`}
            value={expenseDesc}
            onChangeText={setExpenseDesc}
            placeholder="e.g. Petrol for daily route"
            placeholderTextColor={isDark ? "#94a3b8" : "#64748b"}
          />
        </View>

        <TouchableOpacity
          style={tw`bg-pink-500 rounded-lg h-12 justify-center items-center mt-4 flex-row shadow-sm`}
          onPress={handlePostVoucher}
          disabled={loading}
        >
          <PlusCircle color="#ffffff" size={18} style={tw`mr-1.5`} />
          <Text style={tw`text-white text-[15px] font-bold`}>Submit Voucher</Text>
        </TouchableOpacity>
      </View>

      {/* Cash Counter */}
      <CashCounter
        cashCounts={cashCounts}
        setCashCounts={setCashCounts}
        targetBalance={dashboard.cashBalance}
        theme={theme}
      />

      {/* Recent Vouchers */}
      <View style={tw`${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'} rounded-2xl p-4 border mb-4 shadow-sm`}>
        <Text style={tw`text-sm font-bold ${isDark ? 'text-slate-50' : 'text-slate-800'} mb-3`}>Recent Expense Vouchers</Text>
        {vouchers.length === 0 ? (
          <Text style={tw`${isDark ? 'text-slate-400' : 'text-slate-500'} text-xs text-center py-4`}>No vouchers logged today.</Text>
        ) : (
          vouchers.map(item => (
            <View key={item.id} style={tw`flex-row items-center py-2.5 border-b ${isDark ? 'border-slate-700' : 'border-slate-100'}`}>
              <View style={tw`w-[30px] h-[30px] rounded-full bg-red-500/15 justify-center items-center`}>
                <AlertTriangle color="#dc2626" size={16} />
              </View>
              <View style={tw`flex-1 ml-3`}>
                <Text style={tw`text-[13px] font-bold ${isDark ? 'text-slate-50' : 'text-slate-800'}`}>{item.categoryName}</Text>
                <Text style={tw`text-[10px] ${isDark ? 'text-slate-400' : 'text-slate-500'} mt-0.5`}>{item.description}</Text>
              </View>
              <View style={tw`items-end`}>
                <Text style={tw`text-[13px] font-bold text-red-600`}>-{formatCurrency(item.amount)}</Text>
                <Text style={tw`text-[9px] ${isDark ? 'text-slate-400' : 'text-slate-500'} mt-0.5`}>{item.date}</Text>
              </View>
            </View>
          ))
        )}
      </View>
    </ScrollView>
  );
}
