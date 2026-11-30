import React from 'react';
import { Text, View, TextInput } from 'react-native';
import { AlertTriangle } from 'lucide-react-native';
import tw from 'twrnc';

export default function CashCounter({ cashCounts, setCashCounts, targetBalance, theme }) {
  const isDark = theme === 'dark';
  const denominations = [500, 200, 100, 50, 20, 10];

  const totalCounted = denominations.reduce((sum, denom) => {
    const qty = parseInt(cashCounts[denom]) || 0;
    return sum + (qty * denom);
  }, 0);

  const formatCurrency = (val) => '₹' + Number(val || 0).toLocaleString('en-IN');

  return (
    <View style={tw`${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'} rounded-2xl border p-4 mb-4 shadow-sm`}>
      <Text style={tw`text-sm font-bold ${isDark ? 'text-slate-50' : 'text-slate-800'} mb-1`}>Physical Currency Verification</Text>
      <Text style={tw`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'} mb-4`}>Count your physical bills to match digital drawer</Text>

      {denominations.map(denom => (
        <View key={denom} style={tw`flex-row items-center py-2 border-b ${isDark ? 'border-white/[0.04]' : 'border-slate-100'}`}>
          <Text style={tw`text-[13px] ${isDark ? 'text-slate-50' : 'text-slate-700'} w-[80px]`}>₹{denom} bills</Text>
          <Text style={tw`text-[13px] ${isDark ? 'text-slate-400' : 'text-slate-500'} mx-2`}>×</Text>
          <TextInput
            style={tw`${isDark ? 'bg-slate-900/40 border-slate-700 text-slate-50' : 'bg-slate-100 border-slate-200 text-slate-800'} border rounded w-[60px] h-[30px] text-center text-[13px]`}
            keyboardType="number-pad"
            value={cashCounts[denom]?.toString() || '0'}
            onChangeText={(val) => {
              const digits = (val || '').replace(/[^0-9]/g, '');
              setCashCounts(prev => ({ ...prev, [denom]: digits }));
            }}
            placeholder="0"
            placeholderTextColor={isDark ? "#94a3b8" : "#64748b"}
          />
          <Text style={tw`flex-1 text-right ${isDark ? 'text-slate-50' : 'text-slate-800'} font-semibold text-[13px]`}>
            = {formatCurrency((parseInt(cashCounts[denom]) || 0) * denom)}
          </Text>
        </View>
      ))}

      <View style={tw`flex-row justify-between items-center mt-4 border-t ${isDark ? 'border-slate-700' : 'border-slate-200'} pt-3`}>
        <Text style={tw`text-sm font-bold ${isDark ? 'text-slate-50' : 'text-slate-800'}`}>Total Cash Counted:</Text>
        <Text style={tw`text-lg font-bold text-emerald-600`}>{formatCurrency(totalCounted)}</Text>
      </View>

      <View style={tw`flex-row items-center bg-amber-500/15 p-2 rounded-md mt-3 border border-amber-500/20`}>
        <AlertTriangle color="#d97706" size={16} style={tw`mr-1.5`} />
        <Text style={tw`text-[10px] text-amber-700 flex-1 font-semibold`}>
          Ledger suggests: {formatCurrency(targetBalance)}. Variance: {formatCurrency(totalCounted - targetBalance)}
        </Text>
      </View>
    </View>
  );
}
