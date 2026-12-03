import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Ban, CheckCircle2, MapPin, Plus } from 'lucide-react-native';
import tw from 'twrnc';
import { createLineAreaRequest, fetchLineAreasRequest, formatApiErrorMessage, toggleLineAreaRequest } from '../../../services/api/apiClient';
import useTranslation from '../../../locales';

export default function LineAreaScreen() {
  const { t } = useTranslation();
  const [areas, setAreas] = useState([]);
  const [loadingAreas, setLoadingAreas] = useState(true);
  const [saving, setSaving] = useState(false);
  const [areaName, setAreaName] = useState('');

  const loadAreas = useCallback(async () => {
    try {
      setLoadingAreas(true);
      const res = await fetchLineAreasRequest({ headers: { 'x-skip-cache': 'true' } });
      const list = res?.data || res || [];
      if (Array.isArray(list)) {
        setAreas(list);
      }
    } catch (err) {
      Alert.alert('Areas Error', formatApiErrorMessage(err));
    } finally {
      setLoadingAreas(false);
    }
  }, []);

  useEffect(() => {
    loadAreas();
  }, [loadAreas]);

  const handleSaveArea = async () => {
    const clean = areaName.trim();
    if (!clean) {
      Alert.alert('Validation', 'Please enter an area name.');
      return;
    }
    try {
      setSaving(true);
      const res = await createLineAreaRequest(clean);
      const created = res?.data || res;
      setAreaName('');
      if (created && created.id) {
        setAreas((prev) => [created, ...prev.filter((a) => a.id !== created.id)]);
      } else {
        await loadAreas();
      }
      Alert.alert('Saved', `"${clean}" saved to database.`);
    } catch (err) {
      Alert.alert('Save Failed', formatApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleToggleArea = async (item) => {
    try {
      const updated = await toggleLineAreaRequest(item.id);
      const updatedObj = updated?.data || updated;
      setAreas((prev) =>
        prev.map((a) => (a.id === item.id ? { ...a, isActive: updatedObj?.isActive ?? !a.isActive } : a))
      );
    } catch (err) {
      Alert.alert('Update Failed', formatApiErrorMessage(err));
    }
  };

  return (
    <KeyboardAvoidingView
      style={tw`flex-1 bg-slate-50`}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        style={tw`flex-1`}
        contentContainerStyle={tw`px-4 pt-4 pb-10`}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Add Area Form */}
        <View style={tw`bg-white rounded-2xl border border-slate-200 p-4 mb-3`}>
          <Text style={tw`text-xs font-bold uppercase text-slate-500 mb-2`}>{t('lineArea.addNewArea')}</Text>
          <View style={tw`flex-row items-center gap-2`}>
            <TextInput
              value={areaName}
              onChangeText={setAreaName}
              placeholder={t('lineArea.enterAreaName')}
              placeholderTextColor="#94a3b8"
              style={tw`flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-800`}
            />
            <Pressable
              onPress={handleSaveArea}
              disabled={saving}
              style={({ pressed }) => [
                tw`bg-indigo-600 px-4 py-2.5 rounded-xl flex-row items-center`,
                { opacity: saving || pressed ? 0.85 : 1 },
              ]}
            >
              {saving ? (
                <ActivityIndicator color="#ffffff" size="small" />
              ) : (
                <>
                  <Plus size={16} color="#ffffff" />
                  <Text style={tw`text-white font-bold text-xs ml-1`}>{t('lineArea.save')}</Text>
                </>
              )}
            </Pressable>
          </View>
        </View>

        {/* Consolidated Saved Areas List */}
        <View style={tw`bg-white rounded-2xl border border-slate-200 p-4`}>
          <Text style={tw`text-xs font-bold uppercase text-slate-500 mb-3`}>
            {t('lineArea.allSavedAreas')} ({areas.length})
          </Text>

          {loadingAreas ? (
            <ActivityIndicator color="#4f46e5" style={tw`py-6`} />
          ) : areas.length === 0 ? (
            <Text style={tw`text-xs text-slate-400 text-center py-6`}>
              No areas saved yet.
            </Text>
          ) : (
            <View style={{ rowGap: 8 }}>
              {areas.map((item) => {
                const isDisabled = !item.isActive;
                return (
                  <View
                    key={item.id}
                    style={tw`flex-row items-center justify-between bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5`}
                  >
                    <View style={tw`flex-row items-center flex-1 mr-2`}>
                      <MapPin size={15} color={isDisabled ? '#94a3b8' : '#4f46e5'} />
                      <Text style={tw`text-sm font-semibold ml-2 ${isDisabled ? 'text-slate-400 line-through' : 'text-slate-800'}`}>
                        {item.name}
                      </Text>
                    </View>
                    <TouchableOpacity
                      onPress={() => handleToggleArea(item)}
                      style={tw`px-2.5 py-1.5 rounded-lg flex-row items-center ${isDisabled ? 'bg-emerald-50' : 'bg-amber-50'}`}
                    >
                      {isDisabled ? <CheckCircle2 size={14} color="#059669" /> : <Ban size={14} color="#d97706" />}
                      <Text style={tw`text-[11px] font-bold ml-1 ${isDisabled ? 'text-emerald-700' : 'text-amber-700'}`}>
                        {isDisabled ? t('lineArea.enable') : t('lineArea.disable')}
                      </Text>
                    </TouchableOpacity>
                  </View>
                );
              })}
            </View>
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
