import React, { useState, useRef, useEffect } from 'react';
import { Text, View, ScrollView, TouchableOpacity, TextInput, Alert, Animated } from 'react-native';
import * as LocalAuthentication from 'expo-local-authentication';
import { LogOut, Sun, Moon, Fingerprint, CheckCircle, XCircle, Languages, Wallet, Banknote, Plus, RotateCcw, X } from 'lucide-react-native';
import tw from 'twrnc';
import useAppStore from '../../../store/useAppStore';
import useTranslation from '../../../locales';

export default function ProfileScreen() {
  const user = useAppStore((state) => state.user);
  const apiUrl = useAppStore((state) => state.apiUrl);
  const clientId = useAppStore((state) => state.clientId);
  const theme = useAppStore((state) => state.theme);
  const setTheme = useAppStore((state) => state.setTheme);
  const biometricsEnabled = useAppStore((state) => state.biometricsEnabled);
  const setBiometricsEnabled = useAppStore((state) => state.setBiometricsEnabled);
  const quickAmounts = useAppStore((state) => state.quickAmounts);
  const setQuickAmounts = useAppStore((state) => state.setQuickAmounts);
  const showCustomerBalanceInModal = useAppStore((state) => state.showCustomerBalanceInModal);
  const setShowCustomerBalanceInModal = useAppStore((state) => state.setShowCustomerBalanceInModal);
  const logout = useAppStore((state) => state.logout);
  const isDark = theme === 'dark';
  const { t, language, setLanguage } = useTranslation();

  const [toastMessage, setToastMessage] = useState(null);
  const [newQuickAmount, setNewQuickAmount] = useState('');

  const handleAddQuickAmount = () => {
    const parsed = parseInt((newQuickAmount || '').replace(/[^0-9]/g, ''), 10);
    if (!parsed || parsed <= 0) return;
    setQuickAmounts([...(quickAmounts || []), parsed]);
    setNewQuickAmount('');
  };

  const handleRemoveQuickAmount = (amt) => {
    setQuickAmounts((quickAmounts || []).filter((item) => item !== amt));
  };

  const handleResetQuickAmounts = () => {
    setQuickAmounts([100, 200, 500, 1000]);
  };

  useEffect(() => {
    if (toastMessage) {
      const timer = setTimeout(() => setToastMessage(null), 2500);
      return () => clearTimeout(timer);
    }
  }, [toastMessage]);

  const switchAnim = useRef(new Animated.Value(biometricsEnabled ? 1 : 0)).current;

  useEffect(() => {
    Animated.timing(switchAnim, {
      toValue: biometricsEnabled ? 1 : 0,
      duration: 220,
      useNativeDriver: false,
    }).start();
  }, [biometricsEnabled, switchAnim]);

  const handleToggleBiometrics = async () => {
    if (biometricsEnabled) {
      setBiometricsEnabled(false);
      setToastMessage({ text: 'Fingerprint Login Disabled', type: 'info' });
      return;
    }

    try {
      const hasHardware = await LocalAuthentication.hasHardwareAsync();
      const isEnrolled = await LocalAuthentication.isEnrolledAsync();

      if (!hasHardware || !isEnrolled) {
        Alert.alert(
          'Biometrics Unavailable',
          'Your device does not have fingerprint or Face ID enrolled. Please setup biometrics in your phone Settings.'
        );
        return;
      }

      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: 'Confirm Fingerprint to Enable Quick Login',
        fallbackLabel: 'Use Password',
      });

      if (result.success) {
        setBiometricsEnabled(true);
        setToastMessage({ text: 'Fingerprint Login Enabled Successfully', type: 'success' });
      }
    } catch (_) { }
  };

  const getInitials = (name) => {
    if (!name) return 'U';
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  };

  return (
    <ScrollView contentContainerStyle={tw`${isDark ? 'bg-slate-900' : 'bg-slate-50'} p-4 pb-10 flex-grow`}>
      {/* Agent Profile Header */}
      <View style={tw`${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'} rounded-2xl border p-4 items-center mb-3 shadow-sm`}>
        <View style={tw`w-[56px] h-[56px] rounded-full bg-indigo-500 justify-center items-center mb-2 border-2 border-indigo-400`}>
          <Text style={tw`text-xl font-bold text-white`}>{getInitials(user?.name)}</Text>
        </View>
        <Text style={tw`text-base font-extrabold ${isDark ? 'text-slate-50' : 'text-slate-800'}`}>{user?.name || 'Field Agent'}</Text>
        <Text style={tw`text-[11px] ${isDark ? 'text-slate-400' : 'text-slate-500'} mt-0.5`}>{user?.email || 'agent@lms.com'}</Text>
        <View style={tw`flex-row mt-1.5`}>
          <View style={tw`${isDark ? 'bg-indigo-500/15 border-indigo-500/30' : 'bg-indigo-50 border-indigo-200'} border px-2 py-0.5 rounded-xl`}>
            <Text style={tw`text-[9px] font-bold ${isDark ? 'text-indigo-400' : 'text-indigo-600'}`}>
              {user?.role || 'FIELD EMPLOYEE'}
            </Text>
          </View>
        </View>
      </View>

      {/* App Display & Security Settings */}
      <View style={tw`${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'} rounded-2xl border p-4 mb-4 shadow-sm`}>
        <Text style={tw`text-sm font-bold ${isDark ? 'text-slate-50' : 'text-slate-800'} mb-3`}>
          {t('profile.appConfig')}
        </Text>

        {/* Dynamic Language Switcher (Tamil / English) */}
        <View style={tw`flex-row justify-between items-center py-2.5 min-h-[46px] border-b ${isDark ? 'border-slate-700' : 'border-slate-100'}`}>
          <View style={tw`flex-row items-center gap-2`}>
            <Languages color="#6366f1" size={17} />
            <Text style={[tw`text-xs font-bold ${isDark ? 'text-slate-200' : 'text-slate-800'}`, { includeFontPadding: false, textAlignVertical: 'center' }]}>
              {t('profile.language')}
            </Text>
          </View>
          <View style={tw`flex-row rounded-xl p-0.5 ${isDark ? 'bg-slate-700' : 'bg-slate-100'} border ${isDark ? 'border-slate-600' : 'border-slate-200'}`}>
            <TouchableOpacity
              onPress={() => setLanguage('en')}
              style={tw`w-[66px] h-[28px] items-center justify-center rounded-lg ${language === 'en' ? 'bg-indigo-600 shadow-sm' : ''}`}
            >
              <Text style={[tw`text-[11px] font-bold ${language === 'en' ? 'text-white' : (isDark ? 'text-slate-300' : 'text-slate-600')}`, { includeFontPadding: false, textAlignVertical: 'center', lineHeight: 15 }]}>
                English
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => setLanguage('ta')}
              style={tw`w-[66px] h-[28px] items-center justify-center rounded-lg ${language === 'ta' ? 'bg-indigo-600 shadow-sm' : ''}`}
            >
              <Text style={[tw`text-[11px] font-bold ${language === 'ta' ? 'text-white' : (isDark ? 'text-slate-300' : 'text-slate-600')}`, { includeFontPadding: false, textAlignVertical: 'center', lineHeight: 15 }]}>
                தமிழ்
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Display Theme Switcher ('திரை அமைப்பு') */}
        <View style={tw`flex-row justify-between items-center py-2.5 min-h-[46px] border-b ${isDark ? 'border-slate-700' : 'border-slate-100'}`}>
          <View style={tw`flex-row items-center gap-2`}>
            {isDark ? <Moon color="#818cf8" size={17} /> : <Sun color="#d97706" size={17} />}
            <Text style={[tw`text-xs font-bold ${isDark ? 'text-slate-200' : 'text-slate-800'}`, { includeFontPadding: false, textAlignVertical: 'center' }]}>
              {t('profile.themeTitle')}
            </Text>
          </View>
          <View style={tw`flex-row rounded-xl p-0.5 ${isDark ? 'bg-slate-700' : 'bg-slate-100'} border ${isDark ? 'border-slate-600' : 'border-slate-200'}`}>
            <TouchableOpacity
              onPress={() => setTheme('light')}
              style={tw`w-[66px] h-[28px] items-center justify-center rounded-lg ${!isDark ? 'bg-amber-500 shadow-sm' : ''}`}
            >
              <Text style={[tw`text-[11px] font-bold ${!isDark ? 'text-white' : (isDark ? 'text-slate-300' : 'text-slate-600')}`, { includeFontPadding: false, textAlignVertical: 'center', lineHeight: 15 }]}>
                {t('profile.lightTheme')}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => setTheme('dark')}
              style={tw`w-[66px] h-[28px] items-center justify-center rounded-lg ${isDark ? 'bg-indigo-600 shadow-sm' : ''}`}
            >
              <Text style={[tw`text-[11px] font-bold ${isDark ? 'text-white' : (isDark ? 'text-slate-300' : 'text-slate-600')}`, { includeFontPadding: false, textAlignVertical: 'center', lineHeight: 15 }]}>
                {t('profile.darkTheme')}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Fingerprint Login Switch with Smooth Animation */}
        <View style={tw`flex-row justify-between items-center py-2.5 min-h-[46px] border-b ${isDark ? 'border-slate-700' : 'border-slate-100'}`}>
          <View style={tw`flex-row items-center gap-2`}>
            <Fingerprint color="#6366f1" size={17} />
            <Text style={[tw`text-xs font-bold ${isDark ? 'text-slate-200' : 'text-slate-800'}`, { includeFontPadding: false, textAlignVertical: 'center' }]}>
              {t('profile.biometrics')}
            </Text>
          </View>
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={handleToggleBiometrics}
          >
            <Animated.View
              style={[
                tw`w-12 h-6.5 rounded-full justify-center px-0.5`,
                {
                  backgroundColor: switchAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [isDark ? '#334155' : '#cbd5e1', '#4f46e5'],
                  }),
                },
              ]}
            >
              <Animated.View
                style={[
                  tw`w-5 h-5 rounded-full bg-white shadow-md`,
                  {
                    transform: [
                      {
                        translateX: switchAnim.interpolate({
                          inputRange: [0, 1],
                          outputRange: [2, 22],
                        }),
                      },
                    ],
                  },
                ]}
              />
            </Animated.View>
          </TouchableOpacity>
        </View>

        {/* Customer Balance Button Toggle in Collection Modal */}
        <View style={tw`flex-row justify-between items-center py-2.5 min-h-[46px] border-b ${isDark ? 'border-slate-700' : 'border-slate-100'}`}>
          <View style={tw`flex-row items-center gap-2 flex-1 mr-3`}>
            <Wallet color="#10b981" size={17} />
            <View style={tw`flex-1`}>
              <Text style={[tw`text-xs font-bold ${isDark ? 'text-slate-200' : 'text-slate-800'}`, { includeFontPadding: false }]}>
                {t('profile.customerBalanceToggle')}
              </Text>
              <Text style={tw`text-[10px] ${isDark ? 'text-slate-400' : 'text-slate-500'} mt-0.5`} numberOfLines={1}>
                {t('profile.customerBalanceSubtitle')}
              </Text>
            </View>
          </View>
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => setShowCustomerBalanceInModal(!showCustomerBalanceInModal)}
            style={tw`w-12 h-6.5 rounded-full justify-center px-0.5 ${showCustomerBalanceInModal ? 'bg-emerald-600' : (isDark ? 'bg-slate-700' : 'bg-slate-300')}`}
          >
            <View
              style={[
                tw`w-5 h-5 rounded-full bg-white shadow-md`,
                { transform: [{ translateX: showCustomerBalanceInModal ? 22 : 2 }] },
              ]}
            />
          </TouchableOpacity>
        </View>

        {/* Quick Amount Presets Config */}
        <View style={tw`pt-3 pb-1`}>
          <View style={tw`flex-row justify-between items-center mb-2`}>
            <View style={tw`flex-row items-center gap-2 flex-1 mr-2`}>
              <Banknote color="#6366f1" size={17} />
              <View style={tw`flex-1`}>
                <Text style={tw`text-xs font-bold ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>
                  {t('profile.quickAmountsTitle')}
                </Text>
                <Text style={tw`text-[10px] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  {t('profile.quickAmountsSubtitle')}
                </Text>
              </View>
            </View>
            <TouchableOpacity
              onPress={handleResetQuickAmounts}
              style={tw`flex-row items-center gap-1 px-2.5 py-1 rounded-lg ${isDark ? 'bg-slate-700' : 'bg-slate-100'}`}
            >
              <RotateCcw color={isDark ? '#cbd5e1' : '#475569'} size={12} />
              <Text style={tw`text-[10px] font-bold ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>
                {t('profile.resetDefaults')}
              </Text>
            </TouchableOpacity>
          </View>

          <View style={tw`flex-row flex-wrap gap-1.5 mb-2.5`}>
            {(quickAmounts || []).map((amt) => (
              <View
                key={amt}
                style={tw`flex-row items-center gap-1 pl-2.5 pr-1.5 py-1 rounded-lg border ${isDark ? 'bg-indigo-950/50 border-indigo-800/60' : 'bg-indigo-50 border-indigo-200'}`}
              >
                <Text style={tw`text-xs font-extrabold ${isDark ? 'text-indigo-300' : 'text-indigo-700'}`}>
                  ₹{amt}
                </Text>
                <TouchableOpacity
                  onPress={() => handleRemoveQuickAmount(amt)}
                  hitSlop={{ top: 6, bottom: 6, left: 4, right: 6 }}
                  style={tw`p-0.5`}
                >
                  <X color={isDark ? '#a5b4fc' : '#6366f1'} size={12} />
                </TouchableOpacity>
              </View>
            ))}
          </View>

          <View style={tw`flex-row items-center gap-2`}>
            <View style={tw`flex-1 flex-row items-center rounded-xl border px-3 h-9 ${isDark ? 'bg-slate-900/60 border-slate-700' : 'bg-slate-50 border-slate-200'}`}>
              <Text style={tw`text-xs font-bold ${isDark ? 'text-slate-400' : 'text-slate-500'} mr-1`}>₹</Text>
              <TextInput
                value={newQuickAmount}
                onChangeText={(txt) => setNewQuickAmount(txt.replace(/[^0-9]/g, ''))}
                keyboardType="number-pad"
                placeholder={t('profile.addQuickAmountPlaceholder')}
                placeholderTextColor={isDark ? '#475569' : '#94a3b8'}
                returnKeyType="done"
                onSubmitEditing={handleAddQuickAmount}
                style={tw`flex-1 text-xs font-bold ${isDark ? 'text-slate-100' : 'text-slate-800'} p-0`}
              />
            </View>
            <TouchableOpacity
              onPress={handleAddQuickAmount}
              style={tw`h-9 px-3.5 rounded-xl bg-indigo-600 flex-row items-center justify-center gap-1`}
            >
              <Plus color="#ffffff" size={14} />
              <Text style={tw`text-xs font-bold text-white`}>{t('profile.add')}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* Connection Details */}
      <View style={tw`${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'} rounded-2xl border p-4 mb-4 shadow-sm`}>
        <Text style={tw`text-sm font-bold ${isDark ? 'text-slate-50' : 'text-slate-800'} mb-3`}>
          {t('profile.systemInfo')}
        </Text>

        {[
          { label: t('profile.apiServerUrl'), value: apiUrl, extra: '' },
          { label: t('profile.organization'), value: `Tenant #${clientId || 1}`, extra: '' },
          { label: t('profile.employeeRole'), value: user?.role || t('profile.fieldEmployee'), extra: 'text-emerald-500' },
          { label: t('profile.appVersion'), value: '2.0.0 (React Navigation)', extra: '' },
        ].map((row, i, arr) => (
          <View key={row.label} style={tw`flex-row justify-between py-2.5 ${i < arr.length - 1 ? `border-b ${isDark ? 'border-white/5' : 'border-slate-100'}` : ''}`}>
            <Text style={tw`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{row.label}</Text>
            <Text
              style={tw`text-[13px] ${isDark ? 'text-slate-50' : 'text-slate-800'} font-medium flex-shrink ${row.extra}`}
              numberOfLines={1}
            >
              {row.value}
            </Text>
          </View>
        ))}
      </View>

      {/* Logout CTA */}
      <TouchableOpacity
        style={tw`bg-red-500 rounded-xl h-[46px] flex-row justify-center items-center mt-2 shadow-sm`}
        onPress={logout}
      >
        <LogOut color="#ffffff" size={18} style={tw`mr-1.5`} />
        <Text style={tw`text-white font-bold text-sm`}>{t('profile.logout')}</Text>
      </TouchableOpacity>

      {/* Floating Toast Popup Notification */}
      {!!toastMessage && (
        <View style={tw`absolute bottom-6 left-4 right-4 ${toastMessage.type === 'info' ? 'bg-slate-900/95 border-slate-700' : 'bg-slate-900/95 border-emerald-500/30'} px-4 py-3 rounded-xl shadow-lg flex-row items-center gap-2.5 z-50 border`}>
          <CheckCircle color={toastMessage.type === 'info' ? '#94a3b8' : '#10b981'} size={18} />
          <Text style={tw`text-white text-xs font-extrabold flex-1`}>
            {toastMessage.text || toastMessage}
          </Text>
        </View>
      )}
    </ScrollView>
  );
}
