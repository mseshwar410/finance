import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, Modal, Pressable, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { Calculator, Calendar, Coins, FileText, Search, TrendingDown, TrendingUp, X } from 'lucide-react-native';
import tw from 'twrnc';
import { fetchLinesRequest, fetchThittamReportRequest, formatApiErrorMessage } from '../../../services/api/apiClient';
import DatePickerModal from '../../../shared/components/DatePickerModal';
import { formatDateFull, getLocalDateString } from '../../../shared/utils/dateUtils';
import useAppStore from '../../../store/useAppStore';

const fmt = (v) => {
  if (v === undefined || v === null || isNaN(v)) return '0';
  return Number(v).toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 0 });
};

const ThittamDetailModal = React.memo(function ThittamDetailModal({ detailModal, onClose }) {
  if (!detailModal.visible) return null;

  return (
    <Modal
      visible={detailModal.visible}
      transparent
      animationType="none"
      onRequestClose={onClose}
    >
      <Pressable
        onPress={onClose}
        style={tw`flex-1 bg-black/50 justify-center items-center px-5`}
      >
        <Pressable
          onPress={(e) => e.stopPropagation()}
          style={tw`w-full max-w-sm bg-white rounded-2xl border border-slate-200 p-4`}
        >
          <View style={tw`flex-row items-center justify-between pb-3 border-b border-slate-100`}>
            <Text style={tw`text-base font-bold text-slate-800`}>{detailModal.title}</Text>
            <TouchableOpacity onPress={onClose} style={tw`p-1`}>
              <X size={18} color="#64748b" />
            </TouchableOpacity>
          </View>

          {detailModal.items.length === 0 ? (
            <Text style={tw`text-xs text-slate-500 text-center py-6`}>No records found for this date.</Text>
          ) : (
            <ScrollView style={tw`mt-2 max-h-80`} showsVerticalScrollIndicator={false}>
              {detailModal.items.map((item, idx) => (
                <View key={item.id || idx} style={tw`flex-row items-center justify-between py-2.5 border-b border-slate-100`}>
                  <View style={tw`flex-1 mr-2`}>
                    <Text style={tw`text-xs font-bold text-slate-800`} numberOfLines={1}>
                      {detailModal.type === 'chit'
                        ? item.chitName || item.name || `Chit #${idx + 1}`
                        : `${item.accountNo || ''} · ${item.customerName || item.name || 'Customer'}`}
                    </Text>
                    {item.paymentMode ? (
                      <Text style={tw`text-[10px] text-slate-500 mt-0.5`}>{item.paymentMode}</Text>
                    ) : null}
                  </View>
                  <Text style={tw`text-xs font-extrabold text-slate-800`}>
                    ₹{fmt(item.amount || item.paidAmount || item.chitAmount || 0)}
                  </Text>
                </View>
              ))}
            </ScrollView>
          )}
        </Pressable>
      </Pressable>
    </Modal>
  );
});

