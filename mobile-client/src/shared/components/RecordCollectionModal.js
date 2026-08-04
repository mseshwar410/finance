import React, { useState, useEffect, useRef } from 'react';
import { Text, View, Modal, TouchableOpacity, TextInput, ActivityIndicator, Platform, KeyboardAvoidingView } from 'react-native';
import { Send, Edit, X, XCircle, Banknote, CreditCard, Wallet } from 'lucide-react-native';
import tw from 'twrnc';

export default function RecordCollectionModal({ visible, customer, onClose, onSave, loading, theme }) {
  const isDark = theme === 'dark';
  const isEditing = customer?.status === 'PAID';

  const [collectionAmount, setCollectionAmount] = useState('');
  const [paymentMode, setPaymentMode] = useState('CASH');

  const inputRef = useRef(null);

  const focusInput = () => {
    setTimeout(() => { inputRef.current?.focus(); }, 600);
  };

  useEffect(() => {
    if (customer && visible) {
      const initialAmt = isEditing && customer.collectedAmount > 0
        ? customer.collectedAmount.toString()
        : '';
      setCollectionAmount(initialAmt);
      setPaymentMode(customer.paymentMode || 'CASH');
      focusInput();
    }
  }, [customer, visible, isEditing]);

  const handleSubmit = () => {
    const amountNum = parseFloat(collectionAmount);
    if (isNaN(amountNum) || amountNum <= 0) {
      alert('Please enter a valid amount.');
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
      onShow={focusInput}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={tw`flex-1 justify-end bg-black/50`}
      >
        <View style={tw`${isDark ? 'bg-slate-900' : 'bg-white'} rounded-t-3xl px-5 pt-4 pb-8`}>

          {/* Drag Handle */}
          <View style={tw`items-center mb-4`}>
            <View style={tw`w-10 h-1 rounded-full ${isDark ? 'bg-slate-700' : 'bg-slate-200'}`} />
          </View>

          {/* Header Row */}
          <View style={tw`flex-row justify-between items-start mb-4`}>
            <View style={tw`flex-1 mr-3`}>
              <Text style={tw`text-[10px] font-extrabold ${isDark ? 'text-indigo-400' : 'text-indigo-600'} uppercase tracking-widest mb-0.5`}>
                {isEditing ? 'Edit Collection' : 'Record Collection'}
              </Text>
              <Text style={tw`text-[15px] font-black ${isDark ? 'text-slate-50' : 'text-slate-900'}`} numberOfLines={1}>
                {customer?.accountNo} — {customer?.name}
              </Text>
            </View>
            <TouchableOpacity
              onPress={onClose}
              style={tw`w-7 h-7 rounded-full ${isDark ? 'bg-slate-800' : 'bg-slate-100'} justify-center items-center`}
            >
              <X color={isDark ? '#94a3b8' : '#475569'} size={15} />
            </TouchableOpacity>
          </View>

          {/* Due Target Chip */}
          <TouchableOpacity
            activeOpacity={0.75}
            onPress={() => setCollectionAmount((customer?.dueAmount || 0).toString())}
            style={tw`flex-row justify-between items-center mb-4 px-3.5 py-2.5 rounded-xl border ${isDark ? 'bg-indigo-950/50 border-indigo-800/60' : 'bg-indigo-50 border-indigo-200'}`}
          >
            <View style={tw`flex-row items-center gap-2`}>
              <Banknote color={isDark ? '#a5b4fc' : '#4f46e5'} size={14} />
              <Text style={tw`text-[11px] font-bold ${isDark ? 'text-indigo-300' : 'text-indigo-700'}`}>
                Due Target
              </Text>
            </View>
            <View style={tw`flex-row items-center gap-1.5`}>
              <Text style={tw`text-sm font-black text-indigo-600`}>
                ₹{(customer?.dueAmount || 0).toLocaleString('en-IN')}
              </Text>
              <Text style={tw`text-[9px] font-bold ${isDark ? 'text-indigo-400' : 'text-indigo-400'} uppercase`}>Tap to fill</Text>
            </View>
          </TouchableOpacity>

          {/* Amount Input */}
          <View style={tw`mb-4`}>
            <Text style={tw`text-[10px] font-extrabold ${isDark ? 'text-slate-400' : 'text-slate-500'} uppercase tracking-wider mb-1.5`}>
              Collected Amount
            </Text>
            <View style={tw`flex-row items-center ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-slate-50 border-slate-200'} rounded-2xl border-2 ${isDark ? '' : 'border-indigo-200'} px-4 h-14`}>
              <Text style={tw`text-xl font-black ${isDark ? 'text-indigo-400' : 'text-indigo-500'} mr-2`}>₹</Text>
              <TextInput
                key={visible ? `input-${customer?.id || 'active'}` : 'input-off'}
                ref={inputRef}
                style={tw`flex-1 ${isDark ? 'text-slate-100' : 'text-slate-900'} text-xl font-black h-full`}
                value={collectionAmount}
                onChangeText={setCollectionAmount}
                keyboardType="number-pad"
                placeholder="0"
                placeholderTextColor={isDark ? '#334155' : '#cbd5e1'}
                autoFocus={true}
                showSoftInputOnFocus={true}
                selectTextOnFocus={true}
                returnKeyType="done"
                onSubmitEditing={handleSubmit}
              />
              {!!collectionAmount && (
                <TouchableOpacity onPress={() => setCollectionAmount('')} style={tw`p-1`}>
                  <XCircle color={isDark ? '#64748b' : '#94a3b8'} size={18} />
                </TouchableOpacity>
              )}
            </View>
          </View>

          {/* Payment Mode */}
          <View style={tw`mb-5`}>
            <Text style={tw`text-[10px] font-extrabold ${isDark ? 'text-slate-400' : 'text-slate-500'} uppercase tracking-wider mb-1.5`}>
              Payment Mode
            </Text>
            <View style={tw`flex-row gap-2`}>
              <TouchableOpacity
                style={tw`flex-1 flex-row items-center justify-center gap-1.5 py-2.5 rounded-xl border-2 ${paymentMode === 'CASH'
                  ? 'bg-emerald-600 border-emerald-600'
                  : (isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200')
                  }`}
                onPress={() => setPaymentMode('CASH')}
              >
                <Wallet color={paymentMode === 'CASH' ? '#fff' : (isDark ? '#64748b' : '#94a3b8')} size={14} />
                <Text style={tw`text-xs font-extrabold ${paymentMode === 'CASH' ? 'text-white' : (isDark ? 'text-slate-400' : 'text-slate-500')}`}>
                  CASH
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={tw`flex-1 flex-row items-center justify-center gap-1.5 py-2.5 rounded-xl border-2 ${paymentMode === 'UPI'
                  ? 'bg-violet-600 border-violet-600'
                  : (isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200')
                  }`}
                onPress={() => setPaymentMode('UPI')}
              >
                <CreditCard color={paymentMode === 'UPI' ? '#fff' : (isDark ? '#64748b' : '#94a3b8')} size={14} />
                <Text style={tw`text-xs font-extrabold ${paymentMode === 'UPI' ? 'text-white' : (isDark ? 'text-slate-400' : 'text-slate-500')}`}>
                  UPI
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Action Button */}
          {loading ? (
            <View style={tw`items-center py-3`}>
              <ActivityIndicator size="small" color="#818cf8" />
              <Text style={tw`text-[11px] font-bold ${isDark ? 'text-slate-400' : 'text-slate-500'} mt-1.5`}>Saving...</Text>
            </View>
          ) : (
            <TouchableOpacity
              style={tw`w-full h-12 rounded-2xl justify-center items-center flex-row gap-2 ${isEditing ? 'bg-amber-500' : 'bg-indigo-600'}`}
              onPress={handleSubmit}
              activeOpacity={0.85}
            >
              {isEditing
                ? <Edit color="#ffffff" size={16} />
                : <Send color="#ffffff" size={16} />}
              <Text style={tw`text-white font-black text-sm uppercase tracking-wider`}>
                {isEditing ? 'Update Receipt' : 'Save Receipt'}
              </Text>
            </TouchableOpacity>
          )}

        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
