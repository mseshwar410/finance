import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { Calendar, CheckCircle2, Search, UserCheck } from 'lucide-react-native';
import tw from 'twrnc';
import { useNavigation, useRoute } from '@react-navigation/native';
import { checkAccountAvailabilityRequest, createLoanAccountRequest, fetchCustomerDetailsRequest, fetchLinesRequest, formatApiErrorMessage, getNextAccountNumberRequest, searchAccountRequest } from '../../../services/api/apiClient';
import DatePickerModal from '../../../shared/components/DatePickerModal';
import { formatDateFull, getLocalDateString } from '../../../shared/utils/dateUtils';
import useAppStore from '../../../store/useAppStore';
import useTranslation from '../../../locales';

const WEEKLY_DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const isValidAccountNo = (accountNo) => {
  if (!accountNo) return false;
  const val = parseInt(accountNo, 10);
  return !isNaN(val) && val >= 1 && val <= 999 && /^\d{1,3}$/.test(accountNo);
};

const isWholeInteger = (valStr) => /^\d+$/.test(String(valStr || '').trim());

const parseSlashDateToIso = (slashStr) => {
  const match = String(slashStr || '').trim().match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!match) return null;
  const [, dd, mm, yyyy] = match;
  const day = parseInt(dd, 10);
  const month = parseInt(mm, 10);
  const year = parseInt(yyyy, 10);
  const d = new Date(year, month - 1, day);
  if (d.getFullYear() !== year || d.getMonth() !== month - 1 || d.getDate() !== day) {
    return null;
  }
  return `${yyyy}-${mm}-${dd}`;
};

