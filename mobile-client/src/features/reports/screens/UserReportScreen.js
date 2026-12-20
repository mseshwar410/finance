import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, RefreshControl, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Phone, Search, Shield, User, Users } from 'lucide-react-native';
import tw from 'twrnc';
import { fetchUsersRequest, formatApiErrorMessage } from '../../../services/api/apiClient';
import useAppStore from '../../../store/useAppStore';

const UserCard = React.memo(function UserCard({ item, isDark }) {
  const isActive = String(item.status || 'ACTIVE').toUpperCase() === 'ACTIVE';
  const roleLabel = item.role?.name || item.roleName || item.role || 'STAFF';

  return (
    <View style={tw`rounded-2xl border p-3.5 mb-2.5 ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'} shadow-sm`}>
      <View style={tw`flex-row items-center justify-between gap-2`}>
        <View style={tw`flex-row items-center flex-1 min-w-0`}>
          <View style={tw`w-10 h-10 rounded-xl ${isDark ? 'bg-indigo-950/70' : 'bg-indigo-50'} items-center justify-center mr-3`}>
            <User size={18} color={isDark ? '#818cf8' : '#4f46e5'} />
          </View>
          <View style={tw`flex-1 min-w-0`}>
            <Text style={tw`text-sm font-black ${isDark ? 'text-slate-100' : 'text-slate-900'}`} numberOfLines={1}>
              {item.name || item.username || 'User'}
            </Text>
            <View style={tw`flex-row items-center gap-2 mt-0.5 flex-wrap`}>
              <View style={tw`flex-row items-center gap-1`}>
                <Shield size={11} color="#6366f1" />
                <Text style={tw`text-[11px] font-bold ${isDark ? 'text-indigo-300' : 'text-indigo-700'}`}>
                  {String(roleLabel).toUpperCase()}
                </Text>
              </View>
              {!!(item.mobileNumber || item.phone) && (
                <View style={tw`flex-row items-center gap-1`}>
                  <Phone size={11} color="#64748b" />
                  <Text style={tw`text-[11px] font-semibold ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                    {item.mobileNumber || item.phone}
                  </Text>
                </View>
              )}
            </View>
          </View>
        </View>

        <View style={tw`px-2.5 py-1 rounded-full border ${isActive ? 'bg-emerald-500/15 border-emerald-500/40' : 'bg-rose-500/15 border-rose-500/30'}`}>
          <Text style={tw`text-[10px] font-black uppercase ${isActive ? 'text-emerald-600' : 'text-rose-600'}`}>
            {item.status || 'ACTIVE'}
          </Text>
        </View>
      </View>
    </View>
  );
});

export default function UserReportScreen() {
  const theme = useAppStore((s) => s.theme);
  const isDark = theme === 'dark';

  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL'); // 'ALL' | 'ACTIVE' | 'INACTIVE'

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetchUsersRequest({ skipCache: true });
      const list = Array.isArray(res) ? res : res?.data || [];
      setUsers(list);
    } catch (err) {
      Alert.alert('Error', formatApiErrorMessage(err));
      setUsers([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const counts = useMemo(() => {
    let active = 0;
    let inactive = 0;
    users.forEach((u) => {
      if (String(u.status || 'ACTIVE').toUpperCase() === 'ACTIVE') active += 1;
      else inactive += 1;
    });
    return { total: users.length, active, inactive };
  }, [users]);

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return users.filter((u) => {
      const st = String(u.status || 'ACTIVE').toUpperCase();
      if (statusFilter !== 'ALL' && st !== statusFilter) return false;
      if (!q) return true;
      const name = String(u.name || u.username || '').toLowerCase();
      const phone = String(u.mobileNumber || u.phone || '').toLowerCase();
      const role = String(u.role?.name || u.roleName || u.role || '').toLowerCase();
      return name.includes(q) || phone.includes(q) || role.includes(q);
    });
  }, [users, searchQuery, statusFilter]);

  const keyExtractor = useCallback((item, idx) => String(item.id || idx), []);
  const renderItem = useCallback(({ item }) => <UserCard item={item} isDark={isDark} />, [isDark]);

  const listHeader = useMemo(() => (
    <View style={tw`mb-2.5 gap-2.5`}>
      <View style={tw`flex-row gap-2`}>
        <View style={tw`flex-1 rounded-xl border p-2.5 ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'}`}>
          <Text style={tw`text-[9px] font-bold uppercase text-slate-400`}>Total Users</Text>
          <Text style={tw`text-sm font-black mt-0.5 ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>{counts.total}</Text>
        </View>
        <View style={tw`flex-1 rounded-xl border p-2.5 ${isDark ? 'bg-emerald-950/40 border-emerald-800/60' : 'bg-emerald-50 border-emerald-200'}`}>
          <Text style={tw`text-[9px] font-bold uppercase text-emerald-600`}>Active</Text>
          <Text style={tw`text-sm font-black mt-0.5 ${isDark ? 'text-emerald-300' : 'text-emerald-700'}`}>{counts.active}</Text>
        </View>
        <View style={tw`flex-1 rounded-xl border p-2.5 ${isDark ? 'bg-rose-950/40 border-rose-800/60' : 'bg-rose-50 border-rose-200'}`}>
          <Text style={tw`text-[9px] font-bold uppercase text-rose-600`}>Inactive</Text>
          <Text style={tw`text-sm font-black mt-0.5 ${isDark ? 'text-rose-300' : 'text-rose-700'}`}>{counts.inactive}</Text>
        </View>
      </View>

      <View style={tw`flex-row items-center px-3 py-2 rounded-xl border ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'}`}>
        <Search size={15} color="#64748b" />
        <TextInput
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder="Search name, role, mobile..."
          placeholderTextColor="#94a3b8"
          style={tw`flex-1 ml-2 text-xs font-semibold ${isDark ? 'text-slate-100' : 'text-slate-800'}`}
        />
      </View>

      <View style={tw`flex-row gap-2`}>
        {['ALL', 'ACTIVE', 'INACTIVE'].map((st) => {
          const active = statusFilter === st;
          return (
            <TouchableOpacity
              key={st}
              onPress={() => setStatusFilter(st)}
              style={tw`flex-1 py-2 rounded-xl border items-center ${active ? 'bg-indigo-600 border-indigo-600' : (isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200')}`}
            >
              <Text style={tw`text-[11px] font-black ${active ? 'text-white' : (isDark ? 'text-slate-300' : 'text-slate-700')}`}>
                {st}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  ), [isDark, counts, searchQuery, statusFilter]);

  return (
    <View style={tw`flex-1 ${isDark ? 'bg-slate-900' : 'bg-slate-50'}`}>
      <FlatList
        data={filteredUsers}
        keyExtractor={keyExtractor}
        renderItem={renderItem}
        ListHeaderComponent={listHeader}
        contentContainerStyle={tw`p-4 pb-8`}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={loadUsers} />}
        ListEmptyComponent={
          loading ? (
            <View style={tw`py-12 items-center`}>
              <ActivityIndicator size="small" color="#6366f1" />
            </View>
          ) : (
            <View style={tw`py-12 items-center rounded-2xl border ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'}`}>
              <Users size={24} color="#94a3b8" />
              <Text style={tw`text-xs font-semibold mt-2 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                No users found.
              </Text>
            </View>
          )
        }
      />
    </View>
  );
}
