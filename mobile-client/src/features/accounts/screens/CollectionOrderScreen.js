import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Animated, FlatList, Modal, PanResponder, Pressable, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { ArrowUpDown, Check, ChevronDown, CreditCard, GripVertical, ListOrdered, MapPin, Phone, RotateCcw, Save, User, X } from 'lucide-react-native';
import tw from 'twrnc';
import { fetchCollectionOrder, fetchCustomerDetailsRequest, fetchLinesRequest, formatApiErrorMessage, saveCollectionOrder } from '../../../services/api/apiClient';
import { formatCurrency } from '../../../shared/utils/dateUtils';
import useAppStore from '../../../store/useAppStore';

const ROW_HEIGHT = 68;
const ROW_GAP = 8;
const ITEM_STRIDE = ROW_HEIGHT + ROW_GAP;

const OrderAccountRow = React.memo(function OrderAccountRow({
  item,
  index,
  isDark,
  isDragging,
  dragOffsetY,
  onDragStart,
  onDragMove,
  onDragEnd,
  onCustomerIdPress,
}) {
  const indexRef = useRef(index);
  indexRef.current = index;

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: () => {
          onDragStart(indexRef.current);
        },
        onPanResponderMove: (_, gestureState) => {
          onDragMove(gestureState.dy);
        },
        onPanResponderRelease: () => {
          onDragEnd();
        },
        onPanResponderTerminate: () => {
          onDragEnd();
        },
      }),
    [onDragStart, onDragMove, onDragEnd]
  );

  const Container = isDragging ? Animated.View : View;
  const containerStyle = [
    tw`flex-row items-center px-3 rounded-2xl border ${isDragging
      ? (isDark ? 'bg-slate-700 border-indigo-400' : 'bg-indigo-50 border-indigo-500')
      : (isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200')
      }`,
    {
      height: ROW_HEIGHT,
      marginBottom: ROW_GAP,
      ...(isDragging
        ? {
          zIndex: 50,
          elevation: 8,
          shadowColor: '#4f46e5',
          shadowOffset: { width: 0, height: 6 },
          shadowOpacity: 0.25,
          shadowRadius: 10,
          transform: [{ translateY: dragOffsetY }, { scale: 1.02 }],
        }
        : {
          shadowColor: '#0f172a',
          shadowOffset: { width: 0, height: 1 },
          shadowOpacity: 0.04,
          shadowRadius: 3,
          elevation: 1,
        }),
    },
  ];

  return (
    <Container style={containerStyle}>
      {/* Drag Handle */}
      <View
        {...panResponder.panHandlers}
        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        style={tw`pr-2.5 py-2 justify-center items-center`}
      >
        <GripVertical size={18} color={isDragging ? '#4f46e5' : isDark ? '#94a3b8' : '#64748b'} />
      </View>

      {/* Sequence Number Badge */}
      <View style={tw`w-8 h-8 rounded-xl ${isDark ? 'bg-indigo-950/70 border border-indigo-800/60' : 'bg-indigo-50 border border-indigo-200'} items-center justify-center mr-3`}>
        <Text style={tw`text-xs font-black ${isDark ? 'text-indigo-300' : 'text-indigo-700'}`}>
          {index + 1}
        </Text>
      </View>

      {/* Account Number, Tappable Customer ID & Name */}
      <View style={tw`flex-1 min-w-0 justify-center`}>
        <View style={tw`flex-row items-center gap-2`}>
          <Text style={tw`text-sm font-black ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>
            #{item.accountNumber}
          </Text>
          {!!item.customerCode && (
            <TouchableOpacity
              onPress={() => onCustomerIdPress(item)}
              hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
              activeOpacity={0.75}
              style={tw`px-2 py-0.5 rounded-md ${isDark ? 'bg-blue-950/70 border border-blue-700/70' : 'bg-blue-50 border border-blue-200'}`}
            >
              <Text style={tw`text-[11px] font-extrabold ${isDark ? 'text-blue-300' : 'text-blue-700'}`}>
                {item.customerCode}
              </Text>
            </TouchableOpacity>
          )}
        </View>
        <Text style={tw`text-xs font-bold mt-1 ${isDark ? 'text-slate-200' : 'text-slate-700'}`} numberOfLines={1}>
          {item.customerName || 'Customer'}
        </Text>
      </View>
    </Container>
  );
});

const CustomerDetailsModal = React.memo(function CustomerDetailsModal({ visible, item, onClose, isDark }) {
  const [details, setDetails] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!visible || !item?.customerCode) {
      setDetails(null);
      return;
    }
    let cancelled = false;
    setLoading(true);
    fetchCustomerDetailsRequest(item.customerCode)
      .then((res) => {
        if (!cancelled) {
          setDetails(res?.data || res || null);
        }
      })
      .catch(() => {
        if (!cancelled) setDetails(null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [visible, item?.customerCode]);

  if (!visible || !item) return null;

  const cust = details?.customer || details || {};
  const displayName = cust.name || item.customerName || '—';
  const displayPhone = cust.mobileNumber || cust.phone || item.phone || '—';
  const displayAddress = cust.address || item.address || '—';
  const displayArea = cust.area || '—';
  const creditLimit = cust.creditLimit !== undefined ? cust.creditLimit : details?.creditLimit;
  const activeAccounts = details?.activeAccounts || cust.loanAccounts || [];

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onClose}>
      <Pressable onPress={onClose} style={tw`flex-1 justify-center items-center bg-black/60 px-5`}>
        <Pressable
          onPress={(e) => e.stopPropagation()}
          style={tw`w-full max-w-sm rounded-3xl border p-4 ${isDark ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-200'} shadow-2xl`}
        >
          <View style={tw`flex-row items-center justify-between pb-3 border-b ${isDark ? 'border-slate-800' : 'border-slate-100'}`}>
            <View style={tw`flex-row items-center gap-2.5 flex-1 mr-2`}>
              <View style={tw`w-9 h-9 rounded-xl ${isDark ? 'bg-blue-950/70' : 'bg-blue-50'} items-center justify-center`}>
                <User size={18} color={isDark ? '#60a5fa' : '#2563eb'} />
              </View>
              <View style={tw`flex-1`}>
                <Text style={tw`text-sm font-black ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>
                  {item.customerCode}
                </Text>
                <Text style={tw`text-[11px] font-semibold ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  Account #{item.accountNumber}
                </Text>
              </View>
            </View>
            <TouchableOpacity onPress={onClose} style={tw`w-7 h-7 rounded-full bg-rose-500 items-center justify-center`}>
              <X size={14} color="#ffffff" />
            </TouchableOpacity>
          </View>

          {loading ? (
            <View style={tw`py-8 items-center justify-center`}>
              <ActivityIndicator size="small" color="#4f46e5" />
              <Text style={tw`text-xs mt-2 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                Loading customer details...
              </Text>
            </View>
          ) : (
            <ScrollView style={tw`mt-3 max-h-80`} showsVerticalScrollIndicator={false}>
              <View style={tw`gap-2.5`}>
                <View style={tw`p-3 rounded-2xl border ${isDark ? 'bg-slate-800/70 border-slate-700' : 'bg-slate-50 border-slate-200'}`}>
                  <Text style={tw`text-[10px] font-bold uppercase ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                    Customer Name
                  </Text>
                  <Text style={tw`text-sm font-black mt-0.5 ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>
                    {displayName}
                  </Text>
                </View>

                <View style={tw`flex-row gap-2.5`}>
                  <View style={tw`flex-1 p-3 rounded-2xl border ${isDark ? 'bg-slate-800/70 border-slate-700' : 'bg-slate-50 border-slate-200'}`}>
                    <View style={tw`flex-row items-center gap-1`}>
                      <Phone size={11} color={isDark ? '#94a3b8' : '#64748b'} />
                      <Text style={tw`text-[10px] font-bold uppercase ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                        Mobile
                      </Text>
                    </View>
                    <Text style={tw`text-xs font-bold mt-1 ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>
                      {displayPhone}
                    </Text>
                  </View>

                  <View style={tw`flex-1 p-3 rounded-2xl border ${isDark ? 'bg-slate-800/70 border-slate-700' : 'bg-slate-50 border-slate-200'}`}>
                    <View style={tw`flex-row items-center gap-1`}>
                      <CreditCard size={11} color={isDark ? '#94a3b8' : '#64748b'} />
                      <Text style={tw`text-[10px] font-bold uppercase ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                        Credit Limit
                      </Text>
                    </View>
                    <Text style={tw`text-xs font-black mt-1 ${isDark ? 'text-emerald-300' : 'text-emerald-700'}`}>
                      {creditLimit !== undefined && creditLimit !== null ? formatCurrency(creditLimit) : '—'}
                    </Text>
                  </View>
                </View>

                <View style={tw`p-3 rounded-2xl border ${isDark ? 'bg-slate-800/70 border-slate-700' : 'bg-slate-50 border-slate-200'}`}>
                  <View style={tw`flex-row items-center gap-1`}>
                    <MapPin size={11} color={isDark ? '#94a3b8' : '#64748b'} />
                    <Text style={tw`text-[10px] font-bold uppercase ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                      Area & Address
                    </Text>
                  </View>
                  {displayArea !== '—' && (
                    <Text style={tw`text-xs font-extrabold mt-1 ${isDark ? 'text-indigo-300' : 'text-indigo-700'}`}>
                      {displayArea}
                    </Text>
                  )}
                  <Text style={tw`text-xs font-semibold mt-0.5 ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>
                    {displayAddress}
                  </Text>
                </View>

                {Array.isArray(activeAccounts) && activeAccounts.length > 0 && (
                  <View style={tw`p-3 rounded-2xl border ${isDark ? 'bg-slate-800/70 border-slate-700' : 'bg-slate-50 border-slate-200'}`}>
                    <Text style={tw`text-[10px] font-bold uppercase mb-1.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                      Linked Accounts ({activeAccounts.length})
                    </Text>
                    <View style={tw`gap-1.5`}>
                      {activeAccounts.map((acc, idx) => (
                        <View key={acc.id || idx} style={tw`flex-row items-center justify-between`}>
                          <Text style={tw`text-xs font-bold ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>
                            #{acc.accountNo} • Line {acc.lineNumber}
                          </Text>
                          <Text style={tw`text-[11px] font-extrabold ${String(acc.status).toUpperCase() === 'ACTIVE' ? 'text-emerald-600' : 'text-slate-500'}`}>
                            {acc.status || 'ACTIVE'}
                          </Text>
                        </View>
                      ))}
                    </View>
                  </View>
                )}
              </View>
            </ScrollView>
          )}
        </Pressable>
      </Pressable>
    </Modal>
  );
});

const LineSelectModal = React.memo(function LineSelectModal({ visible, lines, selectedLine, onSelect, onClose, isDark }) {
  const keyExtractor = useCallback((item) => String(item.lineNumber), []);
  const renderItem = useCallback(({ item }) => {
    const val = String(item.lineNumber);
    const active = String(selectedLine) === val;
    return (
      <TouchableOpacity
        onPress={() => onSelect(val)}
        style={tw`flex-row items-center justify-between px-3 py-3 rounded-xl mb-1 ${active ? (isDark ? 'bg-indigo-950/60' : 'bg-indigo-50') : ''}`}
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
      <View style={tw`flex-1 justify-center items-center bg-black/60 px-5`}>
        <View style={tw`w-full max-w-sm rounded-3xl border p-4 max-h-[70%] ${isDark ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-200'}`}>
          <View style={tw`flex-row items-center justify-between pb-3 mb-2 border-b ${isDark ? 'border-slate-800' : 'border-slate-100'}`}>
            <Text style={tw`text-sm font-black ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>Select Line</Text>
            <TouchableOpacity onPress={onClose} style={tw`w-7 h-7 rounded-full bg-rose-500 items-center justify-center`}>
              <X size={14} color="#ffffff" />
            </TouchableOpacity>
          </View>
          <FlatList data={lines} keyExtractor={keyExtractor} renderItem={renderItem} />
        </View>
      </View>
    </Modal>
  );
});

export default function CollectionOrderScreen() {
  const theme = useAppStore((s) => s.theme);
  const setLineCustomers = useAppStore((s) => s.setLineCustomers);
  const isDark = theme === 'dark';

  const [lines, setLines] = useState([]);
  const [selectedLine, setSelectedLine] = useState('');
  const [lineModalVisible, setLineModalVisible] = useState(false);

  const [originalItems, setOriginalItems] = useState([]);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  const [draggingIndex, setDraggingIndex] = useState(null);
  const [selectedCustomerItem, setSelectedCustomerItem] = useState(null);
  const [saveModalVisible, setSaveModalVisible] = useState(false);

  const itemsRef = useRef(items);
  itemsRef.current = items;
  const saveModalTimerRef = useRef(null);
  const activeDragIndexRef = useRef(null);
  const dragShiftOffsetRef = useRef(0);
  const dragOffsetY = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    fetchLinesRequest()
      .then((res) => {
        const list = Array.isArray(res) ? res : res?.data || [];
        setLines(list);
        if (list.length > 0) {
          setSelectedLine(String(list[0].lineNumber));
        }
      })
      .catch(() => setLines([]));
  }, []);

  const loadOrder = useCallback(async (lineNo) => {
    if (!lineNo) return;
    setLoading(true);
    try {
      const res = await fetchCollectionOrder(lineNo);
      const list = Array.isArray(res) ? res : res?.data || [];
      setOriginalItems(list);
      setItems(list);
      setHasUnsavedChanges(false);
    } catch (err) {
      Alert.alert('Error', formatApiErrorMessage(err));
      setOriginalItems([]);
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (selectedLine) {
      loadOrder(selectedLine);
    }
  }, [selectedLine, loadOrder]);

  const selectedLineLabel = useMemo(() => {
    const found = lines.find((l) => String(l.lineNumber) === String(selectedLine));
    return found ? `Line #${found.lineNumber} (${found.lineName || ''})` : 'Select Line';
  }, [lines, selectedLine]);

  const handleDragStart = useCallback((idx) => {
    activeDragIndexRef.current = idx;
    dragShiftOffsetRef.current = 0;
    dragOffsetY.setValue(0);
    setDraggingIndex(idx);
  }, [dragOffsetY]);

  const handleDragMove = useCallback((dy) => {
    const currentIdx = activeDragIndexRef.current;
    if (currentIdx === null) return;

    const relativeDy = dy - dragShiftOffsetRef.current;
    dragOffsetY.setValue(relativeDy);

    const stepDelta = Math.round(relativeDy / ITEM_STRIDE);
    if (stepDelta !== 0) {
      const listLen = itemsRef.current.length;
      const targetIdx = Math.max(0, Math.min(listLen - 1, currentIdx + stepDelta));
      if (targetIdx !== currentIdx) {
        setItems((prev) => {
          const next = [...prev];
          const [moved] = next.splice(currentIdx, 1);
          next.splice(targetIdx, 0, moved);
          return next;
        });
        dragShiftOffsetRef.current += (targetIdx - currentIdx) * ITEM_STRIDE;
        activeDragIndexRef.current = targetIdx;
        setDraggingIndex(targetIdx);
        dragOffsetY.setValue(dy - dragShiftOffsetRef.current);
        setHasUnsavedChanges(true);
      }
    }
  }, [dragOffsetY]);

  const handleDragEnd = useCallback(() => {
    activeDragIndexRef.current = null;
    dragShiftOffsetRef.current = 0;
    dragOffsetY.setValue(0);
    setDraggingIndex(null);
  }, [dragOffsetY]);

  const handleSortByAccountNo = useCallback(() => {
    setItems((prev) => {
      if (prev.length === 0) return prev;
      return [...prev].sort((a, b) =>
        String(a.accountNumber).localeCompare(String(b.accountNumber), undefined, { numeric: true, sensitivity: 'base' })
      );
    });
    setHasUnsavedChanges(true);
  }, []);

  const handleReset = useCallback(() => {
    setItems(originalItems);
    setHasUnsavedChanges(false);
  }, [originalItems]);

  const dismissSaveModal = useCallback(() => {
    if (saveModalTimerRef.current) {
      clearTimeout(saveModalTimerRef.current);
      saveModalTimerRef.current = null;
    }
    setSaveModalVisible(false);
  }, []);

  const showSaveModal = useCallback(() => {
    if (saveModalTimerRef.current) {
      clearTimeout(saveModalTimerRef.current);
      saveModalTimerRef.current = null;
    }
    setSaveModalVisible(true);
    saveModalTimerRef.current = setTimeout(() => {
      saveModalTimerRef.current = null;
      setSaveModalVisible(false);
    }, 1800);
  }, []);

  useEffect(() => () => {
    if (saveModalTimerRef.current) clearTimeout(saveModalTimerRef.current);
  }, []);

  const handleSave = useCallback(async () => {
    if (!selectedLine || items.length === 0) return;
    setSaving(true);
    try {
      const accountNumbers = items.map((it) => String(it.accountNumber));
      await saveCollectionOrder(accountNumbers, selectedLine);
      setLineCustomers(Number(selectedLine), []);
      setOriginalItems(items);
      setHasUnsavedChanges(false);
      showSaveModal();
    } catch (err) {
      Alert.alert('Save Failed', formatApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }, [selectedLine, items, setLineCustomers, showSaveModal]);

  const handleCustomerIdPress = useCallback((item) => {
    setSelectedCustomerItem(item);
  }, []);

  const handleCloseCustomerModal = useCallback(() => {
    setSelectedCustomerItem(null);
  }, []);

  const keyExtractor = useCallback((item, index) => String(item.id || item.accountNumber || index), []);
  const getItemLayout = useCallback((_, index) => ({
    length: ITEM_STRIDE,
    offset: ITEM_STRIDE * index,
    index,
  }), []);

  const renderItem = useCallback(
    ({ item, index }) => (
      <OrderAccountRow
        item={item}
        index={index}
        isDark={isDark}
        isDragging={draggingIndex === index}
        dragOffsetY={dragOffsetY}
        onDragStart={handleDragStart}
        onDragMove={handleDragMove}
        onDragEnd={handleDragEnd}
        onCustomerIdPress={handleCustomerIdPress}
      />
    ),
    [isDark, draggingIndex, dragOffsetY, handleDragStart, handleDragMove, handleDragEnd, handleCustomerIdPress]
  );

  return (
    <View style={tw`flex-1 ${isDark ? 'bg-slate-900' : 'bg-slate-50'}`}>
      <View style={tw`px-4 pt-3 pb-2.5 border-b ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'}`}>
        <View style={tw`flex-row items-center justify-between gap-2 mb-2.5`}>
          <TouchableOpacity
            onPress={() => setLineModalVisible(true)}
            style={tw`flex-1 flex-row items-center justify-between px-3.5 py-2.5 rounded-xl border ${isDark ? 'bg-slate-900 border-slate-700' : 'bg-slate-50 border-slate-200'}`}
          >
            <View style={tw`flex-row items-center gap-2 flex-1 mr-2`}>
              <ListOrdered size={16} color={isDark ? '#a5b4fc' : '#4f46e5'} />
              <Text style={tw`text-xs font-extrabold ${isDark ? 'text-slate-100' : 'text-slate-800'}`} numberOfLines={1}>
                {selectedLineLabel}
              </Text>
            </View>
            <ChevronDown size={16} color={isDark ? '#94a3b8' : '#64748b'} />
          </TouchableOpacity>

          <View style={tw`px-3 py-2.5 rounded-xl ${isDark ? 'bg-slate-900 border border-slate-700' : 'bg-indigo-50 border border-indigo-200'}`}>
            <Text style={tw`text-xs font-black ${isDark ? 'text-indigo-300' : 'text-indigo-700'}`}>
              {items.length} A/C
            </Text>
          </View>
        </View>

        <View style={tw`flex-row items-center gap-2`}>
          <TouchableOpacity
            onPress={handleSortByAccountNo}
            disabled={loading || items.length === 0}
            style={tw`flex-1 flex-row items-center justify-center gap-1.5 py-2 rounded-xl border ${isDark ? 'bg-slate-900 border-slate-700' : 'bg-slate-50 border-slate-200'} ${loading || items.length === 0 ? 'opacity-40' : ''}`}
          >
            <ArrowUpDown size={13} color={isDark ? '#cbd5e1' : '#334155'} />
            <Text style={tw`text-[11px] font-bold ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>Sort A/C No</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={handleReset}
            disabled={!hasUnsavedChanges || saving}
            style={tw`flex-row items-center justify-center gap-1.5 px-3 py-2 rounded-xl border ${isDark ? 'bg-slate-900 border-slate-700' : 'bg-slate-50 border-slate-200'} ${!hasUnsavedChanges || saving ? 'opacity-40' : ''}`}
          >
            <RotateCcw size={13} color={isDark ? '#cbd5e1' : '#334155'} />
            <Text style={tw`text-[11px] font-bold ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>Reset</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={handleSave}
            disabled={saving || loading || items.length === 0}
            style={tw`flex-row items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 ${saving || loading || items.length === 0 ? 'opacity-50' : ''}`}
          >
            {saving ? (
              <ActivityIndicator size="small" color="#ffffff" />
            ) : (
              <Save size={13} color="#ffffff" />
            )}
            <Text style={tw`text-[11px] font-black text-white uppercase`}>Save</Text>
          </TouchableOpacity>
        </View>
      </View>

      {loading ? (
        <View style={tw`flex-1 items-center justify-center`}>
          <ActivityIndicator size="large" color="#4f46e5" />
          <Text style={tw`text-xs font-semibold mt-2 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
            Loading collection order...
          </Text>
        </View>
      ) : (
        <FlatList
          data={items}
          extraData={draggingIndex}
          keyExtractor={keyExtractor}
          getItemLayout={getItemLayout}
          renderItem={renderItem}
          scrollEnabled={draggingIndex === null}
          contentContainerStyle={tw`p-4 pb-8`}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          initialNumToRender={16}
          maxToRenderPerBatch={20}
          windowSize={11}
          ListEmptyComponent={
            <View style={tw`py-12 items-center`}>
              <Text style={tw`text-xs font-semibold ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                No active accounts found for this line.
              </Text>
            </View>
          }
        />
      )}

      <CustomerDetailsModal
        visible={selectedCustomerItem !== null}
        item={selectedCustomerItem}
        onClose={handleCloseCustomerModal}
        isDark={isDark}
      />

      <LineSelectModal
        visible={lineModalVisible}
        lines={lines}
        selectedLine={selectedLine}
        onSelect={(val) => {
          setSelectedLine(val);
          setLineModalVisible(false);
        }}
        onClose={() => setLineModalVisible(false)}
        isDark={isDark}
      />

      <Modal
        transparent
        animationType="fade"
        visible={saveModalVisible}
        onRequestClose={dismissSaveModal}
      >
        <Pressable
          onPress={dismissSaveModal}
          style={tw`flex-1 items-center justify-center bg-black/35 px-6`}
        >
          <Pressable
            onPress={dismissSaveModal}
            style={tw`w-44 rounded-2xl border px-5 py-4 items-center shadow-lg ${isDark ? 'bg-slate-900 border-emerald-500/30' : 'bg-white border-emerald-200'}`}
          >
            <View style={tw`w-9 h-9 rounded-full items-center justify-center mb-2 ${isDark ? 'bg-emerald-500/20' : 'bg-emerald-50'}`}>
              <Check size={18} color="#10b981" strokeWidth={2.8} />
            </View>
            <Text style={tw`text-sm font-extrabold tracking-wide ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>
              Saved
            </Text>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}