function SheetRow({ label, value, isCurrency = true, badge = null, onPress = null, highlight = null }) {
  const bgStyle =
    highlight === 'emerald'
      ? 'bg-emerald-50 border-t border-emerald-200'
      : highlight === 'rose'
      ? 'bg-rose-50 border-t border-rose-200'
      : highlight === 'blue'
      ? 'bg-blue-50'
      : highlight === 'slate'
      ? 'bg-slate-100'
      : 'bg-white';

  const valueColor =
    highlight === 'emerald'
      ? 'text-emerald-800'
      : highlight === 'rose'
      ? 'text-rose-800'
      : highlight === 'blue'
      ? 'text-blue-800'
      : onPress
      ? 'text-blue-700'
      : 'text-slate-800';

  const displayVal = isCurrency ? `₹${fmt(value)}` : String(value ?? 0);

  return (
    <View style={tw`flex-row items-center justify-between px-4 py-2.5 border-b border-slate-100 ${bgStyle}`}>
      <View style={tw`flex-row items-center flex-1 mr-2`}>
        <Text style={tw`text-[13px] ${highlight ? 'font-extrabold text-slate-900' : 'font-semibold text-slate-700'}`}>
          {label}
        </Text>
        {badge ? (
          <View style={tw`ml-1.5 px-1.5 py-0.5 rounded bg-blue-50 border border-blue-200`}>
            <Text style={tw`text-[9px] font-bold text-blue-700`}>{badge}</Text>
          </View>
        ) : null}
      </View>

      {onPress ? (
        <TouchableOpacity onPress={onPress} activeOpacity={0.7}>
          <Text style={tw`text-[13px] font-bold underline ${valueColor}`}>{displayVal}</Text>
        </TouchableOpacity>
      ) : (
        <Text style={tw`text-[13px] ${highlight ? 'font-extrabold' : 'font-bold'} ${valueColor}`}>
          {displayVal}
        </Text>
      )}
    </View>
  );
}

