import React, { useState } from 'react';
import { Pressable, ScrollView, Text, View, useWindowDimensions } from 'react-native';
import { CalendarDays, Coins, FileText, Landmark, MapPin, SlidersHorizontal, Users } from 'lucide-react-native';
import tw from 'twrnc';
import { useNavigation } from '@react-navigation/native';
import useTranslation from '../../../locales';

const DASHBOARD_MODULES = [
  {
    key: 'address',
    title: 'முகவரி\nமேலாண்மை',
    bgColor: '#B8DFF5',
    iconColor: '#1E3A4C',
    icon: MapPin,
    tab: 'Address',
  },
  {
    key: 'account',
    title: 'கணக்குகள்\nமேலாண்மை',
    bgColor: '#B5E8D5',
    iconColor: '#1C3D32',
    icon: Landmark,
    tab: 'AccountManagement',
  },
  {
    key: 'chitFund',
    title: 'சீட்டு நிதி',
    bgColor: '#FA9F89',
    iconColor: '#3D1E17',
    icon: Coins,
  },
  {
    key: 'thittam',
    title: 'திட்டம்',
    bgColor: '#D6B3F2',
    iconColor: '#2E1A47',
    icon: CalendarDays,
    tab: 'Thittam',
  },
  {
    key: 'report',
    title: 'அறிக்கை',
    bgColor: '#FCEE8E',
    iconColor: '#3B3415',
    icon: FileText,
  },
  {
    key: 'line',
    title: 'லயன்\nமேலாண்மை',
    bgColor: '#FCCBA1',
    iconColor: '#422813',
    icon: SlidersHorizontal,
    tab: 'LineManagement',
  },
];

const FULL_WIDTH_MODULE = {
  key: 'user',
  title: 'பணியாளர் மேலாண்மை',
  bgColor: '#B5CCB3',
  iconColor: '#213324',
  icon: Users,
  tab: 'Profile',
};

export default function DashboardScreen() {
  const navigation = useNavigation();
  const { t } = useTranslation();
  const { width } = useWindowDimensions();
  const [activeKey, setActiveKey] = useState(null);

  const horizontalPadding = 16;
  const gridGap = 14;
  const cardWidth = Math.floor((width - horizontalPadding * 2 - gridGap) / 2);

  const handleCardPress = (item) => {
    setActiveKey(item.key);
    if (item.tab && navigation?.navigate) {
      navigation.navigate(item.tab);
    }
  };

  const FullIcon = FULL_WIDTH_MODULE.icon;
  const isFullActive = activeKey === FULL_WIDTH_MODULE.key;

  return (
    <ScrollView
      style={tw`flex-1 bg-slate-50`}
      contentContainerStyle={{ paddingHorizontal: horizontalPadding, paddingTop: 18, paddingBottom: 24 }}
      showsVerticalScrollIndicator={false}
    >
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: gridGap }}>
        {DASHBOARD_MODULES.map((item) => {
          const Icon = item.icon;
          const isActive = activeKey === item.key;

          return (
            <Pressable
              key={item.key}
              onPress={() => handleCardPress(item)}
              style={({ pressed }) => [
                tw`rounded-2xl items-center justify-center px-3`,
                {
                  width: cardWidth,
                  height: 126,
                  backgroundColor: item.bgColor,
                  opacity: pressed ? 0.85 : 1,
                  borderWidth: isActive ? 2 : 0,
                  borderColor: isActive ? item.iconColor : 'transparent',
                  shadowColor: '#0f172a',
                  shadowOffset: { width: 0, height: 2 },
                  shadowOpacity: 0.06,
                  shadowRadius: 6,
                  elevation: 2,
                },
              ]}
            >
              <View style={tw`mb-2.5 items-center justify-center`}>
                <Icon size={30} color={item.iconColor} strokeWidth={2} />
              </View>
              <Text
                style={[
                  tw`text-[14px] font-semibold text-center leading-5`,
                  { color: '#1e293b' },
                ]}
              >
                {t(`modules.${item.key === 'address' ? 'addressManagement' : item.key === 'account' ? 'accountManagement' : item.key === 'line' ? 'lineManagement' : item.key}`)}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <Pressable
        onPress={() => handleCardPress(FULL_WIDTH_MODULE)}
        style={({ pressed }) => [
          tw`rounded-2xl items-center justify-center px-4`,
          {
            marginTop: gridGap,
            width: '100%',
            height: 92,
            backgroundColor: FULL_WIDTH_MODULE.bgColor,
            opacity: pressed ? 0.85 : 1,
            borderWidth: isFullActive ? 2 : 0,
            borderColor: isFullActive ? FULL_WIDTH_MODULE.iconColor : 'transparent',
            shadowColor: '#0f172a',
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.06,
            shadowRadius: 6,
            elevation: 2,
          },
        ]}
      >
        <View style={tw`mb-1.5 items-center justify-center`}>
          <FullIcon size={26} color={FULL_WIDTH_MODULE.iconColor} strokeWidth={2} />
        </View>
        <Text style={[tw`text-[14px] font-semibold text-center`, { color: '#1e293b' }]}>
          {t('modules.userManagement')}
        </Text>
      </Pressable>
    </ScrollView>
  );
}
