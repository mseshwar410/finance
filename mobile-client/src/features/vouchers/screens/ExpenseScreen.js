import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Modal, Pressable, RefreshControl, ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Banknote, Calendar, Check, ChevronDown, Coins, Edit2, Plus, RefreshCw, Save, Search, Settings, Trash2, TrendingDown, TrendingUp, X } from 'lucide-react-native';
import tw from 'twrnc';
import { addVoucherRequest, createExpenseMasterRequest, deleteVoucherRequest, fetchCashInHandRequest, fetchExpenseMastersRequest, fetchLinesRequest, fetchUsersRequest, fetchVouchersRequest, formatApiErrorMessage, saveCashInHandRequest, updateExpenseMasterRequest, updateVoucherRequest } from '../../../services/api/apiClient';
import DatePickerModal from '../../../shared/components/DatePickerModal';
import { formatCurrency, formatDateFull, getLocalDateString } from '../../../shared/utils/dateUtils';
import useAppStore from '../../../store/useAppStore';

const PAYMENT_CATEGORIES = [
  { value: 'LINE_VOUCHER', label: 'Line Voucher' },
  { value: 'EMPLOYEE_VOUCHER', label: 'Employee Voucher' },
  { value: 'EXPENSE_VOUCHER', label: 'Expense Voucher' },
  { value: 'LINE_MINUS_VOUCHER', label: 'Line Minus Voucher' },
  { value: 'LINE_RETURN_VOUCHER', label: 'Line Return Voucher' },
];

const RECEIPT_CATEGORIES = [
  { value: 'LINE_INVESTMENT_VOUCHER', label: 'Line Investment Voucher' },
  { value: 'LINE_VOUCHER', label: 'Line Voucher' },
  { value: 'EMPLOYEE_VOUCHER', label: 'Employee Voucher' },
  { value: 'LINE_PLUS_VOUCHER', label: 'Line Plus Voucher' },
];

const LINE_CATEGORIES = [
  'LINE_VOUCHER',
  'LINE_RETURN_VOUCHER',
  'LINE_MINUS_VOUCHER',
  'LINE_INVESTMENT_VOUCHER',
  'LINE_PLUS_VOUCHER',
  'EXPENSE_VOUCHER',
];

const EMPLOYEE_CATEGORIES = [
  'EMPLOYEE_VOUCHER',
  'LINE_VOUCHER',
  'LINE_RETURN_VOUCHER',
  'LINE_INVESTMENT_VOUCHER',
];

const DENOMINATIONS = [
  { value: 2000, label: '2000 ×' },
  { value: 500, label: '500 ×' },
  { value: 200, label: '200 ×' },
  { value: 100, label: '100 ×' },
  { value: 50, label: '50 ×' },
  { value: 20, label: '20 ×' },
  { value: 10, label: '10 ×' },
  { value: 1, label: '1 ×' },
];

const OptionPickerModal = React.memo(function OptionPickerModal({ visible, title, options, selectedValue, onSelect, onClose, isDark }) {
  const keyExtractor = useCallback((item, idx) => `${item.value}-${idx}`, []);
  const renderItem = useCallback(({ item }) => {
    const active = String(selectedValue) === String(item.value);
    return (
      <TouchableOpacity
        onPress={() => onSelect(item.value)}
        style={tw`flex-row items-center justify-between px-3.5 py-3 rounded-xl mb-1 ${active ? (isDark ? 'bg-indigo-950/60' : 'bg-indigo-50') : ''}`}
      >
        <Text style={tw`text-xs font-bold flex-1 mr-2 ${active ? (isDark ? 'text-indigo-300' : 'text-indigo-700') : (isDark ? 'text-slate-200' : 'text-slate-700')}`}>
          {item.label}
        </Text>
        {active && <Check size={16} color={isDark ? '#818cf8' : '#4f46e5'} />}
      </TouchableOpacity>
    );
  }, [selectedValue, isDark, onSelect]);

  if (!visible) return null;

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onClose}>
      <Pressable onPress={onClose} style={tw`flex-1 justify-center items-center bg-black/60 px-5`}>
        <Pressable
          onPress={(e) => e.stopPropagation()}
          style={tw`w-full max-w-sm rounded-3xl border p-4 max-h-[70%] ${isDark ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-200'}`}
        >
          <View style={tw`flex-row items-center justify-between pb-3 mb-2 border-b ${isDark ? 'border-slate-800' : 'border-slate-100'}`}>
            <Text style={tw`text-sm font-black ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>{title}</Text>
            <TouchableOpacity onPress={onClose} style={tw`w-7 h-7 rounded-full bg-rose-500 items-center justify-center`}>
              <X size={14} color="#ffffff" />
            </TouchableOpacity>
          </View>
          <FlatList
            data={options}
            keyExtractor={keyExtractor}
            renderItem={renderItem}
            ListEmptyComponent={
              <Text style={tw`text-xs text-center py-6 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                No options available.
              </Text>
            }
          />
        </Pressable>
      </Pressable>
    </Modal>
  );
});

