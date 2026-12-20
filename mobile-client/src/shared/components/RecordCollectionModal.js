import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Text, View, Modal, TouchableOpacity, TextInput, ActivityIndicator, Platform, KeyboardAvoidingView, TouchableWithoutFeedback, Keyboard, ScrollView, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { X, Send, Edit, XCircle, Banknote, CreditCard, Wallet } from 'lucide-react-native';
import tw from 'twrnc';
import useTranslation from '../../locales';
import useAppStore from '../../store/useAppStore';

const RecordCollectionModalContent = React.memo(function RecordCollectionModalContent({ visible, customer, onClose, onSave, loading, theme }) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const isDark = theme === 'dark';
  const isEditing = customer?.status === 'PAID';
  const isClosed = customer?.isClosed || customer?.accountStatus === 'CLOSED';

  const [cashAmount, setCashAmount] = useState('');
  const [upiAmount, setUpiAmount] = useState('');
  const [focusedField, setFocusedField] = useState(null);
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const [backdropHeight, setBackdropHeight] = useState(0);
  const [restBackdropHeight, setRestBackdropHeight] = useState(0);

  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const showCustomerBalanceInModal = useAppStore((state) => state.showCustomerBalanceInModal);

  const safeTop = insets?.top || 0;
  const safeBottom = insets?.bottom || 0;
  const safeHorizontal = (insets?.left || 0) + (insets?.right || 0);
  const baseHeight = backdropHeight > 0 ? backdropHeight : windowHeight;
  const referenceRestHeight = restBackdropHeight > 0 ? restBackdropHeight : windowHeight;
  const androidResizedDelta = Platform.OS === 'android' && backdropHeight > 0 ? Math.max(0, referenceRestHeight - backdropHeight) : 0;
  const effectiveAndroidKeyboard = Platform.OS === 'android' ? Math.max(0, keyboardHeight - androidResizedDelta) : 0;
  const activeKeyboardOffset = Platform.OS === 'ios' ? keyboardHeight : effectiveAndroidKeyboard;
  const topInsetPadding = safeTop + 10;
  const bottomInsetPadding = keyboardHeight > 0 ? 8 : safeBottom + 10;
  const availableViewportHeight = Math.max(220, baseHeight - topInsetPadding - bottomInsetPadding - activeKeyboardOffset);
  const popupWidth = Math.min((windowWidth - safeHorizontal) * 0.92, 440);
  const popupMaxHeight = Math.min(windowHeight * 0.86, availableViewportHeight);
  const isCompact = keyboardHeight > 0 && availableViewportHeight < 430;
  const verticalGap = isCompact ? 8 : 10;

  const handleBackdropLayout = useCallback((e) => {
    const nextHeight = e.nativeEvent.layout.height;
    setBackdropHeight(nextHeight);
    setRestBackdropHeight((prev) => (prev > 0 ? Math.max(prev, nextHeight) : nextHeight));
  }, []);

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const showSub = Keyboard.addListener(showEvent, (e) => {
      setKeyboardHeight(e?.endCoordinates?.height || 0);
    });
    const hideSub = Keyboard.addListener(hideEvent, () => {
      setKeyboardHeight(0);
    });
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  useEffect(() => {
    if (!visible) {
      setKeyboardHeight(0);
    }
  }, [visible]);

  const cashInputRef = useRef(null);
  const upiInputRef = useRef(null);

  const customerBalance = Math.max(
    0,
    Math.round(
      Number(
        customer?.balanceAmount !== undefined
          ? customer.balanceAmount
          : Math.max(0, (Number(customer?.loanAmount) || 0) - (Number(customer?.paidAmount) || 0))
      ) || 0
    )
  );

  const isUpiOnlyEdit = isEditing && Number(customer?.collectedAmount || 0) > 0 && Number(customer?.cashAmount || 0) === 0 && (Number(customer?.upiAmount || 0) > 0 || String(customer?.paymentMode || '').toUpperCase() === 'UPI');

  const focusInput = useCallback(() => {
    if (isClosed) return;
    const targetRef = isUpiOnlyEdit ? upiInputRef : cashInputRef;
    targetRef.current?.focus();
  }, [isClosed, isUpiOnlyEdit]);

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

  const fillActiveField = (rawAmount) => {
    if (isClosed) return;
    const amtNum = Math.round(Number(rawAmount) || 0);
    if (amtNum <= 0) return;
    const amtStr = String(amtNum);
    if (focusedField === 'upi') {
      setUpiAmount(amtStr);
      upiInputRef.current?.focus();
    } else {
      setCashAmount(amtStr);
      cashInputRef.current?.focus();
    }
  };

  const handleDueTargetPress = () => {
    if (isClosed) return;
    const dueStr = String(Math.round(Number(customer?.dueAmount || 0)) || '');
    if (focusedField === 'upi') {
      setUpiAmount(dueStr);
      setCashAmount('');
      upiInputRef.current?.focus();
    } else {
      setCashAmount(dueStr);
      setUpiAmount('');
      cashInputRef.current?.focus();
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
      animationType="none"
      transparent={true}
      statusBarTranslucent={true}
      visible={visible}
      onRequestClose={onClose}
      onShow={focusInput}
    >
      <View
        onLayout={handleBackdropLayout}
        style={tw`flex-1 bg-black/60`}
      >
        <KeyboardAvoidingView
          enabled={Platform.OS === 'ios'}
          behavior="padding"
          keyboardVerticalOffset={0}
          style={[
            tw`flex-1 justify-center items-center px-3`,
            {
              paddingTop: topInsetPadding,
              paddingBottom: Platform.OS === 'android'
                ? bottomInsetPadding + effectiveAndroidKeyboard
                : bottomInsetPadding,
            },
          ]}
        >
          <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
            <View style={tw`absolute inset-0`} />
          </TouchableWithoutFeedback>

          <View
            style={[
              tw`rounded-3xl border shadow-2xl overflow-hidden ${isDark ? 'bg-slate-900 border-slate-700' : 'bg-slate-50 border-slate-200'}`,
              {
                display: 'flex',
                flexDirection: 'column',
                width: popupWidth,
                maxHeight: popupMaxHeight,
                paddingHorizontal: 16,
                paddingTop: isCompact ? 12 : 16,
                paddingBottom: isCompact ? 12 : 16,
              },
            ]}
          >
            {/* Saving Overlay */}
            {loading && (
              <View style={tw`absolute inset-0 ${isDark ? 'bg-slate-900/95' : 'bg-white/95'} items-center justify-center z-50 p-4 rounded-3xl`}>
                <ActivityIndicator size="large" color="#10b981" />
                <Text style={tw`mt-2.5 text-sm font-extrabold ${isDark ? 'text-emerald-400' : 'text-emerald-600'}`}>
                  {t('modal.savePayment')}
                </Text>
              </View>
            )}

            {/* Modal Header */}
            <View style={[tw`flex-row items-center justify-between pb-2.5 border-b ${isDark ? 'border-slate-800' : 'border-slate-200'}`, { flexShrink: 0 }]}>
              <View style={tw`flex-1 mr-2 min-w-0`}>
                <Text style={tw`text-[10px] font-extrabold ${isDark ? 'text-indigo-400' : 'text-indigo-600'} uppercase tracking-wider`}>
                  {isEditing ? t('modal.editCollection') : t('modal.recordCollection')}
                </Text>
                <Text style={tw`${isCompact ? 'text-sm' : 'text-base'} font-black ${isDark ? 'text-slate-50' : 'text-slate-900'} mt-0.5`} numberOfLines={1}>
                  {customer?.accountNo} — {customer?.name}
                </Text>
              </View>

              <TouchableOpacity
                onPress={() => {
                  Keyboard.dismiss();
                  if (!loading) onClose?.();
                }}
                disabled={loading}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                accessibilityRole="button"
                accessibilityLabel="Close"
                style={tw`w-8 h-8 rounded-full justify-center items-center shrink-0 ${isDark ? 'bg-slate-800 border border-slate-700' : 'bg-white border border-slate-200'} ${loading ? 'opacity-40' : ''}`}
              >
                <X color={isDark ? '#e2e8f0' : '#475569'} size={17} />
              </TouchableOpacity>
            </View>

            <ScrollView
              style={{ flexGrow: 0, flexShrink: 1, width: '100%' }}
              contentContainerStyle={{ paddingVertical: verticalGap, gap: verticalGap }}
              bounces={false}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
            {/* Target Amount Buttons: Due Target & Total Balance */}
            <View style={[tw`flex-row flex-wrap shrink-0`, { gap: 8 }]}>
              <TouchableOpacity
                activeOpacity={0.75}
                disabled={isClosed}
                onPress={handleDueTargetPress}
                style={[
                  tw`justify-between ${isCompact ? 'px-2.5 py-1.5 rounded-xl' : 'px-3 py-2.5 rounded-2xl'} border ${isDark ? 'bg-indigo-950/50 border-indigo-800/60' : 'bg-indigo-50 border-indigo-200'} ${isClosed ? 'opacity-60' : ''}`,
                  { flexGrow: 1, flexShrink: 1, flexBasis: '46%', minWidth: 125 },
                ]}
              >
                <View style={tw`flex-row items-center gap-1 mb-0.5`}>
                  <Banknote color={isDark ? '#a5b4fc' : '#4f46e5'} size={12} style={tw`shrink-0`} />
                  <Text style={tw`text-[10px] font-bold ${isDark ? 'text-indigo-300' : 'text-indigo-700'} flex-1 min-w-0`} numberOfLines={2}>
                    {t('modal.dueTarget')}
                  </Text>
                </View>
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.7}
                  style={tw`${isCompact ? 'text-sm' : 'text-base'} font-black ${isDark ? 'text-indigo-200' : 'text-indigo-700'}`}
                >
                  ₹{(customer?.dueAmount || 0).toLocaleString('en-IN')}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={showCustomerBalanceInModal && !isClosed && customerBalance > 0 ? 0.75 : 1}
                disabled={!showCustomerBalanceInModal || isClosed || customerBalance <= 0}
                onPress={() => fillActiveField(customerBalance)}
                style={[
                  tw`justify-between ${isCompact ? 'px-2.5 py-1.5 rounded-xl' : 'px-3 py-2.5 rounded-2xl'} border ${isDark ? 'bg-emerald-950/40 border-emerald-800/60' : 'bg-emerald-50 border-emerald-200'} ${isClosed ? 'opacity-50' : ''}`,
                  { flexGrow: 1, flexShrink: 1, flexBasis: '46%', minWidth: 125 },
                ]}
              >
                <View style={tw`flex-row items-center gap-1 mb-0.5`}>
                  <Wallet color={isDark ? '#6ee7b7' : '#059669'} size={12} style={tw`shrink-0`} />
                  <Text style={tw`text-[10px] font-bold ${isDark ? 'text-emerald-300' : 'text-emerald-700'} flex-1 min-w-0`} numberOfLines={2}>
                    {t('modal.customerBalance')}
                  </Text>
                </View>
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.7}
                  style={tw`${isCompact ? 'text-sm' : 'text-base'} font-black ${isDark ? 'text-emerald-200' : 'text-emerald-700'}`}
                >
                  ₹{customerBalance.toLocaleString('en-IN')}
                </Text>
              </TouchableOpacity>
            </View>

            {/* Dedicated Independent Cash & UPI Inputs */}
            <View style={tw`flex-row gap-2.5 shrink-0`}>
              {/* Cash Input */}
              <View style={tw`flex-1 min-w-0`}>
                <View style={tw`flex-row items-center gap-1 mb-1`}>
                  <Wallet color="#10b981" size={12} />
                  <Text style={tw`text-[11px] font-extrabold ${isDark ? 'text-emerald-400' : 'text-emerald-700'} flex-1`} numberOfLines={1}>
                    {t('modal.cashAmount') || 'Cash'}
                  </Text>
                </View>
                <View style={tw`flex-row items-center rounded-xl border-2 px-2.5 ${isCompact ? 'h-10' : 'h-12'} ${focusedField === 'cash'
                  ? (isDark ? 'bg-slate-800 border-emerald-500' : 'bg-white border-emerald-600')
                  : (isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200')
                  }`}>
                  <Text style={tw`${isCompact ? 'text-base' : 'text-lg'} font-black ${focusedField === 'cash' ? 'text-emerald-500' : (isDark ? 'text-slate-400' : 'text-slate-500')} mr-1`}>₹</Text>
                  <TextInput
                    key={visible ? `cash-${customer?.id || 'active'}` : 'cash-off'}
                    ref={cashInputRef}
                    style={[
                      tw`flex-1 ${isDark ? 'text-slate-100' : 'text-slate-900'} ${isCompact ? 'text-base' : 'text-lg'} font-black p-0 m-0`,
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
                    <TouchableOpacity onPress={() => setCashAmount('')} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }} style={tw`p-0.5`}>
                      <XCircle color={isDark ? '#64748b' : '#94a3b8'} size={16} />
                    </TouchableOpacity>
                  )}
                </View>
              </View>

              {/* UPI Input */}
              <View style={tw`flex-1 min-w-0`}>
                <View style={tw`flex-row items-center gap-1 mb-1`}>
                  <CreditCard color="#8b5cf6" size={12} />
                  <Text style={tw`text-[11px] font-extrabold ${isDark ? 'text-violet-400' : 'text-violet-700'} flex-1`} numberOfLines={1}>
                    {t('modal.upiAmount') || 'UPI'}
                  </Text>
                </View>
                <View style={tw`flex-row items-center rounded-xl border-2 px-2.5 ${isCompact ? 'h-10' : 'h-12'} ${focusedField === 'upi'
                  ? (isDark ? 'bg-slate-800 border-violet-500' : 'bg-white border-violet-600')
                  : (isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200')
                  }`}>
                  <Text style={tw`${isCompact ? 'text-base' : 'text-lg'} font-black ${focusedField === 'upi' ? 'text-violet-500' : (isDark ? 'text-slate-400' : 'text-slate-500')} mr-1`}>₹</Text>
                  <TextInput
                    key={visible ? `upi-${customer?.id || 'active'}` : 'upi-off'}
                    ref={upiInputRef}
                    style={[
                      tw`flex-1 ${isDark ? 'text-slate-100' : 'text-slate-900'} ${isCompact ? 'text-base' : 'text-lg'} font-black p-0 m-0`,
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
                    <TouchableOpacity onPress={() => setUpiAmount('')} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }} style={tw`p-0.5`}>
                      <XCircle color={isDark ? '#64748b' : '#94a3b8'} size={16} />
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            </View>

            {/* Derived Total & Payment Mode Summary */}
            <View style={tw`flex-row items-center justify-between ${isCompact ? 'px-3 py-2 rounded-xl' : 'px-3.5 py-2.5 rounded-2xl'} border ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'}`}>
              <View style={tw`flex-row items-baseline gap-2 flex-1 mr-2 min-w-0`}>
                <Text style={tw`text-[11px] font-extrabold ${isDark ? 'text-slate-400' : 'text-slate-500'}`} numberOfLines={1}>
                  {t('modal.totalCollected') || 'Total'}
                </Text>
                <Text style={tw`${isCompact ? 'text-lg' : 'text-xl'} font-black ${totalAmount > 0 ? (isDark ? 'text-emerald-400' : 'text-emerald-600') : (isDark ? 'text-slate-400' : 'text-slate-500')}`}>
                  ₹{totalAmount.toLocaleString('en-IN')}
                </Text>
              </View>
              <View style={tw`shrink-0 px-2.5 py-1 rounded-lg border ${derivedMode === 'SPLIT'
                ? (isDark ? 'bg-purple-950/60 border-purple-700/60' : 'bg-purple-50 border-purple-300')
                : derivedMode === 'UPI'
                  ? (isDark ? 'bg-blue-950/60 border-blue-700/60' : 'bg-blue-50 border-blue-300')
                  : (isDark ? 'bg-emerald-950/60 border-emerald-700/60' : 'bg-emerald-50 border-emerald-300')
                }`}>
                <Text style={tw`text-[10px] font-black ${derivedMode === 'SPLIT'
                  ? (isDark ? 'text-purple-300' : 'text-purple-700')
                  : derivedMode === 'UPI'
                    ? (isDark ? 'text-blue-300' : 'text-blue-700')
                    : (isDark ? 'text-emerald-300' : 'text-emerald-700')
                  }`}>
                  {derivedMode === 'SPLIT' ? (t('modal.split') || 'SPLIT') : derivedMode}
                </Text>
              </View>
            </View>
            </ScrollView>

            {/* Submit / Closed Action */}
            <View style={{ flexShrink: 0, paddingTop: verticalGap }}>
            {isClosed ? (
              <View style={tw`w-full ${isCompact ? 'py-2 rounded-xl' : 'py-2.5 rounded-2xl'} bg-slate-500/20 border border-slate-500/30 items-center justify-center`}>
                <Text style={tw`text-xs font-bold text-slate-400`}>
                  {t('lines.closedAccountCannotPay')}
                </Text>
              </View>
            ) : loading ? (
              <View style={tw`w-full ${isCompact ? 'h-10 rounded-xl' : 'h-12 rounded-2xl'} justify-center items-center flex-row gap-2 ${isDark ? 'bg-slate-800 border border-slate-700' : 'bg-emerald-50 border border-emerald-200'}`}>
                <ActivityIndicator size="small" color="#10b981" />
                <Text style={tw`text-sm font-extrabold ${isDark ? 'text-emerald-400' : 'text-emerald-600'}`}>{t('modal.savePayment')}</Text>
              </View>
            ) : (
              <TouchableOpacity
                style={tw`w-full ${isCompact ? 'h-10 rounded-xl' : 'h-12 rounded-2xl'} justify-center items-center flex-row gap-2 shadow-sm ${isEditing ? 'bg-amber-500' : 'bg-indigo-600'}`}
                onPress={handleSubmit}
                activeOpacity={0.85}
              >
                {isEditing
                  ? <Edit color="#ffffff" size={16} />
                  : <Send color="#ffffff" size={16} />}
                <Text style={tw`text-white font-black text-sm uppercase tracking-wider`}>
                  {isEditing ? t('modal.update') : t('modal.save')}
                </Text>
              </TouchableOpacity>
            )}
            </View>
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
});

function RecordCollectionModal({ visible, customer, onClose, onSave, loading, theme }) {
  if (!visible) return null;
  return (
    <RecordCollectionModalContent
      visible={visible}
      customer={customer}
      onClose={onClose}
      onSave={onSave}
      loading={loading}
      theme={theme}
    />
  );
}

export default React.memo(RecordCollectionModal);