export default function ThittamScreen() {
  const isDark = useAppStore((state) => state.theme) === 'dark';

  const [lines, setLines] = useState([]);
  const [loadingLines, setLoadingLines] = useState(true);
  const [selectedLineNo, setSelectedLineNo] = useState('');
  const [reportDate, setReportDate] = useState(getLocalDateString());
  const [datePickerVisible, setDatePickerVisible] = useState(false);

  const [fetchingReport, setFetchingReport] = useState(false);
  const [reportPayload, setReportPayload] = useState(null);
  const [detailModal, setDetailModal] = useState({ visible: false, title: '', items: [], type: 'collection' });

  useEffect(() => {
    let active = true;
    const loadLines = async () => {
      try {
        setLoadingLines(true);
        const res = await fetchLinesRequest();
        const list = res?.data || res || [];
        if (active && Array.isArray(list)) {
          setLines(list);
          if (list.length > 0 && !selectedLineNo) {
            setSelectedLineNo(String(list[0].lineNumber));
          }
        }
      } catch (err) {
        if (active) Alert.alert('Lines Error', formatApiErrorMessage(err));
      } finally {
        if (active) setLoadingLines(false);
      }
    };
    loadLines();
    return () => {
      active = false;
    };
  }, []);

  const handleSearch = async () => {
    if (!selectedLineNo) {
      Alert.alert('Validation', 'Please select a Line Number first.');
      return;
    }
    try {
      setFetchingReport(true);
      const res = await fetchThittamReportRequest(parseInt(selectedLineNo, 10), reportDate, {
        headers: { 'x-skip-cache': 'true' },
      });
      setReportPayload(res?.data || res || null);
    } catch (err) {
      Alert.alert('Report Error', formatApiErrorMessage(err));
    } finally {
      setFetchingReport(false);
    }
  };

  const values = reportPayload?.dbComputedValues || null;
  const currentCollectionList = reportPayload?.currentCollectionList || [];
  const overdueCollectionList = reportPayload?.overdueCollectionList || [];
  const chitFundData = reportPayload?.chitFund || [];

  // Exact Thittam reconciliation formulas matching web Add.jsx
  const calculatedSums = useMemo(() => {
    if (!values) {
      return { totalCredit: 0, totalDebit: 0, debitMinusCredit: 0, closingBalance: 0, totalCollection: 0 };
    }

    const totalCredit =
      (values.openingBalance || 0) +
      (values.currentCollection || 0) +
      (values.overdueCollection || 0) +
      (values.interestAmount || 0) +
      (values.processingFee || 0) +
      (values.lvCreditAmt || 0) +
      (values.lineInvestment || 0) +
      (values.linePlus || 0) +
      (values.employeeCreditAmt || 0);

    const totalDebit =
      (values.employeeDebitAmt || 0) +
      (values.chitFund || 0) +
      (values.totalLoanAmount || 0) +
      (values.expenses || 0) +
      (values.lvDebitAmount || 0) +
      (values.lineReturn || 0) +
      (values.lineMinus || 0) +
      (values.cashInHand || 0);

    const debitMinusCredit = totalDebit - totalCredit;
    const closingBalance = totalCredit - totalDebit;
    const totalCollection = values.totalCollection || 0;

    return { totalCredit, totalDebit, debitMinusCredit, closingBalance, totalCollection };
  }, [values]);

  return (
    <ScrollView
      style={tw`flex-1 bg-slate-50`}
      contentContainerStyle={tw`px-4 pt-4 pb-10`}
      showsVerticalScrollIndicator={false}
    >
      {/* Filter / Search Card */}
      <View style={tw`bg-white rounded-2xl border border-slate-200 p-4 mb-4`}>
        <Text style={tw`text-xs font-bold uppercase text-slate-500 mb-2`}>Select Line</Text>
        {loadingLines ? (
          <ActivityIndicator color="#4f46e5" style={tw`py-2`} />
        ) : (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={tw`gap-2 mb-3`}>
            {lines.map((line) => {
              const selected = String(line.lineNumber) === String(selectedLineNo);
              return (
                <Pressable
                  key={line.id || line.lineNumber}
                  onPress={() => setSelectedLineNo(String(line.lineNumber))}
                  style={tw`px-3.5 py-2 rounded-xl border ${
                    selected ? 'bg-indigo-600 border-indigo-600' : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  <Text style={tw`text-xs font-bold ${selected ? 'text-white' : 'text-slate-700'}`}>
                    {line.lineName} ({line.lineNumber})
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        )}

        <Text style={tw`text-xs font-bold uppercase text-slate-500 mb-1.5`}>Report Date</Text>
        <View style={tw`flex-row items-center gap-2.5`}>
          <Pressable
            onPress={() => setDatePickerVisible(true)}
            style={tw`flex-1 flex-row items-center bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5`}
          >
            <Calendar size={16} color="#4f46e5" />
            <Text style={tw`text-sm font-semibold text-slate-800 ml-2`}>
              {formatDateFull(reportDate)}
            </Text>
          </Pressable>

          <Pressable
            onPress={handleSearch}
            disabled={fetchingReport}
            style={({ pressed }) => [
              tw`bg-indigo-600 px-4 py-2.5 rounded-xl flex-row items-center justify-center`,
              { opacity: fetchingReport || pressed ? 0.8 : 1 },
            ]}
          >
            {fetchingReport ? (
              <ActivityIndicator color="#ffffff" size="small" />
            ) : (
              <>
                <Search size={15} color="#ffffff" />
                <Text style={tw`text-white text-xs font-bold ml-1.5`}>Search</Text>
              </>
            )}
          </Pressable>
        </View>
      </View>

      {!values ? (
        <View style={tw`bg-white rounded-2xl border border-slate-200 p-8 items-center`}>
          <Calculator size={36} color="#94a3b8" />
          <Text style={tw`text-sm font-bold text-slate-700 mt-3`}>Thittam Report</Text>
          <Text style={tw`text-xs text-slate-500 text-center mt-1`}>
            Select a line and date, then tap Search to view Credit & Debit reconciliation.
          </Text>
        </View>
      ) : (
        <View style={{ rowGap: 14 }}>
          {/* Top 4 Summary Cards (2x2 Grid) */}
          <View style={tw`flex-row flex-wrap justify-between`}>
            <View style={[tw`bg-white rounded-2xl border border-slate-200 p-3.5 mb-2.5`, { width: '48.5%' }]}>
              <View style={tw`flex-row items-center mb-1.5`}>
                <TrendingUp size={15} color="#059669" />
                <Text style={tw`text-[11px] font-bold text-slate-500 ml-1.5`}>Today's Collection</Text>
              </View>
              <Text style={tw`text-base font-extrabold text-slate-800`}>₹{fmt(calculatedSums.totalCollection)}</Text>
            </View>

            <View style={[tw`bg-white rounded-2xl border border-slate-200 p-3.5 mb-2.5`, { width: '48.5%' }]}>
              <View style={tw`flex-row items-center mb-1.5`}>
                <Calculator size={15} color="#2563eb" />
                <Text style={tw`text-[11px] font-bold text-slate-500 ml-1.5`}>Total Loans Given</Text>
              </View>
              <Text style={tw`text-base font-extrabold text-slate-800`}>₹{fmt(values.totalLoanAmount)}</Text>
            </View>

            <View style={[tw`bg-white rounded-2xl border border-slate-200 p-3.5`, { width: '48.5%' }]}>
              <View style={tw`flex-row items-center mb-1.5`}>
                <Coins size={15} color="#4f46e5" />
                <Text style={tw`text-[11px] font-bold text-slate-500 ml-1.5`}>Net Cash Flow</Text>
              </View>
              <Text style={tw`text-base font-extrabold ${calculatedSums.debitMinusCredit >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                ₹{fmt(Math.abs(calculatedSums.debitMinusCredit))} ({calculatedSums.debitMinusCredit >= 0 ? 'Dr' : 'Cr'})
              </Text>
            </View>

            <View style={[tw`bg-white rounded-2xl border border-slate-200 p-3.5`, { width: '48.5%' }]}>
              <View style={tw`flex-row items-center mb-1.5`}>
                <FileText size={15} color="#d97706" />
                <Text style={tw`text-[11px] font-bold text-slate-500 ml-1.5`}>Accounts Opened</Text>
              </View>
              <Text style={tw`text-base font-extrabold text-slate-800`}>
                {values.openAccounts || 0}{' '}
                <Text style={tw`text-xs font-semibold text-slate-500`}>({values.paidAccounts || 0} Paid)</Text>
              </Text>
            </View>
          </View>

          {/* Credit Sheet */}
          <View style={tw`bg-white rounded-2xl border border-slate-200 overflow-hidden`}>
            <View style={tw`bg-emerald-700 px-4 py-2.5 flex-row items-center`}>
              <TrendingUp size={15} color="#ffffff" />
              <Text style={tw`text-white text-xs font-extrabold uppercase tracking-wider ml-2`}>Credit Sheet</Text>
            </View>

            <SheetRow label="Opening Balance" value={values.openingBalance} />
            <SheetRow
              label={values.currentCollectionUPI > 0 ? `Current Collection (UPI: ₹${fmt(values.currentCollectionUPI)})` : 'Current Collection'}
              value={values.currentCollection}
              badge="Auto"
              onPress={() => setDetailModal({ visible: true, title: 'Current Collection', items: currentCollectionList, type: 'collection' })}
            />
            <SheetRow
              label={values.overdueCollectionUPI > 0 ? `Overdue Collection (UPI: ₹${fmt(values.overdueCollectionUPI)})` : 'Overdue Collection'}
              value={values.overdueCollection}
              badge="Auto"
              onPress={() => setDetailModal({ visible: true, title: 'Overdue Collection', items: overdueCollectionList, type: 'collection' })}
            />
            <SheetRow label="Current Account Plus" value={values.currentAccountPlus} />
            <SheetRow label="Overdue Account Plus" value={values.overdueAccountPlus} />
            <SheetRow label="Interest Amount" value={values.interestAmount} badge="Auto" />
            <SheetRow label="Processing Fee" value={values.processingFee} badge="Auto" />
            <SheetRow label="LV Credit Amt" value={values.lvCreditAmt} />
            <SheetRow label="Line Investment" value={values.lineInvestment} />
            <SheetRow label="Line Plus" value={values.linePlus} />
            <SheetRow label="Employee Credit" value={values.employeeCreditAmt} />
            <SheetRow label="Total Credit" value={calculatedSums.totalCredit} highlight="emerald" />
            <SheetRow label="Closing Balance" value={calculatedSums.closingBalance} highlight="blue" />
            <SheetRow label="Current Balance" value={values.currentBalance} badge="Auto" />
            <SheetRow label="Overdue Balance" value={values.overdueBalance} badge="Auto" />
            <SheetRow label="Paid Accounts" value={values.paidAccounts || 0} isCurrency={false} highlight="slate" />
            <SheetRow label="Open Accounts" value={values.openAccounts || 0} isCurrency={false} highlight="slate" />
          </View>

          {/* Debit Sheet */}
          <View style={tw`bg-white rounded-2xl border border-slate-200 overflow-hidden`}>
            <View style={tw`bg-rose-700 px-4 py-2.5 flex-row items-center`}>
              <TrendingDown size={15} color="#ffffff" />
              <Text style={tw`text-white text-xs font-extrabold uppercase tracking-wider ml-2`}>Debit Sheet</Text>
            </View>

            <SheetRow label="Group Number" value={values.groupNumber ?? '—'} isCurrency={false} />
            <SheetRow label="Employee Debit" value={values.employeeDebitAmt} />
            <SheetRow
              label="Chit Fund"
              value={values.chitFund}
              onPress={() => setDetailModal({ visible: true, title: 'Chit Fund Details', items: chitFundData, type: 'chit' })}
            />
            <SheetRow label="Current Account Minus" value={values.currentAccountMinus} />
            <SheetRow label="Overdue Account Minus" value={values.overdueAccountMinus} />
            <SheetRow label="Total Loan Amount" value={values.totalLoanAmount} badge="Auto" />
            <SheetRow label="Expenses" value={values.expenses} />
            <SheetRow label="LV Debit Amount" value={values.lvDebitAmount} />
            <SheetRow label="Line Return" value={values.lineReturn} />
            <SheetRow label="Line Minus" value={values.lineMinus} />
            <SheetRow label="Cash In Hand" value={values.cashInHand} badge="Auto" />
            <SheetRow label="Total Debit" value={calculatedSums.totalDebit} highlight="rose" />
            <SheetRow label="Total Collection" value={calculatedSums.totalCollection} highlight="slate" />
            <SheetRow label="Current Accounts" value={values.currentAccounts || 0} isCurrency={false} highlight="slate" />
            <SheetRow label="Overdue Accounts" value={values.overdueAccounts || 0} isCurrency={false} highlight="slate" />
            <SheetRow label="Unpaid Accounts" value={values.unpaidAccounts || 0} isCurrency={false} highlight="slate" />
            <SheetRow label="Close Accounts" value={values.closeAccounts || 0} isCurrency={false} highlight="slate" />
          </View>

          {/* Reconciliation Summary */}
          <View style={tw`bg-white rounded-2xl border border-slate-200 px-4 py-3.5 flex-row items-center justify-between`}>
            <Text style={tw`text-sm font-extrabold text-slate-700`}>Debit Amt - Credit Amt</Text>
            <Text style={tw`text-base font-extrabold ${calculatedSums.debitMinusCredit >= 0 ? 'text-slate-800' : 'text-rose-700'}`}>
              {calculatedSums.debitMinusCredit < 0 ? '-' : ''}₹{fmt(Math.abs(calculatedSums.debitMinusCredit))}
            </Text>
          </View>
        </View>
      )}

      <DatePickerModal
        visible={datePickerVisible}
        selectedDate={reportDate}
        onSelectDate={(iso) => setReportDate(iso)}
        onClose={() => setDatePickerVisible(false)}
        isDark={isDark}
      />

      {/* Breakdown Modal for Current/Overdue Collections & Chit Fund */}
      <ThittamDetailModal
        detailModal={detailModal}
        onClose={() => setDetailModal((prev) => ({ ...prev, visible: false }))}
      />
    </ScrollView>
  );
}
