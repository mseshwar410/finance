import React, { useState, useEffect } from 'react';
import { Text, View, Modal, TouchableOpacity, TextInput, ActivityIndicator } from 'react-native';
import { DollarSign, Send, Edit, X, XCircle } from 'lucide-react-native';
import tw from 'twrnc';

export default function RecordCollectionModal({ visible, customer, onClose, onSave, loading, theme }) {
  const isDark = theme === 'dark';
  const isEditing = customer?.status === 'PAID';

  const [collectionAmount, setCollectionAmount] = useState('');
  const [paymentMode, setPaymentMode] = useState('CASH');

  useEffect(() => {
    if (customer) {
      const initialAmt = isEditing && customer.collectedAmount > 0
        ? customer.collectedAmount.toString()
        : '';
      setCollectionAmount(initialAmt);
      setPaymentMode(customer.paymentMode || 'CASH');
    }
  }, [customer, visible, isEditing]);

  const handleSubmit = () => {
    const amountNum = parseFloat(collectionAmount);
    if (isNaN(amountNum) || amountNum <= 0) {
      alert('Please enter a valid collection amount.');
      return;
    }
    onSave(amountNum, paymentMode);
  };

  return (
    <Modal
      animationType="fade"
      transparent={true}
      visible={visible}
      onRequestClose={onClose}
    >
      {/* Center Screen Backdrop */}
      <View style={tw`flex-1 justify-center items-center px-4 bg-slate-950/70`}>
        {/* Compact Centered Content Card */}
        <View style={tw`${isDark ? 'bg-slate-800 border border-slate-700' : 'bg-white border border-slate-200'} rounded-2xl p-4 w-full max-w-sm shadow-xl`}>
          {/* Modal Header */}
          <View style={tw`flex-row justify-between items-center pb-2 border-b ${isDark ? 'border-slate-700' : 'border-slate-100'}`}>
            <View style={tw`flex-1 mr-2`}>
              <Text style={tw`text-[10px] font-extrabold ${isDark ? 'text-indigo-400' : 'text-indigo-600'} uppercase tracking-wider`}>
                {isEditing ? 'Edit Collection' : 'Record Collection'}
              </Text>
              <Text style={tw`text-sm font-extrabold ${isDark ? 'text-slate-50' : 'text-slate-900'} mt-0.5`} numberOfLines={1}>
                {customer?.accountNo} — {customer?.name}
              </Text>
            </View>
            <TouchableOpacity onPress={onClose} style={tw`w-6 h-6 rounded-full bg-rose-500 justify-center items-center shadow-sm`}>
              <X color="#ffffff" size={14} />
            </TouchableOpacity>
          </View>

          {/* Form Content */}
          <View style={tw`my-2`}>
            {/* Dues target indicator — clickable to auto-fill input */}
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() => setCollectionAmount((customer?.dueAmount || 0).toString())}
              style={tw`flex-row justify-between items-center mb-2 px-2.5 py-1 rounded-lg border ${isDark ? 'bg-indigo-500/15 border-indigo-500/30' : 'bg-indigo-50 border-indigo-200'}`}
            >
              <Text style={tw`text-[11px] ${isDark ? 'text-indigo-300' : 'text-indigo-700'} font-semibold`}>Due Target (Tap to fill):</Text>
              <Text style={tw`text-xs font-black text-indigo-600`}>₹{(customer?.dueAmount || 0).toLocaleString('en-IN')}</Text>
            </TouchableOpacity>

            <Text style={tw`text-[11px] ${isDark ? 'text-slate-300' : 'text-slate-700'} font-bold mb-1`}>
              Collected Amount (₹)
            </Text>
            <View style={tw`flex-row items-center ${isDark ? 'bg-slate-900 border-slate-700' : 'bg-slate-50 border-indigo-200'} rounded-xl border px-3 h-[38px] mb-2.5`}>
              <Text style={tw`text-xs font-bold ${isDark ? 'text-indigo-400' : 'text-indigo-600'} mr-2`}>₹</Text>
              <TextInput
                style={tw`flex-1 ${isDark ? 'text-slate-100' : 'text-slate-900'} text-xs font-bold h-full`}
                value={collectionAmount}
                onChangeText={setCollectionAmount}
                keyboardType="numeric"
                placeholder="e.g. 500"
                placeholderTextColor={isDark ? "#64748b" : "#94a3b8"}
              />
              {!!collectionAmount && (
                <TouchableOpacity onPress={() => setCollectionAmount('')} style={tw`p-1`}>
                  <XCircle color={isDark ? "#94a3b8" : "#64748b"} size={15} />
                </TouchableOpacity>
              )}
            </View>

            <Text style={tw`text-[11px] ${isDark ? 'text-slate-300' : 'text-slate-700'} font-bold mb-1`}>Payment Protocol</Text>
            <View style={tw`flex-row ${isDark ? 'bg-slate-900 border-slate-700' : 'bg-slate-100 border-slate-200'} rounded-xl p-0.5 border`}>
              <TouchableOpacity
                style={tw`flex-1 items-center py-1.5 rounded-lg ${paymentMode === 'CASH' ? 'bg-emerald-600' : ''}`}
                onPress={() => setPaymentMode('CASH')}
              >
                <Text style={tw`text-xs font-extrabold ${paymentMode === 'CASH' ? 'text-white' : (isDark ? 'text-slate-400' : 'text-slate-600')}`}>
                  CASH
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={tw`flex-1 items-center py-1.5 rounded-lg ${paymentMode === 'UPI' ? 'bg-violet-600' : ''}`}
                onPress={() => setPaymentMode('UPI')}
              >
                <Text style={tw`text-xs font-extrabold ${paymentMode === 'UPI' ? 'text-white' : (isDark ? 'text-slate-400' : 'text-slate-600')}`}>
                  UPI
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Action Button */}
          {loading ? (
            <ActivityIndicator size="small" color="#818cf8" style={tw`my-2`} />
          ) : (
            <View style={tw`mt-1.5`}>
              <TouchableOpacity
                style={tw`w-full h-10 rounded-xl justify-center items-center bg-indigo-600 flex-row shadow-sm`}
                onPress={handleSubmit}
              >
                {isEditing ? <Edit color="#ffffff" size={14} style={tw`mr-1.5`} /> : <Send color="#ffffff" size={14} style={tw`mr-1.5`} />}
                <Text style={tw`text-white font-black text-xs uppercase`}>
                  {isEditing ? 'Update Receipt' : 'Save Receipt'}
                </Text>
              </TouchableOpacity>
            </View>
          )}

        </View>
      </View>
    </Modal>
  );
}
