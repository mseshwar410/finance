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

  const [cashAmount, setCashAmount] = useState('');
  const [upiAmount, setUpiAmount] = useState('');
  const [focusedField, setFocusedField] = useState(null);

  const cashInputRef = useRef(null);
  const upiInputRef = useRef(null);

  const isUpiOnlyEdit = isEditing && Number(customer?.collectedAmount || 0) > 0 && Number(customer?.cashAmount || 0) === 0 && (Number(customer?.upiAmount || 0) > 0 || String(customer?.paymentMode || '').toUpperCase() === 'UPI');

  const focusInput = () => {
    if (isClosed) return;
    const targetRef = isUpiOnlyEdit ? upiInputRef : cashInputRef;
    targetRef.current?.focus();
  };

  useEffect(() => {
    if (customer && visible) {
      let nextCash = '';
      let nextUpi = '';
      const totalCollected = Number(customer.collectedAmount || 0);

      if (isEditing && totalCollected > 0) {
        const storedCash = Number(customer.cashAmount || 0);
        const storedUpi = Number(customer.upiAmount || 0);
        if (storedCash > 0 || storedUpi > 0) {
          nextCash = storedCash > 0 ? String(storedCash) : '';
          nextUpi = storedUpi > 0 ? String(storedUpi) : '';
        } else {
          const modeUpper = (customer.paymentMode || 'CASH').toUpperCase();
          nextCash = modeUpper === 'UPI' ? '' : String(totalCollected);
          nextUpi = modeUpper === 'UPI' ? String(totalCollected) : '';
        }
      }

      setCashAmount(nextCash);
      setUpiAmount(nextUpi);

      const initialField = !nextCash && nextUpi ? 'upi' : 'cash';
      setFocusedField(isClosed ? null : initialField);
      requestAnimationFrame(focusInput);
    } else if (!visible) {
      setFocusedField(null);
    }
  }, [customer, visible, isEditing, isClosed]);

  const sanitizeDigits = (text) => (text || '').replace(/[^0-9]/g, '');

  const handleCashChange = (text) => {
    setCashAmount(sanitizeDigits(text));
  };

  const handleUpiChange = (text) => {
    setUpiAmount(sanitizeDigits(text));
  };

  const cashNum = parseInt(sanitizeDigits(cashAmount), 10) || 0;
  const upiNum = parseInt(sanitizeDigits(upiAmount), 10) || 0;
  const totalAmount = cashNum + upiNum;
  const derivedMode = cashNum > 0 && upiNum > 0 ? 'SPLIT' : (upiNum > 0 ? 'UPI' : 'CASH');

  const handleDueTargetPress = () => {
    if (isClosed) return;
    const dueStr = String(Math.round(Number(customer?.dueAmount || 0)) || '');
    if (focusedField === 'upi') {
      setUpiAmount(dueStr);
      setCashAmount('');
    } else {
      setCashAmount(dueStr);
      setUpiAmount('');
    }
  };

  const handleSubmit = () => {
    if (isClosed) {
      alert(t('lines.closedAccountCannotPay') || 'Account is closed. Collection updates and payments are disabled.');
      return;
    }
    if (totalAmount <= 0) {
      alert(t('modal.validAmountAlert'));
      return;
    }
    onSave({
      cashAmount: cashNum,
      upiAmount: upiNum,
      totalAmount,
      paymentMode: derivedMode,
    });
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
                  hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                  accessibilityRole="button"
                  accessibilityLabel="Close"
                  style={tw`w-12 h-12 min-w-[48px] min-h-[48px] -mr-2 -mt-2 justify-center items-center ${loading ? 'opacity-40' : ''}`}
                >
                  <View style={tw`w-8 h-8 rounded-full ${isDark ? 'bg-rose-950/80 border border-rose-800/60' : 'bg-rose-100'} justify-center items-center`}>
                    <X color={isDark ? '#f87171' : '#e11d48'} size={16} />
                  </View>
                </TouchableOpacity>
              </View>

              {/* Due Target Chip */}
              <TouchableOpacity
                activeOpacity={0.75}
                onPress={handleDueTargetPress}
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

              {/* Dedicated Independent Cash & UPI Inputs */}
              <View style={tw`flex-row gap-2.5 mb-3`}>
                {/* Cash Input */}
                <View style={tw`flex-1`}>
                  <View style={tw`flex-row items-center gap-1 mb-1`}>
                    <Wallet color="#10b981" size={11} />
                    <Text style={tw`text-[9px] font-extrabold ${isDark ? 'text-emerald-400' : 'text-emerald-700'} uppercase tracking-wider`}>
                      {t('modal.cashAmount') || 'Cash'}
                    </Text>
                  </View>
                  <View style={tw`flex-row items-center rounded-xl border-2 px-2.5 h-11 ${focusedField === 'cash'
                    ? (isDark ? 'bg-slate-800 border-emerald-500' : 'bg-emerald-50/40 border-emerald-600')
                    : (isDark ? 'bg-slate-800 border-slate-700' : 'bg-slate-50 border-slate-200')
                    }`}>
                    <Text style={tw`text-base font-black ${focusedField === 'cash' ? 'text-emerald-500' : (isDark ? 'text-slate-400' : 'text-slate-500')} mr-1`}>₹</Text>
                    <TextInput
                      key={visible ? `cash-${customer?.id || 'active'}` : 'cash-off'}
                      ref={cashInputRef}
                      style={[
                        tw`flex-1 ${isDark ? 'text-slate-100' : 'text-slate-900'} text-base font-black p-0 m-0`,
                        { textAlignVertical: 'center', includeFontPadding: false }
                      ]}
                      value={cashAmount}
                      onChangeText={handleCashChange}
                      keyboardType="number-pad"
                      placeholder="0"
                      placeholderTextColor={isDark ? '#334155' : '#cbd5e1'}
                      autoFocus={!isClosed && !isUpiOnlyEdit}
                      editable={!isClosed}
                      showSoftInputOnFocus={!isClosed}
                      returnKeyType="next"
                      onSubmitEditing={() => upiInputRef.current?.focus()}
                      multiline={false}
                      scrollEnabled={false}
                      onFocus={() => setFocusedField('cash')}
                      onBlur={() => setFocusedField((prev) => (prev === 'cash' ? null : prev))}
                    />
                    {!!cashAmount && !isClosed && (
                      <TouchableOpacity onPress={() => setCashAmount('')} style={tw`p-0.5`}>
                        <XCircle color={isDark ? '#64748b' : '#94a3b8'} size={14} />
                      </TouchableOpacity>
                    )}
                  </View>
                </View>

                {/* UPI Input */}
                <View style={tw`flex-1`}>
                  <View style={tw`flex-row items-center gap-1 mb-1`}>
                    <CreditCard color="#8b5cf6" size={11} />
                    <Text style={tw`text-[9px] font-extrabold ${isDark ? 'text-violet-400' : 'text-violet-700'} uppercase tracking-wider`}>
                      {t('modal.upiAmount') || 'UPI'}
                    </Text>
                  </View>
                  <View style={tw`flex-row items-center rounded-xl border-2 px-2.5 h-11 ${focusedField === 'upi'
                    ? (isDark ? 'bg-slate-800 border-violet-500' : 'bg-violet-50/40 border-violet-600')
                    : (isDark ? 'bg-slate-800 border-slate-700' : 'bg-slate-50 border-slate-200')
                    }`}>
                    <Text style={tw`text-base font-black ${focusedField === 'upi' ? 'text-violet-500' : (isDark ? 'text-slate-400' : 'text-slate-500')} mr-1`}>₹</Text>
                    <TextInput
                      key={visible ? `upi-${customer?.id || 'active'}` : 'upi-off'}
                      ref={upiInputRef}
                      style={[
                        tw`flex-1 ${isDark ? 'text-slate-100' : 'text-slate-900'} text-base font-black p-0 m-0`,
                        { textAlignVertical: 'center', includeFontPadding: false }
                      ]}
                      value={upiAmount}
                      onChangeText={handleUpiChange}
                      keyboardType="number-pad"
                      placeholder="0"
                      placeholderTextColor={isDark ? '#334155' : '#cbd5e1'}
                      autoFocus={!isClosed && isUpiOnlyEdit}
                      editable={!isClosed}
                      showSoftInputOnFocus={!isClosed}
                      returnKeyType="done"
                      onSubmitEditing={handleSubmit}
                      multiline={false}
                      scrollEnabled={false}
                      onFocus={() => setFocusedField('upi')}
                      onBlur={() => setFocusedField((prev) => (prev === 'upi' ? null : prev))}
                    />
                    {!!upiAmount && !isClosed && (
                      <TouchableOpacity onPress={() => setUpiAmount('')} style={tw`p-0.5`}>
                        <XCircle color={isDark ? '#64748b' : '#94a3b8'} size={14} />
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
              </View>

              {/* Derived Total & Payment Mode Summary */}
              <View style={tw`mb-4 flex-row items-center justify-between px-3 py-2 rounded-xl border ${isDark ? 'bg-slate-800/80 border-slate-700' : 'bg-slate-50 border-slate-200'}`}>
                <View>
                  <Text style={tw`text-[9px] font-extrabold ${isDark ? 'text-slate-400' : 'text-slate-500'} uppercase tracking-wider`}>
                    {t('modal.totalCollected') || 'Total Collected'}
                  </Text>
                  <Text style={tw`text-base font-black ${totalAmount > 0 ? (isDark ? 'text-emerald-400' : 'text-emerald-600') : (isDark ? 'text-slate-400' : 'text-slate-500')}`}>
                    ₹{totalAmount.toLocaleString('en-IN')}
                  </Text>
                </View>
                <View style={tw`px-2.5 py-1 rounded-lg border ${derivedMode === 'SPLIT'
                  ? (isDark ? 'bg-amber-950/60 border-amber-700/60' : 'bg-amber-50 border-amber-300')
                  : derivedMode === 'UPI'
                    ? (isDark ? 'bg-violet-950/60 border-violet-700/60' : 'bg-violet-50 border-violet-300')
                    : (isDark ? 'bg-emerald-950/60 border-emerald-700/60' : 'bg-emerald-50 border-emerald-300')
                  }`}>
                  <Text style={tw`text-[10px] font-black ${derivedMode === 'SPLIT'
                    ? (isDark ? 'text-amber-300' : 'text-amber-700')
                    : derivedMode === 'UPI'
                      ? (isDark ? 'text-violet-300' : 'text-violet-700')
                      : (isDark ? 'text-emerald-300' : 'text-emerald-700')
                    }`}>
                    {derivedMode === 'SPLIT' ? (t('modal.split') || 'SPLIT') : derivedMode}
                  </Text>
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




