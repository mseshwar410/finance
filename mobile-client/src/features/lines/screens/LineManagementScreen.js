import React from 'react';
import { Alert, Pressable, ScrollView, Text, View } from 'react-native';
import { Activity, CalendarOff, ChevronRight, Eye, FolderPlus, Settings, Sliders } from 'lucide-react-native';
import tw from 'twrnc';
import { useNavigation } from '@react-navigation/native';

const LINE_OPTIONS = [
  {
    key: 'lineStatus',
    title: 'Line Status',
    icon: Activity,
    bgColor: '#DCFCE7',
    iconColor: '#15803D',
  },
  {
    key: 'lineView',
    title: 'Line View',
    icon: Eye,
    bgColor: '#E0F2FE',
    iconColor: '#0369A1',
  },
  {
    key: 'lineHoliday',
    title: 'Line Holiday',
    icon: CalendarOff,
    bgColor: '#FEF3C7',
    iconColor: '#B45309',
  },
  {
    key: 'lineOpen',
    title: 'Line Open',
    icon: FolderPlus,
    bgColor: '#EDE9FE',
    iconColor: '#6D28D9',
  },
  {
    key: 'lineControl',
    title: 'Line Control',
    icon: Sliders,
    bgColor: '#FCE7F3',
    iconColor: '#BE185D',
  },
  {
    key: 'lineSettings',
    title: 'Line Settings',
    icon: Settings,
    bgColor: '#E2E8F0',
    iconColor: '#334155',
    tab: 'LineSettings',
  },
];

export default function LineManagementScreen() {
  const navigation = useNavigation();

  const handleOptionPress = (item) => {
    if (item.tab && navigation?.navigate) {
      navigation.navigate(item.tab);
      return;
    }
    Alert.alert(item.title, 'This module will be connected in a subsequent phase.');
  };

  return (
    <ScrollView
      style={tw`flex-1 bg-slate-50`}
      contentContainerStyle={tw`px-4 pt-4 pb-8`}
      showsVerticalScrollIndicator={false}
    >
      <View style={{ rowGap: 10 }}>
        {LINE_OPTIONS.map((item) => {
          const Icon = item.icon;

          return (
            <Pressable
              key={item.key}
              onPress={() => handleOptionPress(item)}
              style={({ pressed }) => [
                tw`bg-white rounded-2xl border border-slate-200 px-4 py-3.5 flex-row items-center justify-between`,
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
                <Text style={tw`text-[15px] font-bold text-slate-800`}>
                  {item.title}
                </Text>
              </View>

              <ChevronRight size={18} color="#94A3B8" />
            </Pressable>
          );
        })}
      </View>
    </ScrollView>
  );
}
