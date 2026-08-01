import React, { useState, useEffect } from 'react';
import { Text, View, Modal, TouchableOpacity, TextInput, ActivityIndicator } from 'react-native';
import { DollarSign, Send, Edit } from 'lucide-react-native';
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
        : (customer.dueAmount || 0).toString();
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
      animationType="slide"
      transparent={true}
      visible={visible}
      onRequestClose={onClose}
    >
      <View style={tw`flex-1 justify-end bg-slate-950/60`}>
        <View style={tw`${isDark ? 'bg-slate-800 border-t border-slate-700' : 'bg-white border-t border-slate-200'} rounded-t-3xl p-6`}>
          {/* Modal Header */}
          <View style={tw`items-center mb-4`}>
            <Text style={tw`text-sm font-bold ${isDark ? 'text-slate-400' : 'text-slate-500'} uppercase`}>
              {isEditing ? 'Edit Collection Receipt' : 'Record Collection'}
            </Text>
            <Text style={tw`text-lg font-bold ${isDark ? 'text-slate-50' : 'text-slate-800'} mt-1`}>
              {customer?.name}
            </Text>
          </View>

          {/* Form */}
          <View style={tw`my-3`}>
            <Text style={tw`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'} font-semibold mb-1.5`}>
              Dues Target: ₹{(customer?.dueAmount || 0).toLocaleString()}
            </Text>

            <Text style={tw`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'} font-semibold mt-3 mb-1.5`}>
              Collected Amount (INR)
            </Text>
            <View style={tw`flex-row items-center ${isDark ? 'bg-slate-900/40 border-indigo-400' : 'bg-slate-100 border-indigo-500'} rounded-lg border px-3 h-[46px]`}>
              <DollarSign color={isDark ? "#818cf8" : "#4f46e5"} size={18} style={tw`mr-2.5`} />
              <TextInput
                style={tw`flex-1 ${isDark ? 'text-slate-300' : 'text-slate-800'} text-sm h-full`}
                value={collectionAmount}
                onChangeText={setCollectionAmount}
                keyboardType="numeric"
                placeholder="e.g. 500"
                placeholderTextColor={isDark ? "#94a3b8" : "#64748b"}
              />
            </View>

            <Text style={tw`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'} font-semibold mt-3 mb-2`}>Payment Protocol</Text>
            <View style={tw`flex-row ${isDark ? 'bg-slate-900/40 border-slate-700' : 'bg-slate-100 border-slate-200'} rounded-lg p-0.5 border`}>
              {['CASH', 'UPI'].map(mode => (
                <TouchableOpacity
                  key={mode}
                  style={tw`flex-1 items-center py-2 rounded-md ${paymentMode === mode ? 'bg-indigo-500' : ''}`}
                  onPress={() => setPaymentMode(mode)}
                >
                  <Text style={tw`text-xs font-semibold ${paymentMode === mode ? 'text-white' : (isDark ? 'text-slate-400' : 'text-slate-500')}`}>
                    {mode}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Action Buttons */}
          {loading ? (
            <ActivityIndicator size="small" color="#818cf8" style={tw`my-4`} />
          ) : (
            <View style={tw`flex-row justify-between mt-5`}>
              <TouchableOpacity
                style={tw`flex-1 h-11 rounded-lg justify-center items-center border ${isDark ? 'border-slate-700' : 'border-slate-200'} mr-2.5`}
                onPress={onClose}
              >
                <Text style={tw`${isDark ? 'text-slate-400' : 'text-slate-500'} font-bold`}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={tw`flex-1 h-11 rounded-lg justify-center items-center bg-emerald-600 flex-row shadow-sm`}
                onPress={handleSubmit}
              >
                {isEditing ? <Edit color="#ffffff" size={14} style={tw`mr-1.5`} /> : <Send color="#ffffff" size={14} style={tw`mr-1.5`} />}
                <Text style={tw`text-white font-bold`}>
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
