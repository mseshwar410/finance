import React, { useState } from 'react';
import { Text, View, ScrollView, TouchableOpacity, TextInput, ActivityIndicator, KeyboardAvoidingView, Platform, Alert, StatusBar } from 'react-native';
import { Smartphone, Lock, Eye, EyeOff } from 'lucide-react-native';
import tw from 'twrnc';
import useAppStore from '../../../store/useAppStore';
import { configureApiClient, loginRequest, fetchProfileRequest, fetchLinesRequest } from '../../../services/api/apiClient';

export default function LoginScreen() {
  const { apiUrl, setApiUrl, setToken, setUser, setClientId, demoMode, setDemoMode, setLines, setLoading, loading } = useAppStore();
  const [identifier, setIdentifier] = useState('9916666385');
  const [password, setPassword] = useState('123123');
  const [showPassword, setShowPassword] = useState(false);

  const handleLogin = async () => {

    if (demoMode) {
      setLoading(true);
      setTimeout(() => {
        setToken('demo-token-123456');
        setUser({ name: 'Alexander Collector', email: 'alex@microfinance.com', role: 'EMPLOYEE' });
        setClientId(1);
        setLoading(false);
      }, 600);
      return;
    }

    if (!identifier || !password) {
      Alert.alert('Validation Error', 'Username/Email and Password are required.');
      return;
    }

    setLoading(true);
    try {
      const result = await loginRequest(identifier, password);
      if (result && result.statusCode === 200) {
        const { accessToken } = result.data;
        configureApiClient(apiUrl, accessToken);
        setToken(accessToken);

        const profile = await fetchProfileRequest(accessToken);
        if (profile && profile.statusCode === 200) {
          setUser(profile.data);
          setClientId(profile.data.clientId || 1);
        } else {
          setUser({ name: 'Field Employee', email: identifier, role: 'EMPLOYEE' });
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
      const errMsg = error.response?.data?.message || error.message || `Unable to connect to server at ${apiUrl}.`;
      Alert.alert('Login Connection Failed', errMsg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={tw`flex-1 bg-slate-50`}
    >
      <StatusBar barStyle="dark-content" backgroundColor="#f8fafc" />
      <ScrollView contentContainerStyle={tw`p-6 pb-10 flex-grow justify-center`}>
        {/* Logo Block */}
        <View style={tw`items-center mb-8`}>
          <View style={tw`w-[90px] h-[90px] rounded-full bg-indigo-50 border border-indigo-200 justify-center items-center mb-4`}>
            <Smartphone color="#4f46e5" size={48} />
          </View>
          <Text style={tw`text-[26px] font-bold text-slate-800`}>Welcome Back</Text>
          {/* <Text style={tw`text-sm text-slate-500 mt-1.5`}>Loan Management System</Text> */}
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
          <Text style={tw`text-xs text-slate-500 font-semibold mt-3 mb-1.5`}>Server URL</Text>
          <TextInput
            style={tw`bg-slate-100 border border-slate-200 rounded-lg px-3 h-[46px] text-slate-600 text-xs`}
            value={apiUrl}
            onChangeText={setApiUrl}
            autoCapitalize="none"
            editable={!loading}
          />

          {/* Demo Mode Toggle */}
          <TouchableOpacity
            style={tw`flex-row items-center justify-between mt-3 mb-1`}
            onPress={() => setDemoMode(!demoMode)}
          >
            <Text style={tw`text-xs text-slate-500`}>Demo / Offline Mode</Text>
            <View style={tw`w-10 h-5 rounded-full ${demoMode ? 'bg-amber-400' : 'bg-slate-300'} justify-center px-0.5`}>
              <View style={tw`w-4 h-4 rounded-full bg-white shadow-sm ${demoMode ? 'self-end' : 'self-start'}`} />
            </View>
          </TouchableOpacity>

          {loading ? (
            <ActivityIndicator size="large" color="#818cf8" style={tw`my-3`} />
          ) : (
            <TouchableOpacity
              style={tw`bg-indigo-600 rounded-lg h-12 justify-center items-center mt-4 flex-row shadow-sm`}
              onPress={handleLogin}
            >
              <Text style={tw`text-white text-[15px] font-bold`}>Sign In</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Footer */}
        <View style={tw`items-center mt-8`}>
          <Text style={tw`text-xs text-slate-500`}>Secure Multi-tenant Platform</Text>
          <Text style={tw`text-[10px] text-slate-400 mt-1`}>Ver 2.0.0 (React Navigation)</Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
