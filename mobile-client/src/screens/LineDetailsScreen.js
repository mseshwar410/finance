import React from 'react';
import { Text, View, FlatList, TouchableOpacity, TextInput } from 'react-native';
import { Search, Building, PlusCircle, CheckCircle } from 'lucide-react-native';
import tw from 'twrnc';
import StatusBadge from '../components/StatusBadge';

const CustomerItem = React.memo(({ cust, formatCurrency, onOpenCustomer, onCollectClick, isDark }) => {
  return (
    <TouchableOpacity
      style={tw`${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'} rounded-xl border p-3 mb-2.5 shadow-sm`}
      onPress={() => onOpenCustomer(cust)}
    >
      <View style={tw`flex-row justify-between items-center`}>
        <View style={tw`flex-1`}>
          <Text style={tw`text-[15px] font-bold ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>{cust.name}</Text>
          <View style={tw`flex-row items-center mt-1`}>
            <Building color={isDark ? "#94a3b8" : "#64748b"} size={12} style={tw`mr-1`} />
            <Text style={tw`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{cust.accountNo} • {cust.areaName}</Text>
          </View>
        </View>
        <View style={tw`items-end`}>
          <Text style={tw`text-[9px] ${isDark ? 'text-slate-400' : 'text-slate-500'} font-bold`}>DUE AMOUNT</Text>
          <Text style={tw`text-[15px] font-extrabold ${isDark ? 'text-slate-50' : 'text-slate-800'} mt-0.5`}>
            {formatCurrency(cust.dueAmount)}
          </Text>
        </View>
      </View>

      <View style={tw`h-px ${isDark ? 'bg-white/5' : 'bg-slate-100'} my-2`} />

      <View style={tw`flex-row justify-between items-center`}>
        <StatusBadge
          status={cust.status}
          label={cust.status === 'PAID' ? `PAID (${cust.paymentMode})` : 'PENDING'}
        />
        {cust.status !== 'PAID' ? (
          <TouchableOpacity
            style={tw`bg-indigo-600 px-3 py-1.5 rounded-md flex-row items-center shadow-sm`}
            onPress={() => onCollectClick(cust)}
          >
            <PlusCircle color="#ffffff" size={14} style={tw`mr-1`} />
            <Text style={tw`text-white text-xs font-bold`}>Collect</Text>
          </TouchableOpacity>
        ) : (
          <View style={tw`flex-row items-center`}>
            <CheckCircle color="#059669" size={16} />
            <Text style={tw`text-emerald-600 text-xs font-bold ml-1`}>Receipt Logged</Text>
          </View>
        )}
      </View>
    </TouchableOpacity>
  );
});

export default function LineDetailsScreen({
  customers,
  searchQuery, setSearchQuery,
  filterTab, setFilterTab,
  theme,
  onOpenCustomer, onCollectClick
}) {
  const isDark = theme === 'dark';
  const formatCurrency = (val) => '₹' + Number(val || 0).toLocaleString('en-IN');

  const renderItem = ({ item }) => (
    <CustomerItem
      cust={item}
      formatCurrency={formatCurrency}
      onOpenCustomer={onOpenCustomer}
      onCollectClick={onCollectClick}
      isDark={isDark}
    />
  );

  return (
    <View style={tw`flex-1 ${isDark ? 'bg-slate-900' : 'bg-slate-50'}`}>
      {/* Search & Filters */}
      <View style={tw`${isDark ? 'bg-slate-800 border-b border-slate-700' : 'bg-white border-b border-slate-200'} p-3`}>
        <View style={tw`flex-row items-center ${isDark ? 'bg-slate-900/40 border-slate-700' : 'bg-slate-100 border-slate-200'} rounded-lg border px-2.5 h-[38px] mb-2.5`}>
          <Search color={isDark ? "#94a3b8" : "#64748b"} size={18} style={tw`mr-1.5`} />
          <TextInput
            style={tw`flex-1 ${isDark ? 'text-slate-50' : 'text-slate-800'} text-[13px]`}
            placeholder="Search by customer, A/C, area..."
            placeholderTextColor={isDark ? "#94a3b8" : "#64748b"}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>

        <View style={tw`flex-row justify-between`}>
          {['ALL', 'PENDING', 'PAID'].map(tab => (
            <TouchableOpacity
              key={tab}
              style={tw`flex-1 items-center py-1.5 rounded-md ${filterTab === tab ? (isDark ? 'bg-indigo-500/15' : 'bg-indigo-50') : ''}`}
              onPress={() => setFilterTab(tab)}
            >
              <Text style={tw`text-xs font-semibold ${filterTab === tab ? 'text-indigo-500 font-bold' : (isDark ? 'text-slate-400' : 'text-slate-500')}`}>
                {tab}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <FlatList
        data={customers}
        renderItem={renderItem}
        keyExtractor={(item) => String(item.id || item.accountNo)}
        contentContainerStyle={tw`p-4 pb-10`}
        ListEmptyComponent={
          <Text style={tw`${isDark ? 'text-slate-400' : 'text-slate-500'} text-xs text-center py-4`}>
            No customers match this filter.
          </Text>
        }
        initialNumToRender={10}
        maxToRenderPerBatch={10}
        windowSize={5}
      />
    </View>
  );
}
