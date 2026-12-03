import React, { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import { TripOffer } from '../api/types';
import {
  addDays,
  AIRLINE_MAP,
  AIRPORT_MAP,
  AIRPORTS,
  formatIsoDate,
  formatShortDate,
  getAirportCity,
} from '../constants/aviation';
import { useTheme } from '../theme/ThemeProvider';
import { cardShadow, SPRING_SNAPPY, tabularNums } from '../theme/tokens';
import { RollingPrice } from './RollingPrice';

interface RouteStripCardProps {
  origin: string;
  destination: string;
  date: string;
  lowestOffer: TripOffer | null;
  offerCount: number;
  onChangeOrigin: (code: string) => void;
  onChangeDestination: (code: string) => void;
  onSwap: () => void;
  onChangeDate: (iso: string) => void;
  onWatchLowest: (offer: TripOffer) => void;
}

export function RouteStripCard({
  origin,
  destination,
  date,
  lowestOffer,
  offerCount,
  onChangeOrigin,
  onChangeDestination,
  onSwap,
  onChangeDate,
  onWatchLowest,
}: RouteStripCardProps) {
  const { palette } = useTheme();
  const [pickerTarget, setPickerTarget] = useState<'origin' | 'destination' | 'date' | null>(null);
  const rotation = useSharedValue(0);

  const swapAnimStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotation.value}deg` }],
  }));

  const handleSwap = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    rotation.set(withSpring(rotation.get() + 180, SPRING_SNAPPY));
    onSwap();
  };

  const upcomingDates = Array.from({ length: 21 }, (_, idx) =>
    formatIsoDate(addDays(new Date(), idx + 1))
  );

  const originAirport = AIRPORT_MAP[origin]?.airport ?? '';
  const destAirport = AIRPORT_MAP[destination]?.airport ?? '';
  const lowestAirline = lowestOffer
    ? AIRLINE_MAP[lowestOffer.carrier_code]?.shortName ?? lowestOffer.carrier_name
    : null;

  return (
    <>
      <View
        style={[
          styles.heroCard,
          cardShadow(palette),
          {
            backgroundColor: palette.surface,
            borderColor: palette.border,
          },
        ]}
      >
        {/* Top Row: Date + Offer Count */}
        <View style={styles.topMetaRow}>
          <Pressable
            onPress={() => {
              Haptics.selectionAsync();
              setPickerTarget('date');
            }}
            style={[styles.datePill, { backgroundColor: palette.surfaceMuted }]}
          >
            <Ionicons name="calendar-outline" size={13} color={palette.textSecondary} />
            <Text style={[styles.datePillText, tabularNums, { color: palette.text }]}>
              {formatShortDate(date)}
            </Text>
            <Ionicons name="chevron-down" size={12} color={palette.textMuted} />
          </Pressable>

          <Text style={[styles.countText, tabularNums, { color: palette.textMuted }]}>
            {offerCount > 0 ? `${offerCount} 个含税直飞` : '暂无航班'}
          </Text>
        </View>

        {/* Flighty Great-Circle Route Arc */}
        <View style={styles.routeMain}>
          <Pressable
            style={styles.endpointLeft}
            onPress={() => {
              Haptics.selectionAsync();
              setPickerTarget('origin');
            }}
          >
            <Text style={[styles.iata, tabularNums, { color: palette.text }]}>{origin}</Text>
            <Text style={[styles.city, { color: palette.textSecondary }]} numberOfLines={1}>
              {getAirportCity(origin)} {originAirport}
            </Text>
          </Pressable>

          <View style={styles.arcCenter}>
            <Svg width={116} height={38} viewBox="0 0 116 38">
              <Path
                d="M 8 30 Q 58 -2 108 30"
                stroke={palette.borderStrong}
                strokeWidth={1.4}
                strokeDasharray="3 4"
                fill="none"
              />
              <Circle cx={8} cy={30} r={3} fill={palette.radarArc} />
              <Circle cx={108} cy={30} r={3} fill={palette.text} />
            </Svg>

            <Pressable
              onPress={handleSwap}
              hitSlop={12}
              style={[
                styles.swapFloat,
                {
                  backgroundColor: palette.surface,
                  borderColor: palette.border,
                },
              ]}
            >
              <Animated.View style={swapAnimStyle}>
                <Ionicons name="airplane" size={14} color={palette.radarArc} />
              </Animated.View>
            </Pressable>
          </View>

          <Pressable
            style={styles.endpointRight}
            onPress={() => {
              Haptics.selectionAsync();
              setPickerTarget('destination');
            }}
          >
            <Text style={[styles.iata, tabularNums, { color: palette.text }]}>{destination}</Text>
            <Text style={[styles.city, { color: palette.textSecondary }]} numberOfLines={1}>
              {getAirportCity(destination)} {destAirport}
            </Text>
          </Pressable>
        </View>

        {/* Hero Lowest All-In Price Readout */}
        {lowestOffer && (
          <View style={[styles.heroFooter, { borderTopColor: palette.hairline }]}>
            <View>
              <View style={styles.heroPriceLabelRow}>
                <Text style={[styles.heroPriceLabel, { color: palette.textMuted }]}>
                  当前最低含税 · 含机建燃油
                </Text>
              </View>
              <View style={styles.heroPriceRow}>
                <RollingPrice
                  value={lowestOffer.total_price}
                  fontSize={36}
                  color={palette.text}
                  currencyColor={palette.textMuted}
                />
                <Text style={[styles.heroCarrier, tabularNums, { color: palette.textSecondary }]}>
                  {lowestAirline} {lowestOffer.flight_no}
                </Text>
              </View>
            </View>

            <Pressable
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                onWatchLowest(lowestOffer);
              }}
              style={[styles.heroWatchBtn, { backgroundColor: palette.accent }]}
            >
              <Ionicons name="notifications-outline" size={14} color={palette.accentText} />
              <Text style={[styles.heroWatchText, { color: palette.accentText }]}>蹲守</Text>
            </Pressable>
          </View>
        )}
      </View>

      {/* Apple-Style Bottom Sheet Picker */}
      <Modal
        visible={pickerTarget !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setPickerTarget(null)}
      >
        <Pressable style={styles.backdrop} onPress={() => setPickerTarget(null)}>
          <Pressable
            style={[
              styles.sheet,
              { backgroundColor: palette.surfaceElevated, borderColor: palette.border },
            ]}
            onPress={() => {}}
          >
            <View style={styles.sheetHandleWrap}>
              <View style={[styles.sheetHandle, { backgroundColor: palette.borderStrong }]} />
            </View>
            <View style={styles.sheetHeader}>
              <Text style={[styles.sheetTitle, { color: palette.text }]}>
                {pickerTarget === 'origin'
                  ? '选择出发机场'
                  : pickerTarget === 'destination'
                    ? '选择到达机场'
                    : '选择出发日期'}
              </Text>
              <Pressable onPress={() => setPickerTarget(null)} hitSlop={12}>
                <Ionicons name="close" size={20} color={palette.textMuted} />
              </Pressable>
            </View>

            <ScrollView style={styles.sheetList} showsVerticalScrollIndicator={false}>
              {pickerTarget === 'date'
                ? upcomingDates.map((iso) => {
                    const active = iso === date;
                    return (
                      <Pressable
                        key={iso}
                        style={[
                          styles.optionRow,
                          {
                            borderBottomColor: palette.hairline,
                            backgroundColor: active ? palette.accentSoft : 'transparent',
                          },
                        ]}
                        onPress={() => {
                          Haptics.selectionAsync();
                          onChangeDate(iso);
                          setPickerTarget(null);
                        }}
                      >
                        <Text
                          style={[
                            styles.optionPrimary,
                            tabularNums,
                            { color: active ? palette.radarArc : palette.text },
                          ]}
                        >
                          {formatShortDate(iso)}
                        </Text>
                        <Text
                          style={[styles.optionSecondary, tabularNums, { color: palette.textMuted }]}
                        >
                          {iso}
                        </Text>
                      </Pressable>
                    );
                  })
                : AIRPORTS.map((ap) => {
                    const active =
                      (pickerTarget === 'origin' && ap.code === origin) ||
                      (pickerTarget === 'destination' && ap.code === destination);
                    const disabled =
                      (pickerTarget === 'origin' && ap.code === destination) ||
                      (pickerTarget === 'destination' && ap.code === origin);
                    return (
                      <Pressable
                        key={ap.code}
                        disabled={disabled}
                        style={[
                          styles.optionRow,
                          {
                            borderBottomColor: palette.hairline,
                            backgroundColor: active ? palette.accentSoft : 'transparent',
                            opacity: disabled ? 0.35 : 1,
                          },
                        ]}
                        onPress={() => {
                          Haptics.selectionAsync();
                          if (pickerTarget === 'origin') onChangeOrigin(ap.code);
                          else onChangeDestination(ap.code);
                          setPickerTarget(null);
                        }}
                      >
                        <View style={styles.optionLeft}>
                          <Text
                            style={[
                              styles.optionCode,
                              tabularNums,
                              { color: active ? palette.radarArc : palette.text },
                            ]}
                          >
                            {ap.code}
                          </Text>
                          <Text style={[styles.optionPrimary, { color: palette.text }]}>
                            {ap.city}
                          </Text>
                        </View>
                        <Text style={[styles.optionSecondary, { color: palette.textMuted }]}>
                          {ap.airport}
                        </Text>
                      </Pressable>
                    );
                  })}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  heroCard: {
    marginHorizontal: 18,
    borderRadius: 24,
    borderWidth: 1,
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 18,
  },
  topMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 18,
  },
  datePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
  },
  datePillText: {
    fontSize: 12,
    fontWeight: '600',
  },
  countText: {
    fontSize: 12,
    fontWeight: '500',
  },
  routeMain: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 18,
  },
  endpointLeft: {
    flex: 1,
    alignItems: 'flex-start',
  },
  endpointRight: {
    flex: 1,
    alignItems: 'flex-end',
  },
  iata: {
    fontSize: 32,
    fontWeight: '800',
    letterSpacing: -0.6,
  },
  city: {
    fontSize: 12,
    fontWeight: '500',
    marginTop: 2,
  },
  arcCenter: {
    width: 116,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  swapFloat: {
    position: 'absolute',
    top: 2,
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroFooter: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 16,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  heroPriceLabelRow: {
    marginBottom: 4,
  },
  heroPriceLabel: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.2,
  },
  heroPriceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 10,
  },
  heroCarrier: {
    fontSize: 12,
    fontWeight: '600',
  },
  heroWatchBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 999,
  },
  heroWatchText: {
    fontSize: 13,
    fontWeight: '700',
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.38)',
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    borderWidth: 1,
    maxHeight: '64%',
    paddingBottom: 28,
  },
  sheetHandleWrap: {
    alignItems: 'center',
    paddingTop: 10,
  },
  sheetHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 22,
    paddingVertical: 14,
  },
  sheetTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  sheetList: {
    paddingHorizontal: 14,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderRadius: 12,
  },
  optionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  optionCode: {
    fontSize: 16,
    fontWeight: '800',
    width: 44,
  },
  optionPrimary: {
    fontSize: 15,
    fontWeight: '600',
  },
  optionSecondary: {
    fontSize: 12,
  },
});
