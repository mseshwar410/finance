import React, { useState, useEffect, useRef } from 'react';
import { Text, View, Modal, TouchableOpacity, TextInput, ActivityIndicator, Platform, KeyboardAvoidingView, TouchableWithoutFeedback, Keyboard } from 'react-native';
import { Send, Edit, X, XCircle, Banknote, CreditCard, Wallet } from 'lucide-react-native';
import tw from 'twrnc';
import useTranslation from '../../locales';

export default function RecordCollectionModal({ visible, customer, onClose, onSave, loading, theme }) {
  const { t } = useTranslation();
  const isDark = theme === 'dark';
  const isEditing = customer?.status === 'PAID';
  const isClosed = customer?.isClosed || customer?.accountStatus === 'CLOSED';

  const [collectionAmount, setCollectionAmount] = useState('');
  const [paymentMode, setPaymentMode] = useState('CASH');
  const [isFocused, setIsFocused] = useState(false);

  const inputRef = useRef(null);

  const focusInput = () => {
    if (isClosed) return;
    setTimeout(() => { inputRef.current?.focus(); }, 250);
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
  }, [customer, visible, isEditing, isClosed]);

  const handleAmountChange = (text) => {
    // Strictly allow digits only (0-9) - strip any spaces, hyphens, symbols, or decimals
    const digitsOnly = (text || '').replace(/[^0-9]/g, '');
    setCollectionAmount(digitsOnly);
  };

  const handleSubmit = () => {
    if (isClosed) {
      alert(t('lines.closedAccountCannotPay') || 'Account is closed. Collection updates and payments are disabled.');
      return;
    }
    const cleanAmount = (collectionAmount || '').replace(/[^0-9]/g, '');
    const amountNum = parseInt(cleanAmount, 10);
    if (!cleanAmount || isNaN(amountNum) || amountNum <= 0) {
      alert(t('modal.validAmountAlert'));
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
      onShow={focusInput}
    >
      <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={tw`flex-1 justify-center items-center bg-black/60 px-4`}
        >
          <TouchableWithoutFeedback>
            <View style={tw`w-[86%] max-w-xs ${isDark ? 'bg-slate-900 border border-slate-800' : 'bg-white'} rounded-2xl p-4 shadow-2xl overflow-hidden relative`}>

              {/* Centered saving payment overlay when saving */}
              {loading && (
                <View style={tw`absolute inset-0 ${isDark ? 'bg-slate-900/95' : 'bg-white/95'} items-center justify-center z-50 p-4`}>
                  <ActivityIndicator size="large" color="#10b981" />
                  <Text style={tw`mt-3 text-xs font-extrabold ${isDark ? 'text-emerald-400' : 'text-emerald-600'}`}>
                    {t('modal.savePayment')}
                  </Text>
                </View>
              )}

              {/* Header Row */}
              <View style={tw`flex-row justify-between items-start mb-3`}>
                <View style={tw`flex-1 mr-2`}>
                  <Text style={tw`text-[9px] font-extrabold ${isDark ? 'text-indigo-400' : 'text-indigo-600'} uppercase tracking-widest mb-0.5`}>
                    {isEditing ? t('modal.editCollection') : t('modal.recordCollection')}
                  </Text>
                  <Text style={tw`text-sm font-black ${isDark ? 'text-slate-50' : 'text-slate-900'}`} numberOfLines={1}>
                    {customer?.accountNo} — {customer?.name}
                  </Text>
                </View>
                <TouchableOpacity
                  onPress={onClose}
                  disabled={loading}
                  style={tw`w-6 h-6 rounded-full ${isDark ? 'bg-rose-950/80 border border-rose-800/60' : 'bg-rose-100'} justify-center items-center ${loading ? 'opacity-40' : ''}`}
                >
                  <X color={isDark ? '#f87171' : '#e11d48'} size={13} />
                </TouchableOpacity>
              </View>

              {/* Due Target Chip */}
              <TouchableOpacity
                activeOpacity={0.75}
                onPress={() => setCollectionAmount((customer?.dueAmount || 0).toString())}
                style={tw`flex-row justify-between items-center mb-3 px-3 py-2 rounded-lg border ${isDark ? 'bg-indigo-950/50 border-indigo-800/60' : 'bg-indigo-50 border-indigo-200'}`}
              >
                <View style={tw`flex-row items-center gap-1.5`}>
                  <Banknote color={isDark ? '#a5b4fc' : '#4f46e5'} size={13} />
                  <Text style={tw`text-[10px] font-bold ${isDark ? 'text-indigo-300' : 'text-indigo-700'}`}>
                    {t('modal.dueTarget')}
                  </Text>
                </View>
                <View style={tw`flex-row items-center gap-1`}>
                  <Text style={tw`text-xs font-black text-indigo-600`}>
                    ₹{(customer?.dueAmount || 0).toLocaleString('en-IN')}
                  </Text>
                  <Text style={tw`text-[8px] font-bold ${isDark ? 'text-indigo-400' : 'text-indigo-400'} uppercase`}>{t('modal.tapToFill')}</Text>
                </View>
              </TouchableOpacity>

              {/* Amount Input */}
              <View style={tw`mb-3`}>
                <Text style={tw`text-[9px] font-extrabold ${isDark ? 'text-slate-400' : 'text-slate-500'} uppercase tracking-wider mb-1`}>
                  {t('modal.collectedAmount')}
                </Text>
                <View style={tw`flex-row items-center rounded-xl border-2 px-3.5 h-12 ${isFocused
                  ? (isDark ? 'bg-slate-800 border-indigo-500' : 'bg-indigo-50/50 border-indigo-600')
                  : (isDark ? 'bg-slate-800 border-slate-700' : 'bg-slate-50 border-slate-200')
                  }`}>
                  <Text style={tw`text-lg font-black ${isFocused ? (isDark ? 'text-indigo-400' : 'text-indigo-600') : (isDark ? 'text-slate-400' : 'text-indigo-500')} mr-1.5`}>₹</Text>
                  <TextInput
                    key={visible ? `input-${customer?.id || 'active'}` : 'input-off'}
                    ref={inputRef}
                    style={[
                      tw`flex-1 ${isDark ? 'text-slate-100' : 'text-slate-900'} text-lg font-black p-0 m-0`,
                      { textAlignVertical: 'center', includeFontPadding: false }
                    ]}
                    value={collectionAmount}
                    onChangeText={handleAmountChange}
                    keyboardType="number-pad"
                    placeholder="0"
                    placeholderTextColor={isDark ? '#334155' : '#cbd5e1'}
                    autoFocus={!isClosed}
                    editable={!isClosed}
                    showSoftInputOnFocus={!isClosed}
                    returnKeyType="done"
                    onSubmitEditing={handleSubmit}
                    multiline={false}
                    scrollEnabled={false}
                    onFocus={() => setIsFocused(true)}
                    onBlur={() => setIsFocused(false)}
                  />
                  {!!collectionAmount && !isClosed && (
                    <TouchableOpacity onPress={() => setCollectionAmount('')} style={tw`p-1`}>
                      <XCircle color={isDark ? '#64748b' : '#94a3b8'} size={16} />
                    </TouchableOpacity>
                  )}
                </View>
              </View>

              {/* Payment Mode */}
              <View style={tw`mb-4`}>
                <Text style={tw`text-[9px] font-extrabold ${isDark ? 'text-slate-400' : 'text-slate-500'} uppercase tracking-wider mb-1`}>
                  {t('modal.paymentMode')}
                </Text>
                <View style={tw`flex-row gap-2`}>
                  <TouchableOpacity
                    disabled={isClosed}
                    style={tw`flex-1 flex-row items-center justify-center gap-1.5 py-2 rounded-xl border-2 ${paymentMode === 'CASH'
                      ? 'bg-emerald-600 border-emerald-600'
                      : (isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200')
                      } ${isClosed ? 'opacity-60' : ''}`}
                    onPress={() => setPaymentMode('CASH')}
                  >
                    <Wallet color={paymentMode === 'CASH' ? '#fff' : (isDark ? '#64748b' : '#94a3b8')} size={13} />
                    <Text style={tw`text-[11px] font-extrabold ${paymentMode === 'CASH' ? 'text-white' : (isDark ? 'text-slate-400' : 'text-slate-500')}`}>
                      CASH
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    disabled={isClosed}
                    style={tw`flex-1 flex-row items-center justify-center gap-1.5 py-2 rounded-xl border-2 ${paymentMode === 'UPI'
                      ? 'bg-violet-600 border-violet-600'
                      : (isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200')
                      } ${isClosed ? 'opacity-60' : ''}`}
                    onPress={() => setPaymentMode('UPI')}
                  >
                    <CreditCard color={paymentMode === 'UPI' ? '#fff' : (isDark ? '#64748b' : '#94a3b8')} size={13} />
                    <Text style={tw`text-[11px] font-extrabold ${paymentMode === 'UPI' ? 'text-white' : (isDark ? 'text-slate-400' : 'text-slate-500')}`}>
                      UPI
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>

              {/* Action Button */}
              {isClosed ? (
                <View style={tw`w-full py-2.5 rounded-xl bg-slate-500/20 border border-slate-500/30 items-center justify-center`}>
                  <Text style={tw`text-xs font-bold text-slate-400`}>
                    {t('lines.closedAccountCannotPay')}
                  </Text>
                </View>
              ) : loading ? (
                <View style={tw`w-full h-10 rounded-xl justify-center items-center flex-row gap-2 ${isDark ? 'bg-slate-800 border border-slate-700' : 'bg-emerald-50 border border-emerald-200'}`}>
                  <ActivityIndicator size="small" color="#10b981" />
                  <Text style={tw`text-xs font-extrabold ${isDark ? 'text-emerald-400' : 'text-emerald-600'}`}>{t('modal.savePayment')}</Text>
                </View>
              ) : (
                <TouchableOpacity
                  style={tw`w-full h-10 rounded-xl justify-center items-center flex-row gap-1.5 ${isEditing ? 'bg-amber-500' : 'bg-indigo-600'}`}
                  onPress={handleSubmit}
                  activeOpacity={0.85}
                >
                  {isEditing
                    ? <Edit color="#ffffff" size={15} />
                    : <Send color="#ffffff" size={15} />}
                  <Text style={tw`text-white font-black text-xs uppercase tracking-wider`}>
                    {isEditing ? t('modal.update') : t('modal.save')}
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




