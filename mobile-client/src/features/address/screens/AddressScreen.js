import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { Text, View, FlatList, TouchableOpacity, TextInput, Linking, RefreshControl, ActivityIndicator, Alert, Modal, Pressable, ScrollView, Platform } from 'react-native';
import { Search, MapPin, Phone, Navigation, Plus, PlusCircle, RefreshCw, User, X, Filter, CheckCircle, Edit3 } from 'lucide-react-native';
import tw from 'twrnc';
import { useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import useAppStore from '../../../store/useAppStore';
import useTranslation from '../../../locales';
import { fetchAddressesRequest, formatApiErrorMessage } from '../../../services/api/apiClient';
import { extractGpsCoords } from '../../../shared/utils/mapUtils';

const LOAN_STATUS_OPTIONS = [
  { value: 'ALL', label: 'All Addresses' },
  { value: 'WITH_ACTIVE', label: 'With Active Loans' },
  { value: 'WITHOUT_ACTIVE', label: 'Without Active Loans' },
];

const SORT_BY_OPTIONS = [
  { value: 'none', label: 'Default' },
  { value: 'name_asc', label: 'Name (A → Z)' },
  { value: 'name_desc', label: 'Name (Z → A)' },
  { value: 'id_asc', label: 'Customer ID (Ascending)' },
  { value: 'id_desc', label: 'Customer ID (Descending)' },
];

const AddressFilterModal = React.memo(function AddressFilterModal({ visible, isDark, loanStatusFilter, setLoanStatusFilter, sortBy, setSortBy, onClose, onReset }) {
  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={onClose}
    >
      <Pressable
        onPress={onClose}
        style={tw`flex-1 bg-black/50 justify-center items-center px-5`}
      >
        <Pressable
          onPress={(e) => e.stopPropagation()}
          style={tw`w-full max-w-sm rounded-2xl border p-4 ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'}`}
        >
          <View style={tw`flex-row items-center justify-between pb-3 border-b ${isDark ? 'border-slate-700' : 'border-slate-100'}`}>
            <View style={tw`flex-row items-center`}>
              <Filter size={17} color="#4f46e5" />
              <Text style={tw`text-base font-bold ml-2 ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>
                Filter & Sort
              </Text>
            </View>
            <TouchableOpacity onPress={onClose} style={tw`p-1`}>
              <X size={18} color={isDark ? '#94a3b8' : '#64748b'} />
            </TouchableOpacity>
          </View>

          <ScrollView style={tw`mt-3 max-h-96`} showsVerticalScrollIndicator={false}>
            <Text style={tw`text-xs font-bold uppercase text-slate-500 mb-2`}>Loan Status</Text>
            <View style={tw`gap-2 mb-4`}>
              {LOAN_STATUS_OPTIONS.map((opt) => {
                const selected = loanStatusFilter === opt.value;
                return (
                  <TouchableOpacity
                    key={opt.value}
                    onPress={() => setLoanStatusFilter(opt.value)}
                    style={tw`flex-row items-center justify-between px-3.5 py-2.5 rounded-xl border ${selected
                      ? 'bg-indigo-600 border-indigo-600'
                      : isDark
                        ? 'bg-slate-900/50 border-slate-700'
                        : 'bg-slate-50 border-slate-200'
                      }`}
                  >
                    <Text style={tw`text-sm font-semibold ${selected ? 'text-white' : isDark ? 'text-slate-200' : 'text-slate-700'}`}>
                      {opt.label}
                    </Text>
                    {selected ? <CheckCircle size={16} color="#ffffff" /> : null}
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={tw`text-xs font-bold uppercase text-slate-500 mb-2`}>Sort By</Text>
            <View style={tw`gap-2 pb-1`}>
              {SORT_BY_OPTIONS.map((opt) => {
                const selected = sortBy === opt.value;
                return (
                  <TouchableOpacity
                    key={opt.value}
                    onPress={() => setSortBy(opt.value)}
                    style={tw`flex-row items-center justify-between px-3.5 py-2.5 rounded-xl border ${selected
                      ? 'bg-indigo-600 border-indigo-600'
                      : isDark
                        ? 'bg-slate-900/50 border-slate-700'
                        : 'bg-slate-50 border-slate-200'
                      }`}
                  >
                    <Text style={tw`text-sm font-semibold ${selected ? 'text-white' : isDark ? 'text-slate-200' : 'text-slate-700'}`}>
                      {opt.label}
                    </Text>
                    {selected ? <CheckCircle size={16} color="#ffffff" /> : null}
                  </TouchableOpacity>
                );
              })}
            </View>
          </ScrollView>

          <View style={tw`flex-row gap-2.5 pt-3 mt-3 border-t ${isDark ? 'border-slate-700' : 'border-slate-100'}`}>
            <TouchableOpacity
              onPress={onReset}
              style={tw`flex-1 py-2.5 rounded-xl border ${isDark ? 'border-slate-600 bg-slate-700' : 'border-slate-300 bg-slate-50'} items-center`}
            >
              <Text style={tw`text-xs font-bold ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>Reset</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={onClose}
              style={tw`flex-1 py-2.5 rounded-xl bg-indigo-600 items-center`}
            >
              <Text style={tw`text-xs font-bold text-white`}>Apply</Text>
            </TouchableOpacity>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
});

export default function AddressScreen() {
  const { t } = useTranslation();
  const navigation = useNavigation();
  const route = useRoute();
  const theme = useAppStore((state) => state.theme);
  const isDark = theme === 'dark';

  const [addresses, setAddresses] = useState([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterModalVisible, setFilterModalVisible] = useState(false);
  const [sortBy, setSortBy] = useState('none'); // 'none' | 'name_asc' | 'name_desc' | 'id_asc' | 'id_desc'
  const [loanStatusFilter, setLoanStatusFilter] = useState('ALL'); // 'ALL' | 'WITH_ACTIVE' | 'WITHOUT_ACTIVE'
  const isFetchingRef = useRef(false);

  useEffect(() => {
    if (route.params?.openAddressFilterTick) {
      setFilterModalVisible(true);
    }
  }, [route.params?.openAddressFilterTick]);

  useEffect(() => {
    const active = sortBy !== 'none' || loanStatusFilter !== 'ALL';
    if (Boolean(route.params?.isAddressFilterActive) !== active) {
      navigation.setParams({ isAddressFilterActive: active });
    }
  }, [sortBy, loanStatusFilter, navigation, route.params?.isAddressFilterActive]);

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

  useFocusEffect(
    useCallback(() => {
      loadAddresses();
    }, [loadAddresses])
  );

  const filteredAddresses = useMemo(() => {
    const filtered = addresses.filter((item) => {
      const name = (item.name || '').toLowerCase();
      const code = String(item.customerCode || item.id || '').toLowerCase();
      const phone = String(item.mobileNumber || item.phone || '');
      const addr = (item.address || '').toLowerCase();
      const area = (item.area || '').toLowerCase();
      const city = (item.city || '').toLowerCase();
      const query = searchQuery.trim().toLowerCase();

      const matchesSearch = !query || name.includes(query) || code.includes(query) || phone.includes(query) || addr.includes(query) || area.includes(query) || city.includes(query);
      if (!matchesSearch) return false;

      if (loanStatusFilter !== 'ALL') {
        const hasActiveLoan =
          Boolean(item.hasActiveLoan) ||
          Number(item.activeLoansCount || 0) > 0 ||
          String(item.status || '').toLowerCase() === 'active';
        if (loanStatusFilter === 'WITH_ACTIVE' && !hasActiveLoan) return false;
        if (loanStatusFilter === 'WITHOUT_ACTIVE' && hasActiveLoan) return false;
      }

      return true;
    });

    if (sortBy === 'none') return filtered;

    const extractNumericId = (item) => {
      const raw = String(item.customerCode || item.id || '');
      const digits = raw.replace(/\D/g, '');
      return digits ? parseInt(digits, 10) : 0;
    };

    return [...filtered].sort((a, b) => {
      if (sortBy === 'name_asc') {
        return String(a.name || '').localeCompare(String(b.name || ''));
      }
      if (sortBy === 'name_desc') {
        return String(b.name || '').localeCompare(String(a.name || ''));
      }
      if (sortBy === 'id_asc') {
        const diff = extractNumericId(a) - extractNumericId(b);
        return diff !== 0 ? diff : String(a.customerCode || a.id || '').localeCompare(String(b.customerCode || b.id || ''), undefined, { numeric: true });
      }
      if (sortBy === 'id_desc') {
        const diff = extractNumericId(b) - extractNumericId(a);
        return diff !== 0 ? diff : String(b.customerCode || b.id || '').localeCompare(String(a.customerCode || a.id || ''), undefined, { numeric: true });
      }
      return 0;
    });
  }, [addresses, searchQuery, loanStatusFilter, sortBy]);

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

  const handleOpenLoanAccount = useCallback((item) => {
    const code = item.customerCode || String(item.id || '');
    navigation.navigate('Home', {
      screen: 'OpenAccount',
      params: {
        customerCode: code,
        customerDetails: {
          customerCode: code,
          name: item.name,
          phone: item.mobileNumber || item.phone,
          address: item.address,
          creditLimit: item.creditLimit,
        },
      },
    });
  }, [navigation]);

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
        <View style={tw`flex-row flex-wrap justify-between items-center gap-x-2 gap-y-2 pt-2.5 mt-1 border-t ${isDark ? 'border-slate-700/60' : 'border-slate-100'}`}>
          <Text style={tw`text-[11px] font-semibold ${isDark ? 'text-slate-400' : 'text-slate-600'} shrink-0`} numberOfLines={1}>
            {item.mobileNumber || item.phone || 'No Phone'}
          </Text>

          <View style={tw`flex-row flex-wrap items-center justify-end gap-1.5 flex-1`}>
            {/* Call button */}
            <TouchableOpacity
              onPress={() => handleCall(item.mobileNumber || item.phone)}
              style={tw`flex-row items-center gap-1 px-2.5 py-1.5 rounded-xl ${isDark ? 'bg-slate-700' : 'bg-slate-100'} active:scale-95`}
            >
              <Phone size={11} color={isDark ? '#818cf8' : '#4f46e5'} />
              <Text style={tw`text-[10px] font-bold ${isDark ? 'text-indigo-300' : 'text-indigo-700'}`} numberOfLines={1}>
                {t('address.call')}
              </Text>
            </TouchableOpacity>

            {/* Map button */}
            <TouchableOpacity
              onPress={() => handleOpenMap(item)}
              style={tw`flex-row items-center gap-1 px-2.5 py-1.5 rounded-xl ${hasGps ? 'bg-emerald-600' : 'bg-indigo-600'} active:scale-95`}
            >
              <Navigation size={11} color="#ffffff" />
              <Text style={tw`text-[10px] font-bold text-white`} numberOfLines={1}>
                {t('address.openMap')}
              </Text>
            </TouchableOpacity>

            {/* Edit Address button */}
            <TouchableOpacity
              onPress={() => navigation.navigate('EditAddress', { addressItem: item })}
              style={tw`flex-row items-center gap-1 px-2 py-1.5 rounded-xl border ${isDark ? 'bg-slate-700 border-slate-600' : 'bg-slate-100 border-slate-200'} active:scale-95`}
            >
              <Edit3 size={11} color={isDark ? '#e2e8f0' : '#334155'} />
              <Text style={tw`text-[10px] font-bold ${isDark ? 'text-slate-200' : 'text-slate-700'}`} numberOfLines={1}>Edit</Text>
            </TouchableOpacity>

            {/* Open Loan Account button */}
            <TouchableOpacity
              onPress={() => handleOpenLoanAccount(item)}
              style={tw`w-7 h-7 rounded-xl bg-amber-500 items-center justify-center active:scale-95`}
            >
              <PlusCircle size={15} color="#ffffff" />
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

        {/* Add Address & Total Count Row */}
        <View style={tw`flex-row items-center justify-between mt-2.5`}>
          <TouchableOpacity
            onPress={() => navigation.navigate('AddAddress')}
            style={tw`flex-row items-center gap-1.5 bg-indigo-600 px-3.5 py-2 rounded-xl`}
            activeOpacity={0.85}
          >
            <Plus size={14} color="#ffffff" />
            <Text style={tw`text-xs font-bold text-white`}>Add Address</Text>
          </TouchableOpacity>

          <Text style={tw`text-[11px] font-bold ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
            {filteredAddresses.length} {t('address.totalCustomers')}
          </Text>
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
          decelerationRate={Platform.OS === 'ios' ? 'normal' : 0.995}
          scrollEventThrottle={16}
          initialNumToRender={16}
          maxToRenderPerBatch={20}
          updateCellsBatchingPeriod={16}
          windowSize={21}
          removeClippedSubviews={false}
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

      <AddressFilterModal
        visible={filterModalVisible}
        isDark={isDark}
        loanStatusFilter={loanStatusFilter}
        setLoanStatusFilter={setLoanStatusFilter}
        sortBy={sortBy}
        setSortBy={setSortBy}
        onClose={() => setFilterModalVisible(false)}
        onReset={() => {
          setLoanStatusFilter('ALL');
          setSortBy('none');
        }}
      />
    </View>
  );
}
