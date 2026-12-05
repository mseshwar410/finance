import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { Calculator, Calendar, Layers, Percent, RefreshCw, RotateCcw, Save, Sliders } from 'lucide-react-native';
import tw from 'twrnc';
import { fetchLinesRequest, formatApiErrorMessage, updateLineSettingsRequest } from '../../../services/api/apiClient';
import useAppStore from '../../../store/useAppStore';

export default function LineSettingsScreen() {
  const storeLines = useAppStore((state) => state.lines);
  const setStoreLines = useAppStore((state) => state.setLines);
  const [lines, setLines] = useState(() => storeLines || []);
  const [loading, setLoading] = useState(() => !(storeLines && storeLines.length > 0));
  const [saving, setSaving] = useState(false);
  const [selectedLineNumber, setSelectedLineNumber] = useState('');

  const [interestPerHundred, setInterestPerHundred] = useState('0');
  const [processingFee, setProcessingFee] = useState('0');
  const [noOfDues, setNoOfDues] = useState('100');
  const [overdueDays, setOverdueDays] = useState('100');

  const loadLines = useCallback(async () => {
    try {
      const hasExisting = (useAppStore.getState().lines || []).length > 0;
      if (!hasExisting) setLoading(true);
      const res = await fetchLinesRequest();
      const list = res?.data || res || [];
      if (Array.isArray(list)) {
        setLines(list);
        setStoreLines(list);
      }
    } catch (err) {
      Alert.alert('Lines Error', formatApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [setStoreLines]);

  useEffect(() => {
    loadLines();
  }, [loadLines]);

  const activeLines = useMemo(() => {
    return lines.filter((l) => (l.status || 'ACTIVE') === 'ACTIVE');
  }, [lines]);

  useEffect(() => {
    if (activeLines.length > 0 && !selectedLineNumber) {
      setSelectedLineNumber(String(activeLines[0].lineNumber));
    }
  }, [activeLines, selectedLineNumber]);

  const currentLine = useMemo(() => {
    if (!selectedLineNumber) return null;
    return activeLines.find((l) => String(l.lineNumber) === String(selectedLineNumber)) || null;
  }, [activeLines, selectedLineNumber]);

  const syncFromLine = useCallback((lineObj) => {
    if (!lineObj) return;
    setInterestPerHundred(
      lineObj.interestPerHundred !== null && lineObj.interestPerHundred !== undefined
        ? String(lineObj.interestPerHundred)
        : '0'
    );
    setProcessingFee(
      lineObj.processingFee !== null && lineObj.processingFee !== undefined
        ? String(lineObj.processingFee)
        : '0'
    );
    setNoOfDues(
      lineObj.noOfDues !== null && lineObj.noOfDues !== undefined
        ? String(lineObj.noOfDues)
        : '100'
    );
    setOverdueDays(
      lineObj.overdueDays !== null && lineObj.overdueDays !== undefined
        ? String(lineObj.overdueDays)
        : '100'
    );
  }, []);

  useEffect(() => {
    syncFromLine(currentLine);
  }, [currentLine, syncFromLine]);

  const handleReset = () => {
    if (currentLine) {
      syncFromLine(currentLine);
    }
  };

  const handleSave = async () => {
    if (!selectedLineNumber) {
      Alert.alert('Validation', 'Please select a line first.');
      return;
    }

    const parsedInterest = interestPerHundred !== '' ? Number(interestPerHundred) : 0;
    const parsedProc = processingFee !== '' ? Number(processingFee) : 0;
    const parsedDues = noOfDues !== '' ? parseInt(noOfDues, 10) : 100;
    const parsedOverdue = overdueDays !== '' ? parseInt(overdueDays, 10) : 100;

    if (isNaN(parsedInterest) || parsedInterest < 0) {
      Alert.alert('Validation', 'Interest per hundred cannot be negative.');
      return;
    }
    if (isNaN(parsedProc) || parsedProc < 0) {
      Alert.alert('Validation', 'Processing fee cannot be negative.');
      return;
    }
    if (isNaN(parsedDues) || parsedDues <= 0) {
      Alert.alert('Validation', 'Number of dues must be greater than zero.');
      return;
    }
    if (isNaN(parsedOverdue) || parsedOverdue <= 0) {
      Alert.alert('Validation', 'Overdue days must be greater than zero.');
      return;
    }

    const payload = {
      interestPerHundred: parsedInterest,
      processingFee: parsedProc,
      noOfDues: parsedDues,
      overdueDays: parsedOverdue,
    };

    try {
      setSaving(true);
      await updateLineSettingsRequest(Number(selectedLineNumber), payload);
      Alert.alert('Success', 'Line settings updated successfully.');
      loadLines();
    } catch (err) {
      Alert.alert('Update Failed', formatApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  // Sample calculation preview for ₹1,000 principal (mirrors web Settings.jsx)
  const sampleLoan = 1000;
  const sampleInterest = Math.round((sampleLoan / 100) * (parseFloat(interestPerHundred) || 0));
  const sampleProcessing = Math.round((sampleLoan / 100) * (parseFloat(processingFee) || 0));
  const sampleTotal = sampleLoan + sampleInterest;
  const sampleDueCount = Math.max(1, parseInt(noOfDues, 10) || 1);
  const sampleDueAmount = Math.round(sampleTotal / sampleDueCount);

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
        {/* Top Summary Card */}
        <View style={tw`bg-white rounded-2xl border border-slate-200 p-4 mb-3 flex-row items-center justify-between`}>
          <View style={tw`flex-row items-center flex-1 mr-2`}>
            <View style={tw`w-10 h-10 rounded-xl bg-indigo-50 items-center justify-center mr-3`}>
              <Sliders size={20} color="#4f46e5" />
            </View>
            <View style={tw`flex-1`}>
              <Text style={tw`text-sm font-bold text-slate-800`}>Default Loan Parameters</Text>
              <Text style={tw`text-xs text-slate-500 mt-0.5`}>Active lines only</Text>
            </View>
          </View>

          <View style={tw`flex-row items-center gap-2`}>
            <View style={tw`px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200`}>
              <Text style={tw`text-[11px] font-bold text-emerald-700`}>
                {activeLines.length} Active
              </Text>
            </View>
            <Pressable
              onPress={loadLines}
              style={tw`p-2 rounded-xl bg-slate-100 border border-slate-200`}
            >
              <RefreshCw size={15} color="#475569" />
            </Pressable>
          </View>
        </View>

        {/* Line Selector */}
        <View style={tw`bg-white rounded-2xl border border-slate-200 p-4 mb-3`}>
          <Text style={tw`text-xs font-bold uppercase text-slate-500 mb-2.5`}>Select Line</Text>
          {loading ? (
            <ActivityIndicator color="#4f46e5" style={tw`py-3`} />
          ) : activeLines.length === 0 ? (
            <Text style={tw`text-xs text-slate-500 py-2`}>No active lines found.</Text>
          ) : (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={tw`gap-2`}>
              {activeLines.map((line) => {
                const selected = String(line.lineNumber) === String(selectedLineNumber);
                return (
                  <Pressable
                    key={line.id || line.lineNumber}
                    onPress={() => setSelectedLineNumber(String(line.lineNumber))}
                    style={tw`px-3.5 py-2.5 rounded-xl border ${
                      selected ? 'bg-indigo-600 border-indigo-600' : 'bg-slate-50 border-slate-200'
                    }`}
                  >
                    <Text style={tw`text-xs font-bold ${selected ? 'text-white' : 'text-slate-800'}`}>
                      Line #{line.lineNumber} · {line.lineName}
                    </Text>
                    <Text style={tw`text-[10px] mt-0.5 ${selected ? 'text-indigo-100' : 'text-slate-500'}`}>
                      {line.lineType || 'DAILY'}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          )}
        </View>

        {/* Settings Form */}
        <View style={tw`bg-white rounded-2xl border border-slate-200 p-4 mb-3`}>
          <Text style={tw`text-xs font-bold uppercase text-slate-500 mb-3`}>Parameters</Text>

          <View style={tw`flex-row gap-3 mb-3`}>
            <View style={tw`flex-1`}>
              <View style={tw`flex-row items-center mb-1`}>
                <Percent size={13} color="#4f46e5" />
                <Text style={tw`text-xs font-semibold text-slate-600 ml-1`}>Interest / ₹100</Text>
              </View>
              <TextInput
                value={interestPerHundred}
                onChangeText={setInterestPerHundred}
                keyboardType="numeric"
                placeholder="0"
                placeholderTextColor="#94a3b8"
                style={tw`bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-800`}
              />
            </View>

            <View style={tw`flex-1`}>
              <View style={tw`flex-row items-center mb-1`}>
                <Calculator size={13} color="#4f46e5" />
                <Text style={tw`text-xs font-semibold text-slate-600 ml-1`}>Proc. Fee / ₹100</Text>
              </View>
              <TextInput
                value={processingFee}
                onChangeText={setProcessingFee}
                keyboardType="numeric"
                placeholder="0"
                placeholderTextColor="#94a3b8"
                style={tw`bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-800`}
              />
            </View>
          </View>

          <View style={tw`flex-row gap-3`}>
            <View style={tw`flex-1`}>
              <View style={tw`flex-row items-center mb-1`}>
                <Layers size={13} color="#4f46e5" />
                <Text style={tw`text-xs font-semibold text-slate-600 ml-1`}>No. of Dues</Text>
              </View>
              <TextInput
                value={noOfDues}
                onChangeText={setNoOfDues}
                keyboardType="numeric"
                placeholder="100"
                placeholderTextColor="#94a3b8"
                style={tw`bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-800`}
              />
            </View>

            <View style={tw`flex-1`}>
              <View style={tw`flex-row items-center mb-1`}>
                <Calendar size={13} color="#4f46e5" />
                <Text style={tw`text-xs font-semibold text-slate-600 ml-1`}>Overdue Days</Text>
              </View>
              <TextInput
                value={overdueDays}
                onChangeText={setOverdueDays}
                keyboardType="numeric"
                placeholder="100"
                placeholderTextColor="#94a3b8"
                style={tw`bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-800`}
              />
            </View>
          </View>
        </View>

        {/* Live Calculation Preview Card (₹1,000 Principal) */}
        <View style={tw`bg-indigo-50 rounded-2xl border border-indigo-200 p-4 mb-4`}>
          <Text style={tw`text-xs font-bold uppercase text-indigo-700 mb-2.5`}>
            Sample Preview (₹1,000 Principal)
          </Text>
          <View style={tw`flex-row justify-between mb-1.5`}>
            <Text style={tw`text-xs text-indigo-700`}>Interest Amount</Text>
            <Text style={tw`text-xs font-bold text-indigo-900`}>₹{sampleInterest}</Text>
          </View>
          <View style={tw`flex-row justify-between mb-1.5`}>
            <Text style={tw`text-xs text-indigo-700`}>Processing Fee</Text>
            <Text style={tw`text-xs font-bold text-indigo-900`}>₹{sampleProcessing}</Text>
          </View>
          <View style={tw`flex-row justify-between mb-1.5`}>
            <Text style={tw`text-xs text-indigo-700`}>Total Repayment</Text>
            <Text style={tw`text-xs font-bold text-indigo-900`}>₹{sampleTotal}</Text>
          </View>
          <View style={tw`flex-row justify-between pt-2 mt-1 border-t border-indigo-200`}>
            <Text style={tw`text-xs font-bold text-indigo-800`}>Due Amount ({sampleDueCount} dues)</Text>
            <Text style={tw`text-sm font-extrabold text-indigo-700`}>₹{sampleDueAmount}</Text>
          </View>
        </View>

        {/* Action Buttons */}
        <View style={tw`flex-row gap-3`}>
          <Pressable
            onPress={handleReset}
            disabled={saving || !currentLine}
            style={({ pressed }) => [
              tw`flex-1 bg-white border border-slate-300 rounded-2xl py-3.5 flex-row items-center justify-center`,
              { opacity: pressed ? 0.8 : 1 },
            ]}
          >
            <RotateCcw size={16} color="#475569" />
            <Text style={tw`text-slate-700 text-sm font-bold ml-1.5`}>Reset</Text>
          </Pressable>

          <Pressable
            onPress={handleSave}
            disabled={saving || !selectedLineNumber}
            style={({ pressed }) => [
              tw`flex-2 bg-indigo-600 rounded-2xl py-3.5 flex-row items-center justify-center`,
              { flex: 2, opacity: saving || pressed ? 0.8 : 1 },
            ]}
          >
            {saving ? (
              <ActivityIndicator color="#ffffff" size="small" />
            ) : (
              <>
                <Save size={16} color="#ffffff" />
                <Text style={tw`text-white text-sm font-bold ml-1.5`}>Save Settings</Text>
              </>
            )}
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
