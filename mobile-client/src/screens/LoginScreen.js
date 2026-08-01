import React, { useState } from 'react';
import { Text, View, ScrollView, TouchableOpacity, TextInput, ActivityIndicator, KeyboardAvoidingView, Platform } from 'react-native';
import { Smartphone, Lock, Eye, EyeOff } from 'lucide-react-native';
import tw from 'twrnc';

export default function LoginScreen({
  apiUrl, setApiUrl,
  identifier, setIdentifier,
  password, setPassword,
  demoMode, setDemoMode,
  loading, onLogin,
  theme
}) {
  const isDark = theme === 'dark';
  const [showPassword, setShowPassword] = useState(false);

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={tw`flex-1 ${isDark ? 'bg-slate-900' : 'bg-slate-50'}`}
    >
      <ScrollView contentContainerStyle={tw`p-6 pb-10 flex-grow justify-center`}>
        {/* Logo Block */}
        <View style={tw`items-center mb-8`}>
          <View style={tw`w-[90px] h-[90px] rounded-full ${isDark ? 'bg-indigo-500/10 border-indigo-500/30' : 'bg-indigo-50 border-indigo-200'} justify-center items-center mb-4 border`}>
            <Smartphone color={isDark ? "#818cf8" : "#4f46e5"} size={48} />
          </View>
          <Text style={tw`text-[26px] font-bold ${isDark ? 'text-slate-50' : 'text-slate-800'}`}>Welcome Back</Text>
          {/* <Text style={tw`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'} mt-1.5`}>Loan Management System</Text> */}
        </View>

        {/* Form Card */}
        <View style={tw`${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'} rounded-2xl p-5 border shadow-sm`}>
          <Text style={tw`text-base font-bold ${isDark ? 'text-slate-50' : 'text-slate-800'} mb-4`}>Login Credentials</Text>

          <Text style={tw`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'} font-semibold mt-3 mb-1.5`}>Email or Mobile Number</Text>
          <View style={tw`flex-row items-center ${isDark ? 'bg-slate-900/40 border-slate-700' : 'bg-slate-100 border-slate-200'} rounded-lg border px-3 h-[46px]`}>
            <Smartphone color={isDark ? "#94a3b8" : "#64748b"} size={18} style={tw`mr-2.5`} />
            <TextInput
              style={tw`flex-1 ${isDark ? 'text-slate-50' : 'text-slate-800'} text-sm h-full`}
              placeholder="Enter email or 10-digit number"
              placeholderTextColor={isDark ? "#94a3b8" : "#64748b"}
              value={identifier}
              onChangeText={setIdentifier}
              autoCapitalize="none"
              keyboardType="email-address"
              editable={!loading}
            />
          </View>

          <Text style={tw`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'} font-semibold mt-3 mb-1.5`}>Password</Text>
          <View style={tw`flex-row items-center ${isDark ? 'bg-slate-900/40 border-slate-700' : 'bg-slate-100 border-slate-200'} rounded-lg border px-3 h-[46px]`}>
            <Lock color={isDark ? "#94a3b8" : "#64748b"} size={18} style={tw`mr-2.5`} />
            <TextInput
              style={tw`flex-1 ${isDark ? 'text-slate-50' : 'text-slate-800'} text-sm h-full`}
              placeholder="Enter your password"
              placeholderTextColor={isDark ? "#94a3b8" : "#64748b"}
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!showPassword}
              autoCapitalize="none"
              editable={!loading}
            />
            <TouchableOpacity onPress={() => setShowPassword(!showPassword)} style={tw`p-2`}>
              {showPassword
                ? <EyeOff color={isDark ? "#94a3b8" : "#64748b"} size={18} />
                : <Eye color={isDark ? "#94a3b8" : "#64748b"} size={18} />}
            </TouchableOpacity>
          </View>

          {loading ? (
            <ActivityIndicator size="large" color="#818cf8" style={tw`my-3`} />
          ) : (
            <TouchableOpacity
              style={tw`bg-indigo-600 rounded-lg h-12 justify-center items-center mt-4 flex-row shadow-sm`}
              onPress={onLogin}
            >
              <Text style={tw`text-white text-[15px] font-bold`}>Sign In</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Footer */}
        <View style={tw`items-center mt-8`}>
          <Text style={tw`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Secure Multi-tenant Platform</Text>
          <Text style={tw`text-[10px] ${isDark ? 'text-slate-500' : 'text-slate-400'} mt-1`}>Ver 1.0.0 (Native React Client)</Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
