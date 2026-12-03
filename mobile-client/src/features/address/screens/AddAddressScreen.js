import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { Briefcase, Calendar, FileCheck, MapPin, Plus, Save, User } from 'lucide-react-native';
import tw from 'twrnc';
import { useNavigation, useRoute } from '@react-navigation/native';
import { createAddressRequest, fetchAddressByIdRequest, fetchStoredAreasRequest, formatApiErrorMessage, updateAddressRequest } from '../../../services/api/apiClient';
import DatePickerModal from '../../../shared/components/DatePickerModal';
import { formatDateFull, getLocalDateString } from '../../../shared/utils/dateUtils';
import useAppStore from '../../../store/useAppStore';

const TITLES = ['Mr.', 'Mrs.', 'Ms.', 'Dr.'];
const FATHER_TITLES = ['Mr.', 'Late'];

const formatCustomerId = (value, orgCode) => {
  if (!value) return '';
  const trimmed = String(value).trim();
  if (!trimmed) return '';
  if (orgCode && /^\d+$/.test(trimmed)) {
    return `${orgCode}${trimmed.padStart(4, '0')}`;
  }
  if (orgCode) {
    const regex = new RegExp(`^(${orgCode})\\s*(\\d+)$`, 'i');
    const match = trimmed.match(regex);
    if (match) {
      return `${orgCode}${match[2].padStart(4, '0')}`;
    }
  }
  return trimmed;
};

const parseSlashDateToIso = (slashStr) => {
  const match = String(slashStr || '').trim().match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!match) return null;
  const [, dd, mm, yyyy] = match;
  const day = parseInt(dd, 10);
  const month = parseInt(mm, 10);
  const year = parseInt(yyyy, 10);
  const d = new Date(year, month - 1, day);
  if (d.getFullYear() !== year || d.getMonth() !== month - 1 || d.getDate() !== day) {
    return null;
  }
  return `${yyyy}-${mm}-${dd}`;
};

