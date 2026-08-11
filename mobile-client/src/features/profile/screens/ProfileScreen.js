import React, { useState, useRef, useEffect } from 'react';
import { Text, View, ScrollView, TouchableOpacity, Alert, Animated } from 'react-native';
import * as LocalAuthentication from 'expo-local-authentication';
import { LogOut, Sun, Moon, Fingerprint, CheckCircle, XCircle } from 'lucide-react-native';
import tw from 'twrnc';
import useAppStore from '../../../store/useAppStore';

export default function ProfileScreen() {
  const user = useAppStore((state) => state.user);
  const apiUrl = useAppStore((state) => state.apiUrl);
  const clientId = useAppStore((state) => state.clientId);
  const theme = useAppStore((state) => state.theme);
  const setTheme = useAppStore((state) => state.setTheme);
  const biometricsEnabled = useAppStore((state) => state.biometricsEnabled);
  const setBiometricsEnabled = useAppStore((state) => state.setBiometricsEnabled);
  const logout = useAppStore((state) => state.logout);
  const isDark = theme === 'dark';

  const [toastMessage, setToastMessage] = useState(null);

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
        <Text style={tw`text-sm font-bold ${isDark ? 'text-slate-50' : 'text-slate-800'} mb-3`}>App & Security Configurations</Text>

        <View style={tw`flex-row justify-between items-center py-2.5 border-b ${isDark ? 'border-slate-700' : 'border-slate-100'}`}>
          <View>
            <Text style={tw`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>App Visual Theme</Text>
            <Text style={tw`text-[10px] ${isDark ? 'text-slate-500' : 'text-slate-400'} mt-0.5`}>Toggle light or dark interface colors</Text>
          </View>
          <TouchableOpacity
            onPress={() => setTheme(isDark ? 'light' : 'dark')}
            style={tw`flex-row items-center gap-1.5 px-3 py-1.5 rounded-lg ${isDark ? 'bg-slate-700' : 'bg-slate-100'} border ${isDark ? 'border-slate-600' : 'border-slate-200'}`}
          >
            {isDark ? (
              <>
                <Moon color="#818cf8" size={14} />
                <Text style={tw`text-xs font-bold text-indigo-400`}>Dark Theme</Text>
              </>
            ) : (
              <>
                <Sun color="#d97706" size={14} />
                <Text style={tw`text-xs font-bold text-amber-700`}>Light Theme</Text>
              </>
            )}
          </TouchableOpacity>
        </View>

        {/* Fingerprint / Biometric Switch with Smooth Animation */}
        <View style={tw`flex-row justify-between items-center py-2.5`}>
          <View style={tw`flex-1 mr-3`}>
            <View style={tw`flex-row items-center gap-1.5`}>
              <Fingerprint color="#6366f1" size={16} />
              <Text style={tw`text-xs font-bold ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>Fingerprint / Biometric Login</Text>
            </View>
            <Text style={tw`text-[10px] ${isDark ? 'text-slate-500' : 'text-slate-400'} mt-0.5`}>Enable quick fingerprint login for next time</Text>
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
      </View>

      {/* Connection Details */}
      <View style={tw`${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'} rounded-2xl border p-4 mb-4 shadow-sm`}>
        <Text style={tw`text-sm font-bold ${isDark ? 'text-slate-50' : 'text-slate-800'} mb-3`}>Connection Configurations</Text>

        {[
          { label: 'Backend Server URL', value: apiUrl, extra: '' },
          { label: 'Multi-tenant Client ID', value: `Tenant #${clientId || 1}`, extra: '' },
          { label: 'Operating Mode', value: 'Live Rest API Server', extra: 'text-emerald-500' },
          { label: 'Client Application Version', value: '2.0.0 (React Navigation)', extra: '' },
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
        <Text style={tw`text-white font-bold text-sm`}>Logout Session</Text>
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
