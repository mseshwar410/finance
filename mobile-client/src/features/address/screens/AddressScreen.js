import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { Text, View, FlatList, TouchableOpacity, TextInput, Linking, RefreshControl, ActivityIndicator, Alert } from 'react-native';
import { Search, MapPin, Phone, Navigation, RefreshCw, User, X } from 'lucide-react-native';
import tw from 'twrnc';
import useAppStore from '../../../store/useAppStore';
import useTranslation from '../../../locales';
import { fetchAddressesRequest, formatApiErrorMessage } from '../../../services/api/apiClient';
import { extractGpsCoords } from '../../../shared/utils/mapUtils';

export default function AddressScreen() {
  const { t } = useTranslation();
  const theme = useAppStore((state) => state.theme);
  const isDark = theme === 'dark';

  const [addresses, setAddresses] = useState([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState('ALL'); // 'ALL' | 'GPS' | 'NO_GPS'
  const isFetchingRef = useRef(false);

  const loadAddresses = useCallback(async (isRefresh = false) => {
    if (isFetchingRef.current) return;
    isFetchingRef.current = true;
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    try {
      const res = await fetchAddressesRequest(isRefresh ? { skipCache: true } : {});
      const list = res?.data || (Array.isArray(res) ? res : []);
      setAddresses(list);
    } catch (err) {
      console.error('loadAddresses error:', err);
    } finally {
      isFetchingRef.current = false;
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadAddresses();
  }, [loadAddresses]);

  const filteredAddresses = useMemo(() => {
    return addresses.filter((item) => {
      const name = (item.name || '').toLowerCase();
      const code = (item.customerCode || item.id || '').toLowerCase();
      const phone = String(item.mobileNumber || item.phone || '');
      const addr = (item.address || '').toLowerCase();
      const area = (item.area || '').toLowerCase();
      const city = (item.city || '').toLowerCase();
      const query = searchQuery.trim().toLowerCase();

      const matchesSearch = !query || name.includes(query) || code.includes(query) || phone.includes(query) || addr.includes(query) || area.includes(query) || city.includes(query);

      if (!matchesSearch) return false;

      const hasGps = !!extractGpsCoords(item.address || item.area);
      if (activeFilter === 'GPS') return hasGps;
      if (activeFilter === 'NO_GPS') return !hasGps;
      return true;
    });
  }, [addresses, searchQuery, activeFilter]);

  const handleCall = useCallback((phone) => {
    if (!phone) {
      Alert.alert('Phone', 'No contact number available for this customer.');
      return;
    }
    Linking.openURL(`tel:${phone}`).catch(() => {
      Alert.alert('Call Failed', 'Unable to make phone call.');
    });
  }, []);

  const handleOpenMap = useCallback((item) => {
    const coords = extractGpsCoords(item.address || item.area);
    if (coords && coords.latitude && coords.longitude) {
      const url = `https://www.google.com/maps/search/?api=1&query=${coords.latitude},${coords.longitude}`;
      Linking.openURL(url).catch(() => {
        Alert.alert('Maps Error', 'Could not open Google Maps.');
      });
      return;
    }

    const queryAddr = [item.address, item.area, item.city, item.pincode].filter(Boolean).join(', ');
    if (queryAddr) {
      const url = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(queryAddr)}`;
      Linking.openURL(url).catch(() => {
        Alert.alert('Maps Error', 'Could not open Google Maps.');
      });
    } else {
      Alert.alert('Address Error', 'No address details available for maps.');
    }
  }, []);

  const renderItem = useCallback(({ item }) => {
    const coords = extractGpsCoords(item.address || item.area);
    const hasGps = !!coords;
    const cleanAddress = (item.address || '—').replace(/GPS:?.*/gi, '').trim();

    return (
      <View style={tw`${isDark ? 'bg-slate-800 border-slate-700/80' : 'bg-white border-slate-200'} rounded-2xl p-4 mb-3 border shadow-sm`}>
        {/* Top row: Name & Customer Code */}
        <View style={tw`flex-row justify-between items-start mb-2`}>
          <View style={tw`flex-1 mr-2`}>
            <Text style={tw`text-sm font-extrabold ${isDark ? 'text-slate-50' : 'text-slate-900'}`} numberOfLines={1}>
              {item.name || 'Unnamed Customer'}
            </Text>
            <Text style={tw`text-[11px] font-bold ${isDark ? 'text-indigo-400' : 'text-indigo-600'} mt-0.5`}>
              #{item.customerCode || item.id || '—'}
            </Text>
          </View>

          <View style={tw`flex-row items-center gap-1.5`}>
            {hasGps && (
              <View style={tw`px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30`}>
                <Text style={tw`text-[9px] font-bold text-emerald-500 uppercase tracking-wide`}>GPS</Text>
              </View>
            )}
            <View style={tw`px-2 py-0.5 rounded-full ${item.status === 'Active' ? 'bg-indigo-500/15 border border-indigo-500/30' : 'bg-slate-200'}`}>
              <Text style={tw`text-[9px] font-bold ${isDark ? 'text-indigo-300' : 'text-indigo-700'}`}>
                {item.status || 'Active'}
              </Text>
            </View>
          </View>
        </View>

        {/* Address text */}
        <View style={tw`flex-row items-start gap-1.5 my-1.5`}>
          <MapPin size={14} color={hasGps ? '#10b981' : isDark ? '#94a3b8' : '#64748b'} style={tw`mt-0.5 flex-shrink-0`} />
          <Text style={tw`text-xs ${isDark ? 'text-slate-300' : 'text-slate-700'} flex-1 leading-relaxed`} numberOfLines={3}>
            {cleanAddress}
            {item.city ? `, ${item.city}` : ''}
            {item.pincode ? ` - ${item.pincode}` : ''}
          </Text>
        </View>

        {/* Bottom row: Phone & Action buttons */}
        <View style={tw`flex-row justify-between items-center pt-2.5 mt-1 border-t ${isDark ? 'border-slate-700/60' : 'border-slate-100'}`}>
          <Text style={tw`text-xs font-semibold ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
            {item.mobileNumber || item.phone || 'No Phone'}
          </Text>

          <View style={tw`flex-row items-center gap-2`}>
            {/* Call button */}
            <TouchableOpacity
              onPress={() => handleCall(item.mobileNumber || item.phone)}
              style={tw`flex-row items-center gap-1 px-3 py-1.5 rounded-xl ${isDark ? 'bg-slate-700' : 'bg-slate-100'} active:scale-95`}
            >
              <Phone size={12} color={isDark ? '#818cf8' : '#4f46e5'} />
              <Text style={tw`text-[11px] font-bold ${isDark ? 'text-indigo-300' : 'text-indigo-700'}`}>
                {t('address.call')}
              </Text>
            </TouchableOpacity>

            {/* Map button */}
            <TouchableOpacity
              onPress={() => handleOpenMap(item)}
              style={tw`flex-row items-center gap-1 px-3 py-1.5 rounded-xl ${hasGps ? 'bg-emerald-600' : isDark ? 'bg-indigo-600' : 'bg-indigo-600'} active:scale-95`}
            >
              <Navigation size={12} color="#ffffff" />
              <Text style={tw`text-[11px] font-bold text-white`}>
                {t('address.openMap')}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  }, [isDark, handleCall, handleOpenMap, t]);

  return (
    <View style={tw`flex-1 ${isDark ? 'bg-slate-900' : 'bg-slate-50'}`}>
      {/* Search and Filters header */}
      <View style={tw`${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'} border-b p-3.5 shadow-sm`}>
        {/* Search input */}
        <View style={tw`flex-row items-center ${isDark ? 'bg-slate-900/60 border-slate-700' : 'bg-slate-100 border-slate-200'} rounded-xl border px-3 h-10`}>
          <Search size={16} color={isDark ? '#94a3b8' : '#64748b'} style={tw`mr-2`} />
          <TextInput
            style={tw`flex-1 ${isDark ? 'text-slate-50' : 'text-slate-900'} text-xs font-semibold h-full`}
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder={t('address.searchPlaceholder')}
            placeholderTextColor={isDark ? '#94a3b8' : '#64748b'}
          />
          {searchQuery ? (
            <TouchableOpacity onPress={() => setSearchQuery('')} style={tw`p-1`}>
              <X size={14} color={isDark ? '#94a3b8' : '#64748b'} />
            </TouchableOpacity>
          ) : null}
        </View>

        {/* Filter Pills */}
        <View style={tw`flex-row gap-2 mt-2.5`}>
          {[
            { key: 'ALL', label: t('address.allAddresses') },
            { key: 'GPS', label: t('address.withGps') },
            { key: 'NO_GPS', label: t('address.withoutGps') },
          ].map((tab) => {
            const isSelected = activeFilter === tab.key;
            return (
              <TouchableOpacity
                key={tab.key}
                onPress={() => setActiveFilter(tab.key)}
                style={tw`px-3 py-1 rounded-xl border ${isSelected ? 'bg-indigo-600 border-indigo-600' : isDark ? 'bg-slate-900/40 border-slate-700' : 'bg-slate-100 border-slate-200'}`}
              >
                <Text style={tw`text-[10px] font-bold ${isSelected ? 'text-white' : isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                  {tab.label}
                </Text>
              </TouchableOpacity>
            );
          })}

          <View style={tw`flex-1 items-end justify-center`}>
            <Text style={tw`text-[10px] font-bold ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              {filteredAddresses.length} {t('address.totalCustomers')}
            </Text>
          </View>
        </View>
      </View>

      {/* Address List */}
      {loading && !refreshing ? (
        <View style={tw`flex-1 justify-center items-center py-10`}>
          <ActivityIndicator size="small" color="#6366f1" />
          <Text style={tw`text-xs font-bold ${isDark ? 'text-slate-400' : 'text-slate-500'} mt-2`}>
            {t('address.loading')}
          </Text>
        </View>
      ) : (
        <FlatList
          data={filteredAddresses}
          renderItem={renderItem}
          keyExtractor={(item) => String(item.customerCode || item.id || Math.random())}
          contentContainerStyle={tw`p-3.5 pb-10 flex-grow`}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadAddresses(true)}
              tintColor="#6366f1"
              colors={['#6366f1']}
            />
          }
          ListEmptyComponent={
            <View style={tw`flex-1 justify-center items-center py-16 px-4`}>
              <View style={tw`w-12 h-12 rounded-2xl ${isDark ? 'bg-slate-800' : 'bg-slate-100'} justify-center items-center mb-3`}>
                <MapPin size={22} color={isDark ? '#64748b' : '#94a3b8'} />
              </View>
              <Text style={tw`text-sm font-bold ${isDark ? 'text-slate-300' : 'text-slate-700'} text-center`}>
                {t('address.noAddresses')}
              </Text>
            </View>
          }
        />
      )}
    </View>
  );
}
