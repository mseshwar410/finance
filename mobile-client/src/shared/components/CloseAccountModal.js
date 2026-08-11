import React, { useState } from 'react';
import { Text, View, Modal, TouchableOpacity, ActivityIndicator, Platform, KeyboardAvoidingView, TouchableWithoutFeedback, Keyboard } from 'react-native';
import { AlertTriangle, CheckCircle, X, Lock, Calendar } from 'lucide-react-native';
import tw from 'twrnc';
import { formatCurrency, getLocalDateString, formatDateFull } from '../utils/dateUtils';
import { closeLoanAccountRequest } from '../../services/api/apiClient';

export default function CloseAccountModal({ visible, customer, selectedDate, onClose, onSuccess, theme }) {
  const [loading, setLoading] = useState(false);
  const isDark = theme === 'dark';

  if (!customer) return null;

  const totalLoan = Number(customer.loanAmount || 0);
  const totalPaid = Number(customer.paidAmount !== undefined ? customer.paidAmount : (customer.status === 'PAID' ? customer.collectedAmount : 0));
  const balanceVal = Number(customer.balanceAmount !== undefined ? customer.balanceAmount : Math.max(0, totalLoan - totalPaid));

  const activeCloseDate = selectedDate || getLocalDateString();
  const closeDateFormatted = formatDateFull(activeCloseDate);

  const handleConfirmClose = async () => {
    setLoading(true);
    try {
      const payload = { closedDate: activeCloseDate };

      const res = await closeLoanAccountRequest(customer.id, payload);
      if (res && (res.statusCode === 200 || res.success || res.status === 200 || res.id)) {
        onSuccess?.(customer, `Account ${customer.accountNo} (${customer.name}) closed successfully!`);
        onClose();
      } else {
        onSuccess?.(customer, res?.message || 'Failed to close account.', true);
      }
    } catch (err) {
      onSuccess?.(customer, err.response?.data?.message || err.message || 'Failed to close account.', true);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      animationType="fade"
      transparent={true}
      visible={visible}
      onRequestClose={onClose}
    >
      <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={tw`flex-1 justify-center items-center bg-black/60 px-4`}
        >
          <TouchableWithoutFeedback>
            <View style={tw`w-[86%] max-w-xs ${isDark ? 'bg-slate-900 border border-slate-800' : 'bg-white'} rounded-2xl p-4 shadow-2xl`}>

              {/* Header Row */}
              <View style={tw`flex-row justify-between items-start mb-3`}>
                <View style={tw`flex-1 mr-2`}>
                  <Text style={tw`text-[9px] font-extrabold text-rose-500 uppercase tracking-widest mb-0.5`}>
                    Close Account
                  </Text>
                  <Text style={tw`text-sm font-black ${isDark ? 'text-slate-50' : 'text-slate-900'}`} numberOfLines={1}>
                    {customer?.accountNo} — {customer?.name}
                  </Text>
                </View>
                <TouchableOpacity
                  onPress={onClose}
                  disabled={loading}
                  style={tw`w-6 h-6 rounded-full ${isDark ? 'bg-rose-950/80 border border-rose-800/60' : 'bg-rose-100'} justify-center items-center`}
                >
                  <X color={isDark ? '#f87171' : '#e11d48'} size={13} />
                </TouchableOpacity>
              </View>

              {/* Selected Closure Date Chip */}
              <View style={tw`mb-3 flex-row justify-between items-center px-3 py-2 rounded-xl border ${isDark ? 'bg-slate-800/60 border-slate-700/80' : 'bg-slate-50 border-slate-200'}`}>
                <View style={tw`flex-row items-center gap-1.5`}>
                  <Calendar color={isDark ? '#94a3b8' : '#64748b'} size={13} />
                  <Text style={tw`text-[10px] font-bold ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                    Closure Date
                  </Text>
                </View>
                <Text style={tw`text-xs font-black ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>
                  {closeDateFormatted}
                </Text>
              </View>

              {/* Balance Banner Chip */}
              {balanceVal > 0 ? (
                <View style={tw`mb-4 px-3 py-2.5 rounded-xl border flex-row justify-between items-center ${isDark ? 'bg-rose-950/40 border-rose-800/60' : 'bg-rose-50 border-rose-200'}`}>
                  <View style={tw`flex-row items-center gap-1.5 flex-1 mr-2`}>
                    <AlertTriangle color="#f43f5e" size={14} />
                    <Text style={tw`text-[10px] font-extrabold text-rose-500 uppercase tracking-wide`}>
                      Pending Balance
                    </Text>
                  </View>
                  <Text style={tw`text-xs font-black text-rose-600`}>
                    {formatCurrency(balanceVal)}
                  </Text>
                </View>
              ) : (
                <View style={tw`mb-4 px-3 py-2.5 rounded-xl border flex-row justify-between items-center ${isDark ? 'bg-emerald-950/40 border-emerald-800/60' : 'bg-emerald-50 border-emerald-200'}`}>
                  <View style={tw`flex-row items-center gap-1.5 flex-1 mr-2`}>
                    <CheckCircle color="#10b981" size={14} />
                    <Text style={tw`text-[10px] font-extrabold text-emerald-500 uppercase tracking-wide`}>
                      Clear Balance
                    </Text>
                  </View>
                  <Text style={tw`text-xs font-black text-emerald-600`}>
                    {formatCurrency(balanceVal)}
                  </Text>
                </View>
              )}

              {/* Action Button */}
              {loading ? (
                <View style={tw`items-center py-2.5`}>
                  <ActivityIndicator size="small" color="#f43f5e" />
                  <Text style={tw`text-[10px] font-bold ${isDark ? 'text-slate-400' : 'text-slate-500'} mt-1`}>Closing Account...</Text>
                </View>
              ) : (
                <TouchableOpacity
                  style={tw`w-full h-10 rounded-xl justify-center items-center flex-row gap-1.5 bg-rose-600 shadow-md`}
                  onPress={handleConfirmClose}
                  activeOpacity={0.85}
                >
                  <Lock color="#ffffff" size={14} />
                  <Text style={tw`text-white font-black text-xs uppercase tracking-wider`}>
                    Confirm Close
                  </Text>
                </TouchableOpacity>
              )}

            </View>
          </TouchableWithoutFeedback>
        </KeyboardAvoidingView>
      </TouchableWithoutFeedback>
    </Modal>
  );
}
