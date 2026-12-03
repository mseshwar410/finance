import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { ArrowLeft, Building, Calendar, Filter, Home, MapPin, Receipt, Route, Settings } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import tw from 'twrnc';
import useAppStore from '../store/useAppStore';
import useTranslation from '../locales';
import { getLocalDateString, formatDateFull } from '../shared/utils/dateUtils';

// Auth screens
import LoginScreen from '../features/auth/screens/LoginScreen';

// Feature screens
import DashboardScreen from '../features/dashboard/screens/DashboardScreen';
import AccountManagementScreen from '../features/accounts/screens/AccountManagementScreen';
import OpenAccountScreen from '../features/accounts/screens/OpenAccountScreen';
import EditAccountScreen from '../features/accounts/screens/EditAccountScreen';
import LineManagementScreen from '../features/lines/screens/LineManagementScreen';
import LineSettingsScreen from '../features/lines/screens/LineSettingsScreen';
import LineAreaScreen from '../features/lines/screens/LineAreaScreen';
import ThittamScreen from '../features/thittam/screens/ThittamScreen';
import LinesScreen from '../features/lines/screens/LinesScreen';
import LineDetailsScreen from '../features/lines/screens/LineDetailsScreen';
import VouchersScreen from '../features/vouchers/screens/VouchersScreen';
import AddressScreen from '../features/address/screens/AddressScreen';
import AddAddressScreen from '../features/address/screens/AddAddressScreen';
import ProfileScreen from '../features/profile/screens/ProfileScreen';

const AuthStack = createStackNavigator();
const Tab = createBottomTabNavigator();
const HomeStack = createStackNavigator();
const LinesStack = createStackNavigator();
const AddressStack = createStackNavigator();

// ─── Shared custom header ─────────────────────────────────────────────────────
function AppHeader({ title, showBack, navigation, isDark, isHome, isLineDetails, isAddress, isFilterActive }) {
  const insets = useSafeAreaInsets();
  const todayLabel = formatDateFull(getLocalDateString());

  if (isHome) {
    return (
      <View
        style={[
          tw`bg-white border-b border-slate-200 px-4 pb-3 flex-row items-center justify-between`,
          { paddingTop: insets.top + 8 },
        ]}
      >
        <View style={tw`w-20`} />
        <Text style={tw`text-[20px] font-extrabold tracking-tight text-slate-700`}>
          varavu
        </Text>
        <View style={tw`flex-row items-center justify-end w-24`}>
          <Calendar color="#475569" size={14} />
          <Text style={tw`text-[12px] font-semibold text-slate-600 ml-1`} numberOfLines={1}>
            {todayLabel}
          </Text>
        </View>
      </View>
    );
  }

  return (
    <View
      style={[
        tw`${isDark ? 'bg-slate-800 border-b border-slate-700' : 'bg-white border-b border-slate-200'} px-4 pb-3 flex-row items-center`,
        { paddingTop: insets.top + 8 },
      ]}
    >
      {showBack ? (
        <TouchableOpacity onPress={() => navigation.goBack()} style={tw`mr-3 p-1`}>
          <ArrowLeft color={isDark ? '#f8fafc' : '#1e293b'} size={22} />
        </TouchableOpacity>
      ) : (
        <View style={tw`w-8 h-8 rounded-full ${isDark ? 'bg-indigo-500/15' : 'bg-indigo-50'} justify-center items-center mr-2.5`}>
          <Building color={isDark ? '#818cf8' : '#4f46e5'} size={18} />
        </View>
      )}

      <Text style={tw`text-[14px] font-extrabold ${isDark ? 'text-slate-50' : 'text-slate-800'} flex-1`} numberOfLines={1}>
        {title}
      </Text>

      {isLineDetails || isAddress ? (
        <TouchableOpacity
          onPress={() =>
            navigation?.setParams?.(
              isAddress ? { openAddressFilterTick: Date.now() } : { openFilterTick: Date.now() }
            )
          }
          style={tw`p-1.5 rounded-xl ${
            isFilterActive
              ? 'bg-indigo-600'
              : isDark
              ? 'bg-slate-700/70'
              : 'bg-slate-100'
          }`}
          activeOpacity={0.75}
        >
          <Filter color={isFilterActive ? '#ffffff' : isDark ? '#cbd5e1' : '#475569'} size={17} />
        </TouchableOpacity>
      ) : (
        <View style={tw`flex-row items-center px-2 py-1 rounded-xl bg-emerald-500/15`}>
          <View style={tw`w-1.5 h-1.5 rounded-full mr-1.5 bg-emerald-500`} />
          <Text style={tw`text-[10px] font-bold text-emerald-500`}>
            LIVE
          </Text>
        </View>
      )}
    </View>
  );
}

