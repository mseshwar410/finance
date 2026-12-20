import React, { useState, useEffect, useCallback } from 'react';
import { Text, View, Modal, TouchableOpacity, ActivityIndicator, Platform, KeyboardAvoidingView, TouchableWithoutFeedback, Keyboard, TextInput, ScrollView, Alert, SafeAreaView, StatusBar } from 'react-native';
import { AlertTriangle, CheckCircle, X, Lock, Calendar, PlusCircle, ArrowLeft, CreditCard, Edit, Check } from 'lucide-react-native';
import tw from 'twrnc';
import { formatCurrency, getLocalDateString, formatDateFull } from '../utils/dateUtils';
import { getCleanDate } from '../../features/lines/utils/lineDataUtils';
import { closeLoanAccountRequest, createLoanAccountRequest, fetchLinesRequest, formatApiErrorMessage, fetchCustomerDetailsRequest, invalidateApiCache, updateCustomerCreditLimitRequest } from '../../services/api/apiClient';
import useTranslation from '../../locales';
import useAppStore from '../../store/useAppStore';
import DatePickerModal from './DatePickerModal';

// Convert any date format to DD/MM/YYYY
const formatToDDMMYYYY = (dateVal) => {
  if (!dateVal) return '';
  if (dateVal instanceof Date && !isNaN(dateVal.getTime())) {
    const d = String(dateVal.getDate()).padStart(2, '0');
    const m = String(dateVal.getMonth() + 1).padStart(2, '0');
    const y = dateVal.getFullYear();
    return `${d}/${m}/${y}`;
  }
  const str = String(dateVal).trim();
  if (/^\d{2}\/\d{2}\/\d{4}$/.test(str)) return str;
  if (/^\d{2}-\d{2}-\d{4}$/.test(str)) return str.replace(/-/g, '/');
  const match = str.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
  if (match) {
    const [, y, m, d] = match;
    return `${d.padStart(2, '0')}/${m.padStart(2, '0')}/${y}`;
  }
  const d = new Date(str);
  if (!isNaN(d.getTime())) {
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = d.getFullYear();
    return `${day}/${month}/${year}`;
  }
  return str;
};

// Convert DD/MM/YYYY to DD-MM-YYYY for server API payload
const parseDDMMYYYYtoApiDate = (dateStr) => {
  if (!dateStr) return getLocalDateString();
  const str = String(dateStr).trim();
  const parts = str.split('/');
  if (parts.length === 3) {
    const d = parts[0].padStart(2, '0');
    const m = parts[1].padStart(2, '0');
    const y = parts[2];
    return `${d}-${m}-${y}`;
  }
  return str;
};

