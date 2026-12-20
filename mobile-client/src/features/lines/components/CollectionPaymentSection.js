import React, { forwardRef, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import { Text, TextInput, TouchableOpacity, unstable_batchedUpdates, View } from 'react-native';
import { CreditCard, Wallet, XCircle } from 'lucide-react-native';
import tw from 'twrnc';
import CollectionSummaryCard from './CollectionSummaryCard';

const sanitizeDigits = (text) => (text || '').replace(/[^0-9]/g, '');

const CollectionPaymentSection = forwardRef(function CollectionPaymentSection(
  {
    initialCash = '',
    initialUpi = '',
    initialFocusedField = 'cash',
    isClosed = false,
    isUpiOnlyEdit = false,
    isDark = false,
    cashLabel = 'Cash',
    upiLabel = 'UPI',
    totalLabel = 'Total Collected',
    splitLabel = 'SPLIT',
    onInputsLayout,
    onFocusScroll,
    onSubmitPress,
  },
  ref
) {
  const [cashAmount, setCashAmount] = useState(initialCash);
  const [upiAmount, setUpiAmount] = useState(initialUpi);
  const [focusedField, setFocusedField] = useState(isClosed ? null : initialFocusedField);

  const cashInputRef = useRef(null);
  const upiInputRef = useRef(null);
  const focusedFieldRef = useRef(isClosed ? null : initialFocusedField);

  useEffect(() => {
    const nextFocus = isClosed ? null : initialFocusedField;
    focusedFieldRef.current = nextFocus;
    unstable_batchedUpdates(() => {
      setCashAmount(initialCash);
      setUpiAmount(initialUpi);
      setFocusedField(nextFocus);
    });
  }, [initialCash, initialUpi, initialFocusedField, isClosed]);

  const { cashNum, upiNum, totalAmount, derivedMode } = useMemo(() => {
    const cNum = parseInt(sanitizeDigits(cashAmount), 10) || 0;
    const uNum = parseInt(sanitizeDigits(upiAmount), 10) || 0;
    const total = cNum + uNum;
    const mode = cNum > 0 && uNum > 0 ? 'SPLIT' : (uNum > 0 ? 'UPI' : 'CASH');
    return { cashNum: cNum, upiNum: uNum, totalAmount: total, derivedMode: mode };
  }, [cashAmount, upiAmount]);

  const modeLabel = derivedMode === 'SPLIT' ? splitLabel : derivedMode;

  useImperativeHandle(ref, () => ({
    fillActiveField: (rawAmount) => {
      if (isClosed) return;
      const amtNum = Math.round(Number(rawAmount) || 0);
      if (amtNum <= 0) return;
      const amtStr = String(amtNum);
      if (focusedFieldRef.current === 'upi') {
        setUpiAmount(amtStr);
        upiInputRef.current?.focus();
      } else {
        setCashAmount(amtStr);
        cashInputRef.current?.focus();
      }
    },
    fillDueTarget: (rawDue) => {
      if (isClosed) return;
      const dueStr = String(Math.round(Number(rawDue) || 0) || '');
      unstable_batchedUpdates(() => {
        if (focusedFieldRef.current === 'upi') {
          setUpiAmount(dueStr);
          setCashAmount('');
          upiInputRef.current?.focus();
        } else {
          setCashAmount(dueStr);
          setUpiAmount('');
          cashInputRef.current?.focus();
        }
      });
    },
    getValues: () => ({
      cashNum,
      upiNum,
      totalAmount,
      derivedMode,
    }),
  }), [isClosed, cashNum, upiNum, totalAmount, derivedMode]);

  const handleCashChange = useCallback((text) => {
    setCashAmount(sanitizeDigits(text));
  }, []);

  const handleUpiChange = useCallback((text) => {
    setUpiAmount(sanitizeDigits(text));
  }, []);

  const handleClearCash = useCallback(() => setCashAmount(''), []);
  const handleClearUpi = useCallback(() => setUpiAmount(''), []);

  const handleFocusCash = useCallback(() => {
    focusedFieldRef.current = 'cash';
    setFocusedField('cash');
    onFocusScroll?.();
  }, [onFocusScroll]);

  const handleBlurCash = useCallback(() => {
    setFocusedField((prev) => {
      if (prev === 'cash') {
        focusedFieldRef.current = null;
        return null;
      }
      return prev;
    });
  }, []);

  const handleFocusUpi = useCallback(() => {
    focusedFieldRef.current = 'upi';
    setFocusedField('upi');
    onFocusScroll?.();
  }, [onFocusScroll]);

  const handleBlurUpi = useCallback(() => {
    setFocusedField((prev) => {
      if (prev === 'upi') {
        focusedFieldRef.current = null;
        return null;
      }
      return prev;
    });
  }, []);

  return (
    <View style={tw`gap-4`}>
      {/* Local-State Cash & UPI Inputs */}
      <View onLayout={onInputsLayout} style={tw`flex-row gap-3`}>
        {/* Cash Input */}
        <View style={tw`flex-1 min-w-0`}>
          <View style={tw`flex-row items-center gap-1.5 mb-1.5`}>
            <Wallet color="#10b981" size={13} />
            <Text style={tw`text-xs font-extrabold ${isDark ? 'text-emerald-400' : 'text-emerald-700'} flex-1`} numberOfLines={1}>
              {cashLabel}
            </Text>
          </View>
          <View style={tw`flex-row items-center rounded-2xl border-2 px-3.5 h-14 ${focusedField === 'cash'
            ? (isDark ? 'bg-slate-800 border-emerald-500' : 'bg-white border-emerald-600')
            : (isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200')
            }`}>
            <Text style={tw`text-xl font-black ${focusedField === 'cash' ? 'text-emerald-500' : (isDark ? 'text-slate-400' : 'text-slate-500')} mr-1.5`}>₹</Text>
            <TextInput
              ref={cashInputRef}
              style={[
                tw`flex-1 ${isDark ? 'text-slate-100' : 'text-slate-900'} text-xl font-black p-0 m-0`,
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
              onFocus={handleFocusCash}
              onBlur={handleBlurCash}
            />
            {!!cashAmount && !isClosed && (
              <TouchableOpacity onPress={handleClearCash} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }} style={tw`p-1`}>
                <XCircle color={isDark ? '#64748b' : '#94a3b8'} size={18} />
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* UPI Input */}
        <View style={tw`flex-1 min-w-0`}>
          <View style={tw`flex-row items-center gap-1.5 mb-1.5`}>
            <CreditCard color="#8b5cf6" size={13} />
            <Text style={tw`text-xs font-extrabold ${isDark ? 'text-violet-400' : 'text-violet-700'} flex-1`} numberOfLines={1}>
              {upiLabel}
            </Text>
          </View>
          <View style={tw`flex-row items-center rounded-2xl border-2 px-3.5 h-14 ${focusedField === 'upi'
            ? (isDark ? 'bg-slate-800 border-violet-500' : 'bg-white border-violet-600')
            : (isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200')
            }`}>
            <Text style={tw`text-xl font-black ${focusedField === 'upi' ? 'text-violet-500' : (isDark ? 'text-slate-400' : 'text-slate-500')} mr-1.5`}>₹</Text>
            <TextInput
              ref={upiInputRef}
              style={[
                tw`flex-1 ${isDark ? 'text-slate-100' : 'text-slate-900'} text-xl font-black p-0 m-0`,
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
              onSubmitEditing={onSubmitPress}
              multiline={false}
              scrollEnabled={false}
              onFocus={handleFocusUpi}
              onBlur={handleBlurUpi}
            />
            {!!upiAmount && !isClosed && (
              <TouchableOpacity onPress={handleClearUpi} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }} style={tw`p-1`}>
                <XCircle color={isDark ? '#64748b' : '#94a3b8'} size={18} />
              </TouchableOpacity>
            )}
          </View>
        </View>
      </View>

      {/* Derived Total & Payment Mode Summary */}
      <CollectionSummaryCard
        totalAmount={totalAmount}
        derivedMode={derivedMode}
        totalLabel={totalLabel}
        modeLabel={modeLabel}
        isDark={isDark}
      />
    </View>
  );
});

export default React.memo(CollectionPaymentSection);