// ─── Home stack (Dashboard + Account Management sub-screens) ──────────────────
function HomeStackNavigator() {
  const theme = useAppStore((state) => state.theme);
  const { t } = useTranslation();
  const isDark = theme === 'dark';

  return (
    <HomeStack.Navigator
      screenOptions={({ route, navigation }) => ({
        header: () => {
          const isHome = route.name === 'DashboardHome';
          const title =
            route.name === 'AccountManagement'
              ? t('headers.accountManagement')
              : route.name === 'OpenAccount'
              ? t('headers.openAccount')
              : route.name === 'EditAccount'
              ? t('headers.editAccount')
              : route.name === 'EditAddress'
              ? 'Edit Address'
              : route.name === 'LineManagement'
              ? t('headers.lineManagement')
              : route.name === 'LineSettings'
              ? t('headers.lineSettings')
              : route.name === 'LineArea'
              ? t('headers.lineArea')
              : route.name === 'Thittam'
              ? t('headers.thittam')
              : 'varavu';
          return (
            <AppHeader
              title={title}
              showBack={!isHome}
              navigation={navigation}
              isDark={isDark}
              isHome={isHome}
            />
          );
        },
      })}
    >
      <HomeStack.Screen name="DashboardHome" component={DashboardScreen} />
      <HomeStack.Screen name="AccountManagement" component={AccountManagementScreen} />
      <HomeStack.Screen name="OpenAccount" component={OpenAccountScreen} />
      <HomeStack.Screen name="EditAccount" component={EditAccountScreen} />
      <HomeStack.Screen name="EditAddress" component={AddAddressScreen} />
      <HomeStack.Screen name="LineManagement" component={LineManagementScreen} />
      <HomeStack.Screen name="LineSettings" component={LineSettingsScreen} />
      <HomeStack.Screen name="LineArea" component={LineAreaScreen} />
      <HomeStack.Screen name="Thittam" component={ThittamScreen} />
    </HomeStack.Navigator>
  );
}

// ─── Lines stack (with back-button headers) ───────────────────────────────────
function LinesStackNavigator() {
  const theme = useAppStore((state) => state.theme);
  const { t } = useTranslation();
  const isDark = theme === 'dark';

  const todayStr = getLocalDateString();

  return (
    <LinesStack.Navigator
      screenOptions={({ route, navigation }) => ({
        header: ({ options }) => {
          const showBack = route.name !== 'LinesList';
          const paramDate = route.params?.date || todayStr;
          const dateTag = formatDateFull(paramDate);
          const lineTitle = route.params?.name || (route.params?.lineNumber ? `Line #${route.params.lineNumber}` : 'Due Sheet');
          const title =
            route.name === 'LinesList' ? t('headers.collectionLines')
              : route.name === 'LineDetails' ? `${lineTitle} (${dateTag})`
                : route.name === 'EditAccount' ? t('headers.editAccount')
                  : route.name === 'EditAddress' ? 'Edit Address'
                    : 'Borrower Profile';
          return (
            <AppHeader
              title={title}
              showBack={showBack}
              navigation={navigation}
              isDark={isDark}
              isLineDetails={route.name === 'LineDetails'}
              isFilterActive={Boolean(route.params?.isLoanFilterActive)}
            />
          );
        },
      })}
    >
      <LinesStack.Screen name="LinesList" component={LinesScreen} />
      <LinesStack.Screen name="LineDetails" component={LineDetailsScreen} />
      <LinesStack.Screen name="EditAccount" component={EditAccountScreen} />
      <LinesStack.Screen name="EditAddress" component={AddAddressScreen} />
    </LinesStack.Navigator>
  );
}

