import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { AlertTriangle, Calendar, ChevronRight, CreditCard, Edit3, Save, Search, User } from 'lucide-react-native';
import tw from 'twrnc';
import { useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import { fetchLinesRequest, formatApiErrorMessage, invalidateApiCache, searchAccountRequest, updateLoanAccountRequest } from '../../../services/api/apiClient';
import { formatDateFull } from '../../../shared/utils/dateUtils';
import useAppStore from '../../../store/useAppStore';
import useTranslation from '../../../locales';

export default function EditAccountScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const { t } = useTranslation();
  const isDirectFromList = Boolean(route.params?.lineNumber && route.params?.accountNo);
  const lines = useAppStore((state) => state.lines) || [];
  const setLines = useAppStore((state) => state.setLines);

  const [searchLineNo, setSearchLineNo] = useState(route.params?.lineNumber ? String(route.params.lineNumber) : '');
  const [searchAccountNo, setSearchAccountNo] = useState(route.params?.accountNo ? String(route.params.accountNo) : '');
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState('');
  const [accountDetails, setAccountDetails] = useState(null);

  const [accountNo, setAccountNo] = useState('');
  const [loanAmount, setLoanAmount] = useState('');
  const [interestAmount, setInterestAmount] = useState('');
  const [noOfDue, setNoOfDue] = useState('');
  const [dueAmount, setDueAmount] = useState('');
  const [processingAmount, setProcessingAmount] = useState('');
  const [overDueDays, setOverDueDays] = useState('');
  const [previousCustomerAcNo, setPreviousCustomerAcNo] = useState('');
  const [loanType, setLoanType] = useState('Daily');
  const [weeklyDay, setWeeklyDay] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (lines.length === 0) {
      fetchLinesRequest()
        .then((res) => {
          const list = res?.data || res || [];
          if (Array.isArray(list) && setLines) setLines(list);
        })
        .catch(() => { });
    }
  }, [lines.length, setLines]);

  const clearFormFields = () => {
    setAccountNo('');
    setLoanAmount('');
    setInterestAmount('');
    setNoOfDue('');
    setDueAmount('');
    setProcessingAmount('');
    setOverDueDays('');
    setPreviousCustomerAcNo('');
    setLoanType('Daily');
    setWeeklyDay('');
    setFieldErrors({});
  };

  const performSearch = useCallback(async (lineNo, accNo, { silent = false } = {}) => {
    const trimmedLine = String(lineNo || '').trim();
    const trimmedAcc = String(accNo || '').trim();
    if (!trimmedLine) {
      if (!silent) setSearchError('Select a Line No first.');
      return;
    }
    if (!trimmedAcc) {
      if (!silent) setSearchError('Account Number is required.');
      return;
    }
    const accNum = parseInt(trimmedAcc, 10);
    if (isNaN(accNum) || accNum < 1 || accNum > 999) {
      if (!silent) setSearchError('Account number must be between 1 and 999.');
      return;
    }

    try {
      if (!silent) setSearching(true);
      setSearchError('');
      const raw = await searchAccountRequest(trimmedAcc, trimmedLine, { headers: { 'x-skip-cache': 'true' } });
      const res = raw?.data?.data || raw?.data || raw;
      if (!res || !res.id) {
        if (!silent) {
          setAccountDetails(null);
          clearFormFields();
          setSearchError('Account not found.');
        }
        return;
      }
      if (String(res.status || '').toUpperCase() !== 'ACTIVE') {
        if (!silent) {
          setAccountDetails(null);
          clearFormFields();
          setSearchError('Account not active');
        }
        return;
      }

      setAccountDetails(res);
      if (!silent) {
        setAccountNo(res.accountNo?.toString() || '');
        setLoanAmount(res.loanAmount?.toString() || '');
        setInterestAmount(res.interestAmount?.toString() || '');
        setNoOfDue(res.noOfDue?.toString() || '');
        setDueAmount(res.dueAmount?.toString() || '');
        setProcessingAmount(res.processingAmount?.toString() || '0');
        setOverDueDays(res.overDueDays?.toString() || '100');
        setPreviousCustomerAcNo(res.previousCustomerAcNo || '');
        setLoanType(res.loanType || 'Daily');
        setWeeklyDay(res.weeklyDay || '');
        setFieldErrors({});
      }
    } catch (err) {
      if (!silent) {
        setAccountDetails(null);
        clearFormFields();
        setSearchError(formatApiErrorMessage(err, 'Account not found.'));
      }
    } finally {
      if (!silent) setSearching(false);
    }
  }, []);

  const hasMountedFocusRef = useRef(false);
  const latestFocusStateRef = useRef({
    lineNo: route.params?.lineNumber || searchLineNo,
    accNo: route.params?.accountNo || searchAccountNo,
    hasAccount: Boolean(accountDetails),
  });
  latestFocusStateRef.current = {
    lineNo: route.params?.lineNumber || searchLineNo,
    accNo: route.params?.accountNo || searchAccountNo,
    hasAccount: Boolean(accountDetails),
  };

  useEffect(() => {
    if (route.params?.lineNumber && route.params?.accountNo) {
      performSearch(route.params.lineNumber, route.params.accountNo);
    }
  }, [route.params?.lineNumber, route.params?.accountNo, performSearch]);

  useFocusEffect(
    useCallback(() => {
      if (!hasMountedFocusRef.current) {
        hasMountedFocusRef.current = true;
        return;
      }
      const { lineNo, accNo, hasAccount } = latestFocusStateRef.current;
      if (lineNo && accNo && hasAccount) {
        performSearch(lineNo, accNo, { silent: true });
      }
    }, [performSearch])
  );

  // Live calculation for Due Amount
  useEffect(() => {
    if (!accountDetails) return;
    const loanVal = parseFloat(loanAmount) || 0;
    const interestVal = parseFloat(interestAmount) || 0;
    const duesVal = parseInt(noOfDue, 10) || 0;
    if (duesVal > 0) {
      setDueAmount(Math.round((loanVal + interestVal) / duesVal).toString());
    } else {
      setDueAmount('');
    }
  }, [loanAmount, interestAmount, noOfDue, accountDetails]);

  // Live credit limit validation
  useEffect(() => {
    if (!accountDetails) return;
    const loanVal = parseFloat(loanAmount) || 0;
    const interestVal = parseFloat(interestAmount) || 0;
    const totalVal = loanVal + interestVal;
    if (accountDetails.creditLimit && totalVal > accountDetails.creditLimit) {
      setFieldErrors((prev) => ({
        ...prev,
        loanAmount: `Amount exceeds credit limit (₹${accountDetails.creditLimit}).`,
      }));
    } else {
      setFieldErrors((prev) => {
        if (!prev.loanAmount || !prev.loanAmount.includes('credit limit')) return prev;
        const { loanAmount: _, ...rest } = prev;
        return rest;
      });
    }
  }, [loanAmount, interestAmount, accountDetails]);

  const clearFieldError = (field) => {
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const handleOpenEditAddress = () => {
    if (!accountDetails?.customerCode && !accountDetails?.customerId && !accountDetails?.customer?.id) return;
    navigation.navigate('EditAddress', {
      addressItem: {
        id: accountDetails.customerId || accountDetails.customer?.id || accountDetails.customerCode,
        customerCode: accountDetails.customerCode,
        name: accountDetails.customerName || accountDetails.name,
        creditLimit: accountDetails.creditLimit,
      },
    });
  };

  const handleSaveChanges = async () => {
    if (!accountDetails) return;
    if (accountDetails.status !== 'ACTIVE') {
      Alert.alert('Not Allowed', 'Only active accounts can be edited.');
      return;
    }

    const errors = {};
    const accNum = parseInt(accountNo, 10);
    const loanVal = parseFloat(loanAmount);
    const interestVal = parseFloat(interestAmount);
    const duesVal = parseInt(noOfDue, 10);
    const dueVal = parseFloat(dueAmount);
    const procVal = parseFloat(processingAmount || '0');
    const overdueVal = parseInt(overDueDays || '100', 10);

    if (!accountNo || isNaN(accNum) || accNum < 1 || accNum > 999) {
      errors.accountNo = 'Account number must be between 1 and 999.';
    }
    if (!loanAmount || isNaN(loanVal) || loanVal <= 0) {
      errors.loanAmount = 'Loan Amount must be greater than 0.';
    }
    if (interestAmount === '' || isNaN(interestVal) || interestVal < 0) {
      errors.interestAmount = 'Interest Amount cannot be negative.';
    }
    if (!noOfDue || isNaN(duesVal) || duesVal <= 0) {
      errors.noOfDue = 'Number of Dues must be greater than 0.';
    }
    if (!dueAmount || isNaN(dueVal) || dueVal <= 0) {
      errors.dueAmount = 'Due Amount must be greater than 0.';
    }
    if (!isNaN(interestVal) && !isNaN(loanVal) && interestVal > loanVal) {
      errors.interestAmount = 'Interest amount cannot exceed loan amount.';
    }
    if (accountDetails.creditLimit && !isNaN(loanVal) && !isNaN(interestVal) && loanVal + interestVal > accountDetails.creditLimit) {
      errors.loanAmount = `Amount exceeds credit limit (₹${accountDetails.creditLimit}).`;
    }
    if (processingAmount !== '' && (isNaN(procVal) || procVal < 0)) {
      errors.processingAmount = 'Processing fee cannot be negative.';
    }
    if (!isNaN(procVal) && !isNaN(interestVal) && procVal > interestVal) {
      errors.processingAmount = 'Processing fee cannot exceed interest amount.';
    }
    if (overDueDays !== '' && (isNaN(overdueVal) || overdueVal <= 0)) {
      errors.overDueDays = 'Overdue days must be at least 1.';
    }
    if (loanType === 'Weekly' && !weeklyDay) {
      errors.weeklyDay = 'Please select a collection day.';
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      Alert.alert('Validation Error', 'Please correct the highlighted fields.');
      return;
    }

    try {
      setSubmitting(true);
      const payload = {
        accountNo: String(accNum),
        loanAmount: loanVal,
        interestAmount: interestVal,
        noOfDue: duesVal,
        dueAmount: dueVal,
        processingAmount: isNaN(procVal) ? 0 : procVal,
        overDueDays: isNaN(overdueVal) ? 100 : overdueVal,
        previousCustomerAcNo: previousCustomerAcNo.trim() || null,
        loanType,
        weeklyDay: loanType === 'Weekly' ? weeklyDay : null,
      };

      await updateLoanAccountRequest(accountDetails.id, payload);
      invalidateApiCache('/accounts');
      setAccountDetails((prev) => ({
        ...prev,
        ...payload,
        accountNo: accNum,
      }));
      Alert.alert('Success', 'Account details updated successfully!');
    } catch (err) {
      Alert.alert('Update Failed', formatApiErrorMessage(err, 'Failed to update account.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={tw`flex-1 bg-slate-50`}>
      <ScrollView contentContainerStyle={tw`p-4 pb-10`} keyboardShouldPersistTaps="handled">
        {/* Search Card (hidden when accessed directly from active customer list) */}
        {!isDirectFromList ? (
          <View style={tw`bg-white rounded-2xl border border-slate-200 p-4 mb-3`}>
            <View style={tw`flex-row items-center mb-3`}>
              <Search size={16} color="#0369a1" />
              <Text style={tw`text-xs font-bold uppercase text-slate-600 ml-1.5`}>{t('editAccount.findAccount')}</Text>
            </View>

            <Text style={tw`text-xs font-semibold text-slate-600 mb-1.5`}>{t('editAccount.lineNumber')}</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={tw`mb-3`}>
              <View style={tw`flex-row gap-2`}>
                {lines.map((line) => {
                  const ln = String(line.lineNumber ?? line.id);
                  const selected = searchLineNo === ln;
                  return (
                    <Pressable
                      key={ln}
                      onPress={() => {
                        setSearchLineNo(ln);
                        setSearchError('');
                        setAccountDetails(null);
                        clearFormFields();
                      }}
                      style={tw`px-3.5 py-2 rounded-xl border ${selected ? 'bg-sky-600 border-sky-600' : 'bg-slate-50 border-slate-200'}`}
                    >
                      <Text style={tw`text-xs font-bold ${selected ? 'text-white' : 'text-slate-700'}`}>
                        {t('openAccount.linePrefix')} {ln}{line.lineName ? ` - ${line.lineName}` : ''}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </ScrollView>

            <Text style={tw`text-xs font-semibold text-slate-600 mb-1`}>{t('openAccount.accountNumber')}</Text>
            <View style={tw`flex-row items-center gap-2`}>
              <TextInput
                value={searchAccountNo}
                onChangeText={(val) => {
                  setSearchAccountNo(val);
                  setSearchError('');
                }}
                placeholder="e.g. 101"
                placeholderTextColor="#94a3b8"
                keyboardType="numeric"
                onSubmitEditing={() => performSearch(searchLineNo, searchAccountNo)}
                style={tw`flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-800`}
              />
              <Pressable
                onPress={() => performSearch(searchLineNo, searchAccountNo)}
                disabled={searching}
                style={tw`flex-row items-center gap-1.5 bg-sky-600 rounded-xl px-4 py-2.5 ${searching ? 'opacity-60' : ''}`}
              >
                {searching ? <ActivityIndicator size="small" color="#ffffff" /> : <Search size={15} color="#ffffff" />}
                <Text style={tw`text-xs font-bold text-white`}>{t('editAccount.search')}</Text>
              </Pressable>
            </View>
            {searchError ? <Text style={tw`text-[11px] text-rose-600 font-semibold mt-1.5`}>{searchError}</Text> : null}
          </View>
        ) : searching && !accountDetails ? (
          <View style={tw`bg-white rounded-2xl border border-slate-200 p-6 mb-3 items-center justify-center`}>
            <ActivityIndicator size="small" color="#0369a1" />
            <Text style={tw`text-xs text-slate-500 mt-2`}>{t('editAccount.loadingDetails')}</Text>
          </View>
        ) : searchError && !accountDetails ? (
          <View style={tw`bg-rose-50 rounded-2xl border border-rose-200 p-4 mb-3`}>
            <Text style={tw`text-xs font-semibold text-rose-700`}>{searchError}</Text>
          </View>
        ) : null}

        {/* Account Summary */}
        {accountDetails ? (
          <>
            <View style={tw`bg-white rounded-2xl border border-slate-200/90 shadow-sm p-4 mb-3.5`}>
              <View style={tw`flex-row items-center justify-between pb-3 mb-3 border-b border-slate-100`}>
                <View style={tw`flex-row items-center`}>
                  <View style={tw`w-7 h-7 rounded-lg bg-sky-50 items-center justify-center mr-2`}>
                    <User size={15} color="#0369a1" />
                  </View>
                  <Text style={tw`text-xs font-bold uppercase tracking-wider text-slate-700`}>{t('editAccount.accountSummary')}</Text>
                </View>
                <View style={tw`px-2.5 py-1 rounded-full ${accountDetails.status === 'ACTIVE' ? 'bg-emerald-50 border border-emerald-200' : 'bg-rose-50 border border-rose-200'}`}>
                  <Text style={tw`text-[10px] font-extrabold tracking-wide ${accountDetails.status === 'ACTIVE' ? 'text-emerald-700' : 'text-rose-700'}`}>
                    {accountDetails.status || 'UNKNOWN'}
                  </Text>
                </View>
              </View>

              <View style={tw`flex-row gap-2.5 mb-2.5`}>
                <View style={tw`flex-1 bg-slate-50 rounded-xl p-3 border border-slate-200/80`}>
                  <Text style={tw`text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-0.5`}>{t('editAccount.customerName')}</Text>
                  <Text style={tw`text-base font-extrabold text-slate-900`} numberOfLines={2}>
                    {accountDetails.customerName || accountDetails.name || '-'}
                  </Text>
                </View>
                <View style={tw`w-24 bg-slate-50 rounded-xl p-3 border border-slate-200/80 justify-center`}>
                  <Text style={tw`text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-0.5`}>{t('editAccount.lineNo')}</Text>
                  <Text style={tw`text-sm font-extrabold text-slate-800`}>{t('openAccount.linePrefix')} {accountDetails.lineNumber || searchLineNo}</Text>
                </View>
              </View>

              <View style={tw`flex-row gap-2.5`}>
                <Pressable
                  onPress={() => handleOpenEditAddress()}
                  style={tw`flex-1 flex-row items-center justify-between bg-sky-50/70 rounded-xl p-2.5 border border-sky-200`}
                >
                  <View>
                    <Text style={tw`text-[10px] font-semibold uppercase text-sky-600 mb-0.5`}>{t('lines.customerIdLabel')}</Text>
                    <Text style={tw`text-xs font-extrabold text-sky-800`}>{accountDetails.customerCode || '-'}</Text>
                  </View>
                  <ChevronRight size={15} color="#0284c7" />
                </Pressable>

                <View style={tw`flex-1 bg-slate-50 rounded-xl p-2.5 border border-slate-200/80 justify-center`}>
                  <Text style={tw`text-[10px] font-semibold uppercase text-slate-500 mb-0.5`}>{t('openAccount.creditLimit')}</Text>
                  <Text style={tw`text-xs font-extrabold text-emerald-700`}>₹{accountDetails.creditLimit ?? '-'}</Text>
                </View>
              </View>

              {accountDetails.status !== 'ACTIVE' ? (
                <View style={tw`flex-row items-center gap-2 bg-rose-50 border border-rose-200 rounded-xl p-2.5 mt-3`}>
                  <AlertTriangle size={14} color="#be123c" />
                  <Text style={tw`text-[11px] font-semibold text-rose-700 flex-1`}>
                    {t('editAccount.onlyActiveEditable')}
                  </Text>
                </View>
              ) : null}
            </View>

            {/* Edit Form */}
            <View style={tw`bg-white rounded-2xl border border-slate-200/90 shadow-sm p-4 mb-4`}>
              <View style={tw`flex-row items-center pb-3 mb-3.5 border-b border-slate-100`}>
                <View style={tw`w-7 h-7 rounded-lg bg-sky-50 items-center justify-center mr-2`}>
                  <Edit3 size={15} color="#0369a1" />
                </View>
                <Text style={tw`text-xs font-bold uppercase tracking-wider text-slate-700`}>{t('editAccount.editAccountDetails')}</Text>
              </View>

              <View style={tw`flex-row gap-3 mb-3`}>
                <View style={tw`flex-1`}>
                  <Text style={tw`text-xs font-semibold text-slate-600 mb-1`}>{t('lines.dateLabel')}</Text>
                  <View style={tw`flex-row items-center bg-slate-100 border border-slate-200 rounded-xl px-3 py-2.5`}>
                    <Calendar size={13} color="#64748b" />
                    <Text style={tw`text-sm text-slate-500 ml-1.5`} numberOfLines={1}>
                      {accountDetails.openDate ? formatDateFull(accountDetails.openDate) : '-'}
                    </Text>
                  </View>
                </View>
                <View style={tw`flex-1`}>
                  <Text style={tw`text-xs font-semibold text-slate-600 mb-1`}>{t('openAccount.accountNumber')} *</Text>
                  <TextInput
                    value={accountNo}
                    editable={false}
                    keyboardType="numeric"
                    style={tw`bg-slate-100 border border-slate-200 rounded-xl px-3 py-2.5 text-sm text-slate-500`}
                  />
                  {fieldErrors.accountNo ? <Text style={tw`text-[11px] text-rose-600 mt-1`}>{fieldErrors.accountNo}</Text> : null}
                </View>
              </View>
              <View style={tw`mb-3`}>
                <Text style={tw`text-xs font-semibold text-slate-600 mb-1`}>{t('openAccount.loanAmount')} *</Text>
                <TextInput
                  value={loanAmount}
                  onChangeText={(val) => {
                    setLoanAmount(val);
                    clearFieldError('loanAmount');
                  }}
                  keyboardType="numeric"
                  style={tw`bg-slate-50 border ${fieldErrors.loanAmount ? 'border-rose-400' : 'border-slate-200'} rounded-xl px-3 py-2.5 text-sm text-slate-800`}
                />
                {fieldErrors.loanAmount ? <Text style={tw`text-[11px] text-rose-600 mt-1`}>{fieldErrors.loanAmount}</Text> : null}
              </View>

              <View style={tw`flex-row gap-3 mb-3`}>
                <View style={tw`flex-1`}>
                  <Text style={tw`text-xs font-semibold text-slate-600 mb-1`}>{t('openAccount.interestAmount')} *</Text>
                  <TextInput
                    value={interestAmount}
                    onChangeText={(val) => {
                      setInterestAmount(val);
                      clearFieldError('interestAmount');
                    }}
                    keyboardType="numeric"
                    style={tw`bg-slate-50 border ${fieldErrors.interestAmount ? 'border-rose-400' : 'border-slate-200'} rounded-xl px-3 py-2.5 text-sm text-slate-800`}
                  />
                  {fieldErrors.interestAmount ? <Text style={tw`text-[11px] text-rose-600 mt-1`}>{fieldErrors.interestAmount}</Text> : null}
                </View>
                <View style={tw`flex-1`}>
                  <Text style={tw`text-xs font-semibold text-slate-600 mb-1`}>{t('openAccount.noOfDues')} *</Text>
                  <TextInput
                    value={noOfDue}
                    onChangeText={(val) => {
                      setNoOfDue(val);
                      clearFieldError('noOfDue');
                    }}
                    keyboardType="numeric"
                    style={tw`bg-slate-50 border ${fieldErrors.noOfDue ? 'border-rose-400' : 'border-slate-200'} rounded-xl px-3 py-2.5 text-sm text-slate-800`}
                  />
                  {fieldErrors.noOfDue ? <Text style={tw`text-[11px] text-rose-600 mt-1`}>{fieldErrors.noOfDue}</Text> : null}
                </View>
              </View>

              <View style={tw`flex-row gap-3 mb-3`}>
                <View style={tw`flex-1`}>
                  <Text style={tw`text-xs font-semibold text-slate-600 mb-1`}>{t('openAccount.dueAmount')} *</Text>
                  <TextInput
                    value={dueAmount}
                    onChangeText={(val) => {
                      setDueAmount(val);
                      clearFieldError('dueAmount');
                    }}
                    keyboardType="numeric"
                    style={tw`bg-slate-50 border ${fieldErrors.dueAmount ? 'border-rose-400' : 'border-slate-200'} rounded-xl px-3 py-2.5 text-sm text-slate-800`}
                  />
                  {fieldErrors.dueAmount ? <Text style={tw`text-[11px] text-rose-600 mt-1`}>{fieldErrors.dueAmount}</Text> : null}
                </View>
                <View style={tw`flex-1`}>
                  <Text style={tw`text-xs font-semibold text-slate-600 mb-1`}>{t('openAccount.processingFee')}</Text>
                  <TextInput
                    value={processingAmount}
                    onChangeText={(val) => {
                      setProcessingAmount(val);
                      clearFieldError('processingAmount');
                    }}
                    keyboardType="numeric"
                    style={tw`bg-slate-50 border ${fieldErrors.processingAmount ? 'border-rose-400' : 'border-slate-200'} rounded-xl px-3 py-2.5 text-sm text-slate-800`}
                  />
                  {fieldErrors.processingAmount ? <Text style={tw`text-[11px] text-rose-600 mt-1`}>{fieldErrors.processingAmount}</Text> : null}
                </View>
              </View>

              <View style={tw`flex-row gap-3 mb-4`}>
                <View style={tw`flex-1`}>
                  <Text style={tw`text-xs font-semibold text-slate-600 mb-1`}>{t('openAccount.overdueDays')}</Text>
                  <TextInput
                    value={overDueDays}
                    onChangeText={(val) => {
                      setOverDueDays(val);
                      clearFieldError('overDueDays');
                    }}
                    keyboardType="numeric"
                    style={tw`bg-slate-50 border ${fieldErrors.overDueDays ? 'border-rose-400' : 'border-slate-200'} rounded-xl px-3 py-2.5 text-sm text-slate-800`}
                  />
                  {fieldErrors.overDueDays ? <Text style={tw`text-[11px] text-rose-600 mt-1`}>{fieldErrors.overDueDays}</Text> : null}
                </View>
                <View style={tw`flex-1`}>
                  <Text style={tw`text-xs font-semibold text-slate-600 mb-1`}>{t('openAccount.prevAccountNo')}</Text>
                  <TextInput
                    value={previousCustomerAcNo}
                    onChangeText={setPreviousCustomerAcNo}
                    placeholder={t('openAccount.optional')}
                    placeholderTextColor="#94a3b8"
                    style={tw`bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-sm text-slate-800`}
                  />
                </View>
              </View>

              <View style={tw`mb-4`}>
                <Text style={tw`text-xs font-semibold text-slate-600 mb-1.5`}>{t('openAccount.loanFrequency')}</Text>
                <View style={tw`flex-row gap-2`}>
                  {['Daily', 'Weekly', 'Monthly'].map((freq) => {
                    const selected = loanType === freq;
                    return (
                      <Pressable
                        key={freq}
                        onPress={() => setLoanType(freq)}
                        style={tw`flex-1 py-2.5 rounded-xl border items-center ${selected ? 'bg-sky-600 border-sky-600' : 'bg-slate-50 border-slate-200'}`}
                      >
                        <Text style={tw`text-xs font-bold ${selected ? 'text-white' : 'text-slate-700'}`}>{t(`openAccount.${freq.toLowerCase()}`)}</Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              {loanType === 'Weekly' ? (
                <View style={tw`mb-4`}>
                  <Text style={tw`text-xs font-semibold text-slate-600 mb-1.5`}>{t('openAccount.weeklyCollectionDay')} *</Text>
                  <View style={tw`flex-row flex-wrap gap-1.5`}>
                    {['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'].map((day) => {
                      const selected = weeklyDay === day;
                      return (
                        <Pressable
                          key={day}
                          onPress={() => {
                            setWeeklyDay(day);
                            clearFieldError('weeklyDay');
                          }}
                          style={tw`px-3 py-2 rounded-xl border ${selected ? 'bg-sky-600 border-sky-600' : 'bg-slate-50 border-slate-200'}`}
                        >
                          <Text style={tw`text-xs font-bold ${selected ? 'text-white' : 'text-slate-700'}`}>{t(`filterModal.${day.toLowerCase()}`)}</Text>
                        </Pressable>
                      );
                    })}
                  </View>
                  {fieldErrors.weeklyDay ? <Text style={tw`text-[11px] text-rose-600 mt-1`}>{fieldErrors.weeklyDay}</Text> : null}
                </View>
              ) : null}

              <Pressable
                onPress={handleSaveChanges}
                disabled={submitting || accountDetails.status !== 'ACTIVE'}
                style={tw`flex-row items-center justify-center gap-2 bg-sky-600 rounded-xl py-3.5 ${(submitting || accountDetails.status !== 'ACTIVE') ? 'opacity-50' : ''}`}
              >
                {submitting ? <ActivityIndicator size="small" color="#ffffff" /> : <Save size={16} color="#ffffff" />}
                <Text style={tw`text-sm font-bold text-white`}>{t('editAccount.saveChanges')}</Text>
              </Pressable>
            </View>
          </>
        ) : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
