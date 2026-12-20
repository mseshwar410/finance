import React from 'react';
import { Alert, Pressable, ScrollView, Text, View } from 'react-native';
import { Activity, CalendarOff, ChevronRight, Eye, FolderPlus, MapPin, Settings, Sliders } from 'lucide-react-native';
import tw from 'twrnc';
import { useNavigation } from '@react-navigation/native';
import useTranslation from '../../../locales';

const LINE_OPTIONS = [
  {
    key: 'lineStatus',
    title: 'லயன் நிலை',
    icon: Activity,
    bgColor: '#DCFCE7',
    iconColor: '#15803D',
  },
  {
    key: 'lineView',
    title: 'லயன் பார்வை',
    icon: Eye,
    bgColor: '#E0F2FE',
    iconColor: '#0369A1',
    tab: 'LineView',
  },
  {
    key: 'lineHoliday',
    title: 'லயன் விடுமுறை',
    icon: CalendarOff,
    bgColor: '#FEF3C7',
    iconColor: '#B45309',
  },
  {
    key: 'lineOpen',
    title: 'லயன் தொடக்கம்',
    icon: FolderPlus,
    bgColor: '#EDE9FE',
    iconColor: '#6D28D9',
  },
  {
    key: 'lineControl',
    title: 'லயன் கட்டுப்பாடு',
    icon: Sliders,
    bgColor: '#FCE7F3',
    iconColor: '#BE185D',
  },
  {
    key: 'lineSettings',
    title: 'லயன் அமைப்புகள்',
    icon: Settings,
    bgColor: '#E2E8F0',
    iconColor: '#334155',
    tab: 'LineSettings',
  },
  {
    key: 'lineArea',
    title: 'Line Area',
    icon: MapPin,
    bgColor: '#DBEAFE',
    iconColor: '#1D4ED8',
    tab: 'LineArea',
  },
];

export default function LineManagementScreen() {
  const navigation = useNavigation();
  const { t } = useTranslation();

  const handleOptionPress = (item) => {
    if (item.tab && navigation?.navigate) {
      navigation.navigate(item.tab);
      return;
    }
    Alert.alert(t(`modules.${item.key}`), 'This module will be connected in a subsequent phase.');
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
                  {t(`modules.${item.key}`)}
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