// ─── Address stack (Address Book + Add New Address) ───────────────────────────
function AddressStackNavigator() {
  const theme = useAppStore((state) => state.theme);
  const { t } = useTranslation();
  const isDark = theme === 'dark';

  return (
    <AddressStack.Navigator
      screenOptions={({ route, navigation }) => ({
        header: () => {
          const isList = route.name === 'AddressList';
          return (
            <AppHeader
              title={
                isList
                  ? t('headers.addressBook')
                  : route.name === 'EditAddress'
                  ? 'Edit Address'
                  : t('headers.addNewAddress')
              }
              showBack={!isList}
              navigation={navigation}
              isDark={isDark}
              isAddress={isList}
              isFilterActive={isList ? Boolean(route.params?.isAddressFilterActive) : false}
            />
          );
        },
      })}
    >
      <AddressStack.Screen name="AddressList" component={AddressScreen} />
      <AddressStack.Screen name="AddAddress" component={AddAddressScreen} />
      <AddressStack.Screen name="EditAddress" component={AddAddressScreen} />
    </AddressStack.Navigator>
  );
}

// ─── Main bottom tabs ─────────────────────────────────────────────────────────
function MainTabs() {
  const theme = useAppStore((state) => state.theme);
  const { t } = useTranslation();
  const isDark = theme === 'dark';
  const insets = useSafeAreaInsets();

  // Tab bar accounts for bottom safe area (home indicator on modern phones)
  const tabBarStyle = {
    backgroundColor: isDark ? '#1e293b' : '#ffffff',
    borderTopColor: isDark ? '#334155' : '#e2e8f0',
    borderTopWidth: 1,
    paddingTop: 6,
    paddingBottom: Math.max(insets.bottom, 6),
    height: 54 + Math.max(insets.bottom, 0),
  };

  const activeColor = isDark ? '#818cf8' : '#4f46e5';
  const inactiveColor = isDark ? '#94a3b8' : '#64748b';

  // Titles for each tab's header
  const tabTitles = {
    Home: 'varavu',
    Lines: t('headers.collectionLines'),
    Address: t('headers.addressBook'),
    Vouchers: t('headers.vouchersDrawer'),
    Profile: t('headers.collectorSettings'),
  };

  return (
    <Tab.Navigator
      screenOptions={({ route, navigation }) => ({
        header: () => (
          <AppHeader
            title={tabTitles[route.name] || route.name}
            showBack={false}
            navigation={navigation}
            isDark={isDark}
            isHome={route.name === 'Home'}
            isAddress={route.name === 'Address'}
            isFilterActive={route.name === 'Address' ? Boolean(route.params?.isAddressFilterActive) : false}
          />
        ),
        tabBarStyle,
        tabBarActiveTintColor: activeColor,
        tabBarInactiveTintColor: inactiveColor,
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600', marginTop: 2 },
        tabBarIcon: ({ color }) => {
          if (route.name === 'Home') return <Home color={color} size={22} />;
          if (route.name === 'Lines') return <Route color={color} size={22} />;
          if (route.name === 'Address') return <MapPin color={color} size={22} />;
          if (route.name === 'Vouchers') return <Receipt color={color} size={22} />;
          if (route.name === 'Profile') return <Settings color={color} size={22} />;
        },
      })}
    >
      <Tab.Screen name="Home" component={HomeStackNavigator} options={{ headerShown: false, tabBarLabel: t('nav.home') }} />
      <Tab.Screen name="Lines" component={LinesStackNavigator} options={{ headerShown: false, tabBarLabel: t('nav.lines') }} />
      <Tab.Screen name="Address" component={AddressStackNavigator} options={{ headerShown: false, tabBarLabel: t('nav.address') }} />
      <Tab.Screen name="Vouchers" component={VouchersScreen} options={{ tabBarLabel: t('nav.vouchers') }} />
      <Tab.Screen name="Profile" component={ProfileScreen} options={{ tabBarLabel: t('nav.settings') }} />
    </Tab.Navigator>
  );
}

// ─── Root navigator ───────────────────────────────────────────────────────────
export default function AppNavigator() {
  const token = useAppStore((state) => state.token);

  return (
    <NavigationContainer>
      {token ? (
        <MainTabs />
      ) : (
        <AuthStack.Navigator screenOptions={{ headerShown: false }}>
          <AuthStack.Screen name="Login" component={LoginScreen} />
        </AuthStack.Navigator>
      )}
    </NavigationContainer>
  );
}