export default function ExpenseScreen() {
  const theme = useAppStore((s) => s.theme);
  const isDark = theme === 'dark';
  const todayStr = getLocalDateString();

  const [activeTab, setActiveTab] = useState('VOUCHER'); // 'VOUCHER' | 'MASTER' | 'CASH'

  const [lines, setLines] = useState([]);
  const [users, setUsers] = useState([]);
  const [expenseMasters, setExpenseMasters] = useState([]);

  // Shared Picker Modal State
  const [pickerConfig, setPickerConfig] = useState({ visible: false, title: '', options: [], selectedValue: '', onSelect: null });

  const openPicker = useCallback((title, options, selectedValue, onSelect) => {
    setPickerConfig({ visible: true, title, options, selectedValue, onSelect });
  }, []);

  const closePicker = useCallback(() => {
    setPickerConfig((prev) => ({ ...prev, visible: false }));
  }, []);

  // ─── VOUCHER TAB STATE ──────────────────────────────────────────────────────
  const [vouchers, setVouchers] = useState([]);
  const [loadingVouchers, setLoadingVouchers] = useState(false);
  const [savingVoucher, setSavingVoucher] = useState(false);
  const [editingVoucherId, setEditingVoucherId] = useState(null);
  const [voucherType, setVoucherType] = useState('RECEIPT');
  const [category, setCategory] = useState('');
  const [voucherDate, setVoucherDate] = useState(todayStr);
  const [voucherDatePickerOpen, setVoucherDatePickerOpen] = useState(false);
  const [amount, setAmount] = useState('');
  const [remarks, setRemarks] = useState('');
  const [vLineNumber, setVLineNumber] = useState('');
  const [vEmployeeId, setVEmployeeId] = useState('');
  const [vExpenseId, setVExpenseId] = useState('');

  // ─── EXPENSE MASTER TAB STATE ───────────────────────────────────────────────
  const [masterLineNumber, setMasterLineNumber] = useState('');
  const [masterExpenseName, setMasterExpenseName] = useState('');
  const [masterSearch, setMasterSearch] = useState('');
  const [savingMaster, setSavingMaster] = useState(false);
  const [updatingMasterId, setUpdatingMasterId] = useState(null);
  const [loadingMasters, setLoadingMasters] = useState(false);

  // ─── CASH IN HAND TAB STATE ─────────────────────────────────────────────────
  const [cashLineNo, setCashLineNo] = useState('');
  const [cashDate, setCashDate] = useState(todayStr);
  const [cashDatePickerOpen, setCashDatePickerOpen] = useState(false);
  const [counts, setCounts] = useState(() =>
    DENOMINATIONS.reduce((acc, d) => {
      acc[d.value] = '';
      return acc;
    }, {})
  );
  const [bankAmount, setBankAmount] = useState('');
  const [loadingCash, setLoadingCash] = useState(false);
  const [savingCash, setSavingCash] = useState(false);

  // Initial shared lookups
  const loadSharedData = useCallback(async () => {
    try {
      const [linesRes, usersRes, mastersRes] = await Promise.all([
        fetchLinesRequest().catch(() => []),
        fetchUsersRequest().catch(() => []),
        fetchExpenseMastersRequest().catch(() => []),
      ]);
      const lineList = Array.isArray(linesRes) ? linesRes : linesRes?.data || [];
      const userList = Array.isArray(usersRes) ? usersRes : usersRes?.data || [];
      const masterList = Array.isArray(mastersRes) ? mastersRes : mastersRes?.data || [];
      setLines(lineList);
      setUsers(userList);
      setExpenseMasters(masterList);
      if (lineList.length > 0) {
        setCashLineNo((prev) => prev || String(lineList[0].lineNumber));
      }
    } catch (_) { }
  }, []);

  const loadTodayVouchers = useCallback(async () => {
    setLoadingVouchers(true);
    try {
      const res = await fetchVouchersRequest({ dateFrom: todayStr, dateTo: todayStr }, { skipCache: true });
      const list = Array.isArray(res) ? res : res?.data || [];
      setVouchers(list);
    } catch (_) {
      setVouchers([]);
    } finally {
      setLoadingVouchers(false);
    }
  }, [todayStr]);

  const loadMasters = useCallback(async () => {
    setLoadingMasters(true);
    try {
      const res = await fetchExpenseMastersRequest({ skipCache: true });
      const list = Array.isArray(res) ? res : res?.data || [];
      setExpenseMasters(list);
    } catch (_) { } finally {
      setLoadingMasters(false);
    }
  }, []);

  useEffect(() => {
    loadSharedData();
    loadTodayVouchers();
  }, [loadSharedData, loadTodayVouchers]);

  // Load Cash in Hand when line or date changes
  useEffect(() => {
    if (activeTab !== 'CASH' || !cashLineNo || !cashDate) return;
    let cancelled = false;
    setLoadingCash(true);
    fetchCashInHandRequest(cashLineNo, cashDate, { skipCache: true })
      .then((res) => {
        if (cancelled) return;
        const entry = res?.data || res;
        if (entry && (entry.c2000 !== undefined || entry.bankAmount !== undefined)) {
          setCounts({
            2000: entry.c2000 > 0 ? String(entry.c2000) : '',
            500: entry.c500 > 0 ? String(entry.c500) : '',
            200: entry.c200 > 0 ? String(entry.c200) : '',
            100: entry.c100 > 0 ? String(entry.c100) : '',
            50: entry.c50 > 0 ? String(entry.c50) : '',
            20: entry.c20 > 0 ? String(entry.c20) : '',
            10: entry.c10 > 0 ? String(entry.c10) : '',
            1: entry.c1 > 0 ? String(entry.c1) : '',
          });
          setBankAmount(entry.bankAmount > 0 ? String(entry.bankAmount) : '');
        } else {
          setCounts(
            DENOMINATIONS.reduce((acc, d) => {
              acc[d.value] = '';
              return acc;
            }, {})
          );
          setBankAmount('');
        }
      })
      .catch(() => { })
      .finally(() => {
        if (!cancelled) setLoadingCash(false);
      });
    return () => {
      cancelled = true;
    };
  }, [activeTab, cashLineNo, cashDate]);

  // Derived Options
  const lineOptions = useMemo(
    () => lines.map((l) => ({ value: String(l.lineNumber), label: `Line #${l.lineNumber} — ${l.lineName || ''}` })),
    [lines]
  );

  const lineLookup = useMemo(() => {
    const map = {};
    lines.forEach((l) => {
      map[l.lineNumber] = l.lineName;
    });
    return map;
  }, [lines]);

  const activeEmployees = useMemo(
    () => users.filter((u) => (u.status || 'ACTIVE') === 'ACTIVE').map((u) => ({ value: String(u.id), label: u.name || u.username || `User #${u.id}` })),
    [users]
  );

  const categoriesForType = voucherType === 'RECEIPT' ? RECEIPT_CATEGORIES : PAYMENT_CATEGORIES;
  const showLineField = LINE_CATEGORIES.includes(category);
  const showEmployeeField = EMPLOYEE_CATEGORIES.includes(category);
  const showExpenseField = category === 'EXPENSE_VOUCHER';

  const activeExpenseOptions = useMemo(() => {
    let list = expenseMasters.filter((e) => e.status === 'ACTIVE');
    if (vLineNumber) {
      list = list.filter((e) => Number(e.lineNumber) === Number(vLineNumber));
    }
    return list.map((e) => ({ value: String(e.id), label: e.expenseName }));
  }, [expenseMasters, vLineNumber]);

  const resetVoucherForm = useCallback(() => {
    setEditingVoucherId(null);
    setVoucherType('RECEIPT');
    setCategory('');
    setVoucherDate(todayStr);
    setAmount('');
    setRemarks('');
    setVLineNumber('');
    setVEmployeeId('');
    setVExpenseId('');
  }, [todayStr]);

  const handleSaveVoucher = async () => {
    if (!category) {
      Alert.alert('Validation', 'Please select a voucher category.');
      return;
    }
    if (voucherDate > todayStr) {
      Alert.alert('Validation', 'Voucher date cannot be in the future.');
      return;
    }
    const amtNum = parseFloat(amount);
    if (!amount || isNaN(amtNum) || amtNum <= 0) {
      Alert.alert('Validation', 'Please enter a valid positive amount.');
      return;
    }

    const payload = {
      voucherType,
      category,
      voucherDate,
      amount: amtNum,
      remarks: remarks.trim() || null,
      lineNumber: showLineField && vLineNumber ? parseInt(vLineNumber, 10) : null,
      employeeId: showEmployeeField && vEmployeeId ? parseInt(vEmployeeId, 10) : null,
      expenseId: showExpenseField && vExpenseId ? parseInt(vExpenseId, 10) : null,
    };

    setSavingVoucher(true);
    try {
      if (editingVoucherId) {
        await updateVoucherRequest(editingVoucherId, payload);
        Alert.alert('Updated', 'Voucher updated successfully.');
      } else {
        await addVoucherRequest(payload);
        Alert.alert('Saved', 'Voucher created successfully.');
      }
      resetVoucherForm();
      loadTodayVouchers();
    } catch (err) {
      Alert.alert('Error', formatApiErrorMessage(err));
    } finally {
      setSavingVoucher(false);
    }
  };

  const handleEditVoucher = (v) => {
    setEditingVoucherId(v.id);
    setVoucherType(v.voucherType || 'RECEIPT');
    setCategory(v.category || '');
    setVoucherDate(v.voucherDate ? String(v.voucherDate).slice(0, 10) : todayStr);
    setAmount(String(v.amount || ''));
    setRemarks(v.remarks || '');
    setVLineNumber(v.lineNumber ? String(v.lineNumber) : '');
    setVEmployeeId(v.employeeId ? String(v.employeeId) : '');
    setVExpenseId(v.expenseId ? String(v.expenseId) : '');
  };

  const handleDeleteVoucher = (id) => {
    Alert.alert('Delete Voucher', 'Are you sure you want to delete this voucher?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteVoucherRequest(id);
            loadTodayVouchers();
          } catch (err) {
            Alert.alert('Delete Failed', formatApiErrorMessage(err));
          }
        },
      },
    ]);
  };

  const voucherTotals = useMemo(() => {
    let receipt = 0;
    let payment = 0;
    vouchers.forEach((v) => {
      const amt = Number(v.amount || 0);
      if (v.voucherType === 'RECEIPT') receipt += amt;
      else payment += amt;
    });
    return { receipt, payment };
  }, [vouchers]);

  // Expense Master Handlers
  const filteredMasters = useMemo(() => {
    const q = masterSearch.trim().toLowerCase();
    if (!q) return expenseMasters;
    return expenseMasters.filter(
      (exp) =>
        String(exp.expenseName || '').toLowerCase().includes(q) ||
        String(exp.lineNumber || '').includes(q) ||
        String(lineLookup[exp.lineNumber] || '').toLowerCase().includes(q)
    );
  }, [expenseMasters, masterSearch, lineLookup]);

  const handleCreateMaster = async () => {
    if (!masterLineNumber) {
      Alert.alert('Validation', 'Please select a line.');
      return;
    }
    if (!masterExpenseName.trim()) {
      Alert.alert('Validation', 'Please enter an expense name.');
      return;
    }
    setSavingMaster(true);
    try {
      await createExpenseMasterRequest({
        lineNumber: Number(masterLineNumber),
        expenseName: masterExpenseName.trim(),
        status: 'ACTIVE',
      });
      setMasterLineNumber('');
      setMasterExpenseName('');
      await loadMasters();
      Alert.alert('Saved', 'Expense master created successfully.');
    } catch (err) {
      Alert.alert('Error', formatApiErrorMessage(err));
    } finally {
      setSavingMaster(false);
    }
  };

  const handleToggleMasterStatus = async (item) => {
    const nextStatus = item.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    setUpdatingMasterId(item.id);
    try {
      await updateExpenseMasterRequest(item.id, { status: nextStatus });
      await loadMasters();
    } catch (err) {
      Alert.alert('Error', formatApiErrorMessage(err));
    } finally {
      setUpdatingMasterId(null);
    }
  };

  // Cash in Hand Calculations & Save
  const cashTotal = useMemo(
    () => DENOMINATIONS.reduce((sum, d) => sum + (parseInt(counts[d.value] || '0', 10) || 0) * d.value, 0),
    [counts]
  );
  const bankTotal = parseFloat(bankAmount || '0') || 0;
  const grandTotal = cashTotal + bankTotal;

  const handleSaveCashInHand = async () => {
    if (!cashLineNo) {
      Alert.alert('Validation', 'Please select a line.');
      return;
    }
    setSavingCash(true);
    try {
      await saveCashInHandRequest({
        lineNumber: cashLineNo,
        date: cashDate,
        c2000: counts[2000] || '0',
        c500: counts[500] || '0',
        c200: counts[200] || '0',
        c100: counts[100] || '0',
        c50: counts[50] || '0',
        c20: counts[20] || '0',
        c10: counts[10] || '0',
        c1: counts[1] || '0',
        bankAmount: bankAmount || '0',
      });
      Alert.alert('Saved', 'Cash in Hand entry saved successfully.');
    } catch (err) {
      Alert.alert('Error', formatApiErrorMessage(err));
    } finally {
      setSavingCash(false);
    }
  };

  const getLabelFromOptions = (opts, val, placeholder) => {
    const found = opts.find((o) => String(o.value) === String(val));
    return found ? found.label : placeholder;
  };

  return (
    <View style={tw`flex-1 ${isDark ? 'bg-slate-900' : 'bg-slate-50'}`}>
      {/* Top Module Switcher: Voucher | Expense Master | Cash in Hand */}
      <View style={tw`px-4 pt-3 pb-2.5 border-b ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'}`}>
        <View style={tw`flex-row gap-2`}>
          {[
            { key: 'VOUCHER', label: 'Voucher', icon: Banknote },
            { key: 'MASTER', label: 'Master', icon: Settings },
            { key: 'CASH', label: 'Cash in Hand', icon: Coins },
          ].map((tab) => {
            const active = activeTab === tab.key;
            const Icon = tab.icon;
            return (
              <TouchableOpacity
                key={tab.key}
                onPress={() => setActiveTab(tab.key)}
                style={tw`flex-1 flex-row items-center justify-center gap-1.5 py-2.5 rounded-xl border ${active ? 'bg-indigo-600 border-indigo-600' : (isDark ? 'bg-slate-900 border-slate-700' : 'bg-slate-50 border-slate-200')}`}
              >
                <Icon size={14} color={active ? '#ffffff' : (isDark ? '#94a3b8' : '#475569')} />
                <Text style={tw`text-xs font-extrabold ${active ? 'text-white' : (isDark ? 'text-slate-300' : 'text-slate-700')}`}>
                  {tab.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {activeTab === 'VOUCHER' && (
        <ScrollView
          contentContainerStyle={tw`p-4 pb-10`}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          refreshControl={<RefreshControl refreshing={loadingVouchers} onRefresh={loadTodayVouchers} />}
        >
          {/* Voucher Entry Card */}
          <View style={tw`rounded-2xl border p-4 mb-4 ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'} shadow-sm`}>
            <View style={tw`flex-row items-center justify-between mb-3`}>
              <Text style={tw`text-sm font-black ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>
                {editingVoucherId ? 'Edit Voucher' : 'New Voucher Entry'}
              </Text>
              {editingVoucherId && (
                <TouchableOpacity onPress={resetVoucherForm} style={tw`px-2.5 py-1 rounded-lg bg-slate-200 dark:bg-slate-700`}>
                  <Text style={tw`text-[11px] font-bold text-slate-700 dark:text-slate-200`}>Cancel Edit</Text>
                </TouchableOpacity>
              )}
            </View>

            {/* RECEIPT vs PAYMENT */}
            <View style={tw`flex-row gap-2 mb-3`}>
              {[
                { key: 'RECEIPT', label: 'Receipt (IN)', color: 'bg-emerald-600 border-emerald-600', icon: TrendingUp },
                { key: 'PAYMENT', label: 'Payment (OUT)', color: 'bg-rose-600 border-rose-600', icon: TrendingDown },
              ].map((vt) => {
                const active = voucherType === vt.key;
                const Icon = vt.icon;
                return (
                  <TouchableOpacity
                    key={vt.key}
                    onPress={() => {
                      if (voucherType !== vt.key) {
                        setVoucherType(vt.key);
                        setCategory('');
                        setVLineNumber('');
                        setVEmployeeId('');
                        setVExpenseId('');
                      }
                    }}
                    style={tw`flex-1 flex-row items-center justify-center gap-1.5 py-2.5 rounded-xl border ${active ? vt.color : (isDark ? 'bg-slate-900 border-slate-700' : 'bg-slate-50 border-slate-200')}`}
                  >
                    <Icon size={14} color={active ? '#ffffff' : (isDark ? '#94a3b8' : '#475569')} />
                    <Text style={tw`text-xs font-extrabold ${active ? 'text-white' : (isDark ? 'text-slate-300' : 'text-slate-700')}`}>
                      {vt.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Category Selector */}
            <Text style={tw`text-[11px] font-bold uppercase mb-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              Category
            </Text>
            <TouchableOpacity
              onPress={() =>
                openPicker('Select Category', categoriesForType, category, (val) => {
                  setCategory(val);
                  setVLineNumber('');
                  setVEmployeeId('');
                  setVExpenseId('');
                  closePicker();
                })
              }
              style={tw`flex-row items-center justify-between px-3 py-2.5 rounded-xl border mb-3 ${isDark ? 'bg-slate-900 border-slate-700' : 'bg-slate-50 border-slate-200'}`}
            >
              <Text style={tw`text-xs font-bold ${category ? (isDark ? 'text-slate-100' : 'text-slate-800') : 'text-slate-400'}`}>
                {getLabelFromOptions(categoriesForType, category, 'Select Category...')}
              </Text>
              <ChevronDown size={16} color="#64748b" />
            </TouchableOpacity>

            {/* Conditional Line */}
            {showLineField && (
              <>
                <Text style={tw`text-[11px] font-bold uppercase mb-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  Line
                </Text>
                <TouchableOpacity
                  onPress={() =>
                    openPicker('Select Line', lineOptions, vLineNumber, (val) => {
                      setVLineNumber(val);
                      setVExpenseId('');
                      closePicker();
                    })
                  }
                  style={tw`flex-row items-center justify-between px-3 py-2.5 rounded-xl border mb-3 ${isDark ? 'bg-slate-900 border-slate-700' : 'bg-slate-50 border-slate-200'}`}
                >
                  <Text style={tw`text-xs font-bold ${vLineNumber ? (isDark ? 'text-slate-100' : 'text-slate-800') : 'text-slate-400'}`}>
                    {getLabelFromOptions(lineOptions, vLineNumber, 'Select Line...')}
                  </Text>
                  <ChevronDown size={16} color="#64748b" />
                </TouchableOpacity>
              </>
            )}

            {/* Conditional Employee */}
            {showEmployeeField && (
              <>
                <Text style={tw`text-[11px] font-bold uppercase mb-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  Employee
                </Text>
                <TouchableOpacity
                  onPress={() =>
                    openPicker('Select Employee', activeEmployees, vEmployeeId, (val) => {
                      setVEmployeeId(val);
                      closePicker();
                    })
                  }
                  style={tw`flex-row items-center justify-between px-3 py-2.5 rounded-xl border mb-3 ${isDark ? 'bg-slate-900 border-slate-700' : 'bg-slate-50 border-slate-200'}`}
                >
                  <Text style={tw`text-xs font-bold ${vEmployeeId ? (isDark ? 'text-slate-100' : 'text-slate-800') : 'text-slate-400'}`}>
                    {getLabelFromOptions(activeEmployees, vEmployeeId, 'Select Employee...')}
                  </Text>
                  <ChevronDown size={16} color="#64748b" />
                </TouchableOpacity>
              </>
            )}

            {/* Conditional Expense Master */}
            {showExpenseField && (
              <>
                <Text style={tw`text-[11px] font-bold uppercase mb-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  Expense Type
                </Text>
                <TouchableOpacity
                  onPress={() =>
                    openPicker('Select Expense Type', activeExpenseOptions, vExpenseId, (val) => {
                      setVExpenseId(val);
                      closePicker();
                    })
                  }
                  style={tw`flex-row items-center justify-between px-3 py-2.5 rounded-xl border mb-3 ${isDark ? 'bg-slate-900 border-slate-700' : 'bg-slate-50 border-slate-200'}`}
                >
                  <Text style={tw`text-xs font-bold ${vExpenseId ? (isDark ? 'text-slate-100' : 'text-slate-800') : 'text-slate-400'}`}>
                    {getLabelFromOptions(activeExpenseOptions, vExpenseId, 'Select Expense...')}
                  </Text>
                  <ChevronDown size={16} color="#64748b" />
                </TouchableOpacity>
              </>
            )}

            {/* Date & Amount Row */}
            <View style={tw`flex-row gap-2.5 mb-3`}>
              <View style={tw`flex-1`}>
                <Text style={tw`text-[11px] font-bold uppercase mb-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  Date
                </Text>
                <TouchableOpacity
                  onPress={() => setVoucherDatePickerOpen(true)}
                  style={tw`flex-row items-center justify-between px-3 py-2.5 rounded-xl border ${isDark ? 'bg-slate-900 border-slate-700' : 'bg-slate-50 border-slate-200'}`}
                >
                  <Text style={tw`text-xs font-bold ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>
                    {formatDateFull(voucherDate)}
                  </Text>
                  <Calendar size={14} color="#6366f1" />
                </TouchableOpacity>
              </View>

              <View style={tw`flex-1`}>
                <Text style={tw`text-[11px] font-bold uppercase mb-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  Amount (₹)
                </Text>
                <TextInput
                  value={amount}
                  onChangeText={(val) => setAmount((val || '').replace(/[^0-9.]/g, ''))}
                  placeholder="0"
                  placeholderTextColor="#94a3b8"
                  keyboardType="decimal-pad"
                  style={tw`px-3 py-2 rounded-xl border text-xs font-black ${isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-900'}`}
                />
              </View>
            </View>

            {/* Remarks */}
            <Text style={tw`text-[11px] font-bold uppercase mb-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              Remarks (Optional)
            </Text>
            <TextInput
              value={remarks}
              onChangeText={setRemarks}
              placeholder="Enter notes or remarks..."
              placeholderTextColor="#94a3b8"
              style={tw`px-3 py-2.5 rounded-xl border text-xs font-semibold mb-3.5 ${isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-800'}`}
            />

            <TouchableOpacity
              onPress={handleSaveVoucher}
              disabled={savingVoucher}
              style={tw`py-3 rounded-xl bg-indigo-600 flex-row items-center justify-center gap-2 ${savingVoucher ? 'opacity-60' : ''}`}
            >
              {savingVoucher ? <ActivityIndicator size="small" color="#ffffff" /> : <Save size={15} color="#ffffff" />}
              <Text style={tw`text-xs font-black text-white uppercase`}>
                {editingVoucherId ? 'Update Voucher' : 'Save Voucher'}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Today's Summary & Vouchers */}
          <View style={tw`flex-row gap-2.5 mb-3`}>
            <View style={tw`flex-1 rounded-2xl border p-3 ${isDark ? 'bg-emerald-950/40 border-emerald-800/60' : 'bg-emerald-50 border-emerald-200'}`}>
              <Text style={tw`text-[10px] font-extrabold text-emerald-600 uppercase`}>Today Receipts</Text>
              <Text style={tw`text-sm font-black mt-0.5 ${isDark ? 'text-emerald-200' : 'text-emerald-800'}`}>
                {formatCurrency(voucherTotals.receipt)}
              </Text>
            </View>
            <View style={tw`flex-1 rounded-2xl border p-3 ${isDark ? 'bg-rose-950/40 border-rose-800/60' : 'bg-rose-50 border-rose-200'}`}>
              <Text style={tw`text-[10px] font-extrabold text-rose-600 uppercase`}>Today Payments</Text>
              <Text style={tw`text-sm font-black mt-0.5 ${isDark ? 'text-rose-200' : 'text-rose-800'}`}>
                {formatCurrency(voucherTotals.payment)}
              </Text>
            </View>
          </View>

          <View style={tw`flex-row items-center justify-between mb-2`}>
            <Text style={tw`text-xs font-black uppercase ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
              Today&apos;s Vouchers ({vouchers.length})
            </Text>
            <TouchableOpacity onPress={loadTodayVouchers} style={tw`p-1`}>
              <RefreshCw size={14} color="#6366f1" />
            </TouchableOpacity>
          </View>

          {vouchers.length === 0 ? (
            <View style={tw`py-8 items-center rounded-2xl border ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'}`}>
              <Text style={tw`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>No vouchers recorded today.</Text>
            </View>
          ) : (
            <View style={tw`gap-2`}>
              {vouchers.map((v) => {
                const isReceipt = v.voucherType === 'RECEIPT';
                return (
                  <View key={v.id} style={tw`rounded-2xl border p-3.5 ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'}`}>
                    <View style={tw`flex-row items-start justify-between gap-2`}>
                      <View style={tw`flex-1`}>
                        <View style={tw`flex-row items-center gap-1.5 flex-wrap`}>
                          <View style={tw`px-2 py-0.5 rounded-md ${isReceipt ? 'bg-emerald-500/15' : 'bg-rose-500/15'}`}>
                            <Text style={tw`text-[10px] font-black ${isReceipt ? 'text-emerald-600' : 'text-rose-600'}`}>
                              {v.voucherType}
                            </Text>
                          </View>
                          <Text style={tw`text-xs font-extrabold ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>
                            {String(v.category || '').replace(/_/g, ' ')}
                          </Text>
                        </View>
                        {!!v.lineNumber && (
                          <Text style={tw`text-[11px] font-semibold mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                            Line #{v.lineNumber} {lineLookup[v.lineNumber] ? `(${lineLookup[v.lineNumber]})` : ''}
                          </Text>
                        )}
                        {!!v.remarks && (
                          <Text style={tw`text-[11px] mt-0.5 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                            {v.remarks}
                          </Text>
                        )}
                      </View>
                      <View style={tw`items-end`}>
                        <Text style={tw`text-sm font-black ${isReceipt ? 'text-emerald-600' : 'text-rose-600'}`}>
                          {formatCurrency(v.amount)}
                        </Text>
                        <View style={tw`flex-row items-center gap-2 mt-2`}>
                          <TouchableOpacity onPress={() => handleEditVoucher(v)} style={tw`p-1.5 rounded-lg ${isDark ? 'bg-slate-700' : 'bg-slate-100'}`}>
                            <Edit2 size={13} color="#6366f1" />
                          </TouchableOpacity>
                          <TouchableOpacity onPress={() => handleDeleteVoucher(v.id)} style={tw`p-1.5 rounded-lg ${isDark ? 'bg-slate-700' : 'bg-rose-50'}`}>
                            <Trash2 size={13} color="#e11d48" />
                          </TouchableOpacity>
                        </View>
                      </View>
                    </View>
                  </View>
                );
              })}
            </View>
          )}
        </ScrollView>
      )}

      {activeTab === 'MASTER' && (
        <ScrollView
          contentContainerStyle={tw`p-4 pb-10`}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          refreshControl={<RefreshControl refreshing={loadingMasters} onRefresh={loadMasters} />}
        >
          {/* Add Expense Master Card */}
          <View style={tw`rounded-2xl border p-4 mb-4 ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'} shadow-sm`}>
            <Text style={tw`text-sm font-black mb-3 ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>
              Add Expense Master
            </Text>
            <Text style={tw`text-[11px] font-bold uppercase mb-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              Line
            </Text>
            <TouchableOpacity
              onPress={() =>
                openPicker('Select Line', lineOptions, masterLineNumber, (val) => {
                  setMasterLineNumber(val);
                  closePicker();
                })
              }
              style={tw`flex-row items-center justify-between px-3 py-2.5 rounded-xl border mb-3 ${isDark ? 'bg-slate-900 border-slate-700' : 'bg-slate-50 border-slate-200'}`}
            >
              <Text style={tw`text-xs font-bold ${masterLineNumber ? (isDark ? 'text-slate-100' : 'text-slate-800') : 'text-slate-400'}`}>
                {getLabelFromOptions(lineOptions, masterLineNumber, 'Select Line...')}
              </Text>
              <ChevronDown size={16} color="#64748b" />
            </TouchableOpacity>

            <Text style={tw`text-[11px] font-bold uppercase mb-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              Expense Name
            </Text>
            <TextInput
              value={masterExpenseName}
              onChangeText={setMasterExpenseName}
              placeholder="e.g. Fuel, Tea, Office Rent..."
              placeholderTextColor="#94a3b8"
              style={tw`px-3 py-2.5 rounded-xl border text-xs font-semibold mb-3.5 ${isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-800'}`}
            />

            <TouchableOpacity
              onPress={handleCreateMaster}
              disabled={savingMaster}
              style={tw`py-3 rounded-xl bg-indigo-600 flex-row items-center justify-center gap-2 ${savingMaster ? 'opacity-60' : ''}`}
            >
              {savingMaster ? <ActivityIndicator size="small" color="#ffffff" /> : <Plus size={15} color="#ffffff" />}
              <Text style={tw`text-xs font-black text-white uppercase`}>Create Expense</Text>
            </TouchableOpacity>
          </View>

          {/* Search & List */}
          <View style={tw`flex-row items-center px-3 py-2 rounded-xl border mb-3 ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'}`}>
            <Search size={15} color="#64748b" />
            <TextInput
              value={masterSearch}
              onChangeText={setMasterSearch}
              placeholder="Search expense name or line..."
              placeholderTextColor="#94a3b8"
              style={tw`flex-1 ml-2 text-xs font-semibold ${isDark ? 'text-slate-100' : 'text-slate-800'}`}
            />
          </View>

          {filteredMasters.length === 0 ? (
            <View style={tw`py-8 items-center rounded-2xl border ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'}`}>
              <Text style={tw`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>No expense masters found.</Text>
            </View>
          ) : (
            <View style={tw`gap-2`}>
              {filteredMasters.map((exp) => {
                const isActive = exp.status === 'ACTIVE';
                const busy = updatingMasterId === exp.id;
                return (
                  <View key={exp.id} style={tw`flex-row items-center justify-between rounded-2xl border p-3.5 ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'}`}>
                    <View style={tw`flex-1 mr-3`}>
                      <Text style={tw`text-sm font-black ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>
                        {exp.expenseName}
                      </Text>
                      <Text style={tw`text-[11px] font-semibold mt-0.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                        Line #{exp.lineNumber} {lineLookup[exp.lineNumber] ? `— ${lineLookup[exp.lineNumber]}` : ''}
                      </Text>
                    </View>
                    <TouchableOpacity
                      disabled={busy}
                      onPress={() => handleToggleMasterStatus(exp)}
                      style={tw`px-3 py-1.5 rounded-full border ${busy ? 'opacity-50' : ''} ${isActive ? 'bg-emerald-500/15 border-emerald-500/40' : 'bg-slate-500/15 border-slate-500/30'}`}
                    >
                      <Text style={tw`text-[10px] font-black ${isActive ? 'text-emerald-600' : 'text-slate-500'}`}>
                        {exp.status}
                      </Text>
                    </TouchableOpacity>
                  </View>
                );
              })}
            </View>
          )}
        </ScrollView>
      )}

      {activeTab === 'CASH' && (
        <ScrollView contentContainerStyle={tw`p-4 pb-10`} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          <View style={tw`rounded-2xl border p-4 mb-4 ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'} shadow-sm`}>
            <Text style={tw`text-sm font-black mb-3 ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>
              Cash in Hand
            </Text>
            <View style={tw`flex-row gap-2.5 mb-3`}>
              <View style={tw`flex-1`}>
                <Text style={tw`text-[11px] font-bold uppercase mb-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Line</Text>
                <TouchableOpacity
                  onPress={() =>
                    openPicker('Select Line', lineOptions, cashLineNo, (val) => {
                      setCashLineNo(val);
                      closePicker();
                    })
                  }
                  style={tw`flex-row items-center justify-between px-3 py-2.5 rounded-xl border ${isDark ? 'bg-slate-900 border-slate-700' : 'bg-slate-50 border-slate-200'}`}
                >
                  <Text style={tw`text-xs font-bold flex-1 ${isDark ? 'text-slate-100' : 'text-slate-800'}`} numberOfLines={1}>
                    {getLabelFromOptions(lineOptions, cashLineNo, 'Select Line')}
                  </Text>
                  <ChevronDown size={14} color="#64748b" />
                </TouchableOpacity>
              </View>
              <View style={tw`flex-1`}>
                <Text style={tw`text-[11px] font-bold uppercase mb-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Date</Text>
                <TouchableOpacity
                  onPress={() => setCashDatePickerOpen(true)}
                  style={tw`flex-row items-center justify-between px-3 py-2.5 rounded-xl border ${isDark ? 'bg-slate-900 border-slate-700' : 'bg-slate-50 border-slate-200'}`}
                >
                  <Text style={tw`text-xs font-bold ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>
                    {formatDateFull(cashDate)}
                  </Text>
                  <Calendar size={14} color="#6366f1" />
                </TouchableOpacity>
              </View>
            </View>

            {loadingCash ? (
              <View style={tw`py-8 items-center`}>
                <ActivityIndicator size="small" color="#4f46e5" />
              </View>
            ) : (
              <View style={tw`gap-2`}>
                {DENOMINATIONS.map((d) => {
                  const countVal = parseInt(counts[d.value] || '0', 10) || 0;
                  const subTotal = countVal * d.value;
                  return (
                    <View key={d.value} style={tw`flex-row items-center justify-between px-3 py-2 rounded-xl border ${isDark ? 'bg-slate-900/60 border-slate-700' : 'bg-slate-50 border-slate-200'}`}>
                      <Text style={tw`w-20 text-xs font-black ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>
                        ₹{d.label}
                      </Text>
                      <TextInput
                        value={counts[d.value]}
                        onChangeText={(val) =>
                          setCounts((prev) => ({ ...prev, [d.value]: (val || '').replace(/\D/g, '') }))
                        }
                        placeholder="0"
                        placeholderTextColor="#94a3b8"
                        keyboardType="number-pad"
                        style={tw`w-24 py-1.5 px-2.5 rounded-lg border text-center text-xs font-black ${isDark ? 'bg-slate-800 border-slate-600 text-slate-100' : 'bg-white border-slate-300 text-slate-900'}`}
                      />
                      <Text style={tw`w-24 text-right text-xs font-extrabold ${isDark ? 'text-emerald-300' : 'text-emerald-700'}`}>
                        {formatCurrency(subTotal)}
                      </Text>
                    </View>
                  );
                })}

                {/* Bank Cash */}
                <View style={tw`flex-row items-center justify-between px-3 py-2 rounded-xl border ${isDark ? 'bg-indigo-950/40 border-indigo-800/60' : 'bg-indigo-50 border-indigo-200'}`}>
                  <Text style={tw`w-24 text-xs font-black ${isDark ? 'text-indigo-300' : 'text-indigo-700'}`}>
                    BANK CASH
                  </Text>
                  <TextInput
                    value={bankAmount}
                    onChangeText={(val) => setBankAmount((val || '').replace(/[^0-9.]/g, ''))}
                    placeholder="0"
                    placeholderTextColor="#94a3b8"
                    keyboardType="decimal-pad"
                    style={tw`flex-1 ml-2 py-1.5 px-3 rounded-lg border text-right text-xs font-black ${isDark ? 'bg-slate-900 border-slate-600 text-slate-100' : 'bg-white border-indigo-200 text-slate-900'}`}
                  />
                </View>
              </View>
            )}

            {/* Totals Summary */}
            <View style={tw`flex-row gap-2 mt-4 mb-3`}>
              <View style={tw`flex-1 p-2.5 rounded-xl border ${isDark ? 'bg-slate-900 border-slate-700' : 'bg-slate-50 border-slate-200'}`}>
                <Text style={tw`text-[9px] font-bold uppercase text-slate-400`}>Cash Total</Text>
                <Text style={tw`text-xs font-black mt-0.5 ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>
                  {formatCurrency(cashTotal)}
                </Text>
              </View>
              <View style={tw`flex-1 p-2.5 rounded-xl border ${isDark ? 'bg-slate-900 border-slate-700' : 'bg-slate-50 border-slate-200'}`}>
                <Text style={tw`text-[9px] font-bold uppercase text-slate-400`}>Bank Cash</Text>
                <Text style={tw`text-xs font-black mt-0.5 ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>
                  {formatCurrency(bankTotal)}
                </Text>
              </View>
              <View style={tw`flex-1 p-2.5 rounded-xl border ${isDark ? 'bg-emerald-950/50 border-emerald-800' : 'bg-emerald-50 border-emerald-200'}`}>
                <Text style={tw`text-[9px] font-bold uppercase text-emerald-600`}>Grand Total</Text>
                <Text style={tw`text-xs font-black mt-0.5 ${isDark ? 'text-emerald-300' : 'text-emerald-700'}`}>
                  {formatCurrency(grandTotal)}
                </Text>
              </View>
            </View>

            <TouchableOpacity
              onPress={handleSaveCashInHand}
              disabled={savingCash}
              style={tw`py-3 rounded-xl bg-indigo-600 flex-row items-center justify-center gap-2 ${savingCash ? 'opacity-60' : ''}`}
            >
              {savingCash ? <ActivityIndicator size="small" color="#ffffff" /> : <Save size={15} color="#ffffff" />}
              <Text style={tw`text-xs font-black text-white uppercase`}>Save Cash in Hand</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      )}

      <OptionPickerModal
        visible={pickerConfig.visible}
        title={pickerConfig.title}
        options={pickerConfig.options}
        selectedValue={pickerConfig.selectedValue}
        onSelect={(val) => pickerConfig.onSelect && pickerConfig.onSelect(val)}
        onClose={closePicker}
        isDark={isDark}
      />

      <DatePickerModal
        visible={voucherDatePickerOpen}
        selectedDate={voucherDate}
        maxDate={todayStr}
        allowFuture={false}
        onSelectDate={(d) => setVoucherDate(d)}
        onClose={() => setVoucherDatePickerOpen(false)}
        isDark={isDark}
      />

      <DatePickerModal
        visible={cashDatePickerOpen}
        selectedDate={cashDate}
        maxDate={todayStr}
        allowFuture={false}
        onSelectDate={(d) => setCashDate(d)}
        onClose={() => setCashDatePickerOpen(false)}
        isDark={isDark}
      />
    </View>
  );
}
