import React from 'react';
import { Text, View, ScrollView, TouchableOpacity } from 'react-native';
import { DollarSign, CreditCard, Route, AlertTriangle } from 'lucide-react-native';
import tw from 'twrnc';
import { useNavigation } from '@react-navigation/native';
import useAppStore from '../../../store/useAppStore';
import MetricCard from '../../../shared/components/MetricCard';

export default function DashboardScreen() {
  const navigation = useNavigation();
  const user = useAppStore((state) => state.user);
  const dashboard = useAppStore((state) => state.dashboard);
  const theme = useAppStore((state) => state.theme);
  const isDark = theme === 'dark';

  const progressPercent = Math.min(100, Math.round((dashboard.todayCollected / dashboard.todayTarget) * 100)) || 0;
  const formatCurrency = (val) => '₹' + Number(val || 0).toLocaleString('en-IN');

  const getInitials = (name) => {
    if (!name) return 'U';
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  };

  return (
    <ScrollView contentContainerStyle={tw`${isDark ? 'bg-slate-900' : 'bg-slate-50'} p-4 pb-10 flex-grow`}>
      {/* Welcome Block */}
      <View style={tw`flex-row justify-between items-center mb-5`}>
        <View>
          <Text style={tw`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Welcome back,</Text>
          <Text style={tw`text-xl font-bold ${isDark ? 'text-slate-50' : 'text-slate-800'}`}>{user?.name || 'Field Agent'}</Text>
        </View>
        <View style={tw`w-10 h-10 rounded-full bg-indigo-500 justify-center items-center`}>
          <Text style={tw`text-white font-bold text-sm`}>{getInitials(user?.name)}</Text>
        </View>
      </View>

      {/* Collection Progress Card */}
      <View style={tw`${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'} rounded-2xl p-4 border mb-4 shadow-sm`}>
        <Text style={tw`text-[13px] font-bold ${isDark ? 'text-slate-400' : 'text-slate-600'} uppercase mb-3`}>
          Today's Collection Progress
        </Text>
        <View style={tw`flex-row`}>
          <View
            style={tw`w-[100px] h-[100px] rounded-full border-8 ${isDark ? 'border-indigo-500/10' : 'border-indigo-50'} justify-center items-center`}
            borderTopColor="#818cf8"
            borderRightColor="#818cf8"
          >
            <View style={tw`w-[80px] h-[80px] rounded-full ${isDark ? 'bg-slate-800' : 'bg-white'} justify-center items-center`}>
              <Text style={tw`text-xl font-bold ${isDark ? 'text-slate-50' : 'text-slate-800'}`}>{progressPercent}%</Text>
              <Text style={tw`text-[10px] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Collected</Text>
            </View>
          </View>

          <View style={tw`ml-5 flex-1 justify-center`}>
            <Text style={tw`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Target Amount</Text>
            <Text style={tw`text-base font-bold ${isDark ? 'text-slate-50' : 'text-slate-800'}`}>{formatCurrency(dashboard.todayTarget)}</Text>
            <Text style={tw`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'} mt-2.5`}>Collected Amount</Text>
            <Text style={tw`text-base font-bold text-emerald-600`}>{formatCurrency(dashboard.todayCollected)}</Text>
          </View>
        </View>
      </View>

      {/* Financial Grid */}
      <View style={tw`flex-row flex-wrap justify-between mb-2`}>
        <MetricCard
          label="Cash Ledger"
          value={formatCurrency(dashboard.cashBalance)}
          sub="In Physical Cash"
          icon={DollarSign}
          iconColor={isDark ? "#818cf8" : "#4f46e5"}
          bgIconColor={isDark ? "rgba(99, 102, 241, 0.15)" : "rgba(79, 70, 229, 0.1)"}
          theme={theme}
        />
        <MetricCard
          label="Digital Drawer"
          value={formatCurrency(dashboard.upiBalance)}
          sub="Received via UPI"
          icon={CreditCard}
          iconColor="#db2777"
          bgIconColor="rgba(219, 39, 119, 0.1)"
          theme={theme}
        />
        <MetricCard
          label="Active Loans"
          value={String(dashboard.activeLoans)}
          sub="Borrowers Count"
          icon={Route}
          iconColor="#059669"
          bgIconColor="rgba(5, 150, 105, 0.1)"
          theme={theme}
        />
        <MetricCard
          label="Overdues"
          value={String(dashboard.overdueCount)}
          sub="Awaiting dues"
          icon={AlertTriangle}
          iconColor="#dc2626"
          bgIconColor="rgba(220, 38, 38, 0.1)"
          theme={theme}
        />
      </View>

      {/* Quick Navigate to Lines */}
      <TouchableOpacity
        style={tw`mt-4 bg-indigo-600 rounded-xl h-12 flex-row justify-center items-center shadow-sm`}
        onPress={() => navigation.navigate('Lines')}
      >
        <Route color="#ffffff" size={18} style={tw`mr-2`} />
        <Text style={tw`text-white font-bold text-sm`}>Open Collection Lines</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}
