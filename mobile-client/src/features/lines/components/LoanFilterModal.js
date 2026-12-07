import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { Animated, Modal, Pressable, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { CheckCircle, Filter, MapPin, X } from 'lucide-react-native';
import tw from 'twrnc';
import useTranslation from '../../../locales';

function LoanFilterModal({
  visible,
  onClose,
  isDark,
  isWeeklyLine,
  loanTypeFilter,
  weeklyDayFilter,
  areaFilter,
  availableAreas,
  getCurrentDayName,
  onSelectLoanType,
  onSelectWeeklyDay,
  onSelectArea,
}) {
  const { t } = useTranslation();

  const [draftLoanType, setDraftLoanType] = useState(loanTypeFilter);
  const [draftWeeklyDay, setDraftWeeklyDay] = useState(weeklyDayFilter);

  const modalAnim = useRef(new Animated.Value(0)).current;
  const weeklyExpandAnim = useRef(new Animated.Value(loanTypeFilter === 'Weekly' ? 1 : 0)).current;

  useEffect(() => {
    if (visible) {
      setDraftLoanType(loanTypeFilter);
      setDraftWeeklyDay(weeklyDayFilter);
      weeklyExpandAnim.setValue(loanTypeFilter === 'Weekly' ? 1 : 0);
      modalAnim.setValue(0);
      Animated.timing(modalAnim, {
        toValue: 1,
        duration: 110,
        useNativeDriver: true,
      }).start();
    }
  }, [visible, loanTypeFilter, weeklyDayFilter, modalAnim, weeklyExpandAnim]);

  useEffect(() => {
    Animated.timing(weeklyExpandAnim, {
      toValue: draftLoanType === 'Weekly' ? 1 : 0,
      duration: 140,
      useNativeDriver: false,
    }).start();
  }, [draftLoanType, weeklyExpandAnim]);

  const handleClose = useCallback(
    (afterClose) => {
      Animated.timing(modalAnim, {
        toValue: 0,
        duration: 85,
        useNativeDriver: true,
      }).start(() => {
        onClose();
        if (typeof afterClose === 'function') {
          afterClose();
        }
      });
    },
    [modalAnim, onClose]
  );

  const frequencyOptions = useMemo(
    () => [
      { value: 'All', label: t('filterModal.all') },
      { value: 'Daily', label: t('filterModal.daily') },
      { value: 'Weekly', label: t('filterModal.weekly') },
      { value: 'Monthly', label: t('filterModal.monthly') },
    ],
    [t]
  );

  const weeklyDayOptions = useMemo(
    () => [
      { value: 'All', label: t('filterModal.all') },
      { value: 'Sunday', label: t('filterModal.sunday') },
      { value: 'Monday', label: t('filterModal.monday') },
      { value: 'Tuesday', label: t('filterModal.tuesday') },
      { value: 'Wednesday', label: t('filterModal.wednesday') },
      { value: 'Thursday', label: t('filterModal.thursday') },
      { value: 'Friday', label: t('filterModal.friday') },
      { value: 'Saturday', label: t('filterModal.saturday') },
    ],
    [t]
  );

  const areaOptions = useMemo(() => ['All', ...(availableAreas || [])], [availableAreas]);

  const handleFrequencyPress = (value) => {
    if (value === 'Weekly') {
      const nextDay = draftLoanType !== 'Weekly' ? getCurrentDayName() : draftWeeklyDay;
      setDraftLoanType('Weekly');
      setDraftWeeklyDay(nextDay);
    } else {
      setDraftLoanType(value);
      setDraftWeeklyDay('All');
      handleClose(() => {
        onSelectLoanType(value, 'All');
      });
    }
  };

  const handleDayPress = (dayValue) => {
    setDraftWeeklyDay(dayValue);
    handleClose(() => {
      if (!isWeeklyLine) {
        onSelectLoanType('Weekly', dayValue);
      } else {
        onSelectWeeklyDay(dayValue);
      }
    });
  };

  const handleAreaPress = (area) => {
    handleClose(() => {
      onSelectArea(area);
    });
  };

  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={() => handleClose()}
    >
      <Animated.View style={[tw`flex-1 bg-black/50 justify-center items-center px-5`, { opacity: modalAnim }]}>
        <Pressable
          onPress={() => handleClose()}
          style={tw`flex-1 w-full justify-center items-center`}
        >
          <Animated.View
            style={[
              tw`w-full max-w-sm`,
              {
                opacity: modalAnim,
                transform: [
                  {
                    scale: modalAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0.95, 1],
                    }),
                  },
                ],
              },
            ]}
          >
            <Pressable
              onPress={(e) => e.stopPropagation()}
              style={tw`w-full rounded-2xl border p-4 ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'}`}
            >
              <View style={tw`flex-row items-center justify-between pb-3 border-b ${isDark ? 'border-slate-700' : 'border-slate-100'}`}>
                <View style={tw`flex-row items-center`}>
                  <Filter size={17} color="#4f46e5" />
                  <Text style={tw`text-base font-bold ml-2 ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>
                    {t('filterModal.title')}
                  </Text>
                </View>
                <TouchableOpacity onPress={() => handleClose()} style={tw`p-1`}>
                  <X size={18} color={isDark ? '#94a3b8' : '#64748b'} />
                </TouchableOpacity>
              </View>

              <ScrollView style={tw`mt-3 max-h-96`} showsVerticalScrollIndicator={false}>
                {!isWeeklyLine && (
                  <View style={tw`mb-3 pb-3 border-b ${isDark ? 'border-slate-700' : 'border-slate-100'}`}>
                    <View style={tw`flex-row gap-1.5`}>
                      {frequencyOptions.map((opt) => {
                        const selected = draftLoanType === opt.value;
                        return (
                          <TouchableOpacity
                            key={opt.value}
                            onPress={() => handleFrequencyPress(opt.value)}
                            style={tw`flex-1 py-2 px-1.5 rounded-xl border items-center justify-center ${selected
                              ? 'bg-indigo-600 border-indigo-600'
                              : isDark
                                ? 'bg-slate-900/50 border-slate-700'
                                : 'bg-slate-50 border-slate-200'
                              }`}
                          >
                            <Text
                              numberOfLines={1}
                              adjustsFontSizeToFit
                              minimumFontScale={0.78}
                              style={tw`text-xs font-bold ${selected ? 'text-white' : isDark ? 'text-slate-200' : 'text-slate-700'}`}
                            >
                              {opt.label}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>

                    <Animated.View
                      pointerEvents={draftLoanType === 'Weekly' ? 'auto' : 'none'}
                      style={{
                        overflow: 'hidden',
                        opacity: weeklyExpandAnim,
                        maxHeight: weeklyExpandAnim.interpolate({
                          inputRange: [0, 1],
                          outputRange: [0, 46],
                        }),
                        marginTop: weeklyExpandAnim.interpolate({
                          inputRange: [0, 1],
                          outputRange: [0, 10],
                        }),
                      }}
                    >
                      <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        contentContainerStyle={tw`gap-1.5`}
                      >
                        {weeklyDayOptions.map((day) => {
                          const daySelected = draftWeeklyDay === day.value;
                          return (
                            <TouchableOpacity
                              key={day.value}
                              onPress={() => handleDayPress(day.value)}
                              style={tw`px-3 py-1.5 rounded-lg border ${daySelected
                                ? 'bg-indigo-600 border-indigo-600'
                                : isDark
                                  ? 'bg-slate-700 border-slate-600'
                                  : 'bg-white border-slate-200'
                                }`}
                            >
                              <Text style={tw`text-xs font-semibold ${daySelected ? 'text-white' : isDark ? 'text-slate-200' : 'text-slate-700'}`}>
                                {day.label}
                              </Text>
                            </TouchableOpacity>
                          );
                        })}
                      </ScrollView>
                    </Animated.View>
                  </View>
                )}

                <Text style={tw`text-xs font-bold uppercase text-slate-500 mb-2`}>{t('filterModal.area')}</Text>
                <View style={tw`gap-2 mb-3`}>
                  {areaOptions.map((area) => {
                    const selected = areaFilter === area;
                    return (
                      <TouchableOpacity
                        key={area}
                        onPress={() => handleAreaPress(area)}
                        style={tw`flex-row items-center justify-between px-3.5 py-2.5 rounded-xl border ${selected
                          ? 'bg-indigo-600 border-indigo-600'
                          : isDark
                            ? 'bg-slate-900/50 border-slate-700'
                            : 'bg-slate-50 border-slate-200'
                          }`}
                      >
                        <View style={tw`flex-row items-center flex-1 mr-2`}>
                          <MapPin size={15} color={selected ? '#ffffff' : isDark ? '#94a3b8' : '#64748b'} />
                          <Text
                            style={tw`text-sm font-semibold ml-2 ${selected ? 'text-white' : isDark ? 'text-slate-200' : 'text-slate-700'}`}
                            numberOfLines={1}
                          >
                            {area === 'All' ? t('filterModal.all') : area}
                          </Text>
                        </View>
                        {selected ? <CheckCircle size={16} color="#ffffff" /> : null}
                      </TouchableOpacity>
                    );
                  })}
                </View>

                {isWeeklyLine && (
                  <View style={tw`gap-2 pt-2 border-t ${isDark ? 'border-slate-700' : 'border-slate-100'}`}>
                    <View style={tw`flex-row flex-wrap gap-1.5`}>
                      {weeklyDayOptions.map((day) => {
                        const daySelected = draftWeeklyDay === day.value;
                        return (
                          <TouchableOpacity
                            key={day.value}
                            onPress={() => handleDayPress(day.value)}
                            style={tw`px-3 py-1.5 rounded-lg border ${daySelected
                              ? 'bg-indigo-600 border-indigo-600'
                              : isDark
                                ? 'bg-slate-700 border-slate-600'
                                : 'bg-white border-slate-200'
                              }`}
                          >
                            <Text style={tw`text-xs font-semibold ${daySelected ? 'text-white' : isDark ? 'text-slate-200' : 'text-slate-700'}`}>
                              {day.label}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  </View>
                )}
              </ScrollView>
            </Pressable>
          </Animated.View>
        </Pressable>
      </Animated.View>
    </Modal>
  );
}

export default React.memo(LoanFilterModal);
