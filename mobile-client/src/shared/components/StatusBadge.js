import React from 'react';
import { Text, View } from 'react-native';
import tw from 'twrnc';

const STATUS_COLORS = {
  PAID:       { text: 'text-emerald-500', dot: 'bg-emerald-500', bg: 'bg-emerald-500/15' },
  PAID_CASH:  { text: 'text-emerald-700', darkText: 'text-emerald-400', dot: 'bg-emerald-500', bg: 'bg-emerald-500/15 border border-emerald-500/35' },
  PAID_UPI:   { text: 'text-blue-700',    darkText: 'text-sky-400',     dot: 'bg-blue-500',    bg: 'bg-blue-500/15 border border-blue-500/35' },
  PAID_SPLIT: { text: 'text-purple-700',  darkText: 'text-purple-400',  dot: 'bg-purple-500',  bg: 'bg-purple-500/15 border border-purple-500/35' },
  SPLIT:      { text: 'text-purple-700',  darkText: 'text-purple-400',  dot: 'bg-purple-500',  bg: 'bg-purple-500/15 border border-purple-500/35' },
  PENDING:    { text: 'text-amber-500',   dot: 'bg-amber-500',   bg: 'bg-amber-500/15'   },
  ACTIVE:     { text: 'text-indigo-400',  dot: 'bg-indigo-400',  bg: 'bg-indigo-400/15'  },
  OVERDUE:    { text: 'text-red-500',     dot: 'bg-red-500',     bg: 'bg-red-500/15'     },
  CLOSED:     { text: 'text-slate-400',   dot: 'bg-slate-400',   bg: 'bg-slate-500/20'   },
  NEW:        { text: 'text-teal-500',    dot: 'bg-teal-500',    bg: 'bg-teal-500/15'    },
};

export default function StatusBadge({ status, label, isDark = false }) {
  const normalizedStatus = (status || 'PENDING').toUpperCase();
  const theme = STATUS_COLORS[normalizedStatus] || STATUS_COLORS.PENDING;
  const textColor = isDark && theme.darkText ? theme.darkText : theme.text;

  return (
    <View style={tw`flex-row items-center px-2 py-1 rounded-lg self-start ${theme.bg}`}>
      <View style={tw`w-1.5 h-1.5 rounded-full mr-1.5 ${theme.dot}`} />
      <Text style={tw`text-xs font-bold ${textColor}`}>
        {label || normalizedStatus}
      </Text>
    </View>
  );
}
