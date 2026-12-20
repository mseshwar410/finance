import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { Banknote, Wallet } from 'lucide-react-native';
import tw from 'twrnc';

function CollectionTargetCards({
  dueAmount,
  customerBalance,
  allowBalanceFill = true,
  isClosed,
  isDark,
  dueLabel,
  balanceLabel,
  onDuePress,
  onBalancePress,
}) {
  const canFillBalance = !isClosed && customerBalance > 0 && allowBalanceFill;
  const cardBasisStyle = {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: '46%',
    minWidth: 130,
  };

  return (
    <View style={[tw`flex-row flex-wrap`, { gap: 8 }]}>
      <TouchableOpacity
        activeOpacity={0.75}
        disabled={isClosed}
        onPress={onDuePress}
        style={[
          tw`justify-between min-h-[58px] px-3 py-2 rounded-2xl border ${isDark ? 'bg-indigo-950/50 border-indigo-800/60' : 'bg-indigo-50 border-indigo-200'} ${isClosed ? 'opacity-60' : ''}`,
          cardBasisStyle,
        ]}
      >
        <View style={tw`flex-row items-center gap-1.5 mb-0.5`}>
          <Banknote color={isDark ? '#a5b4fc' : '#4f46e5'} size={13} style={tw`shrink-0`} />
          <Text
            style={[
              tw`text-[11px] font-bold ${isDark ? 'text-indigo-300' : 'text-indigo-700'} flex-1 min-w-0`,
              { lineHeight: 14 },
            ]}
            numberOfLines={2}
          >
            {dueLabel}
          </Text>
        </View>
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.7}
          style={tw`text-base font-black ${isDark ? 'text-indigo-200' : 'text-indigo-700'}`}
        >
          ₹{Number(dueAmount || 0).toLocaleString('en-IN')}
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        activeOpacity={canFillBalance ? 0.75 : 1}
        disabled={!canFillBalance}
        onPress={onBalancePress}
        style={[
          tw`justify-between min-h-[58px] px-3 py-2 rounded-2xl border ${isDark ? 'bg-emerald-950/40 border-emerald-800/60' : 'bg-emerald-50 border-emerald-200'} ${isClosed ? 'opacity-50' : ''}`,
          cardBasisStyle,
        ]}
      >
        <View style={tw`flex-row items-center gap-1.5 mb-0.5`}>
          <Wallet color={isDark ? '#6ee7b7' : '#059669'} size={13} style={tw`shrink-0`} />
          <Text
            style={[
              tw`text-[11px] font-bold ${isDark ? 'text-emerald-300' : 'text-emerald-700'} flex-1 min-w-0`,
              { lineHeight: 14 },
            ]}
            numberOfLines={2}
          >
            {balanceLabel}
          </Text>
        </View>
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.7}
          style={tw`text-base font-black ${isDark ? 'text-emerald-200' : 'text-emerald-700'}`}
        >
          ₹{Number(customerBalance || 0).toLocaleString('en-IN')}
        </Text>
      </TouchableOpacity>
    </View>
  );
}

export default React.memo(CollectionTargetCards);
