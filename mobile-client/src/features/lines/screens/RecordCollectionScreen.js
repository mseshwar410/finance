import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Keyboard, KeyboardAvoidingView, Platform, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Edit, Send } from 'lucide-react-native';
import tw from 'twrnc';
import { useNavigation, useRoute } from '@react-navigation/native';
import { recordCollectionRequest } from '../../../services/api/apiClient';
import { getLocalDateString } from '../../../shared/utils/dateUtils';
import CollectionPaymentSection from '../components/CollectionPaymentSection';
import CollectionTargetCards from '../components/CollectionTargetCards';
import QuickAmountPresets from '../components/QuickAmountPresets';
import useTranslation from '../../../locales';
import useAppStore from '../../../store/useAppStore';

const isResponseSuccess = (res) => {
  if (!res) return false;
  if (res.statusCode === 200 || res.statusCode === 201 || res.status === 200 || res.status === 201) return true;
  if (res.success || res.id || res.collection || res.data) return true;
  return false;
};

export default function RecordCollectionScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();

  const { customer: routeCustomer, customerSnapshot, customerId, lineNumber, selectedDate } = route.params || {};
  const theme = useAppStore((state) => state.theme);
  const quickAmounts = useAppStore((state) => state.quickAmounts);
  const showCustomerBalanceInModal = useAppStore((state) => state.showCustomerBalanceInModal);
  const addCollection = useAppStore((state) => state.addCollection);

  const customer = useMemo(() => {
    if (routeCustomer) return routeCustomer;
    if (customerSnapshot) return customerSnapshot;
    if (!customerId || !lineNumber) return null;
    return (useAppStore.getState().lineCustomers[lineNumber] || []).find((item) => item.id === customerId) || null;
  }, [routeCustomer, customerSnapshot, customerId, lineNumber]);

  const isDark = theme === 'dark';
  const isEditing = customer?.status === 'PAID';
  const isClosed = Boolean(customer?.isClosed || customer?.accountStatus === 'CLOSED');

  const paymentSectionRef = useRef(null);
  const scrollViewRef = useRef(null);
  const inputsRowYRef = useRef(0);
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const [rootHeight, setRootHeight] = useState(0);
  const [restRootHeight, setRestRootHeight] = useState(0);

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

  const handleRootLayout = useCallback((e) => {
    const nextH = e.nativeEvent.layout.height;
    setRootHeight(nextH);
    setRestRootHeight((prev) => (keyboardHeight === 0 ? nextH : Math.max(prev, nextH)));
  }, [keyboardHeight]);

  const androidResizedDelta = Platform.OS === 'android' && rootHeight > 0 && restRootHeight > 0
    ? Math.max(0, restRootHeight - rootHeight)
    : 0;
  const effectiveAndroidKeyboard = Platform.OS === 'android'
    ? Math.max(0, keyboardHeight - androidResizedDelta)
    : 0;

  const customerBalance = useMemo(() => (
    Math.max(
      0,
      Math.round(
        Number(
          customer?.balanceAmount !== undefined && customer?.balanceAmount !== null
            ? customer.balanceAmount
            : Math.max(0, (Number(customer?.loanAmount) || 0) - (Number(customer?.paidAmount) || 0))
        ) || 0
      )
    )
  ), [customer?.balanceAmount, customer?.loanAmount, customer?.paidAmount]);

  const isUpiOnlyEdit = useMemo(() => (
    Boolean(
      isEditing &&
      Number(customer?.collectedAmount || 0) > 0 &&
      Number(customer?.cashAmount || 0) === 0 &&
      (Number(customer?.upiAmount || 0) > 0 || String(customer?.paymentMode || '').toUpperCase() === 'UPI')
    )
  ), [isEditing, customer?.collectedAmount, customer?.cashAmount, customer?.upiAmount, customer?.paymentMode]);

  const { initialCash, initialUpi, initialFocusedField } = useMemo(() => {
    if (!customer) {
      return { initialCash: '', initialUpi: '', initialFocusedField: 'cash' };
    }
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

    return {
      initialCash: nextCash,
      initialUpi: nextUpi,
      initialFocusedField: !nextCash && nextUpi ? 'upi' : 'cash',
    };
  }, [customer, isEditing]);

  const handleInputsLayout = useCallback((e) => {
    inputsRowYRef.current = e.nativeEvent.layout.y;
  }, []);

  const scrollInputsIntoView = useCallback(() => {
    if (!scrollViewRef.current) return;
    const targetY = Math.max(0, inputsRowYRef.current - 12);
    requestAnimationFrame(() => {
      scrollViewRef.current?.scrollTo({ y: targetY, animated: true });
    });
  }, []);

  const handleSelectQuickAmount = useCallback((amt) => {
    paymentSectionRef.current?.fillActiveField(amt);
  }, []);

  const handleDueTargetPress = useCallback(() => {
    paymentSectionRef.current?.fillDueTarget(customer?.dueAmount);
  }, [customer?.dueAmount]);

  const handleBalancePress = useCallback(() => {
    paymentSectionRef.current?.fillActiveField(customerBalance);
  }, [customerBalance]);

  const handleSubmit = useCallback(() => {
    if (!customer) return;
    if (isClosed) {
      Alert.alert(t('common.error') || 'Error', t('lines.closedAccountCannotPay') || 'Account is closed. Collection updates and payments are disabled.');
      return;
    }

    const { cashNum, upiNum, totalAmount, derivedMode } = paymentSectionRef.current?.getValues() || {
      cashNum: 0,
      upiNum: 0,
      totalAmount: 0,
      derivedMode: 'CASH',
    };

    if (totalAmount <= 0) {
      Alert.alert(t('common.error') || 'Error', t('modal.validAmountAlert'));
      return;
    }

    Keyboard.dismiss();
    const splitAmounts = { cashAmount: cashNum, upiAmount: upiNum };
    const targetDate = selectedDate || getLocalDateString();

    addCollection(lineNumber, totalAmount, derivedMode, customer, targetDate, null, splitAmounts);

    const payload = {
      loanAccountId: customer.id,
      collectionDate: targetDate,
      collectionAmount: customer.dueAmount,
      cashAmount: cashNum,
      upiAmount: upiNum,
      collectedAmount: totalAmount,
    };

    recordCollectionRequest(payload)
      .then((res) => {
        if (isResponseSuccess(res)) {
          addCollection(lineNumber, totalAmount, derivedMode, customer, targetDate, res, splitAmounts);
        }
      })
      .catch(() => { });

    navigation.goBack();
  }, [customer, isClosed, lineNumber, selectedDate, addCollection, navigation, t]);

  if (!customer) {
    return (
      <SafeAreaView edges={['bottom', 'left', 'right']} style={tw`flex-1 justify-center items-center ${isDark ? 'bg-slate-900' : 'bg-slate-50'} p-6`}>
        <Text style={tw`text-sm font-bold ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
          Customer details unavailable.
        </Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView
      edges={keyboardHeight > 0 ? ['left', 'right'] : ['bottom', 'left', 'right']}
      onLayout={handleRootLayout}
      style={[
        tw`flex-1 ${isDark ? 'bg-slate-900' : 'bg-slate-50'}`,
        Platform.OS === 'android' && keyboardHeight > 0 && effectiveAndroidKeyboard > 0
          ? { paddingBottom: effectiveAndroidKeyboard }
          : null,
      ]}
    >
      <KeyboardAvoidingView
        style={tw`flex-1`}
        enabled={Platform.OS === 'ios'}
        behavior="padding"
        keyboardVerticalOffset={Platform.OS === 'ios' ? insets.top + 56 : 0}
      >
        {/* Fixed Top Header Container: Customer Name + Due Target & Total Balance */}
        <View style={[tw`px-4 pt-2.5 pb-3 border-b gap-2.5 ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`, { flexShrink: 0 }]}>
          <Text style={tw`text-base font-black ${isDark ? 'text-slate-50' : 'text-slate-900'}`} numberOfLines={1}>
            #{customer.accountNo} — {customer.name}
          </Text>

          <CollectionTargetCards
            dueAmount={customer.dueAmount}
            customerBalance={customerBalance}
            allowBalanceFill={Boolean(showCustomerBalanceInModal)}
            isClosed={isClosed}
            isDark={isDark}
            dueLabel={t('modal.dueTarget')}
            balanceLabel={t('modal.customerBalance')}
            onDuePress={handleDueTargetPress}
            onBalancePress={handleBalancePress}
          />
        </View>

        {/* Separate Scrollable Body Container (Inputs + Save Button) */}
        <View style={tw`flex-1 min-h-0`}>
          <ScrollView
            ref={scrollViewRef}
            style={tw`flex-1`}
            contentContainerStyle={[tw`px-4 pt-3.5 pb-6 gap-3.5`, { flexGrow: 1 }]}
            showsVerticalScrollIndicator={true}
            scrollEventThrottle={16}
            keyboardShouldPersistTaps="handled"
          >
            <QuickAmountPresets
              quickAmounts={quickAmounts}
              isClosed={isClosed}
              isDark={isDark}
              onSelectAmount={handleSelectQuickAmount}
            />

            <CollectionPaymentSection
              ref={paymentSectionRef}
              initialCash={initialCash}
              initialUpi={initialUpi}
              initialFocusedField={initialFocusedField}
              isClosed={isClosed}
              isUpiOnlyEdit={isUpiOnlyEdit}
              isDark={isDark}
              cashLabel={t('modal.cashAmount') || 'Cash'}
              upiLabel={t('modal.upiAmount') || 'UPI'}
              totalLabel={t('modal.totalCollected') || 'Total Collected'}
              splitLabel={t('modal.split') || 'SPLIT'}
              onInputsLayout={handleInputsLayout}
              onFocusScroll={scrollInputsIntoView}
              onSubmitPress={handleSubmit}
            />

            <View style={tw`pt-1`}>
              {isClosed ? (
                <View style={tw`w-full py-3 rounded-2xl bg-slate-500/20 border border-slate-500/30 items-center justify-center`}>
                  <Text style={tw`text-xs font-bold text-slate-400`}>
                    {t('lines.closedAccountCannotPay')}
                  </Text>
                </View>
              ) : (
                <TouchableOpacity
                  style={tw`w-full h-12 rounded-2xl justify-center items-center flex-row gap-2 shadow-sm ${isEditing ? 'bg-amber-500' : 'bg-indigo-600'}`}
                  onPress={handleSubmit}
                  activeOpacity={0.85}
                >
                  {isEditing
                    ? <Edit color="#ffffff" size={17} />
                    : <Send color="#ffffff" size={17} />}
                  <Text style={tw`text-white font-black text-sm uppercase tracking-wider`}>
                    {isEditing ? t('modal.update') : t('modal.save')}
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
