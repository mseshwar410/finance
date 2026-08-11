import React from 'react';
import { View, Text, TextInput, TouchableOpacity, ActivityIndicator, Keyboard } from 'react-native';
import { Search, XCircle, MapPin, Banknote, Map } from 'lucide-react-native';
import tw from 'twrnc';

export default function LineHeaderFilters({
  searchQuery,
  setSearchQuery,
  gpsNearbyList,
  handleGpsNearbySearch,
  isLocating,
  setCurColModalVisible,
  setCustomerMapModalVisible,
  filterTab,
  setFilterTab,
  tabCounts,
  isDark,
}) {
  return (
    <View style={tw`${isDark ? 'bg-slate-800 border-b border-slate-700' : 'bg-white border-b border-slate-200'} p-3`}>
      <View style={tw`flex-row items-center gap-2 mb-2.5`}>
        <View style={tw`flex-1 flex-row items-center ${isDark ? 'bg-slate-900/40 border-slate-700' : 'bg-slate-100 border-slate-200'} rounded-lg border px-2.5 h-[38px]`}>
          <Search color={isDark ? "#94a3b8" : "#64748b"} size={18} style={tw`mr-1.5`} />
          <TextInput
            style={tw`flex-1 ${isDark ? 'text-slate-50' : 'text-slate-800'} text-[13px]`}
            placeholder="Search by name or A/C no..."
            placeholderTextColor={isDark ? "#94a3b8" : "#64748b"}
            value={searchQuery}
            onChangeText={setSearchQuery}
            returnKeyType="done"
            onSubmitEditing={Keyboard.dismiss}
          />
          {!!searchQuery && (
            <TouchableOpacity onPress={() => { setSearchQuery(''); Keyboard.dismiss(); }} style={tw`p-1 ml-1`}>
              <XCircle color={isDark ? "#94a3b8" : "#64748b"} size={16} />
            </TouchableOpacity>
          )}
        </View>

        {/* GPS Nearby Search Icon Button */}
        <TouchableOpacity
          style={tw`w-[38px] h-[38px] rounded-lg border justify-center items-center ${gpsNearbyList !== null
            ? 'border-rose-500 bg-rose-500'
            : (isDark ? 'border-rose-900/50 bg-rose-950/40' : 'border-rose-200 bg-rose-50')
            }`}
          onPress={() => { Keyboard.dismiss(); handleGpsNearbySearch(); }}
          disabled={isLocating}
        >
          {isLocating
            ? <ActivityIndicator size="small" color={gpsNearbyList !== null ? '#fff' : '#f43f5e'} />
            : <MapPin color={gpsNearbyList !== null ? '#fff' : '#f43f5e'} size={18} />}
        </TouchableOpacity>

        {/* Current Date Collection Summary Icon Button */}
        <TouchableOpacity
          style={tw`w-[38px] h-[38px] rounded-lg border border-emerald-200 bg-emerald-50 ${isDark ? 'border-emerald-900/50 bg-emerald-950/40' : ''} justify-center items-center`}
          onPress={() => { Keyboard.dismiss(); setCurColModalVisible(true); }}
        >
          <Banknote color="#10b981" size={18} />
        </TouchableOpacity>

        {/* Customer Map View Icon Button */}
        <TouchableOpacity
          style={tw`w-[38px] h-[38px] rounded-lg border border-indigo-200 bg-indigo-50 ${isDark ? 'border-indigo-900/50 bg-indigo-950/40' : ''} justify-center items-center`}
          onPress={() => { Keyboard.dismiss(); setCustomerMapModalVisible(true); }}
        >
          <Map color="#6366f1" size={18} />
        </TouchableOpacity>
      </View>

      <View style={tw`flex-row justify-between`}>
        {['ALL', 'COLLECT', 'PAID', 'NOT PAID'].map((tab) => {
          const isSelected = filterTab === tab;
          const count = tabCounts[tab] || 0;

          return (
            <TouchableOpacity
              key={tab}
              style={tw`flex-1 items-center py-1.5 rounded-md ${isSelected ? (isDark ? 'bg-indigo-500/15' : 'bg-indigo-50') : ''}`}
              onPress={() => { Keyboard.dismiss(); setFilterTab(tab); }}
            >
              <Text style={tw`text-[11px] ${isSelected ? 'text-indigo-500 font-bold' : (isDark ? 'text-slate-400' : 'text-slate-500')} font-semibold`}>
                {tab} <Text style={tw`text-[10px] ${isSelected ? 'text-indigo-600 font-extrabold' : (isDark ? 'text-slate-500' : 'text-slate-400')}`}>({count})</Text>
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}
