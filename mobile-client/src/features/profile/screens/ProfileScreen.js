import React from 'react';
import { Text, View, ScrollView, TouchableOpacity } from 'react-native';
import { LogOut, Sun, Moon } from 'lucide-react-native';
import tw from 'twrnc';
import useAppStore from '../../../store/useAppStore';

export default function ProfileScreen() {
  const user = useAppStore((state) => state.user);
  const apiUrl = useAppStore((state) => state.apiUrl);
  const clientId = useAppStore((state) => state.clientId);
  const demoMode = useAppStore((state) => state.demoMode);
  const theme = useAppStore((state) => state.theme);
  const setTheme = useAppStore((state) => state.setTheme);
  const logout = useAppStore((state) => state.logout);
  const isDark = theme === 'dark';

  const getInitials = (name) => {
    if (!name) return 'U';
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  };

  return (
    <ScrollView contentContainerStyle={tw`${isDark ? 'bg-slate-900' : 'bg-slate-50'} p-4 pb-10 flex-grow`}>
      {/* Agent Profile Header */}
      <View style={tw`${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'} rounded-2xl border p-6 items-center mb-4 shadow-sm`}>
        <View style={tw`w-[70px] h-[70px] rounded-full bg-indigo-500 justify-center items-center mb-3 border-2 border-indigo-400`}>
          <Text style={tw`text-2xl font-bold text-white`}>{getInitials(user?.name)}</Text>
        </View>
        <Text style={tw`text-lg font-bold ${isDark ? 'text-slate-50' : 'text-slate-800'}`}>{user?.name || 'Field Agent'}</Text>
        <Text style={tw`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'} mt-1`}>{user?.email || 'agent@lms.com'}</Text>
        <View style={tw`flex-row mt-2`}>
          <View style={tw`${isDark ? 'bg-indigo-500/15 border-indigo-500/30' : 'bg-indigo-50 border-indigo-200'} border px-2.5 py-1 rounded-xl`}>
            <Text style={tw`text-[9px] font-bold ${isDark ? 'text-indigo-400' : 'text-indigo-600'}`}>
              {user?.role || 'FIELD EMPLOYEE'}
            </Text>
          </View>
        </View>
      </View>

      {/* App Display Settings */}
      <View style={tw`${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'} rounded-2xl border p-4 mb-4 shadow-sm`}>
        <Text style={tw`text-sm font-bold ${isDark ? 'text-slate-50' : 'text-slate-800'} mb-3`}>Display Configuration</Text>

        <View style={tw`flex-row justify-between items-center py-2.5`}>
          <View>
            <Text style={tw`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>App Visual Theme</Text>
            <Text style={tw`text-[10px] ${isDark ? 'text-slate-500' : 'text-slate-400'} mt-0.5`}>Toggle light or dark interface colors</Text>
          </View>
          <TouchableOpacity
            onPress={() => setTheme(isDark ? 'light' : 'dark')}
            style={tw`flex-row items-center gap-1.5 px-3 py-1.5 rounded-lg ${isDark ? 'bg-slate-700' : 'bg-slate-100'} border ${isDark ? 'border-slate-600' : 'border-slate-200'}`}
          >
            {isDark ? (
              <>
                <Moon color="#818cf8" size={14} />
                <Text style={tw`text-xs font-bold text-indigo-400`}>Dark Theme</Text>
              </>
            ) : (
              <>
                <Sun color="#d97706" size={14} />
                <Text style={tw`text-xs font-bold text-amber-700`}>Light Theme</Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      </View>

      {/* Connection Details */}
      <View style={tw`${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'} rounded-2xl border p-4 mb-4 shadow-sm`}>
        <Text style={tw`text-sm font-bold ${isDark ? 'text-slate-50' : 'text-slate-800'} mb-3`}>Connection Configurations</Text>

        {[
          { label: 'Backend Server URL', value: apiUrl, extra: '' },
          { label: 'Multi-tenant Client ID', value: `Tenant #${clientId || 1}`, extra: '' },
          { label: 'Operating Mode', value: demoMode ? 'Offline Demo Mockup' : 'Live Rest API Server', extra: demoMode ? 'text-amber-500' : 'text-emerald-500' },
          { label: 'Client Application Version', value: '2.0.0 (React Navigation)', extra: '' },
        ].map((row, i, arr) => (
          <View key={row.label} style={tw`flex-row justify-between py-2.5 ${i < arr.length - 1 ? `border-b ${isDark ? 'border-white/5' : 'border-slate-100'}` : ''}`}>
            <Text style={tw`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{row.label}</Text>
            <Text
              style={tw`text-[13px] ${isDark ? 'text-slate-50' : 'text-slate-800'} font-medium flex-shrink ${row.extra}`}
              numberOfLines={1}
            >
              {row.value}
            </Text>
          </View>
        ))}
      </View>

      {/* Logout CTA */}
      <TouchableOpacity
        style={tw`bg-red-500 rounded-xl h-[46px] flex-row justify-center items-center mt-2 shadow-sm`}
        onPress={logout}
      >
        <LogOut color="#ffffff" size={18} style={tw`mr-1.5`} />
        <Text style={tw`text-white font-bold text-sm`}>Logout Session</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}
