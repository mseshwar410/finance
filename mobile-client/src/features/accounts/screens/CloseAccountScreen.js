import React, { useCallback, useMemo, useState, useEffect } from 'react';
import { ActivityIndicator, Alert, FlatList, Modal, Pressable, ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Activity, AlertTriangle, Calendar, Check, CheckCircle, CheckCircle2, ChevronDown, CreditCard, Hash, Lock, PlusCircle, RotateCcw, Search, X } from 'lucide-react-native';
import tw from 'twrnc';
import { closeLoanAccountRequest, fetchLinesRequest, formatApiErrorMessage, invalidateApiCache, reopenLoanAccountRequest, searchAccountRequest } from '../../../services/api/apiClient';
import DatePickerModal from '../../../shared/components/DatePickerModal';
import { formatCurrency, formatDateFull, getLocalDateString } from '../../../shared/utils/dateUtils';
import useAppStore from '../../../store/useAppStore';

const formatDDMMYYYY = (isoStr) => {
  if (!isoStr) return '—';
  const clean = String(isoStr).slice(0, 10);
  const parts = clean.split('-');
  if (parts.length === 3) return `${parts[2]}-${parts[1]}-${parts[0]}`;
  return clean;
};

const addDaysIso = (isoStr, days) => {
  if (!isoStr) return null;
  const d = new Date(String(isoStr).slice(0, 10));
  if (isNaN(d.getTime())) return null;
  d.setDate(d.getDate() + (Number(days) || 0));
  return getLocalDateString(d);
};

const LinePickerModal = React.memo(function LinePickerModal({ visible, lines, selectedLine, onSelect, onClose, isDark }) {
  const keyExtractor = useCallback((item) => String(item.lineNumber), []);
  const renderItem = useCallback(({ item }) => {
    const val = String(item.lineNumber);
    const active = String(selectedLine) === val;
    return (
      <TouchableOpacity
        onPress={() => onSelect(val)}
        style={tw`flex-row items-center justify-between px-3.5 py-3 rounded-xl mb-1 ${active ? (isDark ? 'bg-indigo-950/60' : 'bg-indigo-50') : ''}`}
      >
        <Text style={tw`text-xs font-bold ${active ? (isDark ? 'text-indigo-300' : 'text-indigo-700') : (isDark ? 'text-slate-200' : 'text-slate-700')}`}>
          Line #{item.lineNumber} — {item.lineName || ''}
        </Text>
        {active && <Check size={16} color={isDark ? '#818cf8' : '#4f46e5'} />}
      </TouchableOpacity>
    );
  }, [selectedLine, isDark, onSelect]);

  if (!visible) return null;

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onClose}>
      <Pressable onPress={onClose} style={tw`flex-1 justify-center items-center bg-black/60 px-5`}>
        <Pressable
          onPress={(e) => e.stopPropagation()}
          style={tw`w-full max-w-sm rounded-3xl border p-4 max-h-[70%] ${isDark ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-200'}`}
        >
          <View style={tw`flex-row items-center justify-between pb-3 mb-2 border-b ${isDark ? 'border-slate-800' : 'border-slate-100'}`}>
            <Text style={tw`text-sm font-black ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>Select Line</Text>
            <TouchableOpacity onPress={onClose} style={tw`w-7 h-7 rounded-full bg-rose-500 items-center justify-center`}>
              <X size={14} color="#ffffff" />
            </TouchableOpacity>
          </View>
          <FlatList data={lines} keyExtractor={keyExtractor} renderItem={renderItem} />
        </Pressable>
      </Pressable>
    </Modal>
  );
});

const SummaryRow = React.memo(function SummaryRow({ label, value, highlight = false, alert = false, isDark }) {
  return (
    <View style={tw`flex-row items-center justify-between py-2 border-b ${isDark ? 'border-slate-700/70' : 'border-slate-100'}`}>
      <Text style={tw`text-[11px] font-bold uppercase ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{label}</Text>
      <Text
        style={tw`text-xs font-black ${alert ? 'text-rose-600' : highlight ? 'text-emerald-600' : (isDark ? 'text-slate-100' : 'text-slate-800')}`}
      >
        {value}
      </Text>
    </View>
  );
});

