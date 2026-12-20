import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import tw from 'twrnc';

function QuickAmountPresets({ quickAmounts, isClosed, isDark, onSelectAmount }) {
  if (!Array.isArray(quickAmounts) || quickAmounts.length === 0) {
    return null;
  }

  return (
    <View style={tw`flex-row flex-wrap gap-2`}>
      {quickAmounts.map((amt) => (
        <TouchableOpacity
          key={amt}
          activeOpacity={0.75}
          disabled={isClosed}
          onPress={() => onSelectAmount(amt)}
          style={tw`min-h-[40px] px-3.5 py-2 rounded-xl border justify-center items-center ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'} ${isClosed ? 'opacity-50' : ''} shadow-sm`}
        >
          <Text style={tw`text-sm font-extrabold ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>
            ₹{amt}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}

export default React.memo(QuickAmountPresets);
