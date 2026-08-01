import React from 'react';
import { ScrollView, Text, View, TouchableOpacity } from 'react-native';
import { ChevronRight } from 'lucide-react-native';
import tw from 'twrnc';

export default function LinesScreen({ lines, theme, onOpenLineDetails }) {
  const isDark = theme === 'dark';
  const formatCurrency = (val) => '₹' + Number(val || 0).toLocaleString('en-IN');

  return (
    <ScrollView contentContainerStyle={tw`${isDark ? 'bg-slate-900' : 'bg-slate-50'} p-4 pb-10 flex-grow`}>
      <View style={tw`flex-row justify-between items-center mb-3`}>
        <Text style={tw`text-[13px] ${isDark ? 'text-slate-400' : 'text-slate-600'} font-semibold uppercase`}>
          Route Lines / Collections Lists
        </Text>
      </View>

      {lines.length === 0 ? (
        <Text style={tw`${isDark ? 'text-slate-400' : 'text-slate-500'} text-xs text-center py-4`}>
          No routes configured in database.
        </Text>
      ) : (
        lines.map(line => {
          const lineProgress = Math.round((line.collectedCount / line.borrowersCount) * 100) || 0;
          const isDaily = line.lineType === 'DAILY';

          return (
            <TouchableOpacity
              key={line.id}
              style={tw`${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'} rounded-xl border p-4 mb-3 shadow-sm`}
              onPress={() => onOpenLineDetails(line.lineNumber, line.lineName)}
            >
              <View style={tw`flex-row justify-between items-center mb-3`}>
                <View style={tw`flex-1`}>
                  <Text style={tw`text-xs font-bold text-indigo-500`}>
                    Line #{line.lineNumber}
                  </Text>
                  <Text style={tw`text-base font-bold ${isDark ? 'text-slate-50' : 'text-slate-800'} mt-0.5`}>
                    {line.lineName}
                  </Text>
                </View>
                <View style={tw`px-2 py-1 rounded-md ${isDaily ? 'bg-indigo-500/10' : 'bg-pink-500/10'}`}>
                  <Text style={tw`text-[9px] font-bold ${isDaily ? 'text-indigo-500' : 'text-pink-500'}`}>
                    {line.lineType}
                  </Text>
                </View>
              </View>

              {/* Progress bar info */}
              <View style={tw`flex-row justify-between items-center mb-1.5`}>
                <Text style={tw`text-[10px] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Collection Progress</Text>
                <Text style={tw`text-xs ${isDark ? 'text-slate-50' : 'text-slate-800'} font-semibold`}>
                  {line.collectedCount}/{line.borrowersCount} Accounts
                </Text>
              </View>

              {/* Actual progress track */}
              <View style={tw`h-1.5 rounded-full ${isDark ? 'bg-slate-900' : 'bg-slate-100'} w-full mb-3`}>
                <View style={[tw`h-full rounded-full bg-indigo-500`, { width: `${lineProgress}%` }]} />
              </View>

              {/* Financial figures */}
              <View style={tw`flex-row justify-between border-t ${isDark ? 'border-slate-700' : 'border-slate-100'} pt-2.5`}>
                <View>
                  <Text style={tw`text-[9px] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Total Due</Text>
                  <Text style={tw`text-[13px] font-bold ${isDark ? 'text-slate-50' : 'text-slate-800'} mt-0.5`}>
                    {formatCurrency(line.totalDue)}
                  </Text>
                </View>
                <View style={tw`items-end`}>
                  <Text style={tw`text-[9px] ${isDark ? 'text-slate-400' : 'text-slate-50'}`}>Collected</Text>
                  <Text style={tw`text-[13px] font-bold text-emerald-600 mt-0.5`}>
                    {formatCurrency(line.totalCollected)}
                  </Text>
                </View>
              </View>

              <View style={tw`flex-row justify-end items-center mt-2.5`}>
                <Text style={tw`text-xs text-indigo-500 font-bold mr-1`}>Open Sheet</Text>
                <ChevronRight color={isDark ? "#818cf8" : "#4f46e5"} size={16} />
              </View>
            </TouchableOpacity>
          );
        })
      )}
    </ScrollView>
  );
}