export default function CloseAccountScreen() {
  const navigation = useNavigation();
  const theme = useAppStore((s) => s.theme);
  const setLineCustomers = useAppStore((s) => s.setLineCustomers);
  const isDark = theme === 'dark';
  const todayStr = getLocalDateString();

  const [lines, setLines] = useState([]);
  const [lineNo, setLineNo] = useState('');
  const [linePickerOpen, setLinePickerOpen] = useState(false);

  const [closeDate, setCloseDate] = useState(todayStr);
  const [datePickerOpen, setDatePickerOpen] = useState(false);

  const [accountNoSuffix, setAccountNoSuffix] = useState('');
  const [accountDetails, setAccountDetails] = useState(null);
  const [errors, setErrors] = useState({});
  const [searching, setSearching] = useState(false);

  const [adjType, setAdjType] = useState('discount'); // 'discount' | 'penalty'
  const [adjAmount, setAdjAmount] = useState('');

  const [modalStep, setModalStep] = useState(null); // null | 'CONFIRM' | 'POST_CLOSE'
  const [closedAccountSnapshot, setClosedAccountSnapshot] = useState(null);
  const [closing, setClosing] = useState(false);
  const [reopening, setReopening] = useState(false);

  useEffect(() => {
    fetchLinesRequest()
      .then((res) => {
        const list = Array.isArray(res) ? res : res?.data || [];
        setLines(list);
      })
      .catch(() => setLines([]));
  }, []);

  const resetForm = useCallback(() => {
    setLineNo('');
    setAccountNoSuffix('');
    setAccountDetails(null);
    setErrors({});
    setAdjType('discount');
    setAdjAmount('');
    setCloseDate(todayStr);
  }, [todayStr]);

  const handleSelectLine = useCallback((val) => {
    setLineNo(val);
    setAccountNoSuffix('');
    setAccountDetails(null);
    setErrors({});
    setAdjType('discount');
    setAdjAmount('');
    setCloseDate(todayStr);
    setLinePickerOpen(false);
  }, [todayStr]);

  const handleSearch = useCallback(async () => {
    if (!lineNo) {
      setErrors((p) => ({ ...p, lineNo: 'Select Line No first' }));
      return;
    }
    const trimmed = String(accountNoSuffix || '').trim();
    if (!trimmed) {
      setErrors((p) => ({ ...p, accountNo: 'Required' }));
      return;
    }
    const accNum = parseInt(trimmed, 10);
    if (isNaN(accNum) || accNum < 1 || accNum > 999) {
      setErrors({ accountNo: 'Account No must be between 1 and 999' });
      return;
    }

    setSearching(true);
    try {
      const raw = await searchAccountRequest(trimmed, lineNo, { skipCache: true });
      const res = raw?.data || raw;
      if (!res || (!res.id && !res.accountNo)) {
        throw new Error('Account not found.');
      }
      if (String(res.status || '').toUpperCase() !== 'ACTIVE') {
        setAccountDetails(null);
        setErrors({ accountNo: 'Account not active' });
        setAdjType('discount');
        setAdjAmount('');
        return;
      }
      setAccountDetails(res);
      if (res.accountNo) {
        setAccountNoSuffix(String(res.accountNo));
      }
      setErrors({});
      setAdjType('discount');
      setAdjAmount('');
    } catch (err) {
      setAccountDetails(null);
      setErrors({ accountNo: formatApiErrorMessage(err) || 'Account not found.' });
      setAdjType('discount');
      setAdjAmount('');
    } finally {
      setSearching(false);
    }
  }, [lineNo, accountNoSuffix]);

  const adjAmountNum = parseInt(adjAmount, 10) || 0;
  const totalLoan = accountDetails
    ? Number(accountDetails.loanAmount ?? 0) + Number(accountDetails.interestAmount ?? 0)
    : 0;
  const paidAmountVal = Number(accountDetails?.paidAmount ?? 0);
  const balanceVal = accountDetails ? totalLoan - paidAmountVal : 0;
  const adjustedBalance = adjType === 'discount'
    ? Math.max(0, balanceVal - adjAmountNum)
    : balanceVal + adjAmountNum;

  const openDateStr = formatDDMMYYYY(accountDetails?.openDate);
  const expectedCloseIso = addDaysIso(accountDetails?.openDate, accountDetails?.noOfDue);
  const expectedCloseDateStr = formatDDMMYYYY(expectedCloseIso);

  const handleConfirmClose = useCallback(async () => {
    if (!accountDetails?.id) return;
    setClosing(true);
    try {
      const payload = { closedDate: closeDate };
      if (adjAmountNum > 0) {
        if (adjType === 'discount') payload.discount = adjAmountNum;
        else payload.penalty = adjAmountNum;
      }
      await closeLoanAccountRequest(accountDetails.id, payload);
      invalidateApiCache();
      if (lineNo) setLineCustomers(Number(lineNo), []);
      const snapshot = { ...accountDetails, closedDate: closeDate };
      setClosedAccountSnapshot(snapshot);
      setModalStep('POST_CLOSE');
    } catch (err) {
      Alert.alert('Close Failed', formatApiErrorMessage(err));
    } finally {
      setClosing(false);
    }
  }, [accountDetails, closeDate, adjAmountNum, adjType, lineNo, setLineCustomers]);

  const handleReopenFromModal = useCallback(async () => {
    if (!closedAccountSnapshot?.id) return;
    setReopening(true);
    try {
      await reopenLoanAccountRequest(closedAccountSnapshot.id);
      invalidateApiCache();
      if (lineNo) setLineCustomers(Number(lineNo), []);
      Alert.alert('Success', `Account #${closedAccountSnapshot.accountNo} reopened successfully!`);
      setModalStep(null);
      setClosedAccountSnapshot(null);
      resetForm();
    } catch (err) {
      Alert.alert('Reopen Failed', formatApiErrorMessage(err));
    } finally {
      setReopening(false);
    }
  }, [closedAccountSnapshot, lineNo, setLineCustomers, resetForm]);

  const handleNewFromModal = useCallback(() => {
    const snap = closedAccountSnapshot;
    setModalStep(null);
    setClosedAccountSnapshot(null);
    resetForm();
    if (!snap) return;
    navigation.navigate('OpenAccount', {
      accountType: 'RENEWAL',
      customerCode: snap.customerCode || snap.customerId || snap.customer?.customerCode || '',
      lineNumber: snap.lineNumber || snap.lineNo || lineNo,
      accountNo: String(snap.accountNo || ''),
      renewalAccount: {
        ...snap,
        closedDate: closeDate,
      },
    });
  }, [closedAccountSnapshot, resetForm, navigation, lineNo, closeDate]);

  const handleFinishClose = useCallback(() => {
    setModalStep(null);
    setClosedAccountSnapshot(null);
    resetForm();
  }, [resetForm]);

  const selectedLineLabel = useMemo(() => {
    const found = lines.find((l) => String(l.lineNumber) === String(lineNo));
    return found ? `Line #${found.lineNumber} (${found.lineName || ''})` : 'Select Line';
  }, [lines, lineNo]);

  return (
    <View style={tw`flex-1 ${isDark ? 'bg-slate-900' : 'bg-slate-50'}`}>
      <ScrollView contentContainerStyle={tw`p-4 pb-10`} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        {/* Search & Inputs Card */}
        <View style={tw`rounded-2xl border p-4 mb-4 ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'} shadow-sm`}>
          <View style={tw`flex-row items-center gap-2.5 pb-3 mb-3 border-b ${isDark ? 'border-slate-700' : 'border-slate-100'}`}>
            <View style={tw`w-9 h-9 rounded-xl bg-rose-500/15 items-center justify-center`}>
              <Lock size={18} color="#e11d48" />
            </View>
            <View style={tw`flex-1`}>
              <Text style={tw`text-sm font-black ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>Close Account</Text>
              <Text style={tw`text-[11px] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                Verify balance and close active loan account
              </Text>
            </View>
          </View>

          {/* Line No & Close Date */}
          <View style={tw`flex-row gap-2.5 mb-3`}>
            <View style={tw`flex-1 min-w-0`}>
              <View style={tw`flex-row items-center gap-1 mb-1`}>
                <Hash size={11} color="#64748b" />
                <Text style={tw`text-[11px] font-bold ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>Line No *</Text>
              </View>
              <TouchableOpacity
                onPress={() => setLinePickerOpen(true)}
                style={tw`flex-row items-center justify-between px-3 py-2.5 rounded-xl border ${errors.lineNo ? 'border-rose-400 bg-rose-50/40' : (isDark ? 'bg-slate-900 border-slate-700' : 'bg-slate-50 border-slate-200')}`}
              >
                <Text style={tw`text-xs font-bold flex-1 mr-1 ${lineNo ? (isDark ? 'text-slate-100' : 'text-slate-800') : 'text-slate-400'}`} numberOfLines={1}>
                  {selectedLineLabel}
                </Text>
                <ChevronDown size={14} color="#64748b" />
              </TouchableOpacity>
              {!!errors.lineNo && <Text style={tw`text-[10px] text-rose-500 mt-1`}>{errors.lineNo}</Text>}
            </View>

            <View style={tw`flex-1 min-w-0`}>
              <View style={tw`flex-row items-center gap-1 mb-1`}>
                <Calendar size={11} color="#64748b" />
                <Text style={tw`text-[11px] font-bold ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>Close Date *</Text>
              </View>
              <TouchableOpacity
                onPress={() => setDatePickerOpen(true)}
                style={tw`flex-row items-center justify-between px-3 py-2.5 rounded-xl border ${isDark ? 'bg-slate-900 border-slate-700' : 'bg-slate-50 border-slate-200'}`}
              >
                <Text style={tw`text-xs font-bold ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>
                  {formatDateFull(closeDate)}
                </Text>
                <Calendar size={14} color="#6366f1" />
              </TouchableOpacity>
            </View>
          </View>

          {/* Account No + Search (Symmetrical 2-col row) */}
          <View style={tw`flex-row gap-2.5 items-start`}>
            <View style={tw`flex-1 min-w-0`}>
              <View style={tw`flex-row items-center gap-1 mb-1`}>
                <CreditCard size={11} color="#64748b" />
                <Text style={tw`text-[11px] font-bold ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>Account No *</Text>
              </View>
              <TextInput
                value={accountNoSuffix}
                editable={Boolean(lineNo)}
                maxLength={3}
                placeholder={lineNo ? 'e.g. 7' : 'Select Line No first'}
                placeholderTextColor="#94a3b8"
                keyboardType="number-pad"
                onChangeText={(val) => {
                  setAccountNoSuffix((val || '').replace(/\D/g, ''));
                  setErrors((p) => ({ ...p, accountNo: undefined }));
                  setAccountDetails(null);
                }}
                onSubmitEditing={handleSearch}
                style={tw`w-full px-3 py-2.5 rounded-xl border text-xs font-bold ${!lineNo ? 'opacity-50' : ''} ${errors.accountNo ? 'border-rose-400 bg-rose-50/40' : (isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-800')}`}
              />
              {!!errors.accountNo && <Text style={tw`text-[11px] text-rose-500 mt-1`}>{errors.accountNo}</Text>}
            </View>

            <View style={tw`flex-1 min-w-0`}>
              <Text style={tw`text-[11px] font-bold mb-1 opacity-0`}>Search</Text>
              <TouchableOpacity
                onPress={handleSearch}
                disabled={searching || !lineNo}
                style={tw`w-full py-2.5 px-3 rounded-xl border border-indigo-600 bg-indigo-600 flex-row items-center justify-center gap-1.5 ${searching || !lineNo ? 'opacity-50' : ''}`}
              >
                {searching ? <ActivityIndicator size="small" color="#ffffff" /> : <Search size={15} color="#ffffff" />}
                <Text style={tw`text-xs font-black text-white uppercase`}>Search</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {accountDetails ? (
          <View style={tw`gap-3`}>
            {/* Status Banner */}
            <View style={tw`rounded-2xl border p-3.5 flex-row items-start gap-2.5 ${isDark ? 'bg-amber-950/30 border-amber-800/60' : 'bg-amber-50 border-amber-200'}`}>
              <Activity size={17} color="#d97706" style={tw`mt-0.5`} />
              <View style={tw`flex-1`}>
                <View style={tw`flex-row items-center gap-2 flex-wrap`}>
                  <Text style={tw`text-xs font-black ${isDark ? 'text-amber-300' : 'text-amber-900'}`}>
                    Account Status:
                  </Text>
                  <View style={tw`px-2.5 py-0.5 rounded-full border ${isDark ? 'bg-emerald-950/80 border-emerald-600' : 'bg-emerald-100 border-emerald-300'}`}>
                    <Text style={tw`text-[11px] font-black uppercase tracking-wider ${isDark ? 'text-emerald-300' : 'text-emerald-700'}`}>
                      {accountDetails.status}
                    </Text>
                  </View>
                </View>
                <Text style={tw`text-[11px] mt-1 ${isDark ? 'text-amber-200/80' : 'text-amber-800'}`}>
                  Verify that the customer has cleared all pending dues before executing closure.
                </Text>
              </View>
            </View>

            {/* Summary Card */}
            <View style={tw`rounded-2xl border p-4 ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'}`}>
              <SummaryRow label="Customer Name" value={accountDetails.customerName || accountDetails.customerCode || '—'} isDark={isDark} />
              <SummaryRow label="Account Number" value={`#${accountDetails.accountNo}`} isDark={isDark} />
              <SummaryRow label="Line Number" value={`Line ${accountDetails.lineNumber}`} isDark={isDark} />
              <View style={tw`flex-row py-2 border-b ${isDark ? 'border-slate-700/70' : 'border-slate-100'}`}>
                <View style={tw`flex-1`}>
                  <Text style={tw`text-[10px] font-bold uppercase ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Open Date</Text>
                  <Text style={tw`text-xs font-bold mt-0.5 ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>{openDateStr}</Text>
                </View>
                <View style={tw`flex-1 items-end`}>
                  <Text style={tw`text-[10px] font-bold uppercase ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Due End Date</Text>
                  <Text style={tw`text-xs font-bold mt-0.5 ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>{expectedCloseDateStr}</Text>
                </View>
              </View>
              <SummaryRow label="Total Loan Amount" value={formatCurrency(totalLoan)} isDark={isDark} />
              <SummaryRow label="Paid Amount" value={formatCurrency(paidAmountVal)} highlight isDark={isDark} />
              <SummaryRow label="Balance Amount" value={formatCurrency(balanceVal)} alert={balanceVal > 0} isDark={isDark} />
            </View>

            {/* Closure Settlement Settings */}
            <View style={tw`rounded-2xl border p-4 ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'}`}>
              <Text style={tw`text-xs font-black uppercase mb-2.5 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                Closure Settings
              </Text>
              <View style={tw`flex-row gap-2 mb-3`}>
                {[
                  { key: 'discount', label: 'Discount (Reduction)' },
                  { key: 'penalty', label: 'Penalty (Addition)' },
                ].map((opt) => {
                  const active = adjType === opt.key;
                  return (
                    <TouchableOpacity
                      key={opt.key}
                      onPress={() => {
                        setAdjType(opt.key);
                        setAdjAmount('');
                      }}
                      style={tw`flex-1 py-2.5 px-2 rounded-xl border items-center ${active ? 'bg-indigo-600 border-indigo-600' : (isDark ? 'bg-slate-900 border-slate-700' : 'bg-slate-50 border-slate-200')}`}
                    >
                      <Text style={tw`text-[11px] font-extrabold ${active ? 'text-white' : (isDark ? 'text-slate-300' : 'text-slate-700')}`}>
                        {opt.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={tw`text-[10px] font-bold uppercase mb-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                Adjustment Amount (₹)
              </Text>
              <TextInput
                value={adjAmount}
                onChangeText={(val) => setAdjAmount((val || '').replace(/\D/g, ''))}
                placeholder="0"
                placeholderTextColor="#94a3b8"
                keyboardType="number-pad"
                style={tw`px-3 py-2.5 rounded-xl border text-xs font-black ${isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-900'}`}
              />

              {adjAmountNum > 0 && (
                <View style={tw`flex-row items-center justify-between pt-3 mt-3 border-t ${isDark ? 'border-slate-700' : 'border-slate-100'}`}>
                  <Text style={tw`text-xs font-bold uppercase ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Adjusted Balance:</Text>
                  <Text style={tw`text-sm font-black ${adjustedBalance > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                    {formatCurrency(adjustedBalance)}
                  </Text>
                </View>
              )}
            </View>

            <TouchableOpacity
              onPress={() => setModalStep('CONFIRM')}
              disabled={closing}
              style={tw`py-3.5 rounded-2xl bg-rose-600 flex-row items-center justify-center gap-2 shadow-sm ${closing ? 'opacity-60' : ''}`}
            >
              <Lock size={16} color="#ffffff" />
              <Text style={tw`text-sm font-black text-white uppercase`}>Close Account</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={tw`py-12 items-center rounded-2xl border-2 border-dashed ${isDark ? 'border-slate-700 bg-slate-800/40' : 'border-slate-200 bg-white'}`}>
            <Lock size={26} color="#94a3b8" />
            <Text style={tw`text-sm font-bold mt-2.5 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>No Account Selected</Text>
            <Text style={tw`text-xs text-center mt-1 px-6 ${isDark ? 'text-slate-400' : 'text-slate-400'}`}>
              Choose a Line No, enter the Account No and tap Search to verify balance and close.
            </Text>
          </View>
        )}
      </ScrollView>

      {/* Confirm Closure Modal */}
      {modalStep === 'CONFIRM' && (
        <Modal visible transparent animationType="none" onRequestClose={() => setModalStep(null)}>
          <Pressable onPress={() => setModalStep(null)} style={tw`flex-1 justify-center items-center bg-black/60 px-5`}>
            <Pressable
              onPress={(e) => e.stopPropagation()}
              style={tw`w-full max-w-sm rounded-3xl border p-5 ${isDark ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-200'}`}
            >
              <View style={tw`flex-row items-center justify-between pb-3 border-b ${isDark ? 'border-slate-800' : 'border-slate-100'}`}>
                <View style={tw`flex-row items-center gap-2`}>
                  <AlertTriangle size={18} color="#e11d48" />
                  <Text style={tw`text-sm font-black ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>Confirm Closure</Text>
                </View>
                <TouchableOpacity onPress={() => setModalStep(null)}>
                  <X size={18} color="#64748b" />
                </TouchableOpacity>
              </View>

              <Text style={tw`text-xs mt-3 leading-relaxed ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                Are you sure you want to close account #{accountDetails?.accountNo} on {formatDateFull(closeDate)}?
              </Text>

              {balanceVal > 0 ? (
                <View style={tw`mt-3 p-3 rounded-xl border ${isDark ? 'bg-rose-950/40 border-rose-800/60' : 'bg-rose-50 border-rose-200'}`}>
                  <Text style={tw`text-[11px] font-black text-rose-600 uppercase`}>Warning: Pending Balance</Text>
                  <Text style={tw`text-xs font-semibold mt-0.5 ${isDark ? 'text-rose-200' : 'text-rose-700'}`}>
                    Pending balance of {formatCurrency(balanceVal)} will be written off upon closure.
                  </Text>
                </View>
              ) : (
                <View style={tw`mt-3 p-3 rounded-xl border flex-row items-center gap-2 ${isDark ? 'bg-emerald-950/40 border-emerald-800/60' : 'bg-emerald-50 border-emerald-200'}`}>
                  <CheckCircle size={16} color="#10b981" />
                  <Text style={tw`text-xs font-bold flex-1 ${isDark ? 'text-emerald-200' : 'text-emerald-700'}`}>
                    All dues are settled. Safe to close.
                  </Text>
                </View>
              )}

              <View style={tw`flex-row gap-2.5 mt-4`}>
                <TouchableOpacity
                  onPress={() => setModalStep(null)}
                  style={tw`flex-1 py-2.5 rounded-xl border ${isDark ? 'border-slate-700 bg-slate-800' : 'border-slate-300 bg-slate-50'} items-center`}
                >
                  <Text style={tw`text-xs font-bold ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={handleConfirmClose}
                  disabled={closing}
                  style={tw`flex-1 py-2.5 rounded-xl bg-rose-600 flex-row items-center justify-center gap-1.5 ${closing ? 'opacity-60' : ''}`}
                >
                  {closing && <ActivityIndicator size="small" color="#ffffff" />}
                  <Text style={tw`text-xs font-black text-white`}>Confirm Close</Text>
                </TouchableOpacity>
              </View>
            </Pressable>
          </Pressable>
        </Modal>
      )}

      {/* Post-Closure Options Modal */}
      {modalStep === 'POST_CLOSE' && closedAccountSnapshot && (
        <Modal visible transparent animationType="none" onRequestClose={handleFinishClose}>
          <View style={tw`flex-1 justify-center items-center bg-black/60 px-5`}>
            <View style={tw`w-full max-w-sm rounded-3xl border p-5 ${isDark ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-200'}`}>
              <View style={tw`flex-row items-center justify-between pb-3 border-b ${isDark ? 'border-slate-800' : 'border-slate-100'}`}>
                <View style={tw`flex-row items-center gap-2`}>
                  <CheckCircle2 size={20} color="#10b981" />
                  <View>
                    <Text style={tw`text-sm font-black ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>Account Closed</Text>
                    <Text style={tw`text-[11px] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                      Account #{closedAccountSnapshot.accountNo} closed
                    </Text>
                  </View>
                </View>
                <TouchableOpacity onPress={handleFinishClose}>
                  <X size={18} color="#64748b" />
                </TouchableOpacity>
              </View>

              <View style={tw`mt-3 p-3 rounded-2xl border ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-slate-50 border-slate-200'} gap-1`}>
                <Text style={tw`text-xs font-bold ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>
                  Customer: {closedAccountSnapshot.customerName || closedAccountSnapshot.customerCode}
                </Text>
                <Text style={tw`text-xs font-bold text-emerald-600`}>
                  Total Settled: {formatCurrency(closedAccountSnapshot.paidAmount || (closedAccountSnapshot.loanAmount + (closedAccountSnapshot.interestAmount || 0)))}
                </Text>
              </View>

              <View style={tw`gap-2.5 mt-4`}>
                <TouchableOpacity
                  onPress={handleReopenFromModal}
                  disabled={reopening}
                  style={tw`py-3 rounded-xl bg-amber-600 flex-row items-center justify-center gap-2 ${reopening ? 'opacity-60' : ''}`}
                >
                  {reopening ? <ActivityIndicator size="small" color="#ffffff" /> : <RotateCcw size={15} color="#ffffff" />}
                  <Text style={tw`text-xs font-black text-white uppercase`}>Reopen Account</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={handleNewFromModal}
                  style={tw`py-3 rounded-xl bg-blue-600 flex-row items-center justify-center gap-2`}
                >
                  <PlusCircle size={15} color="#ffffff" />
                  <Text style={tw`text-xs font-black text-white uppercase`}>New Loan (Renewal)</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={handleFinishClose}
                  style={tw`py-2.5 rounded-xl border ${isDark ? 'border-slate-700 bg-slate-800' : 'border-slate-300 bg-slate-50'} items-center`}
                >
                  <Text style={tw`text-xs font-bold ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>Done (Keep Closed)</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      )}

      <LinePickerModal
        visible={linePickerOpen}
        lines={lines}
        selectedLine={lineNo}
        onSelect={handleSelectLine}
        onClose={() => setLinePickerOpen(false)}
        isDark={isDark}
      />

      <DatePickerModal
        visible={datePickerOpen}
        selectedDate={closeDate}
        maxDate={todayStr}
        allowFuture={false}
        onSelectDate={(d) => setCloseDate(d)}
        onClose={() => setDatePickerOpen(false)}
        isDark={isDark}
      />
    </View>
  );
}