export default function AddAddressScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const user = useAppStore((state) => state.user);
  const orgCode = user?.uniqueCode || user?.orgCode || user?.client?.uniqueCode || 'RVE';
  const editItem = route.params?.addressItem || null;
  const isEditMode = Boolean(editItem);
  const isDark = useAppStore((state) => state.theme) === 'dark';
  const lineAreas = useAppStore((state) => state.lineAreas) || {};
  const disabledLineAreas = useAppStore((state) => state.disabledLineAreas) || {};

  const [title, setTitle] = useState(editItem?.title || 'Mr.');
  const [name, setName] = useState(editItem?.name || '');
  const [surname, setSurname] = useState(editItem?.surname || '');
  const [fatherTitle, setFatherTitle] = useState(editItem?.fatherTitle || 'Mr.');
  const [fatherName, setFatherName] = useState(editItem?.fatherName || '');
  const [dob, setDob] = useState(editItem?.dob ? formatDateFull(editItem.dob) : '');
  const [datePickerVisible, setDatePickerVisible] = useState(false);
  const [aadhaar, setAadhaar] = useState(editItem?.aadhaar || '');

  const [address, setAddress] = useState(editItem?.address || '');
  const [area, setArea] = useState(editItem?.area || '');
  const [storedAreas, setStoredAreas] = useState([]);
  const [pincode, setPincode] = useState(editItem?.pincode || '');
  const [mobileNumber, setMobileNumber] = useState(editItem?.mobileNumber || editItem?.phone || '');
  const [mobileNumber2, setMobileNumber2] = useState(editItem?.mobileNumber2 || '');
  const [mobileNumber3, setMobileNumber3] = useState(editItem?.mobileNumber3 || '');
  const [extraPhoneCount, setExtraPhoneCount] = useState(() => (editItem?.mobileNumber3 ? 2 : editItem?.mobileNumber2 ? 1 : 0));

  useEffect(() => {
    let active = true;
    fetchStoredAreasRequest({ headers: { 'x-skip-cache': 'true' } })
      .then((res) => {
        const list = res?.data || res || [];
        if (active && Array.isArray(list)) {
          setStoredAreas(list);
        }
      })
      .catch(() => { });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!isEditMode || !editItem) return;
    let active = true;
    const targetId = editItem.customerCode || editItem.id;
    if (!targetId) return;

    fetchAddressByIdRequest(targetId, { headers: { 'x-skip-cache': 'true' } })
      .then((res) => {
        const data = res?.data || res;
        if (!active || !data) return;
        setTitle(data.title || 'Mr.');
        setName(data.name || '');
        setSurname(data.surname || '');
        setFatherTitle(data.fatherTitle || 'Mr.');
        setFatherName(data.fatherName || '');
        setDob(data.dob ? formatDateFull(data.dob) : '');
        setAadhaar(data.aadhaar || '');
        setAddress(data.address || '');
        setArea(data.area || '');
        setPincode(data.pincode || '');
        setMobileNumber(data.mobileNumber || data.phone || '');
        setMobileNumber2(data.mobileNumber2 || '');
        setMobileNumber3(data.mobileNumber3 || '');
        if (data.mobileNumber3) {
          setExtraPhoneCount(2);
        } else if (data.mobileNumber2) {
          setExtraPhoneCount((prev) => Math.max(prev, 1));
        }
        setShopType(data.shopType || '');
        setShopName(data.shopName || '');
        setCreditLimit(
          data.creditLimit !== undefined && data.creditLimit !== null ? String(data.creditLimit) : ''
        );
        setGuarantorCode(data.guarantorCode || '');
        setIdProof1(data.idProof1 || '');
        setIdProof2(data.idProof2 || '');
        setAddressProof1(data.addressProof1 || '');
        setAddressProof2(data.addressProof2 || '');
      })
      .catch(() => { });

    return () => {
      active = false;
    };
  }, [isEditMode, editItem]);

  const [shopType, setShopType] = useState('');
  const [shopName, setShopName] = useState('');
  const [creditLimit, setCreditLimit] = useState('');
  const [guarantorCode, setGuarantorCode] = useState('');
  const [guarantorInfo, setGuarantorInfo] = useState(null);
  const [guarantorLoading, setGuarantorLoading] = useState(false);
  const [guarantorNotFound, setGuarantorNotFound] = useState(false);

  const [idProof1, setIdProof1] = useState('');
  const [idProof2, setIdProof2] = useState('');
  const [addressProof1, setAddressProof1] = useState('');
  const [addressProof2, setAddressProof2] = useState('');

  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const trimmed = guarantorCode.trim();
    if (!trimmed) {
      setGuarantorInfo(null);
      setGuarantorNotFound(false);
      setGuarantorLoading(false);
      return;
    }

    const formattedCode = formatCustomerId(trimmed, orgCode);
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        setGuarantorLoading(true);
        setGuarantorNotFound(false);
        const res = await fetchAddressByIdRequest(formattedCode);
        const data = res?.data?.data || res?.data || res;
        if (!cancelled) {
          if (data && data.name) {
            setGuarantorInfo(data);
            setGuarantorNotFound(false);
          } else {
            setGuarantorInfo(null);
            setGuarantorNotFound(true);
          }
        }
      } catch (err) {
        if (!cancelled) {
          setGuarantorInfo(null);
          setGuarantorNotFound(true);
        }
      } finally {
        if (!cancelled) setGuarantorLoading(false);
      }
    }, 450);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [guarantorCode, orgCode]);

  const clearFieldError = (field) => {
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const validateForm = () => {
    const nextErrors = {};

    if (!name.trim()) {
      nextErrors.name = 'First name is required';
    } else if (name.trim().length < 2) {
      nextErrors.name = 'First name must be at least 2 characters';
    }

    if (dob.trim() && !parseSlashDateToIso(dob)) {
      nextErrors.dob = 'Enter valid date (DD/MM/YYYY)';
    }

    if (aadhaar.trim() && !/^\d{12}$/.test(aadhaar.trim())) {
      nextErrors.aadhaar = 'Enter valid 12-digit Aadhaar number';
    }

    if (!address.trim()) {
      nextErrors.address = 'Address is required';
    }

    if (!area.trim()) {
      nextErrors.area = 'Area is required';
    }

    if (pincode.trim() && !/^\d{6}$/.test(pincode.trim())) {
      nextErrors.pincode = 'Enter valid 6-digit PIN code';
    }

    if (!mobileNumber.trim()) {
      nextErrors.mobileNumber = 'Mobile number is required';
    } else if (!/^[6-9]\d{9}$/.test(mobileNumber.trim())) {
      nextErrors.mobileNumber = 'Enter valid 10-digit mobile number';
    }

    if (mobileNumber2.trim() && !/^[6-9]\d{9}$/.test(mobileNumber2.trim())) {
      nextErrors.mobileNumber2 = 'Enter valid 10-digit mobile number';
    }

    if (mobileNumber3.trim() && !/^[6-9]\d{9}$/.test(mobileNumber3.trim())) {
      nextErrors.mobileNumber3 = 'Enter valid 10-digit mobile number';
    }

    const parsedLimit = Number(creditLimit);
    if (!creditLimit.trim() || isNaN(parsedLimit) || parsedLimit <= 0) {
      nextErrors.creditLimit = 'Credit limit must be a positive number';
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validateForm()) {
      Alert.alert('Validation Error', 'Please fix the highlighted fields before saving.');
      return;
    }

    const payload = {
      title,
      name: name.trim(),
      surname: surname.trim() || null,
      fatherTitle,
      fatherName: fatherName.trim() || null,
      dob: dob.trim() ? parseSlashDateToIso(dob) : null,
      aadhaar: aadhaar.trim() || null,
      address: address.trim(),
      area: area.trim(),
      pincode: pincode.trim() || null,
      mobileNumber: mobileNumber.trim(),
      mobileNumber2: mobileNumber2.trim() || null,
      mobileNumber3: mobileNumber3.trim() || null,
      shopType: shopType.trim() || null,
      shopName: shopName.trim() || null,
      creditLimit: Number(creditLimit),
      guarantorCode: guarantorCode.trim() || null,
      idProof1: idProof1.trim() || null,
      idProof2: idProof2.trim() || null,
      addressProof1: addressProof1.trim() || null,
      addressProof2: addressProof2.trim() || null,
    };

    try {
      setSubmitting(true);
      if (isEditMode) {
        const targetId = editItem.customerCode || editItem.id;
        await updateAddressRequest(targetId, payload);
        Alert.alert('Success', 'Address updated successfully.', [
          { text: 'OK', onPress: () => navigation.goBack() },
        ]);
      } else {
        await createAddressRequest(payload);
        Alert.alert('Success', 'New address added successfully.', [
          { text: 'OK', onPress: () => navigation.goBack() },
        ]);
      }
    } catch (err) {
      Alert.alert('Save Failed', formatApiErrorMessage(err));
    } finally {
      setSubmitting(false);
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
        {/* Personal Information */}
        <View style={tw`bg-white rounded-2xl border border-slate-200 p-4 mb-3`}>
          <View style={tw`flex-row items-center mb-3`}>
            <User size={16} color="#4f46e5" />
            <Text style={tw`text-xs font-bold uppercase text-slate-600 ml-1.5`}>Personal Information</Text>
          </View>

          <Text style={tw`text-xs font-semibold text-slate-600 mb-1.5`}>Title</Text>
          <View style={tw`flex-row gap-2 mb-3`}>
            {TITLES.map((item) => {
              const selected = title === item;
              return (
                <Pressable
                  key={item}
                  onPress={() => setTitle(item)}
                  style={tw`flex-1 py-2 rounded-xl items-center border ${selected ? 'bg-indigo-600 border-indigo-600' : 'bg-slate-50 border-slate-200'
                    }`}
                >
                  <Text style={tw`text-xs font-bold ${selected ? 'text-white' : 'text-slate-700'}`}>{item}</Text>
                </Pressable>
              );
            })}
          </View>

          <View style={tw`flex-row gap-3 mb-3`}>
            <View style={tw`flex-1`}>
              <Text style={tw`text-xs font-semibold text-slate-600 mb-1`}>
                First Name <Text style={tw`text-red-500`}>*</Text>
              </Text>
              <TextInput
                value={name}
                onChangeText={(val) => {
                  setName(val);
                  clearFieldError('name');
                }}
                placeholder="First Name"
                placeholderTextColor="#94a3b8"
                style={tw`bg-slate-50 border ${errors.name ? 'border-red-400' : 'border-slate-200'} rounded-xl px-3 py-2.5 text-sm text-slate-800`}
              />
              {errors.name ? <Text style={tw`text-[11px] text-red-600 mt-1`}>{errors.name}</Text> : null}
            </View>
            <View style={tw`flex-1`}>
              <Text style={tw`text-xs font-semibold text-slate-600 mb-1`}>Surname</Text>
              <TextInput
                value={surname}
                onChangeText={setSurname}
                placeholder="Optional"
                placeholderTextColor="#94a3b8"
                style={tw`bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-sm text-slate-800`}
              />
            </View>
          </View>

          <Text style={tw`text-xs font-semibold text-slate-600 mb-1.5`}>Father / Guardian</Text>
          <View style={tw`flex-row items-center gap-2 mb-3`}>
            {FATHER_TITLES.map((item) => {
              const selected = fatherTitle === item;
              return (
                <Pressable
                  key={item}
                  onPress={() => setFatherTitle(item)}
                  style={tw`px-3 py-2.5 rounded-xl border ${selected ? 'bg-indigo-600 border-indigo-600' : 'bg-slate-50 border-slate-200'
                    }`}
                >
                  <Text style={tw`text-xs font-bold ${selected ? 'text-white' : 'text-slate-700'}`}>{item}</Text>
                </Pressable>
              );
            })}
            <TextInput
              value={fatherName}
              onChangeText={setFatherName}
              placeholder="Father Name (Optional)"
              placeholderTextColor="#94a3b8"
              style={tw`flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-sm text-slate-800`}
            />
          </View>

          <View style={tw`flex-row gap-3`}>
            <View style={tw`flex-1`}>
              <Text style={tw`text-xs font-semibold text-slate-600 mb-1`}>Date of Birth</Text>
              <View style={tw`flex-row items-center bg-slate-50 border ${errors.dob ? 'border-red-400' : 'border-slate-200'} rounded-xl px-3`}>
                <Pressable onPress={() => setDatePickerVisible(true)} hitSlop={8} style={tw`py-2 pr-1.5`}>
                  <Calendar size={16} color="#4f46e5" />
                </Pressable>
                <TextInput
                  value={dob}
                  onChangeText={(val) => {
                    setDob(val);
                    clearFieldError('dob');
                  }}
                  placeholder="DD/MM/YYYY"
                  placeholderTextColor="#94a3b8"
                  maxLength={10}
                  style={tw`flex-1 py-2.5 text-xs text-slate-800`}
                />
              </View>
              {errors.dob ? <Text style={tw`text-[11px] text-red-600 mt-1`}>{errors.dob}</Text> : null}
            </View>
            <View style={tw`flex-1`}>
              <Text style={tw`text-xs font-semibold text-slate-600 mb-1`}>Aadhaar (12 digits)</Text>
              <TextInput
                value={aadhaar}
                onChangeText={(val) => {
                  setAadhaar(val);
                  clearFieldError('aadhaar');
                }}
                placeholder="Optional"
                placeholderTextColor="#94a3b8"
                keyboardType="numeric"
                maxLength={12}
                style={tw`bg-slate-50 border ${errors.aadhaar ? 'border-red-400' : 'border-slate-200'} rounded-xl px-3 py-2.5 text-sm text-slate-800`}
              />
              {errors.aadhaar ? <Text style={tw`text-[11px] text-red-600 mt-1`}>{errors.aadhaar}</Text> : null}
            </View>
          </View>
        </View>

        {/* Address & Contact */}
        <View style={tw`bg-white rounded-2xl border border-slate-200 p-4 mb-3`}>
          <View style={tw`flex-row items-center mb-3`}>
            <MapPin size={16} color="#4f46e5" />
            <Text style={tw`text-xs font-bold uppercase text-slate-600 ml-1.5`}>Address & Contact</Text>
          </View>

          <Text style={tw`text-xs font-semibold text-slate-600 mb-1`}>
            Address <Text style={tw`text-red-500`}>*</Text>
          </Text>
          <TextInput
            value={address}
            onChangeText={(val) => {
              setAddress(val);
              clearFieldError('address');
            }}
            placeholder="Door No, Street Name"
            placeholderTextColor="#94a3b8"
            multiline
            numberOfLines={2}
            style={tw`bg-slate-50 border ${errors.address ? 'border-red-400' : 'border-slate-200'} rounded-xl px-3.5 py-2.5 text-sm text-slate-800 mb-2`}
          />
          {errors.address ? <Text style={tw`text-[11px] text-red-600 mb-2`}>{errors.address}</Text> : null}

          {storedAreas.length > 0 && (
            <View style={tw`mb-3`}>
              <Text style={tw`text-[11px] font-semibold text-slate-500 mb-1.5`}>Select Stored Area</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={tw`gap-1.5`}>
                {storedAreas.map((item) => {
                  const selected = area.trim() === item;
                  return (
                    <Pressable
                      key={item}
                      onPress={() => {
                        setArea(item);
                        clearFieldError('area');
                      }}
                      style={tw`px-3 py-1.5 rounded-lg border ${selected ? 'bg-indigo-600 border-indigo-600' : 'bg-slate-50 border-slate-200'
                        }`}
                    >
                      <Text style={tw`text-xs font-semibold ${selected ? 'text-white' : 'text-slate-700'}`}>
                        {item}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            </View>
          )}

          <View style={tw`flex-row gap-3 mb-3`}>
            <View style={tw`flex-1`}>
              <Text style={tw`text-xs font-semibold text-slate-600 mb-1`}>
                Area <Text style={tw`text-red-500`}>*</Text>
              </Text>
              <TextInput
                value={area}
                onChangeText={(val) => {
                  setArea(val);
                  clearFieldError('area');
                }}
                placeholder="Area"
                placeholderTextColor="#94a3b8"
                style={tw`bg-slate-50 border ${errors.area ? 'border-red-400' : 'border-slate-200'} rounded-xl px-3 py-2.5 text-sm text-slate-800`}
              />
              {errors.area ? <Text style={tw`text-[11px] text-red-600 mt-1`}>{errors.area}</Text> : null}
            </View>
            <View style={tw`flex-1`}>
              <Text style={tw`text-xs font-semibold text-slate-600 mb-1`}>
                PIN Code
              </Text>
              <TextInput
                value={pincode}
                onChangeText={(val) => {
                  setPincode(val);
                  clearFieldError('pincode');
                }}
                placeholder="Optional (6 digits)"
                placeholderTextColor="#94a3b8"
                keyboardType="numeric"
                maxLength={6}
                style={tw`bg-slate-50 border ${errors.pincode ? 'border-red-400' : 'border-slate-200'} rounded-xl px-3 py-2.5 text-sm text-slate-800`}
              />
              {errors.pincode ? <Text style={tw`text-[11px] text-red-600 mt-1`}>{errors.pincode}</Text> : null}
            </View>
          </View>

          <Text style={tw`text-xs font-semibold text-slate-600 mb-1`}>
            Mobile Number <Text style={tw`text-red-500`}>*</Text>
          </Text>
          <View style={tw`flex-row items-center gap-2`}>
            <TextInput
              value={mobileNumber}
              onChangeText={(val) => {
                setMobileNumber(val);
                clearFieldError('mobileNumber');
              }}
              placeholder="10-digit mobile number"
              placeholderTextColor="#94a3b8"
              keyboardType="phone-pad"
              maxLength={10}
              style={tw`flex-1 bg-slate-50 border ${errors.mobileNumber ? 'border-red-400' : 'border-slate-200'} rounded-xl px-3.5 py-2.5 text-sm text-slate-800`}
            />
            {extraPhoneCount < 2 ? (
              <Pressable
                onPress={() => setExtraPhoneCount((prev) => Math.min(prev + 1, 2))}
                style={tw`flex-row items-center gap-1 bg-indigo-50 border border-indigo-200 rounded-xl px-3 py-2.5`}
              >
                <Plus size={14} color="#4f46e5" />
                <Text style={tw`text-xs font-semibold text-indigo-600`}>Add</Text>
              </Pressable>
            ) : null}
          </View>
          {errors.mobileNumber ? <Text style={tw`text-[11px] text-red-600 mt-1`}>{errors.mobileNumber}</Text> : null}

          {extraPhoneCount >= 1 ? (
            <View style={tw`flex-row gap-3 mt-3`}>
              <View style={tw`flex-1`}>
                <Text style={tw`text-xs font-semibold text-slate-600 mb-1`}>Mobile Number 2</Text>
                <TextInput
                  value={mobileNumber2}
                  onChangeText={(val) => {
                    setMobileNumber2(val);
                    clearFieldError('mobileNumber2');
                  }}
                  placeholder="Optional"
                  placeholderTextColor="#94a3b8"
                  keyboardType="phone-pad"
                  maxLength={10}
                  style={tw`bg-slate-50 border ${errors.mobileNumber2 ? 'border-red-400' : 'border-slate-200'} rounded-xl px-3 py-2.5 text-sm text-slate-800`}
                />
                {errors.mobileNumber2 ? <Text style={tw`text-[11px] text-red-600 mt-1`}>{errors.mobileNumber2}</Text> : null}
              </View>
              {extraPhoneCount >= 2 ? (
                <View style={tw`flex-1`}>
                  <Text style={tw`text-xs font-semibold text-slate-600 mb-1`}>Mobile Number 3</Text>
                  <TextInput
                    value={mobileNumber3}
                    onChangeText={(val) => {
                      setMobileNumber3(val);
                      clearFieldError('mobileNumber3');
                    }}
                    placeholder="Optional"
                    placeholderTextColor="#94a3b8"
                    keyboardType="phone-pad"
                    maxLength={10}
                    style={tw`bg-slate-50 border ${errors.mobileNumber3 ? 'border-red-400' : 'border-slate-200'} rounded-xl px-3 py-2.5 text-sm text-slate-800`}
                  />
                  {errors.mobileNumber3 ? <Text style={tw`text-[11px] text-red-600 mt-1`}>{errors.mobileNumber3}</Text> : null}
                </View>
              ) : null}
            </View>
          ) : null}
        </View>

        {/* Business & Credit */}
        <View style={tw`bg-white rounded-2xl border border-slate-200 p-4 mb-3`}>
          <View style={tw`flex-row items-center mb-3`}>
            <Briefcase size={16} color="#4f46e5" />
            <Text style={tw`text-xs font-bold uppercase text-slate-600 ml-1.5`}>Business & Credit</Text>
          </View>

          <View style={tw`flex-row gap-3 mb-3`}>
            <View style={tw`flex-1`}>
              <Text style={tw`text-xs font-semibold text-slate-600 mb-1`}>Shop Type</Text>
              <TextInput
                value={shopType}
                onChangeText={setShopType}
                placeholder="Optional"
                placeholderTextColor="#94a3b8"
                style={tw`bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-sm text-slate-800`}
              />
            </View>
            <View style={tw`flex-1`}>
              <Text style={tw`text-xs font-semibold text-slate-600 mb-1`}>Shop Name</Text>
              <TextInput
                value={shopName}
                onChangeText={setShopName}
                placeholder="Optional"
                placeholderTextColor="#94a3b8"
                style={tw`bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-sm text-slate-800`}
              />
            </View>
          </View>

          <View style={tw`flex-row gap-3`}>
            <View style={tw`flex-1`}>
              <Text style={tw`text-xs font-semibold text-slate-600 mb-1`}>
                Credit Limit (₹) <Text style={tw`text-red-500`}>*</Text>
              </Text>
              <TextInput
                value={creditLimit}
                onChangeText={(val) => {
                  setCreditLimit(val);
                  clearFieldError('creditLimit');
                }}
                placeholder="0"
                placeholderTextColor="#94a3b8"
                keyboardType="numeric"
                style={tw`bg-slate-50 border ${errors.creditLimit ? 'border-red-400' : 'border-slate-200'} rounded-xl px-3 py-2.5 text-sm text-slate-800`}
              />
              {errors.creditLimit ? <Text style={tw`text-[11px] text-red-600 mt-1`}>{errors.creditLimit}</Text> : null}
            </View>
            <View style={tw`flex-1`}>
              <Text style={tw`text-xs font-semibold text-slate-600 mb-1`}>Guarantor Code</Text>
              <TextInput
                value={guarantorCode}
                onChangeText={(val) => {
                  setGuarantorCode(val);
                  if (!val.trim()) {
                    setGuarantorInfo(null);
                    setGuarantorNotFound(false);
                  }
                }}
                onBlur={() => {
                  const formatted = formatCustomerId(guarantorCode, orgCode);
                  if (formatted && formatted !== guarantorCode) {
                    setGuarantorCode(formatted);
                  }
                }}
                placeholder="Optional"
                placeholderTextColor="#94a3b8"
                autoCapitalize="characters"
                style={tw`bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-sm text-slate-800`}
              />
              {guarantorLoading ? (
                <View style={tw`flex-row items-center gap-1.5 mt-1`}>
                  <ActivityIndicator size="small" color="#4f46e5" />
                  <Text style={tw`text-[11px] text-slate-500`}>Looking up...</Text>
                </View>
              ) : guarantorInfo ? (
                <View style={tw`flex-row items-center gap-1.5 mt-1`}>
                  <View style={tw`w-1.5 h-1.5 rounded-full bg-emerald-500`} />
                  <Text style={tw`text-[11px] font-semibold text-emerald-600`} numberOfLines={1}>
                    {`${guarantorInfo.name} ${guarantorInfo.surname || ''}`.trim()}
                  </Text>
                </View>
              ) : guarantorNotFound && guarantorCode.trim().length > 0 ? (
                <View style={tw`flex-row items-center gap-1.5 mt-1`}>
                  <View style={tw`w-1.5 h-1.5 rounded-full bg-rose-500`} />
                  <Text style={tw`text-[11px] font-semibold text-rose-500`}>Not found</Text>
                </View>
              ) : null}
            </View>
          </View>
        </View>

        {/* Verification Documents */}
        <View style={tw`bg-white rounded-2xl border border-slate-200 p-4 mb-4`}>
          <View style={tw`flex-row items-center mb-3`}>
            <FileCheck size={16} color="#4f46e5" />
            <Text style={tw`text-xs font-bold uppercase text-slate-600 ml-1.5`}>Verification Documents</Text>
          </View>

          <View style={tw`flex-row gap-3 mb-3`}>
            <View style={tw`flex-1`}>
              <Text style={tw`text-xs font-semibold text-slate-600 mb-1`}>ID Proof 1</Text>
              <TextInput
                value={idProof1}
                onChangeText={setIdProof1}
                placeholder="Optional"
                placeholderTextColor="#94a3b8"
                style={tw`bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-sm text-slate-800`}
              />
            </View>
            <View style={tw`flex-1`}>
              <Text style={tw`text-xs font-semibold text-slate-600 mb-1`}>ID Proof 2</Text>
              <TextInput
                value={idProof2}
                onChangeText={setIdProof2}
                placeholder="Optional"
                placeholderTextColor="#94a3b8"
                style={tw`bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-sm text-slate-800`}
              />
            </View>
          </View>

          <View style={tw`flex-row gap-3`}>
            <View style={tw`flex-1`}>
              <Text style={tw`text-xs font-semibold text-slate-600 mb-1`}>Address Proof 1</Text>
              <TextInput
                value={addressProof1}
                onChangeText={setAddressProof1}
                placeholder="Optional"
                placeholderTextColor="#94a3b8"
                style={tw`bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-sm text-slate-800`}
              />
            </View>
            <View style={tw`flex-1`}>
              <Text style={tw`text-xs font-semibold text-slate-600 mb-1`}>Address Proof 2</Text>
              <TextInput
                value={addressProof2}
                onChangeText={setAddressProof2}
                placeholder="Optional"
                placeholderTextColor="#94a3b8"
                style={tw`bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-sm text-slate-800`}
              />
            </View>
          </View>
        </View>

        <Pressable
          onPress={handleSubmit}
          disabled={submitting}
          style={({ pressed }) => [
            tw`bg-indigo-600 rounded-2xl py-4 flex-row items-center justify-center`,
            { opacity: submitting || pressed ? 0.8 : 1 },
          ]}
        >
          {submitting ? (
            <ActivityIndicator color="#ffffff" />
          ) : (
            <>
              <Save size={18} color="#ffffff" />
              <Text style={tw`text-white text-base font-bold ml-2`}>{isEditMode ? 'Update Address' : 'Save Address'}</Text>
            </>
          )}
        </Pressable>
      </ScrollView>

      <DatePickerModal
        visible={datePickerVisible}
        selectedDate={parseSlashDateToIso(dob) || getLocalDateString()}
        onSelectDate={(iso) => {
          setDob(formatDateFull(iso));
          clearFieldError('dob');
        }}
        onClose={() => setDatePickerVisible(false)}
        isDark={isDark}
      />
    </KeyboardAvoidingView>
  );
}
