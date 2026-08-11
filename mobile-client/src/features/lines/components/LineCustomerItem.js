import React, { useState, useMemo, useRef } from 'react';
import { Text, View, TouchableOpacity, Linking, Alert, ActivityIndicator } from 'react-native';
import { Phone, Edit, ChevronDown, MapPin, MapPinOff, ReceiptText, AlertTriangle } from 'lucide-react-native';
import Swipeable from 'react-native-gesture-handler/Swipeable';
import tw from 'twrnc';
import StatusBadge from '../../../shared/components/StatusBadge';
import { formatDateFull, formatCurrency, getDaysSinceOpen, getCurrentWeekDays } from '../../../shared/utils/dateUtils';
import { extractGpsCoords } from '../../../shared/utils/mapUtils';

const LineCustomerItem = React.memo(({
  cust,
  onOpenCustomer,
  onCollectClick,
  onCloseClick,
  onQuickPay,
  onMarkNotPaid,
  onOpenHistoryModal,
  onAddGps,
  isDark,
  onSwipeableOpen,
}) => {
  const swipeableRef = useRef(null);
  const [showWeekly, setShowWeekly] = useState(false);
  const [isActionLoading, setIsActionLoading] = useState(false);
  const [isGpsLoading, setIsGpsLoading] = useState(false);

  const handlePhoneCall = (phone) => {
    if (phone) {
      Linking.openURL(`tel:${phone}`).catch(() => {
        Alert.alert('Call Customer', `Calling ${phone}`);
      });
    } else {
      Alert.alert('No Phone', 'No phone number available for this customer.');
    }
  };

  const handleCollect = async (mode = 'CASH') => {
    swipeableRef.current?.close();
    setIsActionLoading(true);
    try {
      await onQuickPay(cust, cust.dueAmount, mode);
    } finally {
      setIsActionLoading(false);
    }
  };

  const handleNotPaidClick = async () => {
    swipeableRef.current?.close();
    setIsActionLoading(true);
    try {
      await onMarkNotPaid(cust);
    } finally {
      setIsActionLoading(false);
    }
  };

  // Left actions: Revealed when swiping RIGHT
  const renderLeftActions = () => {
    const isCashPaid = cust.status === 'PAID' && (cust.paymentMode || 'CASH').toUpperCase() === 'CASH';
    const isUpiPaid = cust.status === 'PAID' && ((cust.paymentMode || '').toUpperCase() === 'UPI' || (cust.paymentMode || '').toUpperCase() === 'ONLINE');

    return (
      <View style={tw`flex-row mb-2 rounded-l-xl overflow-hidden`}>
        <View style={tw`flex-col min-w-[100px]`}>
          <TouchableOpacity
            style={tw`flex-1 ${isCashPaid ? 'bg-slate-400 opacity-60' : 'bg-emerald-600'} justify-center items-center px-2.5 border-b border-emerald-700/60`}
            onPress={() => handleCollect('CASH')}
            disabled={isActionLoading || isCashPaid}
          >
            {isActionLoading ? (
              <ActivityIndicator color="#ffffff" size="small" />
            ) : (
              <Text style={tw`text-white text-[9px] font-extrabold uppercase`}>
                {isCashPaid ? 'CASH (PAID)' : `CASH (${cust.dueAmount})`}
              </Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={tw`flex-1 ${isUpiPaid ? 'bg-slate-400 opacity-60' : 'bg-indigo-600'} justify-center items-center px-2.5`}
            onPress={() => handleCollect('UPI')}
            disabled={isActionLoading || isUpiPaid}
          >
            {isActionLoading ? (
              <ActivityIndicator color="#ffffff" size="small" />
            ) : (
              <Text style={tw`text-white text-[9px] font-extrabold uppercase`}>
                {isUpiPaid ? 'UPI (PAID)' : `UPI (${cust.dueAmount})`}
              </Text>
            )}
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          style={tw`bg-red-500 justify-center items-center px-3 min-w-[75px]`}
          onPress={handleNotPaidClick}
          disabled={isActionLoading}
        >
          {isActionLoading ? (
            <ActivityIndicator color="#ffffff" size="small" />
          ) : (
            <Text style={tw`text-white text-[9px] font-extrabold uppercase`}>
              NOT PAID
            </Text>
          )}
        </TouchableOpacity>
      </View>
    );
  };

  // Right actions: Revealed when swiping LEFT
  const renderRightActions = () => (
    <View style={tw`flex-row mb-2 rounded-r-xl overflow-hidden`}>
      <TouchableOpacity
        style={tw`bg-emerald-800 justify-center items-center px-3 min-w-[70px]`}
        onPress={() => {
          swipeableRef.current?.close();
          onCollectClick(cust);
        }}
      >
        <Edit color="#ffffff" size={15} />
        <Text style={tw`text-white text-[9px] font-bold mt-1 text-center uppercase`}>EDIT</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={tw`bg-rose-700 justify-center items-center px-3 min-w-[70px]`}
        onPress={() => {
          swipeableRef.current?.close();
          onCloseClick?.(cust);
        }}
      >
        <AlertTriangle color="#ffffff" size={15} />
        <Text style={tw`text-white text-[9px] font-bold mt-1 text-center uppercase`}>CLOSE</Text>
      </TouchableOpacity>
    </View>
  );

  const totalLoan = (cust.loanAmount || 0);
  const totalPaid = cust.paidAmount !== undefined ? cust.paidAmount : (cust.status === 'PAID' ? cust.collectedAmount : 0);
  const balance = cust.balanceAmount !== undefined ? cust.balanceAmount : Math.max(0, totalLoan - totalPaid);

  const totalDues = cust.noOfDue || 10;
  const calculatedPaidDues = (cust.dueAmount > 0 && totalPaid > 0)
    ? Math.floor(totalPaid / cust.dueAmount)
    : (cust.status === 'PAID' || cust.collectedAmount > 0 ? 1 : 0);
  const paidDues = (cust.paidDuesCount !== undefined && cust.paidDuesCount > 0) ? cust.paidDuesCount : calculatedPaidDues;
  const openDate = cust.openDate || cust.open_date || cust.startDate || cust.loanDate || cust.createdAt || cust.customer?.openDate || cust.customer?.createdAt;
  const durationText = getDaysSinceOpen(openDate, cust.noOfDays);

  const currentWeekDays = useMemo(() => getCurrentWeekDays(), []);
  const currentWeekRangeLabel = useMemo(() => {
    const fmt = (ds) => { const p = ds.split('-'); return `${p[2]}/${p[1]}`; };
    return `Weekly (${fmt(currentWeekDays[0].date)} - ${fmt(currentWeekDays[6].date)})`;
  }, [currentWeekDays]);

  const collectionMap = useMemo(() => {
    const map = {};
    const cols = cust.collections || cust.weeklyCollections || [];
    cols.forEach((c) => {
      const rawDate = c.collectionDate || c.date || c.createdAt;
      if (rawDate) {
        const dateStr = String(rawDate).split('T')[0];
        const amt = Number(c.collectedAmount !== undefined ? c.collectedAmount : (c.collectionAmount || c.amount || 0));
        map[dateStr] = (map[dateStr] || 0) + amt;
      }
    });
    return map;
  }, [cust.collections, cust.weeklyCollections]);

  return (
    <Swipeable
      ref={swipeableRef}
      onSwipeableWillOpen={() => onSwipeableOpen?.(swipeableRef.current)}
      renderLeftActions={renderLeftActions}
      renderRightActions={renderRightActions}
      friction={3}
      leftThreshold={10}
      rightThreshold={10}
      activeOffsetX={[-25, 25]}
      failOffsetY={[-15, 15]}
      overshootLeft={false}
      overshootRight={false}
    >
      <TouchableOpacity
        activeOpacity={0.9}
        style={tw`${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'} rounded-xl border p-3 mb-2.5 shadow-sm`}
        onPress={() => onCollectClick(cust)}
      >
        <View style={tw`flex-row justify-between items-start mb-2`}>
          <View style={tw`flex-1 mr-2`}>
            <Text style={tw`text-[15px] font-extrabold ${isDark ? 'text-slate-100' : 'text-slate-900'}`} numberOfLines={1}>
              {cust.accountNo} - {cust.name}
            </Text>

            <View style={tw`flex-row items-center mt-1 flex-wrap gap-x-3 gap-y-0.5`}>
              <Text style={tw`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                Open: {formatDateFull(openDate)}
              </Text>
              <Text style={tw`text-xs font-semibold text-amber-600`}>
                Age: {durationText}
              </Text>
              {cust._gpsDistance !== undefined && (
                <View style={tw`flex-row items-center bg-rose-500/10 px-1.5 py-0.5 rounded border border-rose-500/20`}>
                  <MapPin color="#f43f5e" size={10} style={tw`mr-0.5`} />
                  <Text style={tw`text-[10px] font-extrabold text-rose-500`}>
                    {cust._gpsDistance >= 1000 ? `${(cust._gpsDistance / 1000).toFixed(1)} km` : `${cust._gpsDistance}m`} away
                  </Text>
                </View>
              )}
            </View>
          </View>

          <View style={tw`items-end`}>
            <View style={tw`flex-row items-center gap-1.5 mb-1`}>
              <TouchableOpacity
                style={tw`w-8 h-8 rounded-full bg-amber-500 justify-center items-center shadow-sm`}
                onPress={() => onOpenHistoryModal(cust)}
              >
                <ReceiptText color="#ffffff" size={14} />
              </TouchableOpacity>

              {/* GPS Icon Button: MapPin=saved(green), MapPinOff=not saved(red) */}
              {(() => {
                const hasGps = !!extractGpsCoords(cust.areaName || cust.address);
                return (
                  <TouchableOpacity
                    disabled={isGpsLoading}
                    onPress={() => {
                      setIsGpsLoading(true);
                      onAddGps(cust, () => setIsGpsLoading(false));
                    }}
                    style={tw`w-8 h-8 rounded-full justify-center items-center ${hasGps ? 'bg-emerald-500' : 'bg-rose-500'} ${isGpsLoading ? 'opacity-70' : ''}`}
                  >
                    {isGpsLoading
                      ? <ActivityIndicator size="small" color="#ffffff" />
                      : hasGps
                        ? <MapPin color="#ffffff" size={15} />
                        : <MapPinOff color="#ffffff" size={15} />}
                  </TouchableOpacity>
                );
              })()}

              <TouchableOpacity
                style={tw`w-8 h-8 rounded-full bg-sky-500 justify-center items-center shadow-sm`}
                onPress={() => handlePhoneCall(cust.phone)}
              >
                <Phone color="#ffffff" size={14} />
              </TouchableOpacity>
            </View>
            <Text style={tw`text-[11px] font-extrabold text-indigo-600`}>
              Install: ₹{cust.dueAmount} ({paidDues}/{totalDues})
            </Text>
          </View>
        </View>

        <View style={tw`flex-row justify-between ${isDark ? 'bg-slate-900/60 border-slate-700' : 'bg-slate-50 border-slate-200'} rounded-md py-1.5 px-1.5 my-1.5 border`}>
          <View style={tw`flex-1 items-center border-r ${isDark ? 'border-slate-700' : 'border-slate-200'}`}>
            <Text style={tw`text-[10px] font-extrabold ${isDark ? 'text-slate-400' : 'text-slate-500'} uppercase`}>Balance</Text>
            <Text style={tw`text-xs font-black text-rose-600`}>
              {formatCurrency(balance)}
            </Text>
          </View>

          <View style={tw`flex-1 items-center border-r ${isDark ? 'border-slate-700' : 'border-slate-200'}`}>
            <Text style={tw`text-[10px] font-extrabold ${isDark ? 'text-slate-400' : 'text-slate-500'} uppercase`}>Total Paid</Text>
            <Text style={tw`text-xs font-black text-indigo-600`}>
              {formatCurrency(totalPaid)}
            </Text>
          </View>

          <View style={tw`flex-1 items-center border-r ${isDark ? 'border-slate-700' : 'border-slate-200'}`}>
            <Text style={tw`text-[10px] font-extrabold ${isDark ? 'text-slate-400' : 'text-slate-500'} uppercase`}>Total Loan</Text>
            <Text style={tw`text-xs font-black ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>
              {formatCurrency(totalLoan)}
            </Text>
          </View>

          <View style={tw`flex-1 items-center`}>
            <Text style={tw`text-[10px] font-extrabold ${isDark ? 'text-slate-400' : 'text-slate-500'} uppercase`}>Paid Today</Text>
            <Text style={tw`text-xs font-black ${cust.collectedAmount > 0 ? 'text-emerald-600' : 'text-slate-400'}`}>
              {cust.collectedAmount > 0 ? formatCurrency(cust.collectedAmount) : '₹0'}
            </Text>
          </View>
        </View>

        <View style={tw`pt-1 border-t ${isDark ? 'border-white/5' : 'border-slate-100'} flex-row justify-between items-center`}>
          <TouchableOpacity
            style={tw`flex-row items-center py-0.5`}
            onPress={() => setShowWeekly(!showWeekly)}
          >
            <Text style={tw`text-[9px] font-extrabold ${isDark ? 'text-indigo-400' : 'text-indigo-600'} uppercase mr-1`}>
              {currentWeekRangeLabel}
            </Text>
            <ChevronDown
              color={isDark ? "#818cf8" : "#4f46e5"}
              size={12}
              style={{ transform: [{ rotate: showWeekly ? '180deg' : '0deg' }] }}
            />
          </TouchableOpacity>

          <StatusBadge
            status={cust.status}
            label={cust.status === 'PAID' ? `PAID (${cust.paymentMode || 'CASH'})` : 'PENDING'}
          />
        </View>

        {showWeekly && (
          <View style={tw`mt-1.5 p-2 ${isDark ? 'bg-slate-900/40 border-slate-700' : 'bg-slate-50 border-slate-200'} rounded-lg border`}>
            <View style={tw`flex-row justify-between items-center`}>
              {currentWeekDays.map((day, idx) => {
                const isTodayPaid = day.isToday && cust.collectedAmount > 0;
                const mapAmt = collectionMap[day.date] || 0;
                const amt = isTodayPaid ? cust.collectedAmount : mapAmt;
                const isPaid = amt > 0;

                return (
                  <View key={idx} style={tw`flex-1 items-center gap-1`}>
                    <Text style={tw`text-[9px] font-extrabold uppercase ${day.isToday ? 'text-indigo-600 font-black' : (isDark ? 'text-slate-400' : 'text-slate-500')}`}>
                      {day.dayLabel}
                    </Text>
                    <View style={tw`w-6 h-6 rounded-full justify-center items-center ${day.isFuture
                      ? (isDark ? 'bg-slate-800' : 'bg-slate-100')
                      : isPaid
                        ? 'bg-indigo-600'
                        : (isDark ? 'bg-slate-800 border border-rose-900/40' : 'bg-white border border-rose-200')
                      }`}>
                      <Text style={tw`text-[8px] font-black ${day.isFuture ? (isDark ? 'text-slate-600' : 'text-slate-300') : isPaid ? 'text-white' : 'text-rose-500'}`}>
                        {day.isFuture ? '-' : isPaid ? `${amt}` : '0'}
                      </Text>
                    </View>
                  </View>
                );
              })}
            </View>
          </View>
        )}
      </TouchableOpacity>
    </Swipeable>
  );
});

export default LineCustomerItem;