// Convert DD/MM/YYYY to YYYY-MM-DD for DatePickerModal
const parseDDMMYYYYtoIso = (dateStr) => {
  if (!dateStr) return getLocalDateString();
  const parts = String(dateStr).trim().split('/');
  if (parts.length === 3) {
    const [d, m, y] = parts;
    return `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
  }
  return dateStr;
};

const CloseAccountModalContent = React.memo(function CloseAccountModalContent({ visible, customer, selectedDate, lineNumber, lineName, onClose, onSuccess, theme, initialStep = 'CONFIRM_CLOSE' }) {
  const { t } = useTranslation();
  const lines = useAppStore((state) => state.lines);
  const setLines = useAppStore((state) => state.setLines);

  const [loading, setLoading] = useState(false);
  const [isCreatingNew, setIsCreatingNew] = useState(false);
  const [step, setStep] = useState('CONFIRM_CLOSE'); // 'CONFIRM_CLOSE' | 'NEW_ACCOUNT_FORM'
  const [showDatePicker, setShowDatePicker] = useState(false);
  const isDark = theme === 'dark';
  const isNewForm = step === 'NEW_ACCOUNT_FORM';

  // Ensure lines list is actively populated from backend when modal is visible
  useEffect(() => {
    if (visible && (!lines || lines.length === 0)) {
      fetchLinesRequest()
        .then((res) => {
          if (Array.isArray(res) && res.length > 0) setLines(res);
        })
        .catch(() => { });
    }
  }, [visible, lines, setLines]);

  // Resolved Line Number and Line Name matching the selected route
  const resolvedLineNumber = lineNumber || customer?.lineNumber || customer?.lineId || 1;
  const matchedLine = lines?.find((l) => String(l.lineNumber) === String(resolvedLineNumber));
  const currentLineName = lineName || matchedLine?.lineName || customer?.lineName || `Line #${resolvedLineNumber}`;

  // Form states matching web version (Open.jsx)
  const [accountDate, setAccountDate] = useState('');
  const [customerId, setCustomerId] = useState('');
  const [prevAccountNo, setPrevAccountNo] = useState('');
  const [newAccountNo, setNewAccountNo] = useState('');
  const [newLoanAmount, setNewLoanAmount] = useState('');
  const [newInterestAmount, setNewInterestAmount] = useState('');
  const [newProcessingAmount, setNewProcessingAmount] = useState('0');
  const [newOverDueDays, setNewOverDueDays] = useState('100');
  const [newNoOfDue, setNewNoOfDue] = useState('10');
  const [newDueAmount, setNewDueAmount] = useState('');
  const [newLoanType, setNewLoanType] = useState('Weekly');

  // Customer Credit Limit & Rule Enforcement states
  const [creditLimit, setCreditLimit] = useState(0);
  const [isFetchingCustomer, setIsFetchingCustomer] = useState(false);
  const [isEditingLimit, setIsEditingLimit] = useState(false);
  const [limitInput, setLimitInput] = useState('');
  const [isSavingLimit, setIsSavingLimit] = useState(false);

  useEffect(() => {
    if (visible && customer) {
      setStep(initialStep || 'CONFIRM_CLOSE');
      setLoading(false);
      setIsCreatingNew(false);

      // Pre-fill historical customer and loan values matching web version
      const code = String(customer.customerCode || customer.customerId || customer.customer?.customerCode || '');
      setCustomerId(code);
      setPrevAccountNo(String(customer.accountNo || ''));
      setNewAccountNo(String(customer.accountNo || ''));

      // Format date input strictly as DD/MM/YYYY clamped between closure date and today
      const rawClose = customer.cleanClosedDate || customer.closedDate || customer.closed_date || selectedDate || getLocalDateString();
      const closeIso = getCleanDate(rawClose) || getLocalDateString();
      const todayIsoNow = getLocalDateString();
      const minD = closeIso > todayIsoNow ? todayIsoNow : closeIso;
      const initialDate = selectedDate || todayIsoNow;
      const clampedInitial = initialDate < minD ? minD : (initialDate > todayIsoNow ? todayIsoNow : initialDate);
      setAccountDate(formatToDDMMYYYY(clampedInitial));

      // Use rawLoanAmount (pure principal) if present; fall back to loanAmount for display compatibility.
      // rawLoanAmount is set by LineDetailsScreen/LinesScreen to acc.loanAmount (the backend principal-only field),
      // while loanAmount there is computed as loanAmount+interestAmount for display purposes.
      const rawPrincipal = Number(customer.rawLoanAmount !== undefined ? customer.rawLoanAmount : customer.loanAmount) || 0;
      const rawInterest = Number(customer.interestAmount !== undefined ? customer.interestAmount : Math.round(rawPrincipal * 0.2)) || 0;

      const loan = String(rawPrincipal || '');
      setNewLoanAmount(loan);
      const interest = String(rawInterest);
      setNewInterestAmount(interest);
      setNewProcessingAmount(String(customer.processingAmount || '0'));
      setNewOverDueDays(String(customer.overDueDays || '100'));
      const dues = String(customer.noOfDue || '10');
      setNewNoOfDue(dues);
      setNewLoanType(customer.loanType || 'Daily');

      // Use backend dueAmount directly when available; only calculate as fallback.
      const backendDueAmount = Number(customer.dueAmount || 0);
      const d = parseInt(dues, 10) || 10;
      const calculatedDue = backendDueAmount > 0 ? String(backendDueAmount) : (d > 0 ? String(Math.round((rawPrincipal + rawInterest) / d)) : '');
      setNewDueAmount(calculatedDue);

      // Initialize credit limit from passed customer object
      const initialLimit = Number(customer.creditLimit ?? customer.customer?.creditLimit ?? 0);
      setCreditLimit(initialLimit);
      setLimitInput(String(initialLimit || ''));
      setIsEditingLimit(false);

      // Fetch fresh customer details and credit limit from backend
      if (code) {
        setIsFetchingCustomer(true);
        fetchCustomerDetailsRequest(code)
          .then((res) => {
            const data = res?.data || res;
            const lim = Number(data?.creditLimit !== undefined ? data.creditLimit : data?.customer?.creditLimit);
            if (!isNaN(lim)) {
              setCreditLimit(lim);
              setLimitInput(String(lim));
              if (customer) {
                customer.creditLimit = lim;
                if (customer.customer) customer.customer.creditLimit = lim;
              }
            }
          })
          .catch(() => { })
          .finally(() => setIsFetchingCustomer(false));
      }
    }
  }, [visible, customer?.id, selectedDate, initialStep]);

  if (!customer) return null;

  const totalLoan = Number(customer.loanAmount || 0);
  const totalPaid = Number(customer.paidAmount !== undefined ? customer.paidAmount : (customer.status === 'PAID' ? customer.collectedAmount : 0));
  const balanceVal = Number(customer.balanceAmount !== undefined ? customer.balanceAmount : Math.max(0, totalLoan - totalPaid));

  const activeCloseDate = selectedDate || getLocalDateString();
  const closeDateFormatted = formatToDDMMYYYY(activeCloseDate);

  // Strictly enforce renewal date range between the account's closure date and the current date (today)
  const rawClosureDate = customer?.cleanClosedDate || customer?.closedDate || customer?.closed_date || activeCloseDate;
  const closureDateIso = getCleanDate(rawClosureDate) || activeCloseDate;
  const todayIso = getLocalDateString();
  const renewalMinDate = closureDateIso > todayIso ? todayIso : closureDateIso;
  const renewalMaxDate = todayIso;

  // Auto-calculation of Due Amount matching web version with strict digit validation
  const handleLoanAmountChange = (val) => {
    const digits = (val || '').replace(/[^0-9]/g, '');
    setNewLoanAmount(digits);
    const l = parseInt(digits, 10) || 0;
    const i = parseInt(newInterestAmount, 10) || 0;
    const d = parseInt(newNoOfDue, 10) || 0;
    if (d > 0) setNewDueAmount(String(Math.round((l + i) / d)));
  };

  const handleInterestAmountChange = (val) => {
    const digits = (val || '').replace(/[^0-9]/g, '');
    setNewInterestAmount(digits);
    const l = parseInt(newLoanAmount, 10) || 0;
    const i = parseInt(digits, 10) || 0;
    const d = parseInt(newNoOfDue, 10) || 0;
    if (d > 0) setNewDueAmount(String(Math.round((l + i) / d)));
  };

  const handleNoOfDueChange = (val) => {
    const digits = (val || '').replace(/[^0-9]/g, '');
    setNewNoOfDue(digits);
    const l = parseInt(newLoanAmount, 10) || 0;
    const i = parseInt(newInterestAmount, 10) || 0;
    const d = parseInt(digits, 10) || 0;
    if (d > 0) setNewDueAmount(String(Math.round((l + i) / d)));
  };

  const handleLimitInputChange = (val) => {
    const digits = (val || '').replace(/[^0-9]/g, '');
    setLimitInput(digits);
  };

  // Date input handler enforcing DD/MM/YYYY formatting smoothly
  const handleDateChange = (val) => {
    if (!val) {
      setAccountDate('');
      return;
    }
    if (val.length < accountDate.length) {
      setAccountDate(val);
      return;
    }
    const digits = val.replace(/\D/g, '').slice(0, 8);
    if (digits.length <= 2) {
      setAccountDate(digits);
    } else if (digits.length <= 4) {
      setAccountDate(`${digits.slice(0, 2)}/${digits.slice(2)}`);
    } else {
      setAccountDate(`${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4, 8)}`);
    }
  };

  // Credit limit calculations and rules enforcement
  const loanVal = parseFloat(newLoanAmount) || 0;
  const interestVal = parseFloat(newInterestAmount) || 0;
  const totalAmount = loanVal + interestVal;
  const isLimitExceeded = totalAmount > creditLimit;
  const limitDifference = Math.max(0, totalAmount - creditLimit);

  // Save inline edited credit limit to backend
  const handleSaveCreditLimit = async () => {
    const parsed = parseFloat(limitInput);
    if (isNaN(parsed) || parsed < 0) {
      Alert.alert(t('common.error'), t('lines.invalidLimit'));
      return;
    }
    setIsSavingLimit(true);
    try {
      await updateCustomerCreditLimitRequest(customerId, parsed);
      setCreditLimit(parsed);
      setIsEditingLimit(false);
      if (customer) {
        customer.creditLimit = parsed;
        if (customer.customer) customer.customer.creditLimit = parsed;
      }
    } catch (err) {
      Alert.alert(t('common.error'), formatApiErrorMessage(err));
    } finally {
      setIsSavingLimit(false);
    }
  };

  // 1. Confirm Close - Closes account and transitions directly to New Account form
  const handleConfirmClose = async () => {
    setLoading(true);
    try {
      const payload = { closedDate: activeCloseDate };
      const res = await closeLoanAccountRequest(customer.id, payload);
      if (res && (res.statusCode === 200 || res.success || res.status === 200 || res.id)) {
        onSuccess?.(customer, t('lines.accountClosedSuccess'), false, false);
        onClose?.();
      } else {
        onSuccess?.(customer, res?.message || 'Failed to close account.', true, false);
      }
    } catch (err) {
      onSuccess?.(customer, formatApiErrorMessage(err), true, false);
    } finally {
      setLoading(false);
    }
  };

  // 2. Submit New Account form matching web version DTO
  const handleCreateNewAccount = async () => {
    if (!customerId || !customerId.trim()) {
      Alert.alert('Validation Error', 'Customer ID is required.');
      return;
    }
    const cleanAccountNo = String(newAccountNo || '').replace(/[^0-9]/g, '');
    if (!cleanAccountNo) {
      Alert.alert('Validation Error', 'Account Number must contain digits only.');
      return;
    }
    if (!accountDate || !accountDate.trim() || accountDate.length < 8) {
      Alert.alert('Validation Error', 'Valid Date (DD/MM/YYYY) is required.');
      return;
    }
    const renewalIso = parseDDMMYYYYtoIso(accountDate);
    if (renewalIso < renewalMinDate || renewalIso > renewalMaxDate) {
      Alert.alert(
        'Validation Error',
        `Renewal date must be between closure date (${formatToDDMMYYYY(renewalMinDate)}) and today (${formatToDDMMYYYY(renewalMaxDate)}).`
      );
      return;
    }
    const cleanLoan = String(newLoanAmount || '').replace(/[^0-9]/g, '');
    const loanNum = parseInt(cleanLoan, 10);
    if (!cleanLoan || isNaN(loanNum) || loanNum <= 0) {
      Alert.alert('Validation Error', 'Valid Loan Amount (digits only) is required.');
      return;
    }
    const cleanDue = String(newDueAmount || '').replace(/[^0-9]/g, '');
    const dueNum = parseInt(cleanDue, 10);
    if (!cleanDue || isNaN(dueNum) || dueNum <= 0) {
      Alert.alert('Validation Error', 'Valid Due Amount (digits only) is required.');
      return;
    }

    // Enforce Client Credit Limit rule: totalAmount (loan + interest) cannot exceed creditLimit
    if (totalAmount > creditLimit) {
      Alert.alert(
        t('common.error'),
        t('lines.limitExceededAlert')
          .replace('{total}', formatCurrency(totalAmount))
          .replace('{limit}', formatCurrency(creditLimit))
      );
      return;
    }

    setIsCreatingNew(true);
    try {
      const payload = {
        accountType: 'RENEWAL',
        customerCode: String(customerId).trim(),
        lineNumber: Number(resolvedLineNumber),
        openDate: parseDDMMYYYYtoApiDate(accountDate),
        enteredAccountNo: cleanAccountNo,
        loanAmount: loanNum,
        interestAmount: parseInt(String(newInterestAmount || '0').replace(/[^0-9]/g, ''), 10) || 0,
        processingAmount: parseInt(String(newProcessingAmount || '0').replace(/[^0-9]/g, ''), 10) || 0,
        overDueDays: parseInt(String(newOverDueDays || '100').replace(/[^0-9]/g, ''), 10) || 100,
        noOfDue: parseInt(String(newNoOfDue || '10').replace(/[^0-9]/g, ''), 10) || 10,
        dueAmount: dueNum,
        previousCustomerAcNo: prevAccountNo ? String(prevAccountNo).replace(/[^0-9]/g, '').trim() : String(customer.accountNo || '').replace(/[^0-9]/g, ''),
        loanType: newLoanType,
      };

      const res = await createLoanAccountRequest(payload);
      if (res && (res.statusCode === 201 || res.statusCode === 200 || res.success || res.id || res.data?.id)) {
        invalidateApiCache();
        onSuccess?.(customer, t('lines.newAccountCreatedSuccess'), false, false);
        onClose();
      } else {
        Alert.alert('Creation Failed', res?.message || 'Unable to create new account.');
      }
    } catch (err) {
      Alert.alert('Creation Error', formatApiErrorMessage(err));
    } finally {
      setIsCreatingNew(false);
    }
  };

  const handleSelectAccountDate = useCallback((isoDate) => {
    setAccountDate(formatToDDMMYYYY(isoDate));
  }, []);
  const handleCloseDatePicker = useCallback(() => setShowDatePicker(false), []);

  return (
    <Modal
      animationType="none"
      transparent={true}
      visible={visible}
      onRequestClose={onClose}
    >
      <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
        <View style={tw`flex-1 ${isNewForm ? (isDark ? 'bg-slate-900' : 'bg-slate-50') : 'justify-center items-center bg-black/60 px-4'}`}>
          <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />

          {/* ─── STEP 1: Confirmation Modal (Centered Card Dialog) ─── */}
          {step === 'CONFIRM_CLOSE' && (
            <View style={tw`w-[94%] max-w-sm ${isDark ? 'bg-slate-900 border border-slate-800' : 'bg-white'} rounded-2xl p-4 shadow-2xl`}>
              {/* Header Row */}
              <View style={tw`flex-row justify-between items-start mb-2.5`}>
                <View style={tw`flex-1 mr-2`}>
                  <Text style={tw`text-[10px] font-extrabold text-rose-500 uppercase tracking-widest mb-0.5`}>
                    {t('lines.closeAccountTitle')}
                  </Text>
                  <Text style={tw`text-xs font-black ${isDark ? 'text-slate-50' : 'text-slate-900'}`} numberOfLines={1}>
                    #{customer?.accountNo} — {customer?.name}
                  </Text>
                </View>
                <TouchableOpacity
                  onPress={onClose}
                  disabled={loading}
                  style={tw`w-6 h-6 rounded-full ${isDark ? 'bg-slate-800 border border-slate-700' : 'bg-slate-100'} justify-center items-center`}
                >
                  <X color={isDark ? '#94a3b8' : '#64748b'} size={13} />
                </TouchableOpacity>
              </View>

              {/* Closure Date Row */}
              <View style={tw`mb-2.5 flex-row justify-between items-center px-3 py-2 rounded-xl border ${isDark ? 'bg-slate-800/60 border-slate-700/80' : 'bg-slate-50 border-slate-200'}`}>
                <View style={tw`flex-row items-center gap-1.5`}>
                  <Calendar color={isDark ? '#94a3b8' : '#64748b'} size={13} />
                  <Text style={tw`text-[10px] font-bold ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                    {t('lines.closureDate')}
                  </Text>
                </View>
                <Text style={tw`text-xs font-black ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>
                  {closeDateFormatted}
                </Text>
              </View>

              {/* Balance Badge */}
              {balanceVal > 0 ? (
                <View style={tw`mb-3 px-3 py-2 rounded-xl border flex-row justify-between items-center ${isDark ? 'bg-rose-950/40 border-rose-800/60' : 'bg-rose-50 border-rose-200'}`}>
                  <View style={tw`flex-row items-center gap-1.5 flex-1 mr-2`}>
                    <AlertTriangle color="#f43f5e" size={13} />
                    <Text style={tw`text-[10px] font-extrabold text-rose-500 uppercase tracking-wide`}>
                      {t('lines.pendingBalance')}
                    </Text>
                  </View>
                  <Text style={tw`text-xs font-black text-rose-600`}>
                    {formatCurrency(balanceVal)}
                  </Text>
                </View>
              ) : (
                <View style={tw`mb-3 px-3 py-2 rounded-xl border flex-row justify-between items-center ${isDark ? 'bg-emerald-950/40 border-emerald-800/60' : 'bg-emerald-50 border-emerald-200'}`}>
                  <View style={tw`flex-row items-center gap-1.5 flex-1 mr-2`}>
                    <CheckCircle color="#10b981" size={13} />
                    <Text style={tw`text-[10px] font-extrabold text-emerald-500 uppercase tracking-wide`}>
                      {t('lines.clearBalance')}
                    </Text>
                  </View>
                  <Text style={tw`text-xs font-black text-emerald-600`}>
                    {formatCurrency(balanceVal)}
                  </Text>
                </View>
              )}

              {/* Close Button */}
              {loading ? (
                <View style={tw`items-center py-2.5`}>
                  <ActivityIndicator size="small" color="#f43f5e" />
                  <Text style={tw`text-[10px] font-bold ${isDark ? 'text-slate-400' : 'text-slate-500'} mt-1`}>
                    {t('lines.closingAccount')}
                  </Text>
                </View>
              ) : (
                <TouchableOpacity
                  style={tw`w-full h-9 rounded-xl justify-center items-center flex-row gap-1.5 bg-rose-600 shadow-md`}
                  onPress={handleConfirmClose}
                  activeOpacity={0.85}
                >
                  <Lock color="#ffffff" size={13} />
                  <Text style={tw`text-white font-black text-xs uppercase tracking-wider`}>
                    {t('lines.confirmClose')}
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          )}

          {/* ─── STEP 2: Pre-filled New Account Form (FULL SCREEN, NO SCROLLING, NO CLIPPING) ─── */}
          {step === 'NEW_ACCOUNT_FORM' && (
            <SafeAreaView style={tw`flex-1 w-full flex-col justify-between ${isDark ? 'bg-slate-900' : 'bg-slate-50'}`}>
              {/* Full-Screen Top Header Bar */}
              <View style={tw`flex-row justify-between items-center px-4 py-3 border-b ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'} shrink-0`}>
                <View style={tw`flex-row items-center gap-2.5 flex-1 mr-2`}>
                  <TouchableOpacity
                    onPress={onClose}
                    disabled={isCreatingNew}
                    style={tw`p-1.5 rounded-full ${isDark ? 'bg-slate-800' : 'bg-slate-100'}`}
                  >
                    <ArrowLeft color={isDark ? '#cbd5e1' : '#334155'} size={18} />
                  </TouchableOpacity>
                  <View style={tw`flex-1`}>
                    <Text style={tw`text-sm font-black ${isDark ? 'text-slate-50' : 'text-slate-900'}`} numberOfLines={1}>
                      {t('lines.prefillNewFormTitle')}
                    </Text>
                    <Text style={tw`text-[11px] font-bold ${isDark ? 'text-slate-400' : 'text-slate-500'}`} numberOfLines={1}>
                      #{customer?.accountNo} — {customer?.name}
                    </Text>
                  </View>
                </View>
                <TouchableOpacity
                  onPress={onClose}
                  disabled={isCreatingNew}
                  style={tw`w-7 h-7 rounded-full ${isDark ? 'bg-slate-800' : 'bg-slate-100'} justify-center items-center`}
                >
                  <X color={isDark ? '#94a3b8' : '#64748b'} size={15} />
                </TouchableOpacity>
              </View>

              {/* Notice Banner with matched Route Line Name */}
              <View style={tw`mx-4 mt-3 mb-2 px-3.5 py-2 rounded-xl border flex-row items-center justify-between ${isDark ? 'bg-emerald-950/30 border-emerald-800/50' : 'bg-emerald-50 border-emerald-200'} shrink-0`}>
                <View style={tw`flex-row items-center gap-2 flex-1 mr-2`}>
                  <CheckCircle color="#10b981" size={15} />
                  <View>
                    <Text style={tw`text-xs font-black ${isDark ? 'text-emerald-300' : 'text-emerald-800'}`}>
                      {t('lines.accountClosedSuccess')}
                    </Text>
                    <Text style={tw`text-[10px] font-semibold ${isDark ? 'text-emerald-400/80' : 'text-emerald-700/80'}`}>
                      Closed A/C: #{customer?.accountNo}
                    </Text>
                  </View>
                </View>
                <View style={tw`px-2.5 py-1 rounded-lg ${isDark ? 'bg-slate-800/90' : 'bg-white'} border ${isDark ? 'border-slate-700' : 'border-slate-200'}`}>
                  <Text style={tw`text-xs font-black ${isDark ? 'text-emerald-400' : 'text-emerald-700'}`} numberOfLines={1}>
                    {currentLineName.toLowerCase().includes('line') ? currentLineName : `Line #${resolvedLineNumber} • ${currentLineName}`}
                  </Text>
                </View>
              </View>

              {/* Credit Limit Banner & Rule Enforcer with Inline Editing */}
              <View style={tw`mx-4 mb-2.5 px-3 py-2 rounded-xl border ${isLimitExceeded ? (isDark ? 'bg-rose-950/40 border-rose-800/70' : 'bg-rose-50 border-rose-300') : (isDark ? 'bg-slate-800/50 border-slate-700/70' : 'bg-slate-100/80 border-slate-200')} shrink-0`}>
                {!isEditingLimit ? (
                  <View style={tw`flex-row items-center justify-between`}>
                    <View style={tw`flex-row items-center gap-2 flex-1 mr-2`}>
                      <View style={tw`w-7 h-7 rounded-lg ${isLimitExceeded ? 'bg-rose-500/15' : 'bg-indigo-500/15'} justify-center items-center`}>
                        <CreditCard color={isLimitExceeded ? '#f43f5e' : '#6366f1'} size={14} />
                      </View>
                      <View style={tw`flex-1`}>
                        <View style={tw`flex-row items-center gap-1.5`}>
                          <Text style={tw`text-[11px] font-bold ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                            {t('lines.creditLimitLabel')}:
                          </Text>
                          <Text style={tw`text-xs font-black ${isLimitExceeded ? 'text-rose-600' : (isDark ? 'text-slate-100' : 'text-slate-900')}`}>
                            {formatCurrency(creditLimit)}
                          </Text>
                          {isFetchingCustomer && <ActivityIndicator size="small" color="#6366f1" style={tw`scale-75`} />}
                        </View>
                        <Text style={tw`text-[10px] font-semibold ${isLimitExceeded ? 'text-rose-500 font-bold' : (isDark ? 'text-emerald-400' : 'text-emerald-700')}`}>
                          {isLimitExceeded
                            ? t('lines.creditLimitExceeded').replace('{amount}', formatCurrency(limitDifference))
                            : `${t('lines.withinCreditLimit')} (Total: ${formatCurrency(totalAmount)})`}
                        </Text>
                      </View>
                    </View>

                    <TouchableOpacity
                      onPress={() => {
                        setLimitInput(String(creditLimit || ''));
                        setIsEditingLimit(true);
                      }}
                      style={tw`flex-row items-center gap-1 px-2.5 py-1.5 rounded-lg ${isDark ? 'bg-slate-700/80 border border-slate-600' : 'bg-white border border-slate-200'} shadow-sm`}
                      activeOpacity={0.7}
                    >
                      <Edit color={isDark ? '#cbd5e1' : '#475569'} size={11} />
                      <Text style={tw`text-[11px] font-bold ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>
                        {t('lines.editLimit')}
                      </Text>
                    </TouchableOpacity>
                  </View>
                ) : (
                  <View style={tw`flex-row items-center justify-between gap-2`}>
                    <View style={tw`flex-row items-center gap-1.5 flex-1`}>
                      <CreditCard color="#6366f1" size={14} />
                      <Text style={tw`text-[11px] font-bold ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                        ₹
                      </Text>
                      <TextInput
                        style={tw`flex-1 h-8 px-2 rounded-lg border ${isDark ? 'bg-slate-900 border-indigo-500 text-slate-100' : 'bg-white border-indigo-500 text-slate-900'} text-xs font-black`}
                        value={limitInput}
                        onChangeText={handleLimitInputChange}
                        keyboardType="number-pad"
                        autoFocus
                        placeholder="Limit"
                        placeholderTextColor={isDark ? '#64748b' : '#94a3b8'}
                      />
                    </View>

                    <View style={tw`flex-row items-center gap-1.5`}>
                      <TouchableOpacity
                        onPress={handleSaveCreditLimit}
                        disabled={isSavingLimit}
                        style={tw`h-8 px-2.5 rounded-lg bg-emerald-600 justify-center items-center flex-row gap-1 shadow-sm`}
                        activeOpacity={0.8}
                      >
                        {isSavingLimit ? (
                          <ActivityIndicator size="small" color="#ffffff" />
                        ) : (
                          <>
                            <Check color="#ffffff" size={13} strokeWidth={2.5} />
                            <Text style={tw`text-white font-black text-[11px]`}>
                              {t('lines.saveLimit')}
                            </Text>
                          </>
                        )}
                      </TouchableOpacity>

                      <TouchableOpacity
                        onPress={() => {
                          setIsEditingLimit(false);
                          setLimitInput(String(creditLimit || ''));
                        }}
                        disabled={isSavingLimit}
                        style={tw`w-8 h-8 rounded-lg ${isDark ? 'bg-slate-700' : 'bg-slate-200'} justify-center items-center`}
                        activeOpacity={0.8}
                      >
                        <X color={isDark ? '#cbd5e1' : '#64748b'} size={13} strokeWidth={2.5} />
                      </TouchableOpacity>
                    </View>
                  </View>
                )}
              </View>

              {/* Form Body (Full-Screen, Spacious, Fits Entirely on One Screen) */}
              <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                style={tw`flex-1`}
              >
                <ScrollView
                  style={tw`flex-1`}
                  contentContainerStyle={tw`px-4 pt-1 pb-3 flex-grow justify-start`}
                  bounces={false}
                  showsVerticalScrollIndicator={false}
                  keyboardShouldPersistTaps="handled"
                >
                  {/* Row 1: Customer ID & Account Number (Disabled Editing) */}
                  <View style={tw`flex-row gap-2.5 mb-2.5`}>
                    <View style={tw`flex-1`}>
                      <View style={tw`flex-row items-center justify-between mb-1`}>
                        <Text style={tw`text-[11px] font-bold ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                          {t('lines.customerIdLabel')} *
                        </Text>
                        <Lock color={isDark ? '#64748b' : '#94a3b8'} size={10} />
                      </View>
                      <TextInput
                        style={tw`h-9 px-3 rounded-xl border ${isDark ? 'bg-slate-800/40 border-slate-700/60 text-slate-400' : 'bg-slate-100 border-slate-200 text-slate-500'} text-xs font-bold`}
                        value={customerId}
                        editable={false}
                        placeholder="e.g. RVE001"
                        placeholderTextColor={isDark ? '#64748b' : '#94a3b8'}
                      />
                    </View>

                    <View style={tw`flex-1`}>
                      <View style={tw`flex-row items-center justify-between mb-1`}>
                        <Text style={tw`text-[11px] font-bold ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                          {t('lines.newAccountNoLabel')} *
                        </Text>
                        <Lock color={isDark ? '#64748b' : '#94a3b8'} size={10} />
                      </View>
                      <TextInput
                        style={tw`h-9 px-3 rounded-xl border ${isDark ? 'bg-slate-800/40 border-slate-700/60 text-slate-400' : 'bg-slate-100 border-slate-200 text-slate-500'} text-xs font-bold`}
                        value={newAccountNo}
                        editable={false}
                        keyboardType="numeric"
                      />
                    </View>
                  </View>

                  {/* Row 2: Date & Loan Type */}
                  <View style={tw`flex-row gap-2.5 mb-2.5`}>
                    <View style={tw`flex-1`}>
                      <Text style={tw`text-[11px] font-bold ${isDark ? 'text-slate-300' : 'text-slate-700'} mb-1`}>
                        {t('lines.dateLabel')} *
                      </Text>
                      <TouchableOpacity
                        activeOpacity={0.7}
                        onPress={() => {
                          Keyboard.dismiss();
                          setShowDatePicker(true);
                        }}
                        style={tw`h-9 pl-8 pr-3 rounded-xl border ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-300'} justify-center relative`}
                      >
                        <View style={tw`absolute left-2.5 z-10`}>
                          <Calendar color="#6366f1" size={14} />
                        </View>
                        <Text style={tw`text-xs font-bold ${accountDate ? (isDark ? 'text-slate-100' : 'text-slate-900') : (isDark ? 'text-slate-500' : 'text-slate-400')}`}>
                          {accountDate || 'DD/MM/YYYY'}
                        </Text>
                      </TouchableOpacity>
                    </View>

                    <View style={tw`flex-1`}>
                      <Text style={tw`text-[11px] font-bold ${isDark ? 'text-slate-300' : 'text-slate-700'} mb-1`}>
                        {t('lines.loanTypeLabel')}
                      </Text>
                      <View style={tw`flex-row rounded-xl p-0.5 border ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-slate-100 border-slate-300'} h-9 items-center`}>
                        {['Daily', 'Weekly', 'Monthly'].map((type) => {
                          const isSelected = newLoanType === type;
                          return (
                            <TouchableOpacity
                              key={type}
                              onPress={() => setNewLoanType(type)}
                              style={tw`flex-1 h-7.5 rounded-lg justify-center items-center ${isSelected ? 'bg-indigo-600' : ''}`}
                            >
                              <Text style={tw`text-[10px] font-black ${isSelected ? 'text-white' : isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                                {type === 'Daily' ? t('lines.daily') : type === 'Weekly' ? t('lines.weekly') : t('lines.monthly')}
                              </Text>
                            </TouchableOpacity>
                          );
                        })}
                      </View>
                    </View>
                  </View>

                  {/* Row 3: Loan Amount & Due Amount */}
                  <View style={tw`flex-row gap-2.5 mb-2.5`}>
                    <View style={tw`flex-1`}>
                      <View style={tw`flex-row items-center justify-between mb-1`}>
                        <Text style={tw`text-[11px] font-bold ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                          {t('lines.loanAmountLabel')} *
                        </Text>
                        {isLimitExceeded && (
                          <Text style={tw`text-[10px] font-bold text-rose-500`} numberOfLines={1}>
                            &gt; Limit ₹{formatCurrency(creditLimit)}
                          </Text>
                        )}
                      </View>
                      <TextInput
                        style={tw`h-9 px-3 rounded-xl border ${isLimitExceeded ? 'border-rose-500 bg-rose-50/20 text-rose-600' : (isDark ? 'bg-slate-800 border-slate-700 text-slate-100' : 'bg-white border-slate-300 text-slate-900')} text-xs font-bold`}
                        value={newLoanAmount}
                        onChangeText={handleLoanAmountChange}
                        keyboardType="number-pad"
                      />
                    </View>

                    <View style={tw`flex-1`}>
                      <Text style={tw`text-[11px] font-bold ${isDark ? 'text-slate-300' : 'text-slate-700'} mb-1`}>
                        {t('lines.dueAmountLabel')} *
                      </Text>
                      <TextInput
                        style={tw`h-9 px-3 rounded-xl border ${isDark ? 'bg-slate-800 border-slate-700 text-slate-100' : 'bg-white border-slate-300 text-slate-900'} text-xs font-bold text-emerald-600`}
                        value={newDueAmount}
                        onChangeText={(val) => setNewDueAmount((val || '').replace(/[^0-9]/g, ''))}
                        keyboardType="number-pad"
                      />
                    </View>
                  </View>

                  {/* Row 4: Interest Amount & Processing Amount */}
                  <View style={tw`flex-row gap-2.5 mb-2.5`}>
                    <View style={tw`flex-1`}>
                      <Text style={tw`text-[11px] font-bold ${isDark ? 'text-slate-300' : 'text-slate-700'} mb-1`}>
                        {t('lines.interestAmountLabel')}
                      </Text>
                      <TextInput
                        style={tw`h-9 px-3 rounded-xl border ${isDark ? 'bg-slate-800 border-slate-700 text-slate-100' : 'bg-white border-slate-300 text-slate-900'} text-xs font-bold`}
                        value={newInterestAmount}
                        onChangeText={handleInterestAmountChange}
                        keyboardType="number-pad"
                      />
                    </View>

                    <View style={tw`flex-1`}>
                      <Text style={tw`text-[11px] font-bold ${isDark ? 'text-slate-300' : 'text-slate-700'} mb-1`}>
                        {t('lines.processingAmountLabel')}
                      </Text>
                      <TextInput
                        style={tw`h-9 px-3 rounded-xl border ${isDark ? 'bg-slate-800 border-slate-700 text-slate-100' : 'bg-white border-slate-300 text-slate-900'} text-xs font-bold`}
                        value={newProcessingAmount}
                        onChangeText={(val) => setNewProcessingAmount((val || '').replace(/[^0-9]/g, ''))}
                        keyboardType="number-pad"
                      />
                    </View>
                  </View>

                  {/* Row 5: Number of Dues & Overdue Days */}
                  <View style={tw`flex-row gap-2.5 mb-2.5`}>
                    <View style={tw`flex-1`}>
                      <Text style={tw`text-[11px] font-bold ${isDark ? 'text-slate-300' : 'text-slate-700'} mb-1`}>
                        {t('lines.noOfDuesLabel')}
                      </Text>
                      <TextInput
                        style={tw`h-9 px-3 rounded-xl border ${isDark ? 'bg-slate-800 border-slate-700 text-slate-100' : 'bg-white border-slate-300 text-slate-900'} text-xs font-bold`}
                        value={newNoOfDue}
                        onChangeText={handleNoOfDueChange}
                        keyboardType="number-pad"
                      />
                    </View>

                    <View style={tw`flex-1`}>
                      <Text style={tw`text-[11px] font-bold ${isDark ? 'text-slate-300' : 'text-slate-700'} mb-1`}>
                        {t('lines.overDueDaysLabel')}
                      </Text>
                      <TextInput
                        style={tw`h-9 px-3 rounded-xl border ${isDark ? 'bg-slate-800 border-slate-700 text-slate-100' : 'bg-white border-slate-300 text-slate-900'} text-xs font-bold`}
                        value={newOverDueDays}
                        onChangeText={(val) => setNewOverDueDays((val || '').replace(/[^0-9]/g, ''))}
                        keyboardType="number-pad"
                      />
                    </View>
                  </View>

                  {/* Row 6: Previous Account No */}
                  <View style={tw`mb-2`}>
                    <Text style={tw`text-[11px] font-bold ${isDark ? 'text-slate-300' : 'text-slate-700'} mb-1`}>
                      {t('lines.prevAccountNoLabel')}
                    </Text>
                    <TextInput
                      style={tw`h-9 px-3 rounded-xl border ${isDark ? 'bg-slate-800 border-slate-700 text-slate-100' : 'bg-white border-slate-300 text-slate-900'} text-xs font-bold`}
                      value={prevAccountNo}
                      onChangeText={(val) => setPrevAccountNo((val || '').replace(/[^0-9]/g, ''))}
                      keyboardType="number-pad"
                      placeholder="e.g. 1001"
                      placeholderTextColor={isDark ? '#64748b' : '#94a3b8'}
                    />
                  </View>
                </ScrollView>
              </KeyboardAvoidingView>

              {/* Full-Screen Bottom Action Footer (Fixed & Equal Sized Action Buttons) */}
              <View style={tw`px-4 py-3 border-t ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'} shrink-0 flex-row gap-3`}>
                <TouchableOpacity
                  style={tw`flex-1 h-11 rounded-xl justify-center items-center flex-row gap-2 bg-rose-600 shadow-md border border-rose-500/40`}
                  onPress={onClose}
                  disabled={isCreatingNew}
                  activeOpacity={0.8}
                >
                  <X color="#ffffff" size={16} strokeWidth={2.5} />
                  <Text style={tw`text-white font-black text-xs uppercase tracking-wider`} numberOfLines={1}>
                    {t('lines.skipNewAccount')}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={tw`flex-1 h-11 rounded-xl justify-center items-center flex-row gap-2 bg-emerald-600 shadow-md border border-emerald-400/50`}
                  onPress={handleCreateNewAccount}
                  disabled={isCreatingNew}
                  activeOpacity={0.8}
                >
                  {isCreatingNew ? (
                    <ActivityIndicator size="small" color="#ffffff" />
                  ) : (
                    <>
                      <PlusCircle color="#ffffff" size={16} />
                      <Text style={tw`text-white font-black text-xs uppercase tracking-wider`} numberOfLines={1}>
                        {t('lines.createAccountBtn')}
                      </Text>
                    </>
                  )}
                </TouchableOpacity>
              </View>
            </SafeAreaView>
          )}

          <DatePickerModal
            visible={showDatePicker}
            selectedDate={parseDDMMYYYYtoIso(accountDate)}
            minDate={renewalMinDate}
            maxDate={renewalMaxDate}
            onSelectDate={handleSelectAccountDate}
            onClose={handleCloseDatePicker}
            isDark={isDark}
            allowFuture={false}
          />
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
});

function CloseAccountModal(props) {
  if (!props.visible) return null;
  return <CloseAccountModalContent {...props} />;
}

export default React.memo(CloseAccountModal);
