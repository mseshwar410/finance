import React from 'react';
import { Alert, Pressable, ScrollView, Text, View } from 'react-native';
import { BookOpen, ChevronRight, Edit3, FileBarChart, FileSearch, FileText, ListOrdered, Lock, PlusCircle, RotateCcw } from 'lucide-react-native';
import tw from 'twrnc';
import { useNavigation } from '@react-navigation/native';
import useTranslation from '../../../locales';

const ACCOUNT_OPTIONS = [
  {
    key: 'openAccount',
    title: 'கடன் வழங்கு',
    subtitle: 'Create a new or renewal loan account',
    icon: PlusCircle,
    bgColor: '#DCFCE7',
    iconColor: '#15803D',
    screen: 'OpenAccount',
    isActive: true,
  },
  {
    key: 'editAccount',
    title: 'கணக்கு திருத்தம்',
    subtitle: 'Modify existing account details',
    icon: Edit3,
    bgColor: '#E0F2FE',
    iconColor: '#0369A1',
    screen: 'EditAccount',
    isActive: true,
  },
  {
    key: 'closeAccount',
    title: 'கணக்கை முடிக்க',
    subtitle: 'Settle and close an active loan account',
    icon: Lock,
    bgColor: '#FEE2E2',
    iconColor: '#B91C1C',
    screen: 'CloseAccount',
    isActive: true,
  },
  {
    key: 'reopenAccount',
    title: 'கணக்கு மீட்டெடுத்தல்',
    subtitle: 'Restore a previously closed account',
    icon: RotateCcw,
    bgColor: '#FEF3C7',
    iconColor: '#B45309',
    isActive: false,
  },
  {
    key: 'collectionOrder',
    title: 'வசூல் வரிசை',
    subtitle: 'Arrange daily collection route sequence',
    icon: ListOrdered,
    bgColor: '#EDE9FE',
    iconColor: '#6D28D9',
    screen: 'CollectionOrder',
    isActive: true,
  },
  {
    key: 'collectionEnquiry',
    title: 'வசூல் விவரங்கள்',
    subtitle: 'Look up collection status and history',
    icon: FileSearch,
    bgColor: '#FCE7F3',
    iconColor: '#BE185D',
    screen: 'CollectionEnquiry',
    isActive: true,
  },
  {
    key: 'accountDetails',
    title: 'கணக்கு விவரங்கள்',
    subtitle: 'View full borrower ledger and terms',
    icon: FileText,
    bgColor: '#CCFBF1',
    iconColor: '#0F766E',
    screen: 'AccountDetails',
    isActive: true,
  },
  {
    key: 'accountbookMonthly',
    title: 'மாதாந்திர கணக்கு புத்தகம்',
    subtitle: 'Monthly account summary and passbook',
    icon: BookOpen,
    bgColor: '#FFEDD5',
    iconColor: '#C2410C',
    isActive: false,
  },
  {
    key: 'accountReports',
    title: 'கணக்கு அறிக்கைகள்',
    subtitle: 'Generate and review account statements',
    icon: FileBarChart,
    bgColor: '#E2E8F0',
    iconColor: '#334155',
    screen: 'AccountReports',
    isActive: true,
  },
];

export default function AccountManagementScreen() {
  const navigation = useNavigation();
  const { t } = useTranslation();

  const handleOptionPress = (item) => {
    if (item.isActive && item.screen) {
      navigation.navigate(item.screen);
      return;
    }
    Alert.alert(t(`modules.${item.key}`), 'This module will be connected in the next phase.');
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
                  <View style={tw`flex-row items-center flex-wrap gap-1.5`}>
                    <Text style={tw`text-[14px] font-bold text-slate-800 flex-shrink`}>
                      {t(`modules.${item.key}`)}
                    </Text>
                    {item.isActive ? (
                      <View style={tw`px-2 py-0.5 rounded-full bg-emerald-100`}>
                        <Text style={tw`text-[10px] font-bold text-emerald-700`}>LIVE</Text>
                      </View>
                    ) : (
                      <View style={tw`px-2 py-0.5 rounded-full bg-slate-100`}>
                        <Text style={tw`text-[10px] font-semibold text-slate-500`}>SOON</Text>
                      </View>
                    )}
                  </View>
                  <Text style={tw`text-xs text-slate-500 mt-1`} numberOfLines={1}>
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
