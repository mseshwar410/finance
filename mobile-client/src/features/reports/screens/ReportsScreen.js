import React from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { BarChart3, CalendarDays, ChevronRight, CreditCard, Eye, FileText, Layers, Receipt, Users } from 'lucide-react-native';
import tw from 'twrnc';
import useAppStore from '../../../store/useAppStore';

const REPORT_MODULES = [
  {
    key: 'viewThittam',
    title: 'View Thittam',
    subtitle: 'Daily Thittam sheet and collection breakdown',
    icon: Eye,
    bgColor: '#DBEAFE',
    iconColor: '#1D4ED8',
    screen: 'Thittam',
    params: { mode: 'VIEW' },
  },
  {
    key: 'thittamReport',
    title: 'Thittam Report',
    subtitle: 'Line-wise Thittam reconciliation summary',
    icon: BarChart3,
    bgColor: '#DCFCE7',
    iconColor: '#15803D',
    screen: 'Thittam',
    params: { mode: 'REPORT' },
  },
  {
    key: 'dailyMonthlyGroupThittam',
    title: 'Thittam Analytics',
    subtitle: 'Line & date-range daily Thittam breakdown and rest amount',
    icon: Layers,
    bgColor: '#F3E8FF',
    iconColor: '#7E22CE',
    screen: 'ThittamAnalytics',
  },
  {
    key: 'voucherReport',
    title: 'Voucher Report',
    subtitle: 'Receipt & payment vouchers with net cash flow',
    icon: Receipt,
    bgColor: '#FEF3C7',
    iconColor: '#B45309',
    screen: 'VoucherReport',
  },
  {
    key: 'userReport',
    title: 'User Report',
    subtitle: 'Staff directory, roles & active status breakdown',
    icon: Users,
    bgColor: '#E0E7FF',
    iconColor: '#4338CA',
    screen: 'UserReport',
  },
  {
    key: 'transactionReport',
    title: 'Transaction Report',
    subtitle: 'Collections by date, line & payment mode (Cash/UPI/Split)',
    icon: CreditCard,
    bgColor: '#CCFBF1',
    iconColor: '#0F766E',
    screen: 'TransactionReport',
  },
];

export default function ReportsScreen() {
  const navigation = useNavigation();
  const theme = useAppStore((s) => s.theme);
  const isDark = theme === 'dark';

  return (
    <ScrollView
      style={tw`flex-1 ${isDark ? 'bg-slate-900' : 'bg-slate-50'}`}
      contentContainerStyle={tw`px-4 pt-4 pb-8`}
      showsVerticalScrollIndicator={false}
    >
      <View style={tw`flex-row items-center gap-2 mb-3`}>
        <FileText size={15} color={isDark ? '#818cf8' : '#4f46e5'} />
        <Text style={tw`text-xs font-black uppercase tracking-wider ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
          Reports & Analytics
        </Text>
      </View>

      <View style={{ rowGap: 10 }}>
        {REPORT_MODULES.map((item) => {
          const Icon = item.icon;
          return (
            <Pressable
              key={item.key}
              onPress={() => navigation.navigate(item.screen, item.params)}
              style={({ pressed }) => [
                tw`rounded-2xl border px-4 py-3.5 flex-row items-center justify-between ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'}`,
                {
                  opacity: pressed ? 0.85 : 1,
                  shadowColor: '#0f172a',
                  shadowOffset: { width: 0, height: 1 },
                  shadowOpacity: 0.04,
                  shadowRadius: 4,
                  elevation: 1,
                },
              ]}
            >
              <View style={tw`flex-row items-center flex-1 mr-3`}>
                <View
                  style={[
                    tw`w-11 h-11 rounded-xl items-center justify-center mr-3.5`,
                    { backgroundColor: item.bgColor },
                  ]}
                >
                  <Icon size={21} color={item.iconColor} />
                </View>
                <View style={tw`flex-1`}>
                  <Text style={tw`text-[14px] font-bold ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>
                    {item.title}
                  </Text>
                  <Text style={tw`text-xs mt-0.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`} numberOfLines={1}>
                    {item.subtitle}
                  </Text>
                </View>
              </View>
              <ChevronRight size={18} color={isDark ? '#64748b' : '#94a3b8'} />
            </Pressable>
          );
        })}
      </View>
    </ScrollView>
  );
}