export default function OpenAccountScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const { t } = useTranslation();
  const isDark = useAppStore((state) => state.theme) === 'dark';

  const [accountType, setAccountType] = useState('NEW');
  const [customerCode, setCustomerCode] = useState('');
  const [customerDetails, setCustomerDetails] = useState(null);
  const [checkingCustomer, setCheckingCustomer] = useState(false);

  const [lines, setLines] = useState([]);
  const [loadingLines, setLoadingLines] = useState(true);
  const [selectedLineNumber, setSelectedLineNumber] = useState(null);

  const [enteredAccountNo, setEnteredAccountNo] = useState('');
  const [checkingAccountNo, setCheckingAccountNo] = useState(false);
  const [accountNoStatus, setAccountNoStatus] = useState(null);
  const [accountNoVerified, setAccountNoVerified] = useState(false);

  const [openDate, setOpenDate] = useState(() => formatDateFull(getLocalDateString()));
  const [datePickerVisible, setDatePickerVisible] = useState(false);
  const [loanAmount, setLoanAmount] = useState('');
  const [interestAmount, setInterestAmount] = useState('');
  const [processingAmount, setProcessingAmount] = useState('0');
  const [overDueDays, setOverDueDays] = useState('100');
  const [noOfDue, setNoOfDue] = useState('100');
  const [dueAmount, setDueAmount] = useState('');
  const [loanType, setLoanType] = useState('Daily');
  const [weeklyDay, setWeeklyDay] = useState('Monday');
  const [previousCustomerAcNo, setPreviousCustomerAcNo] = useState('');
  const [checkingPrevAcc, setCheckingPrevAcc] = useState(false);
  const [collectionOrderNo, setCollectionOrderNo] = useState('');
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const lastLoanAmountForCalcRef = useRef(null);

  useEffect(() => {
    const passedCode = route.params?.customerCode;
    const passedDetails = route.params?.customerDetails;
    if (passedCode) {
      setAccountType('NEW');
      setCustomerCode(String(passedCode));
      if (passedDetails) {
        setCustomerDetails(passedDetails);
      }
    }
  }, [route.params?.customerCode, route.params?.customerDetails]);

  useEffect(() => {
    let active = true;
    const loadLines = async () => {
      try {
        setLoadingLines(true);
        const res = await fetchLinesRequest();
        const list = res?.data || res || [];
        if (active && Array.isArray(list)) {
          // Mirror LineSelect onlyActive={true} from web Open.jsx
          const activeLines = list.filter((l) => !l.status || l.status === 'ACTIVE');
          setLines(activeLines);
        }
      } catch (err) {
        if (active) {
          Alert.alert('Lines Error', formatApiErrorMessage(err));
        }
      } finally {
        if (active) setLoadingLines(false);
      }
    };
    loadLines();
    return () => {
      active = false;
    };
  }, []);

  const selectedLineObj = useMemo(() => {
    if (!selectedLineNumber) return null;
    return lines.find((l) => Number(l.lineNumber) === Number(selectedLineNumber)) || null;
  }, [lines, selectedLineNumber]);

  const loanTypeOptions = useMemo(() => {
    if (!selectedLineObj) return ['Daily', 'Weekly', 'Monthly'];
    if (selectedLineObj.lineType === 'Weekly') return ['Weekly', 'Monthly'];
    if (selectedLineObj.lineType === 'Monthly') return ['Monthly'];
    return ['Daily', 'Weekly', 'Monthly'];
  }, [selectedLineObj]);

  useEffect(() => {
    if (!loanTypeOptions.includes(loanType)) {
      setLoanType(loanTypeOptions[0]);
    }
  }, [loanTypeOptions, loanType]);

  // Auto-populate line defaults (noOfDue, overDueDays) and recalculate interest/processing for NEW accounts
  useEffect(() => {
    if (accountType === 'NEW') {
      lastLoanAmountForCalcRef.current = null;
      if (selectedLineObj) {
        if (selectedLineObj.noOfDues !== null && selectedLineObj.noOfDues !== undefined) {
          setNoOfDue(String(selectedLineObj.noOfDues));
          clearFieldError('noOfDue');
        }
        if (selectedLineObj.overdueDays !== null && selectedLineObj.overdueDays !== undefined) {
          setOverDueDays(String(selectedLineObj.overdueDays));
          clearFieldError('overDueDays');
        }
        const currentLoan = parseFloat(loanAmount) || 0;
        if (currentLoan > 0) {
          if (selectedLineObj.interestPerHundred !== null && selectedLineObj.interestPerHundred !== undefined) {
            const interestRate = Number(selectedLineObj.interestPerHundred);
            if (interestRate >= 0) {
              setInterestAmount(String(Math.round((currentLoan / 100) * interestRate)));
              clearFieldError('interestAmount');
            }
          }
          if (selectedLineObj.processingFee !== null && selectedLineObj.processingFee !== undefined) {
            const procRate = Number(selectedLineObj.processingFee);
            if (procRate >= 0) {
              setProcessingAmount(String(Math.round((currentLoan / 100) * procRate)));
              clearFieldError('processingAmount');
            }
          }
          lastLoanAmountForCalcRef.current = String(currentLoan);
        } else {
          setProcessingAmount('');
        }
      }
    }
  }, [selectedLineNumber, selectedLineObj, accountType]);

  // Recalculate default interest & processing fee whenever loanAmount changes for NEW account
  useEffect(() => {
    if (accountType === 'NEW' && selectedLineObj) {
      const currentLoan = loanAmount ? parseFloat(loanAmount) : 0;
      if (currentLoan > 0 && lastLoanAmountForCalcRef.current !== loanAmount) {
        lastLoanAmountForCalcRef.current = loanAmount;
        if (selectedLineObj.interestPerHundred !== null && selectedLineObj.interestPerHundred !== undefined) {
          const interestRate = Number(selectedLineObj.interestPerHundred);
          if (interestRate >= 0) {
            setInterestAmount(String(Math.round((currentLoan / 100) * interestRate)));
            clearFieldError('interestAmount');
          }
        }
        if (selectedLineObj.processingFee !== null && selectedLineObj.processingFee !== undefined) {
          const procRate = Number(selectedLineObj.processingFee);
          if (procRate >= 0) {
            setProcessingAmount(String(Math.round((currentLoan / 100) * procRate)));
            clearFieldError('processingAmount');
          }
        }
      } else if (!loanAmount && lastLoanAmountForCalcRef.current !== loanAmount) {
        lastLoanAmountForCalcRef.current = loanAmount;
        setInterestAmount('');
        setProcessingAmount('');
      }
    }
  }, [loanAmount, selectedLineObj, accountType]);

  // Keep dueAmount strictly consistent with web Open.jsx formula
  useEffect(() => {
    const loanVal = parseFloat(loanAmount) || 0;
    const interestVal = parseFloat(interestAmount) || 0;
    const duesVal = parseInt(noOfDue, 10) || 0;
    if (duesVal > 0) {
      setDueAmount(String(Math.round((loanVal + interestVal) / duesVal)));
    } else {
      setDueAmount('');
    }
  }, [loanAmount, interestAmount, noOfDue]);

  // Live financial constraint checks mirroring Open.jsx
  useEffect(() => {
    setErrors((prev) => {
      const next = { ...prev };
      const loanVal = parseFloat(loanAmount) || 0;
      const interestVal = parseFloat(interestAmount) || 0;
      const procVal = parseFloat(processingAmount) || 0;

      if (interestAmount !== '' && interestVal > loanVal) {
        next.interestAmount = 'Interest amount cannot exceed loan amount';
      } else if (next.interestAmount === 'Interest amount cannot exceed loan amount') {
        delete next.interestAmount;
      }

      if (processingAmount !== '' && procVal > interestVal) {
        next.processingAmount = 'Processing amount cannot exceed interest amount';
      } else if (next.processingAmount === 'Processing amount cannot exceed interest amount') {
        delete next.processingAmount;
      }

      if (customerDetails && customerDetails.creditLimit !== undefined && customerDetails.creditLimit !== null && loanAmount !== '') {
        const totalAmount = loanVal + interestVal;
        if (totalAmount > Number(customerDetails.creditLimit)) {
          next.loanAmount = `Total (Loan + Interest) exceeds credit limit of ₹${Number(customerDetails.creditLimit).toLocaleString('en-IN')}`;
        } else if (next.loanAmount?.startsWith('Total (Loan + Interest) exceeds credit limit')) {
          delete next.loanAmount;
        }
      }

      return next;
    });
  }, [loanAmount, interestAmount, processingAmount, customerDetails]);

  const clearFieldError = (field) => {
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const handleAccountTypeChange = (type) => {
    if (type === accountType) return;
    setAccountType(type);
    setCustomerCode('');
    setCustomerDetails(null);
    setSelectedLineNumber(null);
    setEnteredAccountNo('');
    setAccountNoStatus(null);
    setAccountNoVerified(false);
    setPreviousCustomerAcNo('');
    setCollectionOrderNo('');
    setErrors({});
  };

  const handleSelectLine = async (lineNumber) => {
    if (accountType === 'NEW' && !customerDetails) {
      Alert.alert('Customer Required', 'Please verify Customer Code before selecting a line.');
      return;
    }
    setSelectedLineNumber(lineNumber);
    clearFieldError('lineNumber');
    setAccountNoStatus(null);
    setAccountNoVerified(false);

    if (accountType === 'NEW') {
      try {
        const res = await getNextAccountNumberRequest(lineNumber);
        const nextNo = res?.nextAccountNo || res?.data?.nextAccountNo;
        if (nextNo) {
          setEnteredAccountNo(String(nextNo));
          clearFieldError('enteredAccountNo');
          setAccountNoVerified(true);
          setAccountNoStatus({ ok: true, message: `Suggested: ${nextNo}` });
        }
      } catch (_) {
        // User can enter account number manually
      }
    }
  };

  const handleVerifyCustomer = async () => {
    const code = customerCode.trim();
    if (!code) {
      setErrors((prev) => ({ ...prev, customerCode: 'Customer ID is required' }));
      return;
    }
    try {
      setCheckingCustomer(true);
      const raw = await fetchCustomerDetailsRequest(code);
      const data = raw?.data || raw;
      if (!data || !data.name) {
        setCustomerDetails(null);
        setErrors((prev) => ({ ...prev, customerCode: 'Customer not found' }));
        return;
      }
      setCustomerDetails(data);
      clearFieldError('customerCode');
    } catch (err) {
      setCustomerDetails(null);
      setErrors((prev) => ({ ...prev, customerCode: formatApiErrorMessage(err) }));
    } finally {
      setCheckingCustomer(false);
    }
  };

  const handleCheckAccountNo = async () => {
    const accNo = enteredAccountNo.trim();
    if (!accNo) {
      setErrors((prev) => ({ ...prev, enteredAccountNo: 'Account number is required' }));
      return;
    }
    if (!isValidAccountNo(accNo)) {
      setAccountNoVerified(false);
      setErrors((prev) => ({ ...prev, enteredAccountNo: 'Account number must be between 1 and 999 (max 3 digits)' }));
      return;
    }
    if (!selectedLineNumber) {
      setErrors((prev) => ({ ...prev, lineNumber: 'Line number is required' }));
      Alert.alert('Validation', 'Please select a Collection Line first.');
      return;
    }

    try {
      setCheckingAccountNo(true);
      if (accountType === 'RENEWAL') {
        const raw = await searchAccountRequest(accNo, selectedLineNumber);
        const res = raw?.data || raw;
        if (!res) {
          setAccountNoVerified(false);
          setAccountNoStatus({ ok: false, message: 'Account not found.' });
          return;
        }
        if (res.status === 'ACTIVE') {
          setAccountNoVerified(false);
          setCustomerDetails(null);
          setCustomerCode('');
          setAccountNoStatus({ ok: false, message: 'This user already has an active account.' });
          return;
        }
        setCustomerCode(String(res.customerCode || ''));
        setCustomerDetails({
          customerCode: res.customerCode,
          name: res.customerName,
          phone: res.phone,
          address: res.address,
          creditLimit: res.creditLimit,
        });
        setPreviousCustomerAcNo(accNo);
        setLoanAmount(String(res.loanAmount || ''));
        setInterestAmount(String(res.interestAmount || '0'));
        setProcessingAmount(String(res.processingAmount || '0'));
        setOverDueDays(String(res.overDueDays || '100'));
        setNoOfDue(String(res.noOfDue || '100'));
        const rawLoanType = String(res.loanType || '').trim().toLowerCase();
        const normalizedLoanType =
          rawLoanType === 'weekly' ? 'Weekly' : rawLoanType === 'monthly' ? 'Monthly' : 'Daily';
        setLoanType(normalizedLoanType);
        setWeeklyDay(res.weeklyDay || 'Monday');
        clearFieldError('enteredAccountNo');
        clearFieldError('customerCode');
        setAccountNoVerified(true);
        setAccountNoStatus({ ok: true, message: 'Closed account loaded for renewal.' });
      } else {
        const raw = await checkAccountAvailabilityRequest(accNo, selectedLineNumber);
        const res = raw?.data || raw;
        const available = res?.available !== false;
        setAccountNoVerified(available);
        if (available) {
          clearFieldError('enteredAccountNo');
        } else {
          setErrors((prev) => ({ ...prev, enteredAccountNo: res?.message || 'Account number is already in use.' }));
        }
        setAccountNoStatus({
          ok: available,
          message: res?.message || (available ? 'Account number is available.' : 'Account number is already in use.'),
        });
      }
    } catch (err) {
      setAccountNoVerified(false);
      setAccountNoStatus({ ok: false, message: formatApiErrorMessage(err) });
    } finally {
      setCheckingAccountNo(false);
    }
  };

  const handleVerifyPreviousAccount = async () => {
    const prevAcc = previousCustomerAcNo.trim();
    if (!prevAcc) {
      clearFieldError('previousCustomerAcNo');
      setCollectionOrderNo('');
      return;
    }
    if (!/^\d+$/.test(prevAcc) || prevAcc.length > 20) {
      setErrors((prev) => ({ ...prev, previousCustomerAcNo: 'Must be numeric (max 20 digits)' }));
      setCollectionOrderNo('');
      return;
    }
    if (!selectedLineNumber) {
      setErrors((prev) => ({ ...prev, previousCustomerAcNo: 'Please select a line first' }));
      setCollectionOrderNo('');
      return;
    }

    try {
      setCheckingPrevAcc(true);
      const raw = await searchAccountRequest(prevAcc, selectedLineNumber);
      const res = raw?.data || raw;
      if (!res || res.status !== 'ACTIVE') {
        setErrors((prev) => ({ ...prev, previousCustomerAcNo: 'Previous account is not active or not found' }));
        setCollectionOrderNo('');
        return;
      }
      if (Number(res.lineNumber) !== Number(selectedLineNumber)) {
        setErrors((prev) => ({ ...prev, previousCustomerAcNo: `Account belongs to Line #${res.lineNumber}` }));
        setCollectionOrderNo('');
        return;
      }
      clearFieldError('previousCustomerAcNo');
      const nextOrder = typeof res.collectionOrder === 'number' ? String(res.collectionOrder + 1) : '';
      setCollectionOrderNo(nextOrder);
      clearFieldError('collectionOrderNo');
    } catch (_) {
      setErrors((prev) => ({ ...prev, previousCustomerAcNo: 'Previous account not found' }));
      setCollectionOrderNo('');
    } finally {
      setCheckingPrevAcc(false);
    }
  };

  const validateForm = () => {
    const nextErrors = {};
    const code = customerCode.trim();
    const accNo = enteredAccountNo.trim();

    if (accountType === 'NEW' && !code) {
      nextErrors.customerCode = 'Customer ID is required';
    } else if (!customerDetails) {
      nextErrors.customerCode = accountType === 'NEW' ? 'Please verify Customer ID' : 'Please load a valid closed account';
    }

    if (!selectedLineNumber) {
      nextErrors.lineNumber = 'Line number is required';
    }

    if (accountType === 'NEW' && !parseSlashDateToIso(openDate)) {
      nextErrors.openDate = 'Open date is required (DD/MM/YYYY)';
    }

    if (!accNo) {
      nextErrors.enteredAccountNo = 'Account number is required';
    } else if (!/^\d+$/.test(accNo)) {
      nextErrors.enteredAccountNo = 'Only numbers are allowed';
    } else if (!isValidAccountNo(accNo)) {
      nextErrors.enteredAccountNo = 'Account number must be between 1 and 999 (max 3 digits)';
    } else if (!accountNoVerified) {
      nextErrors.enteredAccountNo = 'Please tap Check to verify account number';
    }

    if (!loanAmount.trim()) {
      nextErrors.loanAmount = 'Loan amount is required';
    } else if (!isWholeInteger(loanAmount)) {
      nextErrors.loanAmount = 'Loan amount must be a whole number';
    } else if (parseInt(loanAmount, 10) <= 0) {
      nextErrors.loanAmount = 'Loan amount must be greater than 0';
    }

    if (interestAmount.trim() === '') {
      nextErrors.interestAmount = 'Interest amount is required';
    } else if (!isWholeInteger(interestAmount)) {
      nextErrors.interestAmount = 'Interest amount must be a whole number';
    } else {
      const loanVal = parseInt(loanAmount || '0', 10);
      const intVal = parseInt(interestAmount, 10);
      if (intVal < 0) {
        nextErrors.interestAmount = 'Interest amount cannot be negative';
      } else if (loanVal > 0 && intVal > loanVal) {
        nextErrors.interestAmount = 'Interest amount cannot exceed loan amount';
      }
    }

    if (processingAmount.trim() === '') {
      nextErrors.processingAmount = 'Processing amount is required';
    } else if (!isWholeInteger(processingAmount)) {
      nextErrors.processingAmount = 'Processing amount must be a whole number';
    } else {
      const intVal = parseInt(interestAmount || '0', 10);
      const procVal = parseInt(processingAmount, 10);
      if (procVal < 0) {
        nextErrors.processingAmount = 'Processing amount cannot be negative';
      } else if (procVal > intVal) {
        nextErrors.processingAmount = 'Processing amount cannot exceed interest amount';
      }
    }

    if (customerDetails && customerDetails.creditLimit !== undefined && customerDetails.creditLimit !== null && isWholeInteger(loanAmount)) {
      const totalAmount = parseInt(loanAmount, 10) + parseInt(interestAmount || '0', 10);
      if (totalAmount > Number(customerDetails.creditLimit)) {
        nextErrors.loanAmount = `Total (Loan + Interest) exceeds credit limit of ₹${Number(customerDetails.creditLimit).toLocaleString('en-IN')}`;
      }
    }

    if (!overDueDays.trim()) {
      nextErrors.overDueDays = 'Overdue days is required';
    } else if (!isWholeInteger(overDueDays) || parseInt(overDueDays, 10) < 1) {
      nextErrors.overDueDays = 'Overdue days must be a whole number (at least 1)';
    }

    if (!noOfDue.trim()) {
      nextErrors.noOfDue = 'Number of dues is required';
    } else if (!isWholeInteger(noOfDue)) {
      nextErrors.noOfDue = 'Number of dues must be a whole number';
    } else {
      const duesVal = parseInt(noOfDue, 10);
      if (duesVal < 1 || duesVal > 999) {
        nextErrors.noOfDue = 'Number of dues must be between 1 and 999';
      }
    }

    if (!dueAmount.trim()) {
      nextErrors.dueAmount = 'Due amount is required';
    } else if (!isWholeInteger(dueAmount) || parseInt(dueAmount, 10) <= 0) {
      nextErrors.dueAmount = 'Due amount must be a positive whole number';
    }

    if (previousCustomerAcNo.trim() && (!/^\d+$/.test(previousCustomerAcNo.trim()) || previousCustomerAcNo.trim().length > 20)) {
      nextErrors.previousCustomerAcNo = 'Must be numeric (max 20 digits)';
    }

    if (collectionOrderNo.trim() && (!/^\d+$/.test(collectionOrderNo.trim()) || collectionOrderNo.trim().length > 20)) {
      nextErrors.collectionOrderNo = 'Must be numeric (max 20 digits)';
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const resetForm = () => {
    setCustomerCode('');
    setCustomerDetails(null);
    setSelectedLineNumber(null);
    setEnteredAccountNo('');
    setAccountNoStatus(null);
    setAccountNoVerified(false);
    setLoanAmount('');
    setInterestAmount('');
    setProcessingAmount('0');
    setOverDueDays('100');
    setNoOfDue('100');
    setDueAmount('');
    setPreviousCustomerAcNo('');
    setCollectionOrderNo('');
    setErrors({});
  };

  const handleSubmit = async () => {
    if (!validateForm()) {
      Alert.alert('Validation Error', 'Please fix the highlighted fields before submitting.');
      return;
    }

    const payload = {
      accountType,
      customerCode: customerCode.trim(),
      lineNumber: Number(selectedLineNumber),
      openDate: parseSlashDateToIso(openDate) || getLocalDateString(),
      enteredAccountNo: enteredAccountNo.trim(),
      loanAmount: parseInt(loanAmount, 10),
      interestAmount: parseInt(interestAmount, 10),
      processingAmount: parseInt(processingAmount, 10),
      overDueDays: parseInt(overDueDays, 10),
      noOfDue: parseInt(noOfDue, 10),
      dueAmount: parseInt(dueAmount, 10),
      previousCustomerAcNo: previousCustomerAcNo.trim() || null,
      collectionOrderNo: collectionOrderNo.trim() || null,
      loanType,
      weeklyDay: loanType === 'Weekly' ? weeklyDay : null,
    };

    try {
      setSubmitting(true);
      await createLoanAccountRequest(payload);
      Alert.alert('Success', `Loan Account #${payload.enteredAccountNo} opened successfully.`, [
        { text: 'Open Another', onPress: resetForm },
        { text: 'Done', onPress: () => navigation.goBack() },
      ]);
    } catch (err) {
      Alert.alert('Failed to Open Account', formatApiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const lineSelectionDisabled = accountType === 'NEW' && !customerDetails;

  return (
    <KeyboardAvoidingView
      style={tw`flex-1 bg-slate-50`}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        style={tw`flex-1`}
        contentContainerStyle={tw`px-4 pt-4 pb-10`}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Account Type Switch */}
        <View style={tw`bg-white rounded-2xl border border-slate-200 p-4 mb-3`}>
          <Text style={tw`text-xs font-bold uppercase text-slate-500 mb-2.5`}>
            {t('openAccount.accountType')} <Text style={tw`text-red-500`}>*</Text>
          </Text>
          <View style={tw`flex-row gap-2`}>
            {['NEW', 'RENEWAL'].map((type) => {
              const selected = accountType === type;
              return (
                <Pressable
                  key={type}
                  onPress={() => handleAccountTypeChange(type)}
                  style={tw`flex-1 py-2.5 px-2 rounded-xl items-center border ${
                    selected ? 'bg-indigo-600 border-indigo-600' : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85} style={tw`text-sm font-bold ${selected ? 'text-white' : 'text-slate-700'}`}>
                    {type === 'NEW' ? t('openAccount.newAccount') : t('openAccount.renewal')}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Customer Lookup */}
        <View style={tw`bg-white rounded-2xl border border-slate-200 p-4 mb-3`}>
          <Text style={tw`text-xs font-bold uppercase text-slate-500 mb-2`}>
            {t('openAccount.customerVerification')} {accountType === 'NEW' ? <Text style={tw`text-red-500`}>*</Text> : null}
          </Text>
          <View style={tw`flex-row items-center gap-2`}>
            <TextInput
              value={customerCode}
              onChangeText={(val) => {
                setCustomerCode(val);
                setCustomerDetails(null);
                setSelectedLineNumber(null);
                setEnteredAccountNo('');
                setAccountNoStatus(null);
                setAccountNoVerified(false);
                clearFieldError('customerCode');
              }}
              editable={accountType === 'NEW'}
              placeholder={accountType === 'NEW' ? t('openAccount.enterCustomerCode') : t('openAccount.autoFilledRenewal')}
              placeholderTextColor="#94a3b8"
              autoCapitalize="characters"
              style={tw`flex-1 ${accountType === 'NEW' ? 'bg-slate-50' : 'bg-slate-100'} border ${
                errors.customerCode ? 'border-red-400' : 'border-slate-200'
              } rounded-xl px-3.5 py-2.5 text-sm text-slate-800`}
            />
            {accountType === 'NEW' && (
              <Pressable
                onPress={handleVerifyCustomer}
                disabled={checkingCustomer}
                style={tw`bg-indigo-600 px-4 py-2.5 rounded-xl flex-row items-center`}
              >
                {checkingCustomer ? (
                  <ActivityIndicator color="#ffffff" size="small" />
                ) : (
                  <>
                    <Search size={15} color="#ffffff" />
                    <Text style={tw`text-white font-bold text-xs ml-1.5`}>{t('openAccount.verify')}</Text>
                  </>
                )}
              </Pressable>
            )}
          </View>
          {errors.customerCode ? <Text style={tw`text-xs text-red-600 mt-1.5`}>{errors.customerCode}</Text> : null}

          {customerDetails && (
            <View style={tw`mt-3 p-3 rounded-xl bg-emerald-50 border border-emerald-200`}>
              <View style={tw`flex-row items-center mb-1`}>
                <UserCheck size={15} color="#15803d" />
                <Text style={tw`text-sm font-bold text-emerald-800 ml-1.5`}>{customerDetails.name}</Text>
              </View>
              {customerDetails.phone ? (
                <Text style={tw`text-xs text-emerald-700`}>Phone: {customerDetails.phone}</Text>
              ) : null}
              {customerDetails.address ? (
                <Text style={tw`text-xs text-emerald-700 mt-0.5`} numberOfLines={2}>
                  {customerDetails.address}
                </Text>
              ) : null}
              {customerDetails.creditLimit !== undefined && customerDetails.creditLimit !== null ? (
                <Text style={tw`text-xs font-semibold text-emerald-800 mt-1`}>
                  Credit Limit: ₹{Number(customerDetails.creditLimit).toLocaleString('en-IN')}
                </Text>
              ) : null}
            </View>
          )}
        </View>

        {/* Line Selection */}
        <View style={tw`bg-white rounded-2xl border ${errors.lineNumber ? 'border-red-400' : 'border-slate-200'} p-4 mb-3`}>
          <Text style={tw`text-xs font-bold uppercase text-slate-500 mb-2.5`}>
            {t('openAccount.collectionLine')} <Text style={tw`text-red-500`}>*</Text>
          </Text>
          {loadingLines ? (
            <ActivityIndicator color="#4f46e5" style={tw`py-2`} />
          ) : (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={tw`gap-2`}>
              {lines.map((line) => {
                const selected = Number(selectedLineNumber) === Number(line.lineNumber);
                return (
                  <Pressable
                    key={line.id || line.lineNumber}
                    onPress={() => handleSelectLine(line.lineNumber)}
                    style={[
                      tw`px-3.5 py-2 rounded-xl border ${
                        selected ? 'bg-indigo-600 border-indigo-600' : 'bg-slate-50 border-slate-200'
                      }`,
                      lineSelectionDisabled ? { opacity: 0.45 } : null,
                    ]}
                  >
                    <Text style={tw`text-xs font-bold ${selected ? 'text-white' : 'text-slate-700'}`}>
                      Line #{line.lineNumber} · {line.lineName}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          )}
          {lineSelectionDisabled ? (
            <Text style={tw`text-[11px] text-slate-400 mt-1.5`}>{t('openAccount.verifyCustomerFirst')}</Text>
          ) : null}
          {errors.lineNumber ? <Text style={tw`text-xs text-red-600 mt-1.5`}>{errors.lineNumber}</Text> : null}
        </View>

        {/* Account Number & Open Date */}
        <View style={tw`bg-white rounded-2xl border border-slate-200 p-4 mb-3`}>
          <Text style={tw`text-xs font-bold uppercase text-slate-500 mb-2`}>
            {t('openAccount.accountNumber')} <Text style={tw`text-red-500`}>*</Text>
          </Text>
          <View style={tw`flex-row items-center gap-2 mb-1.5`}>
            <TextInput
              value={enteredAccountNo}
              onChangeText={(val) => {
                setEnteredAccountNo(val);
                setAccountNoStatus(null);
                setAccountNoVerified(false);
                clearFieldError('enteredAccountNo');
              }}
              placeholder={t('openAccount.accountNoPlaceholder')}
              placeholderTextColor="#94a3b8"
              keyboardType="numeric"
              maxLength={3}
              style={tw`flex-1 bg-slate-50 border ${
                errors.enteredAccountNo ? 'border-red-400' : 'border-slate-200'
              } rounded-xl px-3.5 py-2.5 text-sm text-slate-800`}
            />
            <Pressable
              onPress={handleCheckAccountNo}
              disabled={checkingAccountNo}
              style={tw`bg-slate-800 px-4 py-2.5 rounded-xl flex-row items-center`}
            >
              {checkingAccountNo ? (
                <ActivityIndicator color="#ffffff" size="small" />
              ) : (
                <Text style={tw`text-white font-bold text-xs`}>{t('openAccount.check')}</Text>
              )}
            </Pressable>
          </View>
          {errors.enteredAccountNo ? <Text style={tw`text-xs text-red-600 mb-2`}>{errors.enteredAccountNo}</Text> : null}

          {accountNoStatus && (
            <View style={tw`flex-row items-center mb-2.5`}>
              <CheckCircle2 size={14} color={accountNoStatus.ok ? '#15803d' : '#dc2626'} />
              <Text style={tw`text-xs font-semibold ml-1.5 ${accountNoStatus.ok ? 'text-emerald-700' : 'text-red-600'}`}>
                {accountNoStatus.message}
              </Text>
            </View>
          )}

          <Text style={tw`text-xs font-semibold text-slate-600 mb-1 mt-1`}>
            {t('openAccount.openDate')} {accountType === 'NEW' ? <Text style={tw`text-red-500`}>*</Text> : null}
          </Text>
          <View style={tw`flex-row items-center bg-slate-50 border ${errors.openDate ? 'border-red-400' : 'border-slate-200'} rounded-xl px-3.5`}>
            <Pressable
              onPress={() => setDatePickerVisible(true)}
              hitSlop={8}
              style={tw`py-2 pr-2`}
            >
              <Calendar size={18} color="#4f46e5" />
            </Pressable>
            <TextInput
              value={openDate}
              onChangeText={(val) => {
                setOpenDate(val);
                clearFieldError('openDate');
              }}
              placeholder="DD/MM/YYYY"
              placeholderTextColor="#94a3b8"
              keyboardType="numbers-and-punctuation"
              maxLength={10}
              style={tw`flex-1 py-2.5 text-sm text-slate-800`}
            />
          </View>
          {errors.openDate ? <Text style={tw`text-xs text-red-600 mt-1`}>{errors.openDate}</Text> : null}
        </View>

        {/* Financial Terms */}
        <View style={tw`bg-white rounded-2xl border border-slate-200 p-4 mb-4`}>
          <Text style={tw`text-xs font-bold uppercase text-slate-500 mb-3`}>{t('openAccount.loanTerms')}</Text>

          <View style={tw`flex-row gap-3 mb-3`}>
            <View style={tw`flex-1`}>
              <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.82} style={tw`text-xs font-semibold text-slate-600 mb-1`}>
                {t('openAccount.loanAmount')} <Text style={tw`text-red-500`}>*</Text>
              </Text>
              <TextInput
                value={loanAmount}
                onChangeText={(val) => {
                  setLoanAmount(val);
                  clearFieldError('loanAmount');
                }}
                placeholder="0"
                placeholderTextColor="#94a3b8"
                keyboardType="numeric"
                style={tw`bg-slate-50 border ${errors.loanAmount ? 'border-red-400' : 'border-slate-200'} rounded-xl px-3 py-2.5 text-sm text-slate-800`}
              />
              {errors.loanAmount ? <Text style={tw`text-[11px] text-red-600 mt-1`}>{errors.loanAmount}</Text> : null}
            </View>
            <View style={tw`flex-1`}>
              <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.82} style={tw`text-xs font-semibold text-slate-600 mb-1`}>
                {t('openAccount.interestAmount')} <Text style={tw`text-red-500`}>*</Text>
              </Text>
              <TextInput
                value={interestAmount}
                onChangeText={(val) => {
                  setInterestAmount(val);
                  clearFieldError('interestAmount');
                }}
                placeholder="0"
                placeholderTextColor="#94a3b8"
                keyboardType="numeric"
                style={tw`bg-slate-50 border ${errors.interestAmount ? 'border-red-400' : 'border-slate-200'} rounded-xl px-3 py-2.5 text-sm text-slate-800`}
              />
              {errors.interestAmount ? <Text style={tw`text-[11px] text-red-600 mt-1`}>{errors.interestAmount}</Text> : null}
            </View>
          </View>

          <View style={tw`flex-row gap-3 mb-3`}>
            <View style={tw`flex-1`}>
              <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.82} style={tw`text-xs font-semibold text-slate-600 mb-1`}>
                {t('openAccount.processingFee')} <Text style={tw`text-red-500`}>*</Text>
              </Text>
              <TextInput
                value={processingAmount}
                onChangeText={(val) => {
                  setProcessingAmount(val);
                  clearFieldError('processingAmount');
                }}
                placeholder="0"
                placeholderTextColor="#94a3b8"
                keyboardType="numeric"
                style={tw`bg-slate-50 border ${errors.processingAmount ? 'border-red-400' : 'border-slate-200'} rounded-xl px-3 py-2.5 text-sm text-slate-800`}
              />
              {errors.processingAmount ? <Text style={tw`text-[11px] text-red-600 mt-1`}>{errors.processingAmount}</Text> : null}
            </View>
            <View style={tw`flex-1`}>
              <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.82} style={tw`text-xs font-semibold text-slate-600 mb-1`}>
                {t('openAccount.overdueDays')} <Text style={tw`text-red-500`}>*</Text>
              </Text>
              <TextInput
                value={overDueDays}
                onChangeText={(val) => {
                  setOverDueDays(val);
                  clearFieldError('overDueDays');
                }}
                placeholder="100"
                placeholderTextColor="#94a3b8"
                keyboardType="numeric"
                style={tw`bg-slate-50 border ${errors.overDueDays ? 'border-red-400' : 'border-slate-200'} rounded-xl px-3 py-2.5 text-sm text-slate-800`}
              />
              {errors.overDueDays ? <Text style={tw`text-[11px] text-red-600 mt-1`}>{errors.overDueDays}</Text> : null}
            </View>
          </View>

          <View style={tw`flex-row gap-3 mb-3`}>
            <View style={tw`flex-1`}>
              <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.82} style={tw`text-xs font-semibold text-slate-600 mb-1`}>
                {t('openAccount.noOfDues')} <Text style={tw`text-red-500`}>*</Text>
              </Text>
              <TextInput
                value={noOfDue}
                onChangeText={(val) => {
                  setNoOfDue(val);
                  clearFieldError('noOfDue');
                }}
                placeholder="100"
                placeholderTextColor="#94a3b8"
                keyboardType="numeric"
                maxLength={3}
                style={tw`bg-slate-50 border ${errors.noOfDue ? 'border-red-400' : 'border-slate-200'} rounded-xl px-3 py-2.5 text-sm text-slate-800`}
              />
              {errors.noOfDue ? <Text style={tw`text-[11px] text-red-600 mt-1`}>{errors.noOfDue}</Text> : null}
            </View>
            <View style={tw`flex-1`}>
              <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.82} style={tw`text-xs font-semibold text-slate-600 mb-1`}>
                {t('openAccount.dueAmount')} <Text style={tw`text-red-500`}>*</Text>
              </Text>
              <TextInput
                value={dueAmount}
                onChangeText={(val) => {
                  setDueAmount(val);
                  clearFieldError('dueAmount');
                }}
                placeholder="0"
                placeholderTextColor="#94a3b8"
                keyboardType="numeric"
                style={tw`bg-indigo-50 border ${errors.dueAmount ? 'border-red-400' : 'border-indigo-200'} rounded-xl px-3 py-2.5 text-sm font-bold text-indigo-800`}
              />
              {errors.dueAmount ? <Text style={tw`text-[11px] text-red-600 mt-1`}>{errors.dueAmount}</Text> : null}
            </View>
          </View>

          <Text style={tw`text-xs font-semibold text-slate-600 mb-1.5`}>{t('openAccount.loanFrequency')}</Text>
          <View style={tw`flex-row gap-2 mb-3`}>
            {loanTypeOptions.map((opt) => {
              const selected = loanType === opt;
              return (
                <Pressable
                  key={opt}
                  onPress={() => setLoanType(opt)}
                  style={tw`flex-1 py-2.5 px-1 rounded-xl items-center border ${
                    selected ? 'bg-indigo-600 border-indigo-600' : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85} style={tw`text-xs font-bold ${selected ? 'text-white' : 'text-slate-700'}`}>
                    {t(`openAccount.${opt.toLowerCase()}`)}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {loanType === 'Weekly' && (
            <View style={tw`mb-3`}>
              <Text style={tw`text-xs font-semibold text-slate-600 mb-1.5`}>{t('openAccount.weeklyCollectionDay')}</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={tw`gap-1.5`}>
                {WEEKLY_DAYS.map((day) => {
                  const selected = weeklyDay === day;
                  return (
                    <Pressable
                      key={day}
                      onPress={() => setWeeklyDay(day)}
                      style={tw`px-3 py-1.5 rounded-lg border ${
                        selected ? 'bg-indigo-600 border-indigo-600' : 'bg-slate-50 border-slate-200'
                      }`}
                    >
                      <Text style={tw`text-xs font-semibold ${selected ? 'text-white' : 'text-slate-700'}`}>
                        {day.slice(0, 3)}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            </View>
          )}

          <View style={tw`flex-row gap-3`}>
            <View style={tw`flex-1`}>
              <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.82} style={tw`text-xs font-semibold text-slate-600 mb-1`}>{t('openAccount.prevAccountNo')}</Text>
              <View style={tw`flex-row items-center gap-1.5`}>
                <TextInput
                  value={previousCustomerAcNo}
                  onChangeText={(val) => {
                    setPreviousCustomerAcNo(val);
                    clearFieldError('previousCustomerAcNo');
                  }}
                  onBlur={handleVerifyPreviousAccount}
                  placeholder={t('openAccount.optional')}
                  placeholderTextColor="#94a3b8"
                  keyboardType="numeric"
                  maxLength={20}
                  style={tw`flex-1 bg-slate-50 border ${errors.previousCustomerAcNo ? 'border-red-400' : 'border-slate-200'} rounded-xl px-3 py-2.5 text-sm text-slate-800`}
                />
                {checkingPrevAcc ? <ActivityIndicator size="small" color="#4f46e5" /> : null}
              </View>
              {errors.previousCustomerAcNo ? <Text style={tw`text-[11px] text-red-600 mt-1`}>{errors.previousCustomerAcNo}</Text> : null}
            </View>
            <View style={tw`flex-1`}>
              <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.82} style={tw`text-xs font-semibold text-slate-600 mb-1`}>{t('openAccount.orderNo')}</Text>
              <TextInput
                value={collectionOrderNo}
                onChangeText={(val) => {
                  setCollectionOrderNo(val);
                  clearFieldError('collectionOrderNo');
                }}
                placeholder={t('openAccount.optional')}
                placeholderTextColor="#94a3b8"
                keyboardType="numeric"
                maxLength={20}
                style={tw`bg-slate-50 border ${errors.collectionOrderNo ? 'border-red-400' : 'border-slate-200'} rounded-xl px-3 py-2.5 text-sm text-slate-800`}
              />
              {errors.collectionOrderNo ? <Text style={tw`text-[11px] text-red-600 mt-1`}>{errors.collectionOrderNo}</Text> : null}
            </View>
          </View>
        </View>

        <Pressable
          onPress={handleSubmit}
          disabled={submitting}
          style={({ pressed }) => [
            tw`bg-indigo-600 rounded-2xl py-4 px-4 items-center justify-center`,
            { opacity: submitting || pressed ? 0.8 : 1 },
          ]}
        >
          {submitting ? (
            <ActivityIndicator color="#ffffff" />
          ) : (
            <Text style={tw`text-white text-base font-bold text-center`}>{t('openAccount.submit')}</Text>
          )}
        </Pressable>
      </ScrollView>

      <DatePickerModal
        visible={datePickerVisible}
        selectedDate={parseSlashDateToIso(openDate) || getLocalDateString()}
        onSelectDate={(isoDate) => {
          setOpenDate(formatDateFull(isoDate));
          clearFieldError('openDate');
        }}
        onClose={() => setDatePickerVisible(false)}
        isDark={isDark}
      />
    </KeyboardAvoidingView>
  );
}
