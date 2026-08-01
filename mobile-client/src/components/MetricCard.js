import React from 'react';
import { Text, View, Dimensions } from 'react-native';
import tw from 'twrnc';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const cardWidth = (SCREEN_WIDTH - 44) / 2;

export default function MetricCard({ label, value, sub, icon: Icon, iconColor, bgIconColor, theme }) {
  const isDark = theme === 'dark';
  return (
    <View style={[tw`${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'} rounded-xl border p-3 mb-3 shadow-sm`, { width: cardWidth }]}>
      <View style={[tw`w-8 h-8 rounded-lg justify-center items-center mb-2`, { backgroundColor: bgIconColor }]}>
        {Icon && <Icon color={iconColor} size={20} />}
      </View>
      <Text style={tw`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{label}</Text>
      <Text style={tw`text-lg font-bold ${isDark ? 'text-slate-50' : 'text-slate-800'} my-1`}>{value}</Text>
      <Text style={tw`text-[9px] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{sub}</Text>
    </View>
  );
}
