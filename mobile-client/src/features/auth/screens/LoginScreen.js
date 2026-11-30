import React, { useState, useEffect, useCallback } from 'react';
import { Text, View, ScrollView, TouchableOpacity, TextInput, ActivityIndicator, KeyboardAvoidingView, Platform, Alert, StatusBar } from 'react-native';
import { Smartphone, Lock, Eye, EyeOff, Fingerprint, Wifi, WifiOff, RefreshCw } from 'lucide-react-native';
import * as LocalAuthentication from 'expo-local-authentication';
import tw from 'twrnc';
import useAppStore from '../../../store/useAppStore';
import { configureApiClient, loginRequest, fetchProfileRequest, fetchLinesRequest, formatApiErrorMessage, checkServerConnectivity } from '../../../services/api/apiClient';

export default function LoginScreen() {
  const { apiUrl, setApiUrl, setToken, setUser, setClientId, setLines, setLoading, loading, biometricsEnabled, setBiometricsEnabled, savedCredentials, setSavedCredentials } = useAppStore();
  const [identifier, setIdentifier] = useState(savedCredentials?.identifier || '');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [serverStatus, setServerStatus] = useState({ checking: true, ok: false, error: null });

  const testConnection = useCallback(async () => {
    setServerStatus((prev) => ({ ...prev, checking: true }));
    const result = await checkServerConnectivity(apiUrl);
    setServerStatus({ checking: false, ok: result.ok, error: result.error });
  }, [apiUrl]);

  useEffect(() => {
    testConnection();
  }, [testConnection]);

  useEffect(() => {
    if (savedCredentials?.identifier && !identifier) {
      setIdentifier(savedCredentials.identifier);
    }
  }, [savedCredentials]);

  const executeLogin = useCallback(async (loginId, loginPass) => {
    if (!loginId || !loginPass) {
      Alert.alert('Validation Error', 'Username/Email and Password are required.');
      return;
    }

    setLoading(true);
    try {
      const result = await loginRequest(loginId, loginPass);
      if (result && result.statusCode === 200) {
        const { accessToken } = result.data;
        configureApiClient(apiUrl, accessToken);
        setToken(accessToken);
        setSavedCredentials({ identifier: loginId, password: loginPass });
        setBiometricsEnabled(true);

        const profile = await fetchProfileRequest(accessToken);
        if (profile && profile.statusCode === 200) {
          setUser(profile.data);
          setClientId(profile.data.clientId || 1);
        } else {
          setUser({ name: 'Field Employee', email: loginId, role: 'EMPLOYEE' });
        }

        // Fetch lines after login
        try {
          const linesData = await fetchLinesRequest();
          if (linesData && linesData.statusCode === 200) {
            const rawLines = linesData.data || linesData;
            if (Array.isArray(rawLines)) setLines(rawLines);
          }
        } catch (_) { }
      } else {
        Alert.alert('Login Failure', result.message || 'Check your credentials.');
      }
    } catch (error) {
      const errMsg = formatApiErrorMessage(error, apiUrl);
      Alert.alert('Login Connection Failed', errMsg);
    } finally {
      setLoading(false);
    }
  }, [apiUrl, setToken, setUser, setClientId, setLines, setLoading, setSavedCredentials, setBiometricsEnabled]);

  const handleLogin = () => {
    executeLogin(identifier, password);
  };

  const handleBiometricLogin = useCallback(async () => {
    if (!savedCredentials?.identifier || !savedCredentials?.password) {
      Alert.alert('No Saved Fingerprint', 'Please log in with password first to register your fingerprint.');
      return;
    }

    try {
      const hasHardware = await LocalAuthentication.hasHardwareAsync();
      const isEnrolled = await LocalAuthentication.isEnrolledAsync();

      if (!hasHardware || !isEnrolled) {
        Alert.alert('Biometrics Unavailable', 'Fingerprint or Face ID is not set up on this device.');
        return;
      }

      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: 'Fingerprint Login for வரவு',
        fallbackLabel: 'Use Password',
      });

      if (result.success) {
        setIdentifier(savedCredentials.identifier);
        executeLogin(savedCredentials.identifier, savedCredentials.password);
      }
    } catch (err) {
      Alert.alert('Biometric Error', err.message || 'Fingerprint authentication failed.');
    }
  }, [savedCredentials, executeLogin]);

  // Auto-prompt Fingerprint on screen mount if enabled and credentials saved
  useEffect(() => {
    if (biometricsEnabled && savedCredentials?.identifier && savedCredentials?.password) {
      const timer = setTimeout(() => {
        handleBiometricLogin();
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [biometricsEnabled, savedCredentials, handleBiometricLogin]);

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={tw`flex-1 bg-slate-50`}
    >
      <StatusBar barStyle="dark-content" backgroundColor="#f8fafc" />
      <ScrollView
        contentContainerStyle={tw`px-5 pt-12 pb-36 flex-grow`}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Enhanced Header Title */}
        <View style={tw`items-center mt-4 mb-6`}>
          <View style={tw`px-6 py-2 rounded-full bg-indigo-50 border border-indigo-100 justify-center items-center shadow-sm`}>
            <Text style={tw`text-2xl font-extrabold text-indigo-600 tracking-wider`}>வரவு</Text>
          </View>
        </View>

        {/* Form Card */}
        <View style={tw`bg-white border border-slate-200 rounded-2xl p-5 shadow-sm`}>
          <Text style={tw`text-base font-bold text-slate-800 mb-4`}>Login Credentials</Text>

          <Text style={tw`text-xs text-slate-500 font-semibold mt-3 mb-1.5`}>Email or Mobile Number</Text>
          <View style={tw`flex-row items-center bg-slate-100 border border-slate-200 rounded-lg px-3 h-[46px]`}>
            <Smartphone color="#64748b" size={18} style={tw`mr-2.5`} />
            <TextInput
              style={tw`flex-1 text-slate-800 text-sm h-full`}
              placeholder="Enter email or 10-digit number"
              placeholderTextColor="#64748b"
              value={identifier}
              onChangeText={setIdentifier}
              autoCapitalize="none"
              keyboardType="email-address"
              editable={!loading}
            />
          </View>

          <Text style={tw`text-xs text-slate-500 font-semibold mt-3 mb-1.5`}>Password</Text>
          <View style={tw`flex-row items-center bg-slate-100 border border-slate-200 rounded-lg px-3 h-[46px]`}>
            <Lock color="#64748b" size={18} style={tw`mr-2.5`} />
            <TextInput
              style={tw`flex-1 text-slate-800 text-sm h-full`}
              placeholder="Enter your password"
              placeholderTextColor="#64748b"
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!showPassword}
              autoCapitalize="none"
              editable={!loading}
            />
            <TouchableOpacity onPress={() => setShowPassword(!showPassword)} style={tw`p-2`}>
              {showPassword
                ? <EyeOff color="#64748b" size={18} />
                : <Eye color="#64748b" size={18} />}
            </TouchableOpacity>
          </View>

          {/* API URL */}
          {/* <Text style={tw`text-xs text-slate-500 font-semibold mt-3 mb-1.5`}>Server URL</Text>
          <TextInput
            style={tw`bg-slate-100 border border-slate-200 rounded-lg px-3 h-[46px] text-slate-600 text-xs`}
            value={apiUrl}
            onChangeText={setApiUrl}
            autoCapitalize="none"
            editable={!loading}
          /> */}

          {loading ? (
            <ActivityIndicator size="large" color="#818cf8" style={tw`my-3`} />
          ) : (
            <>
              <TouchableOpacity
                style={tw`bg-indigo-600 rounded-lg h-12 justify-center items-center mt-4 flex-row shadow-sm`}
                onPress={handleLogin}
              >
                <Text style={tw`text-white text-[15px] font-bold`}>Sign In</Text>
              </TouchableOpacity>

              {biometricsEnabled && savedCredentials?.identifier && (
                <TouchableOpacity
                  style={tw`bg-indigo-50 border border-indigo-200 rounded-lg h-12 justify-center items-center mt-2.5 flex-row gap-2`}
                  onPress={handleBiometricLogin}
                >
                  <Fingerprint color="#4f46e5" size={20} />
                  <Text style={tw`text-indigo-600 text-sm font-bold`}>Sign In with Fingerprint</Text>
                </TouchableOpacity>
              )}
            </>
          )}
        </View>

        {/* API Endpoint Info & Live Connection Status */}
        <View style={tw`mt-6 px-4 py-3 bg-white rounded-xl border border-slate-200 shadow-sm`}>
          <View style={tw`flex-row justify-between items-center mb-1`}>
            <Text style={tw`text-[10px] text-slate-400 font-extrabold tracking-wider uppercase`}>Server Endpoint</Text>
            <TouchableOpacity onPress={testConnection} style={tw`flex-row items-center gap-1 py-0.5 px-1.5`}>
              <RefreshCw color="#6366f1" size={11} style={serverStatus.checking ? tw`opacity-50` : {}} />
              <Text style={tw`text-[10px] font-bold text-indigo-600`}>Check</Text>
            </TouchableOpacity>
          </View>

          <Text style={tw`text-xs text-slate-700 font-mono text-center my-0.5`}>
            {apiUrl ? `${apiUrl}/api/v1` : 'Not Configured'}
          </Text>

          <View style={tw`mt-2 flex-row justify-center items-center gap-1.5 py-1 px-2.5 rounded-lg ${serverStatus.ok ? 'bg-emerald-50 border border-emerald-200' : serverStatus.checking ? 'bg-amber-50 border border-amber-200' : 'bg-rose-50 border border-rose-200'}`}>
            <View style={tw`w-2 h-2 rounded-full ${serverStatus.ok ? 'bg-emerald-500' : serverStatus.checking ? 'bg-amber-500' : 'bg-rose-500'}`} />
            <Text style={tw`text-[11px] font-bold ${serverStatus.ok ? 'text-emerald-700' : serverStatus.checking ? 'text-amber-700' : 'text-rose-700'}`}>
              {serverStatus.checking ? 'Verifying connection...' : serverStatus.ok ? 'Server Active & Reachable' : 'Server Offline / Unreachable'}
            </Text>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
