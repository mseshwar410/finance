import React from 'react';
import { Alert, Pressable, ScrollView, Text, View } from 'react-native';
import { BookOpen, ChevronRight, Edit3, FileBarChart, FileSearch, FileText, ListOrdered, Lock, PlusCircle, RotateCcw } from 'lucide-react-native';
import tw from 'twrnc';
import { useNavigation } from '@react-navigation/native';

const ACCOUNT_OPTIONS = [
  {
    key: 'openAccount',
    title: 'Open Account',
    subtitle: 'Create a new or renewal loan account',
    icon: PlusCircle,
    bgColor: '#DCFCE7',
    iconColor: '#15803D',
    screen: 'OpenAccount',
    isActive: true,
  },
  {
    key: 'editAccount',
    title: 'Edit Account',
    subtitle: 'Modify existing account details',
    icon: Edit3,
    bgColor: '#E0F2FE',
    iconColor: '#0369A1',
    isActive: false,
  },
  {
    key: 'closeAccount',
    title: 'Close Account',
    subtitle: 'Settle and close an active loan account',
    icon: Lock,
    bgColor: '#FEE2E2',
    iconColor: '#B91C1C',
    isActive: false,
  },
  {
    key: 'reopenAccount',
    title: 'Reopen Account',
    subtitle: 'Restore a previously closed account',
    icon: RotateCcw,
    bgColor: '#FEF3C7',
    iconColor: '#B45309',
    isActive: false,
  },
  {
    key: 'collectionOrder',
    title: 'Collection Order',
    subtitle: 'Arrange daily collection route sequence',
    icon: ListOrdered,
    bgColor: '#EDE9FE',
    iconColor: '#6D28D9',
    isActive: false,
  },
  {
    key: 'collectionEnquiry',
    title: 'Collection Enquiry',
    subtitle: 'Look up collection status and history',
    icon: FileSearch,
    bgColor: '#FCE7F3',
    iconColor: '#BE185D',
    isActive: false,
  },
  {
    key: 'accountDetails',
    title: 'Account Details',
    subtitle: 'View full borrower ledger and terms',
    icon: FileText,
    bgColor: '#CCFBF1',
    iconColor: '#0F766E',
    isActive: false,
  },
  {
    key: 'accountbookMonthly',
    title: 'Accountbook Monthly',
    subtitle: 'Monthly account summary and passbook',
    icon: BookOpen,
    bgColor: '#FFEDD5',
    iconColor: '#C2410C',
    isActive: false,
  },
  {
    key: 'accountReports',
    title: 'Account Reports',
    subtitle: 'Generate and review account statements',
    icon: FileBarChart,
    bgColor: '#E2E8F0',
    iconColor: '#334155',
    isActive: false,
  },
];

export default function AccountManagementScreen() {
  const navigation = useNavigation();

  const handleOptionPress = (item) => {
    if (item.isActive && item.screen) {
      navigation.navigate(item.screen);
      return;
    }
    Alert.alert(item.title, 'This module will be connected in the next phase.');
  };

  return (
    <ScrollView
      style={tw`flex-1 bg-slate-50`}
      contentContainerStyle={tw`px-4 pt-4 pb-8`}
      showsVerticalScrollIndicator={false}
    >
      <View style={tw`mb-3`}>
        <Text style={tw`text-xs font-bold uppercase tracking-wider text-slate-500`}>
          Account Operations
        </Text>
      </View>

      <View style={{ rowGap: 10 }}>
        {ACCOUNT_OPTIONS.map((item) => {
          const Icon = item.icon;

          return (
            <Pressable
              key={item.key}
              onPress={() => handleOptionPress(item)}
              style={({ pressed }) => [
                tw`bg-white rounded-2xl border px-4 py-3.5 flex-row items-center justify-between`,
                {
                  borderColor: item.isActive ? '#86EFAC' : '#E2E8F0',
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
                  <View style={tw`flex-row items-center`}>
                    <Text style={tw`text-[15px] font-bold text-slate-800`}>
                      {item.title}
                    </Text>
                    {item.isActive ? (
                      <View style={tw`ml-2 px-2 py-0.5 rounded-full bg-emerald-100`}>
                        <Text style={tw`text-[10px] font-bold text-emerald-700`}>LIVE</Text>
                      </View>
                    ) : (
                      <View style={tw`ml-2 px-2 py-0.5 rounded-full bg-slate-100`}>
                        <Text style={tw`text-[10px] font-semibold text-slate-500`}>SOON</Text>
                      </View>
                    )}
                  </View>
                  <Text style={tw`text-xs text-slate-500 mt-0.5`} numberOfLines={1}>
                    {item.subtitle}
                  </Text>
                </View>
              </View>

              <ChevronRight size={18} color={item.isActive ? '#15803D' : '#94A3B8'} />
            </Pressable>
          );
        })}
      </View>
    </ScrollView>
  );
}
