import React, { useState } from 'react';
import { Pressable, ScrollView, Text, View, useWindowDimensions } from 'react-native';
import { ArrowUpRight, CalendarDays, Coins, FileText, Landmark, MapPin, SlidersHorizontal, Users } from 'lucide-react-native';
import Svg, { Circle, Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import tw from 'twrnc';
import { useNavigation } from '@react-navigation/native';
import useTranslation from '../../../locales';
import useAppStore from '../../../store/useAppStore';

const DASHBOARD_MODULES = [
  {
    key: 'address',
    translationKey: 'modules.addressManagement',
    gradientLight: ['#EFF6FF', '#DBEAFE'],
    gradientDark: ['#0F2942', '#172554'],
    borderColorLight: '#BFDBFE',
    borderColorDark: '#1E40AF',
    iconBgLight: '#FFFFFF',
    iconBgDark: 'rgba(59, 130, 246, 0.22)',
    accentColor: '#2563EB',
    accentColorDark: '#60A5FA',
    icon: MapPin,
    tab: 'Address',
  },
  {
    key: 'account',
    translationKey: 'modules.accountManagement',
    gradientLight: ['#ECFDF5', '#D1FAE5'],
    gradientDark: ['#0A2E25', '#064E3B'],
    borderColorLight: '#A7F3D0',
    borderColorDark: '#047857',
    iconBgLight: '#FFFFFF',
    iconBgDark: 'rgba(16, 185, 129, 0.22)',
    accentColor: '#059669',
    accentColorDark: '#34D399',
    icon: Landmark,
    tab: 'AccountManagement',
  },
  {
    key: 'chitFund',
    translationKey: 'modules.chitFund',
    gradientLight: ['#FFF1F2', '#FFE4E6'],
    gradientDark: ['#3B1219', '#4C0519'],
    borderColorLight: '#FECDD3',
    borderColorDark: '#9F1239',
    iconBgLight: '#FFFFFF',
    iconBgDark: 'rgba(244, 63, 94, 0.22)',
    accentColor: '#E11D48',
    accentColorDark: '#FB7185',
    icon: Coins,
  },
  {
    key: 'thittam',
    translationKey: 'modules.thittam',
    gradientLight: ['#F5F3FF', '#EDE9FE'],
    gradientDark: ['#241645', '#2E1065'],
    borderColorLight: '#DDD6FE',
    borderColorDark: '#5B21B6',
    iconBgLight: '#FFFFFF',
    iconBgDark: 'rgba(139, 92, 246, 0.22)',
    accentColor: '#7C3AED',
    accentColorDark: '#A78BFA',
    icon: CalendarDays,
    tab: 'Thittam',
  },
  {
    key: 'report',
    translationKey: 'modules.report',
    gradientLight: ['#FFFBEB', '#FEF3C7'],
    gradientDark: ['#3B2608', '#451A03'],
    borderColorLight: '#FDE68A',
    borderColorDark: '#B45309',
    iconBgLight: '#FFFFFF',
    iconBgDark: 'rgba(245, 158, 11, 0.22)',
    accentColor: '#D97706',
    accentColorDark: '#FBBF24',
    icon: FileText,
    tab: 'Reports',
  },
  {
    key: 'line',
    translationKey: 'modules.lineManagement',
    gradientLight: ['#FFF7ED', '#FFEDD5'],
    gradientDark: ['#3B1C0A', '#431407'],
    borderColorLight: '#FED7AA',
    borderColorDark: '#C2410C',
    iconBgLight: '#FFFFFF',
    iconBgDark: 'rgba(249, 115, 22, 0.22)',
    accentColor: '#EA580C',
    accentColorDark: '#FB923C',
    icon: SlidersHorizontal,
    tab: 'LineManagement',
  },
];

const FULL_WIDTH_MODULE = {
  key: 'user',
  translationKey: 'modules.userManagement',
  gradientLight: ['#F0FDF4', '#DCFCE7'],
  gradientDark: ['#0F291E', '#14532D'],
  borderColorLight: '#BBF7D0',
  borderColorDark: '#15803D',
  iconBgLight: '#FFFFFF',
  iconBgDark: 'rgba(34, 197, 94, 0.22)',
  accentColor: '#16A34A',
  accentColorDark: '#4ADE80',
  icon: Users,
  tab: 'Profile',
};

const CardGraphicBackground = React.memo(function CardGraphicBackground({ id, colors, accentColor, width, height, radius = 22 }) {
  return (
    <Svg width={width} height={height} style={{ position: 'absolute', top: 0, left: 0 }} pointerEvents="none">
      <Defs>
        <LinearGradient id={`grad-${id}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop offset="0%" stopColor={colors[0]} />
          <Stop offset="100%" stopColor={colors[1]} />
        </LinearGradient>
      </Defs>
      <Rect x="0" y="0" width={width} height={height} rx={radius} ry={radius} fill={`url(#grad-${id})`} />
      <Circle cx={width - 12} cy={14} r={38} fill={accentColor} fillOpacity="0.08" />
      <Circle cx={width - 4} cy={8} r={20} fill={accentColor} fillOpacity="0.08" />
      <Path
        d={`M 0 ${height - 18} Q ${width * 0.45} ${height - 34} ${width} ${height - 10} L ${width} ${height} L 0 ${height} Z`}
        fill={accentColor}
        fillOpacity="0.05"
      />
    </Svg>
  );
});

export default function DashboardScreen() {
  const navigation = useNavigation();
  const { t } = useTranslation();
  const theme = useAppStore((state) => state.theme);
  const isDark = theme === 'dark';
  const { width } = useWindowDimensions();
  const [activeKey, setActiveKey] = useState(null);

  const horizontalPadding = 16;
  const gridGap = 14;
  const cardWidth = Math.floor((width - horizontalPadding * 2 - gridGap) / 2);
  const fullCardWidth = width - horizontalPadding * 2;
  const gridCardHeight = 142;
  const fullCardHeight = 98;

  const handleCardPress = (item) => {
    setActiveKey(item.key);
    if (item.tab && navigation?.navigate) {
      navigation.navigate(item.tab);
    }
  };

  const FullIcon = FULL_WIDTH_MODULE.icon;
  const isFullActive = activeKey === FULL_WIDTH_MODULE.key;
  const fullAccent = isDark ? FULL_WIDTH_MODULE.accentColorDark : FULL_WIDTH_MODULE.accentColor;

  return (
    <ScrollView
      style={tw`flex-1 ${isDark ? 'bg-slate-900' : 'bg-slate-50'}`}
      contentContainerStyle={{ paddingHorizontal: horizontalPadding, paddingTop: 18, paddingBottom: 28 }}
      showsVerticalScrollIndicator={false}
    >
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: gridGap }}>
        {DASHBOARD_MODULES.map((item) => {
          const Icon = item.icon;
          const isActive = activeKey === item.key;
          const accent = isDark ? item.accentColorDark : item.accentColor;
          const borderCol = isActive ? accent : (isDark ? item.borderColorDark : item.borderColorLight);

          return (
            <Pressable
              key={item.key}
              onPress={() => handleCardPress(item)}
              style={({ pressed }) => [
                {
                  width: cardWidth,
                  height: gridCardHeight,
                  borderRadius: 22,
                  overflow: 'hidden',
                  padding: 16,
                  justifyContent: 'space-between',
                  borderWidth: isActive ? 1.5 : 1,
                  borderColor: borderCol,
                  transform: [{ scale: pressed ? 0.975 : 1 }],
                  opacity: pressed ? 0.92 : 1,
                  shadowColor: accent,
                  shadowOffset: { width: 0, height: 6 },
                  shadowOpacity: isDark ? 0.22 : 0.12,
                  shadowRadius: 12,
                  elevation: 3,
                },
              ]}
            >
              <CardGraphicBackground
                id={item.key}
                colors={isDark ? item.gradientDark : item.gradientLight}
                accentColor={accent}
                width={cardWidth}
                height={gridCardHeight}
                radius={22}
              />

              {/* Top Row: Icon Badge & Action Indicator */}
              <View style={tw`flex-row items-start justify-between`}>
                <View
                  style={{
                    width: 46,
                    height: 46,
                    borderRadius: 15,
                    backgroundColor: isDark ? item.iconBgDark : item.iconBgLight,
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderWidth: 1,
                    borderColor: isDark ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.9)',
                    shadowColor: accent,
                    shadowOffset: { width: 0, height: 3 },
                    shadowOpacity: 0.12,
                    shadowRadius: 6,
                    elevation: 2,
                  }}
                >
                  <Icon size={23} color={accent} strokeWidth={2.2} />
                </View>

                <View
                  style={{
                    width: 26,
                    height: 26,
                    borderRadius: 13,
                    backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.75)',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <ArrowUpRight size={14} color={accent} strokeWidth={2.4} />
                </View>
              </View>

              {/* Bottom Title */}
              <View>
                <Text
                  numberOfLines={2}
                  style={[
                    tw`text-[14px] font-extrabold leading-5 tracking-tight`,
                    { color: isDark ? '#F8FAFC' : '#0F172A' },
                  ]}
                >
                  {t(item.translationKey)}
                </Text>
              </View>
            </Pressable>
          );
        })}
      </View>

      <Pressable
        onPress={() => handleCardPress(FULL_WIDTH_MODULE)}
        style={({ pressed }) => [
          {
            marginTop: gridGap,
            width: fullCardWidth,
            height: fullCardHeight,
            borderRadius: 22,
            overflow: 'hidden',
            paddingHorizontal: 18,
            paddingVertical: 16,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderWidth: isFullActive ? 1.5 : 1,
            borderColor: isFullActive ? fullAccent : (isDark ? FULL_WIDTH_MODULE.borderColorDark : FULL_WIDTH_MODULE.borderColorLight),
            transform: [{ scale: pressed ? 0.985 : 1 }],
            opacity: pressed ? 0.92 : 1,
            shadowColor: fullAccent,
            shadowOffset: { width: 0, height: 6 },
            shadowOpacity: isDark ? 0.22 : 0.12,
            shadowRadius: 12,
            elevation: 3,
          },
        ]}
      >
        <CardGraphicBackground
          id={FULL_WIDTH_MODULE.key}
          colors={isDark ? FULL_WIDTH_MODULE.gradientDark : FULL_WIDTH_MODULE.gradientLight}
          accentColor={fullAccent}
          width={fullCardWidth}
          height={fullCardHeight}
          radius={22}
        />

        <View style={tw`flex-row items-center flex-1 mr-3`}>
          <View
            style={{
              width: 48,
              height: 48,
              borderRadius: 16,
              backgroundColor: isDark ? FULL_WIDTH_MODULE.iconBgDark : FULL_WIDTH_MODULE.iconBgLight,
              alignItems: 'center',
              justifyContent: 'center',
              marginRight: 14,
              borderWidth: 1,
              borderColor: isDark ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.9)',
              shadowColor: fullAccent,
              shadowOffset: { width: 0, height: 3 },
              shadowOpacity: 0.12,
              shadowRadius: 6,
              elevation: 2,
            }}
          >
            <FullIcon size={24} color={fullAccent} strokeWidth={2.2} />
          </View>
          <Text
            numberOfLines={1}
            style={[
              tw`text-[15px] font-extrabold tracking-tight flex-1`,
              { color: isDark ? '#F8FAFC' : '#0F172A' },
            ]}
          >
            {t(FULL_WIDTH_MODULE.translationKey)}
          </Text>
        </View>

        <View
          style={{
            width: 30,
            height: 30,
            borderRadius: 15,
            backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.8)',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <ArrowUpRight size={16} color={fullAccent} strokeWidth={2.4} />
        </View>
      </Pressable>
    </ScrollView>
  );
}
