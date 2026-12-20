import React from 'react';
import { Text, View } from 'react-native';
import tw from 'twrnc';

function CollectionSummaryCard({ totalAmount, derivedMode, totalLabel, modeLabel, isDark }) {
  return (
    <View style={tw`flex-row items-center justify-between px-4 py-3.5 rounded-2xl border ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'} shadow-sm`}>
      <View style={tw`flex-1 mr-3 min-w-0`}>
        <Text style={tw`text-xs font-extrabold ${isDark ? 'text-slate-400' : 'text-slate-500'}`} numberOfLines={1}>
          {totalLabel}
        </Text>
        <Text style={tw`text-2xl font-black mt-0.5 ${totalAmount > 0 ? (isDark ? 'text-emerald-400' : 'text-emerald-600') : (isDark ? 'text-slate-400' : 'text-slate-500')}`}>
          ₹{Number(totalAmount || 0).toLocaleString('en-IN')}
        </Text>
      </View>
      <View style={tw`shrink-0 px-3 py-1.5 rounded-xl border ${derivedMode === 'SPLIT'
        ? (isDark ? 'bg-purple-950/60 border-purple-700/60' : 'bg-purple-50 border-purple-300')
        : derivedMode === 'UPI'
          ? (isDark ? 'bg-blue-950/60 border-blue-700/60' : 'bg-blue-50 border-blue-300')
          : (isDark ? 'bg-emerald-950/60 border-emerald-700/60' : 'bg-emerald-50 border-emerald-300')
        }`}>
        <Text style={tw`text-xs font-black ${derivedMode === 'SPLIT'
          ? (isDark ? 'text-purple-300' : 'text-purple-700')
          : derivedMode === 'UPI'
            ? (isDark ? 'text-blue-300' : 'text-blue-700')
            : (isDark ? 'text-emerald-300' : 'text-emerald-700')
          }`}>
          {modeLabel}
        </Text>
      </View>
    </View>
  );
}

export default React.memo(CollectionSummaryCard);
