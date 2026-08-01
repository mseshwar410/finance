import React from 'react';
import { View, Text, ActivityIndicator } from 'react-native';
import tw from 'twrnc';

export default function Loader({ message = 'Loading...', theme = 'light', inline = false }) {
  const isDark = theme === 'dark';

  if (inline) {
    return (
      <View style={tw`py-6 items-center justify-center flex-row`}>
        <ActivityIndicator size="small" color={isDark ? "#818cf8" : "#4f46e5"} />
        <Text style={tw`ml-2.5 text-xs font-semibold ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
          {message}
        </Text>
      </View>
    );
  }

  return (
    <View style={tw`flex-1 items-center justify-center p-6 ${isDark ? 'bg-slate-900' : 'bg-slate-50'}`}>
      <View style={tw`${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'} rounded-2xl p-6 border items-center shadow-sm min-w-[200px]`}>
        <ActivityIndicator size="large" color={isDark ? "#818cf8" : "#4f46e5"} />
        <Text style={tw`mt-3 text-sm font-bold ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>
          {message}
        </Text>
      </View>
    </View>
  );
}
