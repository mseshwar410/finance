import React, { useState, useRef, useEffect } from 'react';
import { Phone, Calendar, Wallet, CreditCard, Clock, CheckCircle2, User, Activity, Search, Hash, ChevronDown, X, ReceiptText, Banknote, MapPin } from 'lucide-react';
import dayjs from 'dayjs';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { toast } from 'sonner';
import { AddressMapPin } from '~/components/ui/AddressMapPin';
import { extractGpsCoords, renderAddressWithGpsLink } from '~/utils/mapUtils';
import { useUpdateAddressGpsMutation } from '~/services/apiSlice';
import { MobileCollectionCardSkeleton } from './SkeletonLoader';
import { useLanguage } from '../../../contexts/LanguageContext';

// ── Duration helper ──
const getDuration = (noOfDays) => {
  if (!noOfDays && noOfDays !== 0) return '—';
  const d = Math.max(0, noOfDays);
  return `${d}D|${Math.floor(d / 7)}W|${Math.floor(d / 30)}M`;
};

// ── Main component ──
export default function MobileCollectionCard({
  accountDetails,
  activeAccounts = [],
  currentIdx = -1,
  cashAmount,
  onCashAmountChange,
  upiAmount,
  onUpiAmountChange,
  totalCollectionAmount,
  paymentMode,
  collectedAmount,
  collectionDate,
  onCollectionDateChange,
  onSave,
  onPrev,
  onNext,
  isSaving,
  isSearching,
  fmt,
  formatDate,
  closeDateStr,
  // Search props
  lineNo,
  lineOptions = [],
  accountNoSuffix,
  onAccountNoChange,
  onLineChange,
  onSearch,
  errors = {},
  accountInputRef,
  onPayDetails,
  onCurCol,
}) {
  const { t } = useLanguage();
  const [animKey, setAnimKey] = useState(0);
  const [localQuery, setLocalQuery] = useState(accountNoSuffix !== undefined && accountNoSuffix !== null ? String(accountNoSuffix) : '');
  const [isFocused, setIsFocused] = useState(false);
  const [focusedIndex, setFocusedIndex] = useState(-1);
  const [pendingSearch, setPendingSearch] = useState(null);
  const blurTimeoutRef = useRef(null);

  const [isLocating, setIsLocating] = useState(false);
  const [nearbyCustomers, setNearbyCustomers] = useState([]);
  const nearbyDropdownRef = useRef(null);

  const [updateAddressGps] = useUpdateAddressGpsMutation();
  const [isUpdatingGps, setIsUpdatingGps] = useState(false);

  const handleUpdateCustomerGps = () => {
    const customerCode = accountDetails?.customerCode;
    if (!customerCode) {
      toast.error(t('no-customer-loaded') || 'No customer loaded.');
      return;
    }
    if (!navigator.geolocation) {
      toast.error(t('gps-not-supported') || 'Geolocation is not supported by your browser.');
      return;
    }

    setIsUpdatingGps(true);
    toast.info(t('gps-fetch-coords') || 'Fetching current GPS coordinates...');

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        try {
          let baseAddress = accountDetails.address || '';
          baseAddress = baseAddress.replace(/\n?GPS:\s*\[?-?\d+\.\d+,\s*-?\d+\.\d+\]?/gi, '').trim();

          const newAddress = `${baseAddress}\nGPS: ${latitude.toFixed(6)}, ${longitude.toFixed(6)}`;

          await updateAddressGps({ id: customerCode, address: newAddress }).unwrap();
          toast.success(t('gps-autofill-success') || 'GPS coordinates added to customer address successfully!');

          onSearch?.();
        } catch (err) {
          console.error('Error updating customer GPS:', err);
          toast.error(err?.data?.message || err?.message || t('gps-autofill-failed') || 'Failed to update customer GPS.');
        } finally {
          setIsUpdatingGps(false);
        }
      },
      (error) => {
        setIsUpdatingGps(false);
        console.error('GPS error:', error);
        toast.error(t('timeout') || 'Failed to get current location. Please check your GPS settings.');
      },
      {
        enableHighAccuracy: true,
        timeout: 8000,
        maximumAge: 0,
      }
    );
  };

  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (nearbyDropdownRef.current && !nearbyDropdownRef.current.contains(e.target)) {
        const gpsButton = e.target.closest('[title="Search nearby active customers"]');
        if (!gpsButton) {
          setNearbyCustomers([]);
        }
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
    };
  }, []);

  const isNumeric = (str) => /^\d*$/.test(str);

  const getHaversineDistance = (lat1, lon1, lat2, lon2) => {
    const R = 6371000; // Radius of Earth in meters
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  };

  const handleGpsSearch = () => {
    if (!lineNo) {
      toast.error(t('select-line-first') || 'Please select a line first.');
      return;
    }
    if (!navigator.geolocation) {
      toast.error(t('gps-not-supported') || 'Geolocation is not supported by your browser.');
      return;
    }

    setIsLocating(true);
    setNearbyCustomers([]);

    const options = {
      enableHighAccuracy: true,
      timeout: 2500, // Try for 2.5 seconds with high accuracy, then fallback
      maximumAge: 5000, // Allow 5 seconds caching to speed up consecutive taps
    };

    const handleSuccess = (position) => {
      const { latitude, longitude } = position.coords;
      const matches = [];
      (activeAccounts || []).forEach((acc) => {
        if (acc.address) {
          const coords = extractGpsCoords(acc.address);
          if (coords) {
            const distance = getHaversineDistance(
              latitude,
              longitude,
              parseFloat(coords.lat),
              parseFloat(coords.lng)
            );
            // Filter matches within 10 meters (matches user's updated threshold)
            if (distance <= 25) {
              matches.push({ ...acc, distance });
            }
          }
        }
      });

      setIsLocating(false);

      if (matches.length === 0) {
        toast.info(t('no-records-found-desc') || `No active customers found within range of your location (Lat: ${latitude.toFixed(6)}, Lng: ${longitude.toFixed(6)}).`);
        return;
      }

      matches.sort((a, b) => a.distance - b.distance);

      if (matches.length === 1) {
        handleSelectAccount(matches[0]);
        toast.success(t('nearest-customer-loaded', { name: matches[0].customerName, distance: Math.round(matches[0].distance) }));
      } else {
        setNearbyCustomers(matches);
        toast.success(t('customers-found-nearby', { count: matches.length }));
      }
    };

    const handleError = (error) => {
      // Fallback to low accuracy on timeout/failure
      if (options.enableHighAccuracy) {
        console.warn('High accuracy geolocation failed or timed out, retrying with low accuracy...', error);
        options.enableHighAccuracy = false;
        options.timeout = 10000; // Allow 10 seconds for low accuracy
        navigator.geolocation.getCurrentPosition(handleSuccess, handleFinalError, options);
      } else {
        handleFinalError(error);
      }
    };

    const handleFinalError = (error) => {
      setIsLocating(false);
      console.error('Geolocation final error:', error);
      switch (error.code) {
        case error.PERMISSION_DENIED:
          toast.error(t('permission-denied') || 'Location permission denied. Please allow location access.');
          break;
        case error.POSITION_UNAVAILABLE:
          toast.error(t('position-unavailable') || 'Location information is unavailable.');
          break;
        case error.TIMEOUT:
          toast.error(t('timeout') || 'Location request timed out. Please check your GPS signal.');
          break;
        default:
          toast.error(t('unknown-error') || 'An unknown error occurred while getting location.');
      }
    };

    navigator.geolocation.getCurrentPosition(handleSuccess, handleError, options);
  };

  const suggestions = React.useMemo(() => {
    if (!lineNo || !activeAccounts) return [];
    const query = String(localQuery || '').trim().toLowerCase();

    return activeAccounts.filter(acc => {
      const accNo = String(acc.accountNumber || '').toLowerCase();
      const custName = String(acc.customerName || '').toLowerCase();
      if (!query) return true;
      return accNo.includes(query) || custName.includes(query);
    });
  }, [activeAccounts, localQuery, lineNo]);

  useEffect(() => {
    if (!isFocused) {
      setLocalQuery(accountNoSuffix !== undefined && accountNoSuffix !== null ? String(accountNoSuffix) : '');
    }
  }, [accountNoSuffix, isFocused]);

  useEffect(() => {
    if (pendingSearch !== null) {
      const isTargetMatched = accountNoSuffix === pendingSearch ||
        (accountNoSuffix === '' && !/^\d+$/.test(pendingSearch));

      if (isTargetMatched) {
        setPendingSearch(null);
        onSearch?.();
      }
    }
  }, [accountNoSuffix, pendingSearch, onSearch]);

  useEffect(() => {
    setFocusedIndex(-1);
  }, [suggestions]);

  useEffect(() => {
    return () => {
      if (blurTimeoutRef.current) clearTimeout(blurTimeoutRef.current);
    };
  }, []);

  const handleClearInput = () => {
    setLocalQuery('');
    onAccountNoChange?.('');
    setIsFocused(true);
    accountInputRef.current?.focus();
  };

  const handleInputChange = (e) => {
    const val = e.target.value;
    setLocalQuery(val);
    setNearbyCustomers([]);
    if (isNumeric(val)) {
      onAccountNoChange?.(val);
    }
  };

  const handleInputFocus = () => {
    if (blurTimeoutRef.current) clearTimeout(blurTimeoutRef.current);
    setIsFocused(true);
  };

  const handleInputBlur = () => {
    blurTimeoutRef.current = setTimeout(() => {
      setIsFocused(false);
      setPendingSearch((currPending) => {
        if (currPending === null) {
          setLocalQuery(accountNoSuffix || '');
        }
        return currPending;
      });
    }, 200);
  };

  const handleSelectAccount = (acc) => {
    if (blurTimeoutRef.current) {
      clearTimeout(blurTimeoutRef.current);
      blurTimeoutRef.current = null;
    }
    const accNoStr = acc.accountNumber !== undefined && acc.accountNumber !== null ? String(acc.accountNumber) : '';
    setLocalQuery(accNoStr);
    setPendingSearch(accNoStr);
    onAccountNoChange?.(accNoStr);
    setIsFocused(false);
    setNearbyCustomers([]);
    accountInputRef.current?.blur();
  };

  const handleSearchClick = () => {
    const queryStr = String(localQuery || '').trim().toLowerCase();
    const exactMatch = suggestions.find(
      s => String(s.accountNumber) === String(localQuery || '') || s.customerName.toLowerCase() === queryStr
    );
    if (exactMatch) {
      handleSelectAccount(exactMatch);
    } else if (suggestions.length === 1) {
      handleSelectAccount(suggestions[0]);
    } else {
      const q = String(localQuery || '');
      if (String(accountNoSuffix) === q) {
        onSearch?.();
      } else {
        setPendingSearch(q);
        onAccountNoChange?.(q);
      }
    }
    setIsFocused(false);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (suggestions.length > 0) {
        setIsFocused(true);
        setFocusedIndex((prev) => (prev + 1) % suggestions.length);
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (suggestions.length > 0) {
        setIsFocused(true);
        setFocusedIndex((prev) => (prev - 1 + suggestions.length) % suggestions.length);
      }
    } else if (e.key === 'Enter') {
      if (isFocused && focusedIndex >= 0 && focusedIndex < suggestions.length) {
        e.preventDefault();
        handleSelectAccount(suggestions[focusedIndex]);
      } else {
        const queryStr = String(localQuery || '').trim().toLowerCase();
        const exactMatch = suggestions.find(
          s => String(s.accountNumber) === String(localQuery || '') || s.customerName.toLowerCase() === queryStr
        );
        if (exactMatch) {
          e.preventDefault();
          handleSelectAccount(exactMatch);
        } else if (suggestions.length === 1) {
          e.preventDefault();
          handleSelectAccount(suggestions[0]);
        } else {
          const q = String(localQuery || '');
          if (String(accountNoSuffix) === q) {
            onSearch?.();
          } else {
            setPendingSearch(q);
            onAccountNoChange?.(q);
          }
        }
      }
      setIsFocused(false);
    } else if (e.key === 'Escape') {
      setIsFocused(false);
      accountInputRef.current?.blur();
    }
  };
  const [slideDir, setSlideDir] = useState(null);
  const [isSettingsExpanded, setIsSettingsExpanded] = useState(false);
  const prevIdx = useRef(currentIdx);

  const today = dayjs();
  const todayDayOfWeek = today.day();

  const daysOfWeek = Array.from({ length: 7 }, (_, i) => {
    const date = today.subtract(todayDayOfWeek - i, 'day');
    return {
      dayLabel: ['S', 'M', 'T', 'W', 'T', 'F', 'S'][i],
      date: date.format('YYYY-MM-DD'),
      isFuture: date.isAfter(today, 'day'),
      isToday: date.isSame(today, 'day'),
    };
  });

  useEffect(() => {
    if (prevIdx.current !== currentIdx && accountDetails) {
      const dir = currentIdx > prevIdx.current ? 'left' : 'right';
      setSlideDir(dir);
      setAnimKey((k) => k + 1);
      const t = setTimeout(() => setSlideDir(null), 350);
      prevIdx.current = currentIdx;
      return () => clearTimeout(t);
    }
    prevIdx.current = currentIdx;
  }, [currentIdx, accountDetails]);

  // ── Touch swipe gesture ──
  const touchStartX = useRef(null);
  const touchStartY = useRef(null);
  const handleTouchStart = (e) => {
    touchStartX.current = e.touches[0].clientX;
    touchStartY.current = e.touches[0].clientY;
  };
  const handleTouchEnd = (e) => {
    if (touchStartX.current === null || touchStartY.current === null) return;
    const deltaX = e.changedTouches[0].clientX - touchStartX.current;
    const deltaY = e.changedTouches[0].clientY - touchStartY.current;

    touchStartX.current = null;
    touchStartY.current = null;

    const X_THRESHOLD = 60; // Horizontal threshold
    const Y_MAX_LIMIT = 40;  // Ignore swipes if vertical movement exceeds this

    // Predominantly horizontal swipe validation
    if (
      Math.abs(deltaX) > X_THRESHOLD &&
      Math.abs(deltaY) < Y_MAX_LIMIT &&
      Math.abs(deltaX) > Math.abs(deltaY) * 1.5
    ) {
      if (deltaX < 0 && canNext) {
        // Swipe left → next
        onNext?.();
      } else if (deltaX > 0 && canPrev) {
        // Swipe right → prev
        onPrev?.();
      }
    }
  };

  const canPrev = currentIdx > 0 && !isSaving && !isSearching;
  const canNext = currentIdx !== -1 && currentIdx < activeAccounts.length - 1 && !isSaving && !isSearching;
  const totalAccounts = activeAccounts.length;

  const totalLoan = accountDetails
    ? (accountDetails.loanAmount ?? 0) + (accountDetails.interestAmount ?? 0)
    : 0;
  const paidDues = accountDetails?.dueAmount > 0
    ? Number(((accountDetails.paidAmount ?? 0) / accountDetails.dueAmount).toFixed(1))
    : 0;
  const isOverdue = (accountDetails?.noOfDays ?? 0) > (accountDetails?.overDueDays ?? 100);

  const animStyle = slideDir
    ? { animation: `${slideDir === 'left' ? 'slideInLeft' : 'slideInRight'} 0.3s ease-out` }
    : {};

  return (
    <div className="flex flex-col h-full relative select-none">

      {/* ── Search bar ── */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-2 mb-2 space-y-1.5">
        {/* Accordion Toggle Header */}
        <button
          type="button"
          onClick={() => setIsSettingsExpanded(!isSettingsExpanded)}
          className="w-full flex items-center justify-between px-2 py-1.5 rounded-xl bg-slate-50 hover:bg-slate-100 transition-colors text-xs font-semibold text-slate-600 cursor-pointer"
        >
          <div className="flex items-center gap-2">
            <Calendar size={13} className="text-slate-500" />
            <span>
              {lineNo ? `${t('line')}: ${lineOptions.find(o => o.value === lineNo)?.label || lineNo}` : t('select-line-first')}
              {collectionDate ? ` | ${t('date') || 'Date'}: ${collectionDate.format('DD/MM/YYYY')}` : ''}
            </span>
          </div>
          <ChevronDown size={14} className={`text-slate-400 transition-transform duration-200 ${isSettingsExpanded ? 'rotate-180' : ''}`} />
        </button>

        {/* Collapsible content */}
        {isSettingsExpanded && (
          <div className="space-y-1.5 pt-1.5 border-t border-slate-100 animate-in slide-in-from-top duration-200">
            {/* Line select */}
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-slate-100 flex items-center justify-center flex-shrink-0">
                <Hash size={13} className="text-slate-500" />
              </div>
              <select
                value={lineNo}
                onChange={onLineChange}
                className="flex-1 text-sm font-semibold text-slate-800 bg-white border border-slate-200 rounded-xl px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-violet-400/40 focus:border-violet-400 transition-all"
              >
                <option value="">{t('select-line')}</option>
                {lineOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </div>

            {/* Collection Date select */}
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-slate-100 flex items-center justify-center flex-shrink-0">
                <Calendar size={13} className="text-slate-500" />
              </div>
              <div className="flex-1 min-w-0">
                <DatePicker
                  value={collectionDate ? dayjs(collectionDate) : null}
                  format="DD/MM/YYYY"
                  disabled={isSearching}
                  onChange={(v) => onCollectionDateChange?.(v)}
                  slotProps={{
                    textField: {
                      size: 'small',
                      fullWidth: true,
                      placeholder: 'DD/MM/YYYY',
                      sx: {
                        '& .MuiOutlinedInput-root': {
                          borderRadius: '0.75rem',
                          height: '34px',
                          backgroundColor: '#ffffff',
                          fontFamily: 'inherit',
                          fontSize: '0.875rem',
                          fontWeight: 600,
                          color: '#1e293b',
                          '& fieldset': {
                            borderColor: '#e2e8f0',
                            borderRadius: '0.75rem',
                            transition: 'all 200ms ease',
                          },
                          '&:hover fieldset': { borderColor: '#a78bfa' },
                          '&.Mui-focused fieldset': {
                            borderColor: '#a78bfa',
                            borderWidth: '1px',
                          },
                          '&.Mui-focused': {
                            boxShadow: '0 0 0 2px rgba(167, 139, 250, 0.4)',
                          },
                          '&.Mui-disabled': {
                            backgroundColor: '#f8fafc',
                            '& fieldset': { borderColor: '#e2e8f0 !important' },
                          },
                        },
                        '& .MuiInputBase-input': {
                          padding: '4px 10px',
                          fontSize: '0.875rem',
                          fontWeight: 600,
                          color: '#1e293b',
                          fontFamily: 'inherit',
                        },
                        '& .MuiInputAdornment-root .MuiIconButton-root': {
                          padding: '2px',
                          marginRight: '2px',
                          color: '#64748b',
                        },
                      },
                    },
                  }}
                />
              </div>
            </div>
          </div>
        )}

        <form
          action=""
          onSubmit={(e) => {
            e.preventDefault();
            handleSearchClick();
          }}
          className="flex items-center gap-2"
        >
          <div className="w-7 h-7 rounded-lg bg-slate-100 flex items-center justify-center flex-shrink-0">
            <CreditCard size={13} className="text-slate-500" />
          </div>
          <div className="relative flex-1">
            <input
              ref={accountInputRef}
              type="search"
              value={localQuery}
              autoComplete="off"
              placeholder={lineNo ? t('account-no-cust-name') : t('select-line-first')}
              disabled={!lineNo || isSearching}
              onChange={handleInputChange}
              onFocus={handleInputFocus}
              onBlur={handleInputBlur}
              onKeyDown={handleKeyDown}
              className={`w-full text-sm font-semibold text-slate-800 bg-white border rounded-xl pl-3 pr-8 py-1.5 focus:outline-none focus:ring-2 transition-all ${errors.accountNo
                ? 'border-red-300 focus:ring-red-400/40 focus:border-red-400'
                : 'border-slate-200 focus:ring-violet-400/40 focus:border-violet-400'
                } disabled:opacity-50`}
            />

            {localQuery && (
              <button
                type="button"
                onTouchStart={(e) => {
                  e.preventDefault();
                  handleClearInput();
                }}
                onMouseDown={(e) => {
                  e.preventDefault();
                  handleClearInput();
                }}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors p-1 rounded-full hover:bg-slate-100 cursor-pointer"
              >
                <X size={16} />
              </button>
            )}

            {/* Suggestions Dropdown */}
            {isFocused && lineNo && !isSearching && suggestions.length > 0 && (
              <div className="absolute left-0 right-0 top-full mt-1 bg-white border border-slate-200 rounded-xl shadow-xl z-50 max-h-60 overflow-y-auto divide-y divide-slate-100">
                {suggestions.map((acc, index) => (
                  <div
                    key={acc.id || acc.accountNumber}
                    onClick={() => handleSelectAccount(acc)}
                    className={`flex items-center justify-between px-3 py-2 text-xs font-semibold cursor-pointer transition-colors ${focusedIndex === index
                      ? 'bg-violet-50 text-violet-700'
                      : 'text-slate-700 hover:bg-slate-50'
                      }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="px-1.5 py-0.5 bg-slate-100 text-slate-600 rounded text-[10px] flex-shrink-0">
                        #{acc.accountNumber}
                      </span>
                      <span className="truncate text-slate-800">{acc.customerName}</span>
                    </div>
                    {/* {acc.weeklyDay && (
                      <span className="text-[10px] text-slate-400 capitalize flex-shrink-0 ml-2">
                        {acc.weeklyDay}
                      </span>
                    )} */}
                  </div>
                ))}
              </div>
            )}

            {/* No matches dropdown */}
            {isFocused && lineNo && !isSearching && String(localQuery || '').trim() !== '' && suggestions.length === 0 && (
              <div className="absolute left-0 right-0 top-full mt-1 bg-white border border-slate-200 rounded-xl shadow-xl z-50 p-3 text-center text-xs font-semibold text-slate-400">
                {t('no-records-found') || 'No matching accounts found'}
              </div>
            )}

            {/* Nearby Customers Dropdown */}
            {nearbyCustomers.length > 0 && (
              <div
                ref={nearbyDropdownRef}
                className="absolute left-0 right-0 top-full mt-1 bg-white border border-slate-200 rounded-xl shadow-xl z-50 max-h-60 overflow-y-auto divide-y divide-slate-100"
              >
                <div className="flex items-center justify-between px-3 py-1.5 bg-rose-50 text-rose-700 text-[10px] font-bold sticky top-0 z-10 border-b border-rose-100">
                  <span>{t('search-nearby-cust')?.toUpperCase() || 'NEARBY CUSTOMERS'}</span>
                  <button
                    type="button"
                    onClick={() => setNearbyCustomers([])}
                    className="p-0.5 rounded-full hover:bg-rose-100 text-rose-500 hover:text-rose-700 cursor-pointer"
                  >
                    <X size={10} />
                  </button>
                </div>
                {nearbyCustomers.map((acc) => (
                  <div
                    key={acc.id || acc.accountNumber}
                    onClick={() => {
                      handleSelectAccount(acc);
                      setNearbyCustomers([]);
                      toast.success(t('nearest-customer-loaded', { name: acc.customerName, distance: Math.round(acc.distance) }));
                    }}
                    className="flex items-center justify-between px-3 py-2 text-xs font-semibold cursor-pointer transition-colors text-slate-700 hover:bg-slate-50"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="px-1.5 py-0.5 bg-slate-100 text-slate-600 rounded text-[10px] flex-shrink-0">
                        #{acc.accountNumber}
                      </span>
                      <span className="truncate text-slate-800">{acc.customerName}</span>
                    </div>
                    <span className="text-[10px] text-rose-500 font-bold flex-shrink-0 ml-2">
                      {acc.distance >= 1000
                        ? `${(acc.distance / 1000).toFixed(1)} km`
                        : `${Math.round(acc.distance)} m`}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={handleGpsSearch}
            disabled={isLocating || !lineNo}
            title={t('search-nearby-cust') || "Search nearby active customers"}
            className="flex items-center justify-center p-2 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-500 hover:text-rose-600 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isLocating ? (
              <div className="w-4 h-4 border-2 border-rose-500/30 border-t-rose-500 rounded-full animate-spin" />
            ) : (
              <MapPin size={15} />
            )}
          </button>
          {/* <button
            type="submit"
            disabled={isSearching || !lineNo}
            className="flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-violet-600 hover:bg-violet-700 text-white font-bold text-xs transition-all shadow-sm shadow-violet-600/20 disabled:opacity-50 cursor-pointer"
          >
            {isSearching ? (
              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <Search size={14} />
            )}
          </button> */}
        </form>
        {errors.accountNo && (
          <p className="text-xs text-red-500 font-semibold pl-9">{errors.accountNo}</p>
        )}
      </div>

      {/* ── Card Loading & Empty States ── */}
      {isSearching ? (
        <MobileCollectionCardSkeleton />
      ) : !accountDetails ? (
        <div className="flex-1 flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-200 text-center p-8 min-h-[400px]">
          <div className="w-16 h-16 rounded-2xl bg-violet-50 flex items-center justify-center mb-4">
            <User size={28} className="text-violet-300" />
          </div>
          <p className="font-bold text-slate-600 text-sm">{t('no-account-loaded')}</p>
          <p className="text-xs text-slate-400 mt-1.5 leading-relaxed max-w-[200px]">
            {t('no-account-loaded-desc')}
          </p>
        </div>
      ) : (
        <div
          key={animKey}
          style={animStyle}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          className="flex-1 flex flex-col rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden"
        >
          {/* Card header — violet gradient */}
          <div className="relative bg-gradient-to-br from-violet-600 via-purple-600 to-indigo-700 px-4 pt-3 pb-4 overflow-hidden">
            <div className="absolute -top-4 -right-4 w-24 h-24 rounded-full bg-white/10" />
            <div className="absolute -bottom-6 -left-6 w-20 h-20 rounded-full bg-white/5" />
            <div className="relative flex items-center gap-3">
              {/* Avatar */}
              <div className="w-10 h-12 bg-white/20 border border-white/30 rounded-lg flex flex-col items-center justify-center text-white/70 shadow-md flex-shrink-0 backdrop-blur-sm">
                <User size={16} className="text-white/60" />
                <span className="text-[6px] font-bold uppercase tracking-wider mt-0.5 text-white/50">{t('photo-avatar') || 'Photo'}</span>
              </div>
              {/* Identity */}
              <div className="flex-1 min-w-0">
                <div className="flex items-baseline gap-2 flex-wrap">
                  <span className="text-xl font-black text-white tracking-tight">
                    {accountDetails.accountNo}
                  </span>
                  {isOverdue && (
                    <span className="text-[10px] font-bold bg-rose-500 text-white px-2 py-0.5 rounded-full">
                      {t('overdue') || 'OVERDUE'}
                    </span>
                  )}
                </div>
                <p className="text-sm font-bold text-white/90 leading-tight whitespace-nowrap overflow-hidden text-ellipsis">
                  {accountDetails.customerName}
                </p>
                {accountDetails.customerCode && (
                  <p className="text-xs text-white/60 font-semibold mt-0.5">
                    {accountDetails.customerCode}
                  </p>
                )}
              </div>

              {/* Action buttons inside header */}
              <div className="flex flex-col gap-1.5 flex-shrink-0">
                <button
                  type="button"
                  onClick={onPayDetails}
                  disabled={!accountDetails}
                  className={`flex items-center justify-center gap-1 px-2.5 py-1 rounded-lg font-bold text-[10px] border transition-all ${accountDetails
                    ? 'bg-amber-500/20 hover:bg-amber-500/30 text-amber-100 border-amber-500/30 shadow-sm cursor-pointer'
                    : 'bg-white/5 text-white/30 border-white/10 opacity-50 cursor-not-allowed'
                    }`}
                >
                  <ReceiptText size={12} />
                  {t('history') || 'Pay'}
                </button>
                <button
                  type="button"
                  onClick={onCurCol}
                  className="flex items-center justify-center gap-1 px-2.5 py-1 rounded-lg font-bold text-[10px] cursor-pointer border bg-emerald-500/20 text-emerald-100 border-emerald-500/30 hover:bg-emerald-500/30 transition-all"
                >
                  <Banknote size={12} />
                  {t('current-collection') || 'Cur Col'}
                </button>
              </div>
            </div>
            {/* Badges */}
            <div className="relative mt-1.5 flex items-center gap-2">
              <span className={`inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full ${isOverdue
                ? 'bg-rose-500/30 text-rose-200 border border-rose-400/30'
                : 'bg-emerald-50/30 text-emerald-200 border border-emerald-400/30'
                }`}>
                <Activity size={10} />
                {accountDetails.status === 'ACTIVE' ? t('active') : accountDetails.status === 'CLOSED' ? t('inactive') : accountDetails.status || t('active')}
              </span>
              {accountDetails.loanType && (
                <span className="text-[11px] font-semibold text-white/50 bg-white/10 px-2 py-0.5 rounded-full">
                  {accountDetails.loanType}
                </span>
              )}
            </div>
          </div>

          {/* Amount summary strip */}
          <div className="grid grid-cols-3 border-b border-slate-100 bg-slate-50/50 flex-shrink-0">
            <div className="py-1.5 px-2 text-center border-r border-slate-100">
              <p className="text-[8px] font-bold text-slate-400 uppercase tracking-wider">{t('total-collected-label') || 'Total Loan'}</p>
              <p className="text-xs font-extrabold text-slate-800">₹{fmt(totalLoan)}</p>
            </div>
            <div className="py-1.5 px-2 text-center border-r border-slate-100">
              <p className="text-[8px] font-bold text-emerald-500 uppercase tracking-wider">{t('total-paid') || 'Paid'}</p>
              <p className="text-xs font-extrabold text-emerald-700">₹{fmt(accountDetails.paidAmount)}</p>
            </div>
            <div className="py-1.5 px-2 text-center">
              <p className="text-[8px] font-bold text-rose-400 uppercase tracking-wider">{t('balance') || 'Balance'}</p>
              <p className="text-xs font-extrabold text-rose-600">₹{fmt(accountDetails.balanceAmount)}</p>
            </div>
          </div>

          {/* Info rows */}
          <div className="flex-1 px-3 py-0 overflow-y-auto">
            {/* Mobile & Line No */}
            <div className="flex gap-2 py-1.5 border-b border-slate-100/70">
              <div className="w-6 h-6 rounded-md bg-slate-100 flex items-center justify-center flex-shrink-0 mt-0.5">
                <Phone size={11} className="text-slate-500" />
              </div>
              <div className="flex-1 grid grid-cols-2 gap-2 items-center">
                <div
                  className={accountDetails.phone ? 'cursor-pointer group/tel' : ''}
                  onClick={accountDetails.phone ? () => { window.location.href = `tel:${accountDetails.phone}`; } : undefined}
                >
                  <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">{t('mobile-number') || 'Mobile'}</p>
                  <p className={`text-xs font-semibold text-violet-700 group-hover/tel:text-violet-900 transition-colors`}>
                    {accountDetails.phone || '—'}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">{t('line-number') || 'Line No'}</p>
                  <p className="text-xs font-semibold text-slate-800">{accountDetails.lineNumber || '—'}</p>
                </div>
              </div>
            </div>

            {/* Address / GPS */}

            <div className="flex gap-2 py-1.5 border-b border-slate-100/70">
              <div className="w-6 h-6 rounded-md bg-slate-100 flex items-center justify-center flex-shrink-0 mt-0.5">
                <MapPin size={11} className="text-slate-500" />
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between gap-1.5">
                  <div className="flex items-center gap-1.5">
                    <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">{t('address-info') || 'Address & GPS'}</p>
                    {extractGpsCoords(accountDetails?.address) && (
                      <AddressMapPin address={accountDetails?.address} size={11} className="text-rose-500 hover:text-rose-700" />
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={handleUpdateCustomerGps}
                    disabled={isUpdatingGps}
                    title={t('search-nearby-cust') || "Pin current GPS coordinates to this customer's address"}
                    className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded border text-[8px] font-bold cursor-pointer transition-colors disabled:opacity-50 ${extractGpsCoords(accountDetails?.address)
                      ? 'bg-violet-50 hover:bg-violet-100 text-violet-600 border-violet-200'
                      : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-600 border-emerald-200'
                      }`}
                  >
                    <MapPin size={8} className={extractGpsCoords(accountDetails?.address) ? 'animate-pulse' : ''} />
                    {isUpdatingGps
                      ? t('saving') || 'Saving...'
                      : extractGpsCoords(accountDetails?.address)
                        ? t('Update Gps') || 'Update GPS'
                        : t('Add Gps') || 'Add GPS'
                    }
                  </button>
                </div>
                <div className="text-xs font-semibold text-slate-600 leading-normal max-h-[60px] overflow-y-auto pr-1 scrollbar-thin mt-0.5">
                  {renderAddressWithGpsLink(accountDetails?.address)}
                </div>
              </div>
            </div>


            <div className="flex gap-2 py-1.5 border-b border-slate-100/70">
              <div className="w-6 h-6 rounded-md bg-slate-100 flex items-center justify-center flex-shrink-0 mt-0.5">
                <Calendar size={11} className="text-slate-500" />
              </div>
              <div className="flex-1 grid grid-cols-2 gap-2">
                <div>
                  <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">{t('open-date') || 'Open Date'}</p>
                  <p className="text-xs font-semibold text-slate-800">{formatDate(accountDetails.openDate)}</p>
                </div>
                <div className="text-right">
                  <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">{t('close-date') || 'Close Date'}</p>
                  <p className="text-xs font-semibold text-slate-800">{closeDateStr}</p>
                </div>
              </div>
            </div>

            {/* Duration & Paid on this Date */}
            <div className="flex gap-2 py-1.5 border-b border-slate-100/70">
              <div className="w-6 h-6 rounded-md bg-slate-100 flex items-center justify-center flex-shrink-0 mt-0.5">
                <Clock size={11} className="text-slate-500" />
              </div>
              <div className="flex-1 grid grid-cols-2 gap-2 items-center">
                <div>
                  <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">{t('duration-age') || 'Duration'}</p>
                  <div className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md border text-[10px] font-bold font-mono transition-colors duration-300 ${isOverdue
                    ? 'bg-red-100 text-red-800 border-red-200'
                    : 'bg-emerald-100 text-emerald-800 border-emerald-200'
                    }`}>
                    <span>{getDuration(accountDetails.noOfDays)}</span>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">{t('dues-paid') || 'Dues Paid'}</p>
                  <p className="text-xs font-bold text-slate-800">
                    {paidDues}/{accountDetails.noOfDue ?? 0}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex gap-2 py-1.5 border-b border-slate-100/70">
              <div className="w-6 h-6 rounded-md bg-slate-100 flex items-center justify-center flex-shrink-0 mt-0.5">
                <Wallet size={11} className="text-slate-500" />
              </div>
              <div className="flex-1 grid grid-cols-2 gap-2">
                <div>
                  <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">{t('due-amt') || 'Due Amt'}</p>
                  <p className="text-xs font-bold text-violet-700">₹{fmt(accountDetails.dueAmount)}</p>
                </div>
                <div className="text-right">
                  <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">{t('paid-on-date') || 'Paid on this Date'}</p>
                  <p className={`text-xs font-bold ${Number(collectedAmount) > 0 ? 'text-emerald-600' : 'text-slate-400'}`}>
                    {Number(collectedAmount) > 0 ? `₹${fmt(collectedAmount)}` : t('no-entry') || 'No entry'}
                  </p>
                </div>
              </div>
            </div>

            {/* Weekly Payment Status Grid */}
            <div className="py-1.5">
              <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                {t('weekly-range', { start: dayjs(daysOfWeek[0].date).format('DD/MM'), end: dayjs(daysOfWeek[6].date).format('DD/MM') }) || `Weekly (${dayjs(daysOfWeek[0].date).format('DD/MM')} - ${dayjs(daysOfWeek[6].date).format('DD/MM')})`}
              </p>
              <div className="flex justify-between items-center bg-slate-50 px-2 py-1.5 rounded-lg border border-slate-100">
                {daysOfWeek.map((day, idx) => {
                  const dayCol = (accountDetails?.weeklyCollections || []).find((c) => c.date === day.date);
                  const isPaid = dayCol && (dayCol.amount ?? 0) > 0;

                  let circleClass = '';
                  let content = null;

                  if (day.isFuture) {
                    circleClass = 'bg-slate-100 text-slate-400';
                    content = <span className="text-[9px] font-bold select-none">-</span>;
                  } else if (isPaid) {
                    circleClass = 'bg-violet-600 text-white';
                    content = <span className="text-[7px] font-extrabold select-none truncate px-0.5">{dayCol.amount}</span>;
                  } else {
                    circleClass = 'bg-white text-rose-600 border border-rose-200';
                    content = (
                      <picture>
                        <source srcSet="https://fonts.gstatic.com/s/e/notoemoji/latest/1f642_200d_2194_fe0f/512.webp" type="image/webp" />
                        <img
                          src="https://fonts.gstatic.com/s/e/notoemoji/latest/1f642_200d_2194_fe0f/512.gif"
                          alt="🙂↔️"
                          className="w-4 h-4 object-contain select-none"
                        />
                      </picture>
                    );
                  }

                  return (
                    <div key={idx} className="flex flex-col items-center gap-1 flex-1">
                      <span className={`text-[9px] font-bold uppercase ${day.isToday ? 'text-violet-600 font-extrabold' : 'text-slate-400'}`}>
                        {day.dayLabel}
                      </span>
                      <div className={`w-6 h-6 rounded-full flex items-center justify-center transition-all ${circleClass}`}>
                        {content}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

          </div>

          {/* Collection input strip - Independent Cash & UPI Inputs */}
          <div className="border-t border-slate-200 bg-slate-50/60 px-3 pt-2 pb-2 space-y-1.5 flex-shrink-0">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <p className="text-[9px] font-bold text-emerald-700 uppercase tracking-wider mb-0.5 flex items-center gap-1">
                  <Wallet size={10} />
                  {t('cash') || 'CASH'}
                </p>
                <div className="relative">
                  <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-500">₹</span>
                  <input
                    type="number"
                    value={cashAmount}
                    onChange={(e) => onCashAmountChange?.(e.target.value)}
                    onKeyDown={(e) => ['e', 'E', '+', '-'].includes(e.key) && e.preventDefault()}
                    onWheel={(e) => e.target.blur()}
                    placeholder="0.00"
                    min="0"
                    step="0.01"
                    className="w-full pl-6 pr-2 py-1.5 text-sm font-bold text-slate-800 bg-white border border-emerald-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-400/40 focus:border-emerald-400 transition-all"
                  />
                </div>
              </div>

              <div>
                <p className="text-[9px] font-bold text-violet-700 uppercase tracking-wider mb-0.5 flex items-center gap-1">
                  <CreditCard size={10} />
                  {t('upi') || 'UPI'}
                </p>
                <div className="relative">
                  <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-500">₹</span>
                  <input
                    type="number"
                    value={upiAmount}
                    onChange={(e) => onUpiAmountChange?.(e.target.value)}
                    onKeyDown={(e) => ['e', 'E', '+', '-'].includes(e.key) && e.preventDefault()}
                    onWheel={(e) => e.target.blur()}
                    placeholder="0.00"
                    min="0"
                    step="0.01"
                    className="w-full pl-6 pr-2 py-1.5 text-sm font-bold text-slate-800 bg-white border border-violet-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-violet-400/40 focus:border-violet-400 transition-all"
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between px-2.5 py-1 rounded-lg bg-white border border-slate-200">
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] font-bold text-slate-500 uppercase">Total:</span>
                <span className="text-xs font-extrabold text-slate-900">
                  ₹{fmt(totalCollectionAmount || 0)}
                </span>
                {Number(collectedAmount) > 0 && (
                  <span
                    className={`text-[9px] font-bold px-1.5 py-0.5 rounded border ${paymentMode === 'SPLIT'
                      ? 'bg-purple-50 text-purple-700 border-purple-200'
                      : paymentMode === 'UPI'
                        ? 'bg-blue-50 text-blue-700 border-blue-200'
                        : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      }`}
                  >
                    {t('paid-badge') || 'PAID'}
                  </span>
                )}
              </div>
              <span
                className={`text-[9px] font-extrabold px-2 py-0.5 rounded uppercase border ${paymentMode === 'SPLIT'
                  ? 'bg-purple-100 text-purple-700 border-purple-300'
                  : paymentMode === 'UPI'
                    ? 'bg-blue-100 text-blue-700 border-blue-300'
                    : 'bg-emerald-100 text-emerald-700 border-emerald-300'
                  }`}
              >
                {paymentMode}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Floating Save button */}
      {accountDetails && (
        <div className="mt-3 flex justify-center">
          <button
            type="button"
            onClick={onSave}
            disabled={isSaving || isSearching}
            title={t('save-collection') || "Save Collection"}
            className="w-14 h-14 rounded-full bg-gradient-to-br from-violet-600 to-indigo-700 text-white shadow-xl shadow-violet-500/40 flex items-center justify-center hover:shadow-violet-500/60 hover:scale-105 active:scale-95 transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
          >
            {isSaving ? (
              <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <CheckCircle2 size={26} />
            )}
          </button>
        </div>
      )}

      <style>{`
        @keyframes slideInLeft {
          from { opacity: 0; transform: translateX(32px); }
          to   { opacity: 1; transform: translateX(0); }
        }
        @keyframes slideInRight {
          from { opacity: 0; transform: translateX(-32px); }
          to   { opacity: 1; transform: translateX(0); }
        }
        input[type="search"]::-webkit-search-decoration,
        input[type="search"]::-webkit-search-cancel-button,
        input[type="search"]::-webkit-search-results-button,
        input[type="search"]::-webkit-search-results-decoration {
          -webkit-appearance: none;
          display: none;
        }
      `}</style>
    </div>
  );
}
