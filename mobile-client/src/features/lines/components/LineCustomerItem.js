import React, { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import { Text, View, TouchableOpacity, Linking, Alert, ActivityIndicator } from 'react-native';
import { Phone, Edit, ChevronDown, MapPin, MapPinOff, ReceiptText, AlertTriangle, RotateCcw, PlusCircle } from 'lucide-react-native';
import Swipeable from 'react-native-gesture-handler/ReanimatedSwipeable';
import tw from 'twrnc';
import StatusBadge from '../../../shared/components/StatusBadge';
import { formatDateFull, formatCurrency, getDaysSinceOpen, getCurrentWeekDays } from '../../../shared/utils/dateUtils';
import { extractGpsCoords } from '../../../shared/utils/mapUtils';
import useTranslation from '../../../locales';

const DEFAULT_WEEK_DAYS = getCurrentWeekDays();
const formatWeekShort = (ds) => {
  const p = String(ds || '').split('-');
  return p.length >= 3 ? `${p[2]}/${p[1]}` : ds;
};
const DEFAULT_WEEK_RANGE_LABEL = `Weekly (${formatWeekShort(DEFAULT_WEEK_DAYS[0]?.date)} - ${formatWeekShort(DEFAULT_WEEK_DAYS[6]?.date)})`;

const LineCustomerItem = ({
  cust,
  filterTab,
  onOpenCustomer,
  onCollectClick,
  onEditClick,
  onCloseClick,
  onReopenClick,
  onRenewalClick,
  onQuickPay,
  onMarkNotPaid,
  onOpenHistoryModal,
  onAddGps,
  isDark,
  onSwipeableOpen,
  onSwipeableClose,
  swipeEnabled = true,
}) => {
  const { t, language } = useTranslation();
  const swipeableRef = useRef(null);
  const pendingActionRef = useRef(null);
  const closeFallbackTimerRef = useRef(null);
  const isSwipeOpenRef = useRef(false);
  const [showWeekly, setShowWeekly] = useState(false);
  const [isActionLoading, setIsActionLoading] = useState(false);
  const [isGpsLoading, setIsGpsLoading] = useState(false);

  const handlePhoneCall = (phone) => {
    swipeableRef.current?.close();
    if (phone) {
      Linking.openURL(`tel:${phone}`).catch(() => {
        Alert.alert('Call Customer', `Calling ${phone}`);
      });
    } else {
      Alert.alert('No Phone', 'No phone number available for this customer.');
    }
  };

  const flushPendingAction = () => {
    if (closeFallbackTimerRef.current) {
      clearTimeout(closeFallbackTimerRef.current);
      closeFallbackTimerRef.current = null;
    }
    const action = pendingActionRef.current;
    if (action) {
      pendingActionRef.current = null;
      action();
    }
  };

  const triggerCloseWithAction = (action) => {
    if (closeFallbackTimerRef.current) {
      clearTimeout(closeFallbackTimerRef.current);
      closeFallbackTimerRef.current = null;
    }
    if (!swipeableRef.current?.close || !isSwipeOpenRef.current) {
      action?.();
      return;
    }
    pendingActionRef.current = action;
    swipeableRef.current.close();
    closeFallbackTimerRef.current = setTimeout(() => {
      flushPendingAction();
    }, 180);
  };

  const handleSwipeCloseComplete = () => {
    isSwipeOpenRef.current = false;
    onSwipeableClose?.(swipeableRef.current);
    flushPendingAction();
  };

  const handleCollect = (mode = 'CASH') => {
    triggerCloseWithAction(() => onQuickPay(cust, cust.dueAmount, mode));
  };

  const handleNotPaidClick = () => {
    triggerCloseWithAction(() => onMarkNotPaid(cust));
  };

  useEffect(() => {
    pendingActionRef.current = null;
    isSwipeOpenRef.current = false;
    setShowWeekly(false);
    if (closeFallbackTimerRef.current) {
      clearTimeout(closeFallbackTimerRef.current);
      closeFallbackTimerRef.current = null;
    }
    swipeableRef.current?.reset?.();
    return () => {
      if (closeFallbackTimerRef.current) {
        clearTimeout(closeFallbackTimerRef.current);
        closeFallbackTimerRef.current = null;
      }
      pendingActionRef.current = null;
      isSwipeOpenRef.current = false;
    };
  }, [cust.id]);

  const handleSwipeOpen = useCallback(() => {
    isSwipeOpenRef.current = true;
    onSwipeableOpen?.(swipeableRef.current);
  }, [onSwipeableOpen]);

  // Left actions: Revealed when swiping RIGHT
  const renderLeftActions = () => {
    const isClosedAccount = Boolean(cust.isClosed || cust.accountStatus === 'CLOSED');
    if (isClosedAccount) return null;

    const isCashPaid = cust.status === 'PAID' && (cust.paymentMode || 'CASH').toUpperCase() === 'CASH';
    const isUpiPaid = cust.status === 'PAID' && ((cust.paymentMode || '').toUpperCase() === 'UPI' || (cust.paymentMode || '').toUpperCase() === 'ONLINE');

    return (
      <View style={[tw`flex-row h-full rounded-l-xl overflow-hidden`, { zIndex: 1, elevation: 0 }]}>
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
                {isCashPaid ? t('lines.cashPaid') : `${t('lines.cashDue')} (${cust.dueAmount})`}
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
                {isUpiPaid ? t('lines.upiPaid') : `${t('lines.upiDue')} (${cust.dueAmount})`}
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
              {t('lines.notPaid')}
            </Text>
          )}
        </TouchableOpacity>
      </View>
    );
  };

  // Right actions: Revealed when swiping LEFT
  const renderRightActions = () => {
    const isClosedAccount = Boolean(cust.isClosed || cust.accountStatus === 'CLOSED');
    if (isClosedAccount) {
      if (filterTab !== 'CLOSED') return null;

      return (
        <View style={[tw`flex-row h-full rounded-r-xl overflow-hidden`, { zIndex: 1, elevation: 0 }]}>
          <View style={tw`flex-col min-w-[85px]`}>
            {/* Top Half: REOPEN */}
            <TouchableOpacity
              style={tw`flex-1 bg-amber-600 justify-center items-center px-3 border-b border-amber-700/60`}
              onPress={() => {
                triggerCloseWithAction(() => {
                  onReopenClick?.(cust);
                });
              }}
              activeOpacity={0.8}
            >
              <RotateCcw color="#ffffff" size={13} />
              <Text style={tw`text-white text-[9px] font-black uppercase mt-0.5`}>
                {t('lines.reopen') || 'REOPEN'}
              </Text>
            </TouchableOpacity>

            {/* Bottom Half: RENEWAL */}
            <TouchableOpacity
              style={tw`flex-1 bg-teal-600 justify-center items-center px-3`}
              onPress={() => {
                triggerCloseWithAction(() => {
                  onRenewalClick?.(cust);
                });
              }}
              activeOpacity={0.8}
            >
              <PlusCircle color="#ffffff" size={13} />
              <Text style={tw`text-white text-[9px] font-black uppercase mt-0.5`}>
                {t('lines.renewalBadge') || 'RENEWAL'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      );
    }

    return (
      <View style={[tw`flex-row h-full rounded-r-xl overflow-hidden`, { zIndex: 1, elevation: 0 }]}>
        <TouchableOpacity
          style={tw`bg-emerald-800 justify-center items-center px-3 min-w-[70px]`}
          onPress={() => {
            triggerCloseWithAction(() => {
              if (onEditClick) {
                onEditClick(cust);
              } else {
                onCollectClick?.(cust);
              }
            });
          }}
        >
          <Edit color="#ffffff" size={15} />
          <Text style={tw`text-white text-[9px] font-bold mt-1 text-center uppercase`}>{t('lines.edit')}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={tw`bg-rose-700 justify-center items-center px-3 min-w-[70px]`}
          onPress={() => {
            triggerCloseWithAction(() => {
              onCloseClick?.(cust);
            });
          }}
        >
          <AlertTriangle color="#ffffff" size={15} />
          <Text style={tw`text-white text-[9px] font-bold mt-1 text-center uppercase`}>
            {t('lines.close')}
          </Text>
        </TouchableOpacity>
      </View>
    );
  };

  const totalLoan = (cust.loanAmount || 0);
  const totalPaid = cust.paidAmount !== undefined ? cust.paidAmount : (cust.status === 'PAID' ? cust.collectedAmount : 0);
  const balance = cust.balanceAmount !== undefined ? cust.balanceAmount : Math.max(0, totalLoan - totalPaid);

  const totalDues = cust.noOfDue || 10;
  const calculatedPaidDues = (cust.dueAmount > 0 && totalPaid > 0)
    ? Math.floor(totalPaid / cust.dueAmount)
    : (cust.status === 'PAID' || cust.collectedAmount > 0 ? 1 : 0);
  const paidDues = (cust.paidDuesCount !== undefined && cust.paidDuesCount > 0) ? cust.paidDuesCount : calculatedPaidDues;
  const openDate = cust.openDate || cust.open_date || cust.startDate || cust.loanDate || cust.createdAt || cust.customer?.openDate || cust.customer?.createdAt;
  const durationText = getDaysSinceOpen(openDate, language);

  const isClosed = cust.isClosed || cust.accountStatus === 'CLOSED';
  const isTransitioningToday = Boolean(cust.isTransitioningToday);
  const isNewlyOpenedToday = Boolean(cust.isNewlyOpenedToday);
  const isPaid = cust.status === 'PAID' || Number(cust.collectedAmount || 0) > 0;

  const hasGps = useMemo(
    () => Boolean(extractGpsCoords(cust.areaName || cust.address)),
    [cust.areaName, cust.address]
  );

  const collectionMap = useMemo(() => {
    if (!showWeekly) return {};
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
  }, [showWeekly, cust.collections, cust.weeklyCollections]);

  return (
    <Swipeable
      ref={swipeableRef}
      enabled={swipeEnabled}
      activeOffsetX={[-18, 18]}
      failOffsetY={[-12, 12]}
      containerStyle={[
        tw`mb-2.5 rounded-xl overflow-hidden`,
        cust.isClosed
          ? (isDark ? tw`bg-slate-800` : tw`bg-slate-100`)
          : (isDark ? tw`bg-slate-800` : tw`bg-white`),
      ]}
      childrenContainerStyle={[
        tw`rounded-xl overflow-hidden`,
        cust.isClosed
          ? (isDark ? tw`bg-slate-800` : tw`bg-slate-100`)
          : (isDark ? tw`bg-slate-800` : tw`bg-white`),
      ]}
      onSwipeableOpen={handleSwipeOpen}
      onSwipeableClose={handleSwipeCloseComplete}
      renderLeftActions={renderLeftActions}
      renderRightActions={renderRightActions}
      friction={1.35}
      leftThreshold={40}
      rightThreshold={40}
      overshootLeft={false}
      overshootRight={false}
      animationOptions={{ mass: 0.8, damping: 24, stiffness: 260, overshootClamping: true }}
    >
      <TouchableOpacity
        activeOpacity={0.85}
        delayPressIn={0}
        pressRetentionOffset={{ top: 12, left: 12, bottom: 12, right: 12 }}
        style={[
          tw`rounded-xl border p-3`,
          cust.isClosed
            ? (isDark ? tw`bg-slate-800 border-slate-700` : tw`bg-slate-100 border-slate-300`)
            : (isDark ? tw`bg-slate-800 border-slate-700` : tw`bg-white border-slate-200`),
          isClosed
            ? (isDark ? tw`border-l-4 border-l-slate-400` : tw`border-l-4 border-l-slate-500`)
            : isNewlyOpenedToday
              ? (isDark ? tw`border-l-4 border-l-emerald-400` : tw`border-l-4 border-l-emerald-500`)
              : null,
        ]}
        onPress={() => {
          const isClosedAcc = Boolean(cust.isClosed || cust.accountStatus === 'CLOSED');
          if (!isSwipeOpenRef.current) {
            if (isClosedAcc) {
              onOpenHistoryModal(cust);
            } else {
              onCollectClick(cust);
            }
            return;
          }
          triggerCloseWithAction(() => {
            if (isClosedAcc) {
              onOpenHistoryModal(cust);
            } else {
              onCollectClick(cust);
            }
          });
        }}
      >
        <View style={tw`flex-row justify-between items-start mb-2`}>
          <View style={tw`flex-1 mr-2`}>
            <View style={tw`flex-row items-center gap-1.5 flex-1 flex-wrap`}>
              <Text style={tw`text-[15px] font-extrabold ${cust.isClosed ? (isDark ? 'text-slate-400' : 'text-slate-600') : (isDark ? 'text-slate-100' : 'text-slate-900')} flex-shrink`} numberOfLines={1}>
                {cust.accountNo} - {cust.name}
              </Text>
              {!isClosed && isNewlyOpenedToday ? (
                <View style={tw`bg-emerald-50 dark:bg-emerald-950/60 px-1.5 py-0.5 rounded border border-emerald-300 dark:border-emerald-700`}>
                  <Text style={tw`text-[9px] font-black text-emerald-700 dark:text-emerald-300 uppercase tracking-wide`}>
                    {t('lines.newBadge') || 'NEW'}
                  </Text>
                </View>
              ) : null}
            </View>

            <View style={tw`flex-row items-center mt-1 flex-wrap gap-x-3 gap-y-0.5`}>
              {cust.customerCode ? (
                <Text style={tw`text-xs font-extrabold ${isDark ? 'text-sky-400' : 'text-sky-700'}`}>
                  {cust.customerCode}
                </Text>
              ) : null}
              <Text style={tw`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                {t('lines.date')}: {formatDateFull(openDate)}
              </Text>
              <Text style={tw`text-xs font-semibold ${cust.isClosed ? 'text-slate-400' : 'text-amber-600'}`}>
                {t('lines.age')}: {durationText}
              </Text>
              {cust._gpsDistance !== undefined && (
                <View style={tw`flex-row items-center bg-rose-500/10 px-1.5 py-0.5 rounded border border-rose-500/20`}>
                  <MapPin color="#f43f5e" size={10} style={tw`mr-0.5`} />
                  <Text style={tw`text-[10px] font-extrabold text-rose-500`}>
                    {cust._gpsDistance >= 1000 ? `${(cust._gpsDistance / 1000).toFixed(1)} km` : `${cust._gpsDistance}m`} {t('lines.away')}
                  </Text>
                </View>
              )}
            </View>
          </View>

          <View style={tw`items-end`}>
            <View style={tw`flex-row items-center gap-1.5 mb-1`}>
              <TouchableOpacity
                style={tw`w-8 h-8 rounded-full bg-amber-500 justify-center items-center shadow-sm`}
                onPress={() => {
                  swipeableRef.current?.close();
                  onOpenHistoryModal(cust);
                }}
              >
                <ReceiptText color="#ffffff" size={14} />
              </TouchableOpacity>

              {/* GPS Icon Button: MapPin=saved(green), MapPinOff=not saved(red) */}
              <TouchableOpacity
                disabled={isGpsLoading}
                onPress={() => {
                  swipeableRef.current?.close();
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

              <TouchableOpacity
                style={tw`w-8 h-8 rounded-full bg-sky-500 justify-center items-center shadow-sm`}
                onPress={() => handlePhoneCall(cust.phone)}
              >
                <Phone color="#ffffff" size={14} />
              </TouchableOpacity>
            </View>
            <Text style={tw`text-[11px] font-extrabold text-indigo-600`}>
              {t('lines.install')}: ₹{cust.dueAmount} ({paidDues}/{totalDues})
            </Text>
          </View>
        </View>

        <View style={tw`flex-row justify-between ${cust.isClosed ? (isDark ? 'bg-slate-900 border-slate-700' : 'bg-slate-200 border-slate-300') : (isDark ? 'bg-slate-900 border-slate-700' : 'bg-slate-50 border-slate-200')} rounded-md py-1.5 px-1.5 my-1.5 border`}>
          <View style={tw`flex-1 items-center border-r ${isDark ? 'border-slate-700' : 'border-slate-200'}`}>
            <Text style={tw`text-[10px] font-extrabold ${isDark ? 'text-slate-400' : 'text-slate-500'} uppercase`}>{t('lines.balance')}</Text>
            <Text style={tw`text-xs font-black text-rose-600`}>
              {formatCurrency(balance)}
            </Text>
          </View>

          <View style={tw`flex-1 items-center border-r ${isDark ? 'border-slate-700' : 'border-slate-200'}`}>
            <Text style={tw`text-[10px] font-extrabold ${isDark ? 'text-slate-400' : 'text-slate-500'} uppercase`}>{t('lines.totalPaid')}</Text>
            <Text style={tw`text-xs font-black text-indigo-600`}>
              {formatCurrency(totalPaid)}
            </Text>
          </View>

          <View style={tw`flex-1 items-center border-r ${isDark ? 'border-slate-700' : 'border-slate-200'}`}>
            <Text style={tw`text-[10px] font-extrabold ${isDark ? 'text-slate-400' : 'text-slate-500'} uppercase`}>{t('lines.totalLoan')}</Text>
            <Text style={tw`text-xs font-black ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>
              {formatCurrency(totalLoan)}
            </Text>
          </View>

          <View style={tw`flex-1 items-center`}>
            <Text style={tw`text-[10px] font-extrabold ${isDark ? 'text-slate-400' : 'text-slate-500'} uppercase`}>{t('lines.paidToday')}</Text>
            <Text style={tw`text-xs font-black ${cust.collectedAmount > 0 ? 'text-emerald-600' : 'text-slate-400'}`}>
              {cust.collectedAmount > 0 ? formatCurrency(cust.collectedAmount) : '₹0'}
            </Text>
          </View>
        </View>

        <View style={tw`pt-1 flex-row justify-between items-center min-h-[26px]`}>
          {!isClosed ? (
            <TouchableOpacity
              style={tw`flex-row items-center py-0.5`}
              onPress={() => {
                swipeableRef.current?.close();
                setShowWeekly(!showWeekly);
              }}
            >
              <Text style={tw`text-[9px] font-extrabold ${isDark ? 'text-indigo-400' : 'text-indigo-600'} uppercase mr-1`}>
                {DEFAULT_WEEK_RANGE_LABEL}
              </Text>
              <ChevronDown
                color={isDark ? "#818cf8" : "#4f46e5"}
                size={12}
                style={{ transform: [{ rotate: showWeekly ? '180deg' : '0deg' }] }}
              />
            </TouchableOpacity>
          ) : (
            <View style={tw`flex-row items-center py-0.5`}>
              <Text style={tw`text-[10px] font-bold ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                {cust.closedDate ? `${t('lines.closedDateLabel')}: ${formatDateFull(cust.closedDate)}` : t('lines.closedBadge')}
              </Text>
            </View>
          )}

          <View style={tw`flex-row items-center gap-1.5`}>
            {isPaid ? (() => {
              const rawCash = Number(cust.cashAmount || 0);
              const rawUpi = Number(cust.upiAmount || 0);
              const modeUpper = String(cust.paymentMode || '').toUpperCase();
              const isSplit = modeUpper === 'SPLIT' || (rawCash > 0 && rawUpi > 0);
              const isUpi = !isSplit && (modeUpper === 'UPI' || modeUpper === 'ONLINE' || modeUpper === 'BANK' || (rawUpi > 0 && rawCash === 0));
              const badgeStatus = isSplit ? 'SPLIT' : (isUpi ? 'PAID_UPI' : 'PAID_CASH');
              const badgeLabel = isSplit
                ? (rawCash > 0 || rawUpi > 0 ? `SPLIT (C:₹${rawCash} + U:₹${rawUpi})` : 'SPLIT')
                : `${t('lines.paidBadge')} (${isUpi ? 'UPI' : 'CASH'})`;

              return (
                <StatusBadge
                  status={badgeStatus}
                  label={badgeLabel}
                  isDark={isDark}
                />
              );
            })() : isClosed ? (
              <StatusBadge
                status="CLOSED"
                label={t('lines.closedBadge')}
                isDark={isDark}
              />
            ) : (
              <>
                {isNewlyOpenedToday && (
                  <StatusBadge
                    status="NEW"
                    label={t('lines.newBadge')}
                    isDark={isDark}
                  />
                )}
                <StatusBadge
                  status={cust.status}
                  label={cust.status === 'NOT PAID' ? t('lines.notPaid') : t('lines.pendingBadge')}
                  isDark={isDark}
                />
              </>
            )}
          </View>
        </View>

        {!isClosed && showWeekly && (
          <View style={tw`mt-1.5 p-2 ${isDark ? 'bg-slate-900/40 border-slate-700' : 'bg-slate-50 border-slate-200'} rounded-lg border`}>
            <View style={tw`flex-row justify-between items-center`}>
              {DEFAULT_WEEK_DAYS.map((day, idx) => {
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
};

const areEqual = (prevProps, nextProps) => {
  if (prevProps.isDark !== nextProps.isDark) return false;

  const prev = prevProps.cust;
  const next = nextProps.cust;
  const prevClosed = Boolean(prev?.isClosed || prev?.accountStatus === 'CLOSED');
  const nextClosed = Boolean(next?.isClosed || next?.accountStatus === 'CLOSED');
  if ((prevClosed || nextClosed) && (prevProps.filterTab === 'CLOSED') !== (nextProps.filterTab === 'CLOSED')) {
    return false;
  }
  if (prevProps.onReopenClick !== nextProps.onReopenClick) return false;
  if (prevProps.onRenewalClick !== nextProps.onRenewalClick) return false;
  if (prevProps.onCloseClick !== nextProps.onCloseClick) return false;

  if (prev === next) return true;
  if (!prev || !next) return false;

  return (
    prev.id === next.id &&
    prev.accountNo === next.accountNo &&
    prev.status === next.status &&
    prev.collectedAmount === next.collectedAmount &&
    prev.cashAmount === next.cashAmount &&
    prev.upiAmount === next.upiAmount &&
    prev.paymentMode === next.paymentMode &&
    prev.paidAmount === next.paidAmount &&
    prev.balanceAmount === next.balanceAmount &&
    prev.dueAmount === next.dueAmount &&
    prev.paidDuesCount === next.paidDuesCount &&
    prev.isClosed === next.isClosed &&
    prev.accountStatus === next.accountStatus &&
    prev.isRenewed === next.isRenewed &&
    prev._gpsDistance === next._gpsDistance &&
    prev.areaName === next.areaName &&
    prev.address === next.address &&
    prev.collections === next.collections &&
    prev.weeklyCollections === next.weeklyCollections
  );
};

export default React.memo(LineCustomerItem, areEqual);
