import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import { TransportType, TripOffer } from '../api/types';
import {
  addDays,
  AIRLINE_MAP,
  AIRPORT_MAP,
  AIRPORT_REGION_LABELS,
  AirportRegion,
  AIRPORTS,
  formatCompactMD,
  formatIsoDate,
  formatShortDate,
  getAirportCity,
  isSameAirportCity,
  parseIsoDate,
} from '../constants/aviation';
import {
  getRailCity,
  getRailStationName,
  RAIL_STATIONS,
  TRAIN_TYPE_MAP,
} from '../constants/rail';
import { useTheme } from '../theme/ThemeProvider';
import { cardShadow, SPRING_SNAPPY, tabularNums } from '../theme/tokens';
import { RollingPrice } from './RollingPrice';
import { SpringSheet } from './SpringSheet';

interface RouteStripCardProps {
  transportType: TransportType;
  origin: string;
  destination: string;
  date: string;
  isRoundTrip: boolean;
  returnDate: string;
  lowestOffer: TripOffer | null;
  lowestDisplayPrice: number | null;
  offerCount: number;
  onChangeOrigin: (code: string) => void;
  onChangeDestination: (code: string) => void;
  onSwap: () => void;
  onChangeDate: (iso: string) => void;
  onToggleRoundTrip: (next: boolean) => void;
  onChangeReturnDate: (iso: string) => void;
  onWatchLowest: (offer: TripOffer) => void;
  onOpenDateCalendar?: () => void;
}

export function RouteStripCard({
  transportType,
  origin,
  destination,
  date,
  isRoundTrip,
  returnDate,
  lowestOffer,
  lowestDisplayPrice,
  offerCount,
  onChangeOrigin,
  onChangeDestination,
  onSwap,
  onChangeDate,
  onToggleRoundTrip,
  onChangeReturnDate,
  onWatchLowest,
  onOpenDateCalendar,
}: RouteStripCardProps) {
  const { palette } = useTheme();
  const [pickerTarget, setPickerTarget] = useState<'origin' | 'destination' | 'date' | 'returnDate' | null>(null);
  const [airportQuery, setAirportQuery] = useState('');
  const [airportRegion, setAirportRegion] = useState<'popular' | AirportRegion>('popular');
  const rotation = useSharedValue(0);
  const isTrain = transportType === 'train';

  const closePicker = () => {
    setPickerTarget(null);
    setAirportQuery('');
  };

  const regionTabs: ('popular' | AirportRegion)[] = [
    'popular',
    'domestic',
    'hmt',
    'jp_kr',
    'sea',
    'europe_me',
    'americas_oceania',
  ];

  const filteredAirports = useMemo(() => {
    const q = airportQuery.trim().toLowerCase();
    if (q) {
      return AIRPORTS.filter(
        (ap) =>
          ap.code.toLowerCase().includes(q) ||
          ap.city.toLowerCase().includes(q) ||
          ap.airport.toLowerCase().includes(q) ||
          ap.pinyin.toLowerCase().includes(q)
      );
    }
    if (airportRegion === 'popular') {
      return AIRPORTS.filter((ap) => ap.popular);
    }
    return AIRPORTS.filter((ap) => ap.region === airportRegion);
  }, [airportQuery, airportRegion]);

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
  const returnDates = Array.from({ length: 14 }, (_, idx) =>
    formatIsoDate(addDays(parseIsoDate(date), idx + 1))
  );

  const originSub = isTrain
    ? `${getRailCity(origin)} ${getRailStationName(origin)}`
    : `${getAirportCity(origin)} ${AIRPORT_MAP[origin]?.airport ?? ''}`;
  const destSub = isTrain
    ? `${getRailCity(destination)} ${getRailStationName(destination)}`
    : `${getAirportCity(destination)} ${AIRPORT_MAP[destination]?.airport ?? ''}`;
  const lowestCarrier = lowestOffer
    ? isTrain
      ? TRAIN_TYPE_MAP[lowestOffer.carrier_code]?.shortName ?? lowestOffer.carrier_name
      : AIRLINE_MAP[lowestOffer.carrier_code]?.shortName ?? lowestOffer.carrier_name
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
        {/* Top Row: Trip Type + Date(s) */}
        <View style={styles.topMetaRow}>
          <View style={[styles.tripToggle, { backgroundColor: palette.surfaceMuted }]}>
            <Pressable
              onPress={() => {
                if (isRoundTrip) {
                  Haptics.selectionAsync();
                  onToggleRoundTrip(false);
                }
              }}
              style={[
                styles.tripBtn,
                !isRoundTrip && { backgroundColor: palette.surface },
              ]}
            >
              <Text
                style={[
                  styles.tripBtnText,
                  { color: !isRoundTrip ? palette.text : palette.textMuted },
                ]}
              >
                单程
              </Text>
            </Pressable>
            <Pressable
              onPress={() => {
                if (!isRoundTrip) {
                  Haptics.selectionAsync();
                  onToggleRoundTrip(true);
                }
              }}
              style={[
                styles.tripBtn,
                isRoundTrip && { backgroundColor: palette.surface },
              ]}
            >
              <Text
                style={[
                  styles.tripBtnText,
                  { color: isRoundTrip ? palette.text : palette.textMuted },
                ]}
              >
                往返
              </Text>
            </Pressable>
          </View>

          <View style={styles.datesRight}>
            <Pressable
              onPress={() => {
                Haptics.selectionAsync();
                if (onOpenDateCalendar) {
                  onOpenDateCalendar();
                } else {
                  setPickerTarget('date');
                }
              }}
              style={[styles.datePill, { backgroundColor: palette.surfaceMuted }]}
            >
              <Text style={[styles.datePillText, tabularNums, { color: palette.text }]}>
                {isRoundTrip ? `去 ${formatCompactMD(date)}` : formatShortDate(date)}
              </Text>
            </Pressable>

            {isRoundTrip && (
              <Pressable
                onPress={() => {
                  Haptics.selectionAsync();
                  setPickerTarget('returnDate');
                }}
                style={[styles.datePill, { backgroundColor: palette.surfaceMuted }]}
              >
                <Text style={[styles.datePillText, tabularNums, { color: palette.radarArc }]}>
                  返 {formatCompactMD(returnDate)}
                </Text>
              </Pressable>
            )}
          </View>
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
            <Text style={[styles.iata, tabularNums, { color: palette.text }]}>
              {isTrain ? getRailCity(origin) : origin}
            </Text>
            <Text style={[styles.city, { color: palette.textSecondary }]} numberOfLines={1}>
              {originSub}
            </Text>
          </Pressable>

          <View style={styles.arcCenter}>
            <Svg width={108} height={38} viewBox="0 0 108 38">
              <Path
                d={isTrain ? 'M 8 22 L 100 22' : 'M 8 30 Q 54 -2 100 30'}
                stroke={palette.borderStrong}
                strokeWidth={1.5}
                strokeDasharray="3 4"
                fill="none"
              />
              <Circle cx={8} cy={isTrain ? 22 : 30} r={3} fill={palette.radarArc} />
              <Circle cx={100} cy={isTrain ? 22 : 30} r={3} fill={palette.text} />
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
                <Ionicons
                  name={isTrain ? 'train' : isRoundTrip ? 'swap-horizontal' : 'airplane'}
                  size={14}
                  color={palette.radarArc}
                />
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
            <Text style={[styles.iata, tabularNums, { color: palette.text }]}>
              {isTrain ? getRailCity(destination) : destination}
            </Text>
            <Text style={[styles.city, { color: palette.textSecondary }]} numberOfLines={1}>
              {destSub}
            </Text>
          </Pressable>
        </View>

        {/* Hero Lowest All-In Price Readout */}
        {lowestOffer && lowestDisplayPrice !== null && (
          <View style={[styles.heroFooter, { borderTopColor: palette.hairline }]}>
            <View>
              <Text style={[styles.heroPriceLabel, { color: palette.textMuted }]}>
                {isTrain
                  ? `${isRoundTrip ? '往返' : '单程'}铁路直达 · 无附加费 · ${offerCount} 趟车次`
                  : `${isRoundTrip ? '往返' : '单程'}最低含税 · 含机建燃油 · ${offerCount} 条直飞`}
              </Text>
              <View style={styles.heroPriceRow}>
                <RollingPrice
                  value={lowestDisplayPrice}
                  fontSize={34}
                  color={palette.text}
                  currencyColor={palette.textMuted}
                />
                <Text style={[styles.heroCarrier, tabularNums, { color: palette.textSecondary }]}>
                  {lowestCarrier} {lowestOffer.flight_no}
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

      {/* Phone-Framed Reanimated Spring Picker */}
      <SpringSheet
        visible={pickerTarget !== null}
        onClose={closePicker}
        maxHeightPercent={0.76}
      >
        <View style={styles.sheetHeader}>
          <Text style={[styles.sheetTitle, { color: palette.text }]}>
            {pickerTarget === 'origin'
              ? isTrain
                ? '选择出发高铁站'
                : '选择出发城市 / 机场'
              : pickerTarget === 'destination'
                ? isTrain
                  ? '选择到达高铁站'
                  : '选择到达城市 / 机场'
                : pickerTarget === 'returnDate'
                  ? '选择返程日期'
                  : '选择出发日期'}
          </Text>
          <Pressable onPress={closePicker} hitSlop={12}>
            <Ionicons name="close" size={20} color={palette.textMuted} />
          </Pressable>
        </View>

        {!isTrain && (pickerTarget === 'origin' || pickerTarget === 'destination') && (
          <View style={styles.airportFilterWrap}>
            <View
              style={[
                styles.airportSearchBox,
                { backgroundColor: palette.surfaceMuted, borderColor: palette.border },
              ]}
            >
              <Ionicons name="search" size={15} color={palette.textMuted} />
              <TextInput
                value={airportQuery}
                onChangeText={setAirportQuery}
                placeholder="搜城市 / 机场 / 拼音 / 三字码（如 曼谷 / BKK）"
                placeholderTextColor={palette.textMuted}
                autoCapitalize="none"
                autoCorrect={false}
                style={[styles.airportSearchInput, { color: palette.text }]}
              />
              {airportQuery.length > 0 && (
                <Pressable onPress={() => setAirportQuery('')} hitSlop={8}>
                  <Ionicons name="close-circle" size={16} color={palette.textMuted} />
                </Pressable>
              )}
            </View>

            {airportQuery.trim().length === 0 && (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.regionTabRow}
              >
                {regionTabs.map((key) => {
                  const active = airportRegion === key;
                  return (
                    <Pressable
                      key={key}
                      onPress={() => {
                        Haptics.selectionAsync();
                        setAirportRegion(key);
                      }}
                      style={[
                        styles.regionTab,
                        {
                          backgroundColor: active ? palette.text : palette.surfaceMuted,
                          borderColor: active ? palette.text : palette.border,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.regionTabText,
                          { color: active ? palette.bg : palette.textSecondary },
                        ]}
                      >
                        {AIRPORT_REGION_LABELS[key]}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            )}
          </View>
        )}

        <ScrollView
          style={styles.sheetList}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {pickerTarget === 'date' || pickerTarget === 'returnDate'
            ? (pickerTarget === 'returnDate' ? returnDates : upcomingDates).map((iso) => {
                const active = iso === (pickerTarget === 'returnDate' ? returnDate : date);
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
                      if (pickerTarget === 'returnDate') onChangeReturnDate(iso);
                      else onChangeDate(iso);
                      closePicker();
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
            : isTrain
              ? RAIL_STATIONS.map((st) => {
                  const active =
                    (pickerTarget === 'origin' && st.code === origin) ||
                    (pickerTarget === 'destination' && st.code === destination);
                  const disabled =
                    (pickerTarget === 'origin' && st.code === destination) ||
                    (pickerTarget === 'destination' && st.code === origin);
                  return (
                    <Pressable
                      key={st.code}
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
                        if (pickerTarget === 'origin') onChangeOrigin(st.code);
                        else onChangeDestination(st.code);
                        closePicker();
                      }}
                    >
                      <View style={styles.optionLeft}>
                        <Text
                          style={[
                            styles.optionPrimary,
                            { color: active ? palette.radarArc : palette.text },
                          ]}
                        >
                          {st.city}
                        </Text>
                        <Text style={[styles.optionSecondary, { color: palette.textMuted }]}>
                          {st.station}
                        </Text>
                      </View>
                      <Text style={[styles.optionSecondary, tabularNums, { color: palette.textMuted }]}>
                        {st.code}
                      </Text>
                    </Pressable>
                  );
                })
              : filteredAirports.length === 0
                ? (
                  <View style={styles.emptySearchWrap}>
                    <Text style={[styles.emptySearchText, { color: palette.textMuted }]}>
                      未找到匹配的城市或机场，试试输入三字码（如 BKK / LHR）
                    </Text>
                  </View>
                )
                : filteredAirports.map((ap) => {
                  const active =
                    (pickerTarget === 'origin' && ap.code === origin) ||
                    (pickerTarget === 'destination' && ap.code === destination);
                  const disabled =
                    (pickerTarget === 'origin' && isSameAirportCity(ap.code, destination)) ||
                    (pickerTarget === 'destination' && isSameAirportCity(ap.code, origin));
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
                        closePicker();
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
                        {ap.isCityGroup && (
                          <View style={[styles.cityGroupTag, { backgroundColor: palette.heroGlow }]}>
                            <Text style={[styles.cityGroupText, { color: palette.radarArc }]}>
                              同城多机场
                            </Text>
                          </View>
                        )}
                      </View>
                      <Text style={[styles.optionSecondary, { color: palette.textMuted }]}>
                        {ap.airport}
                      </Text>
                    </Pressable>
                  );
                })}
        </ScrollView>
      </SpringSheet>
    </>
  );
}

const styles = StyleSheet.create({
  heroCard: {
    marginHorizontal: 18,
    borderRadius: 24,
    borderWidth: 1,
    paddingHorizontal: 18,
    paddingTop: 14,
    paddingBottom: 16,
  },
  topMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
    gap: 8,
  },
  tripToggle: {
    flexDirection: 'row',
    borderRadius: 999,
    padding: 2,
  },
  tripBtn: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  tripBtnText: {
    fontSize: 11,
    fontWeight: '700',
  },
  datesRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  datePill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  datePillText: {
    fontSize: 12,
    fontWeight: '600',
  },
  routeMain: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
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
    fontSize: 31,
    fontWeight: '800',
    letterSpacing: -0.6,
  },
  city: {
    fontSize: 11,
    fontWeight: '500',
    marginTop: 2,
  },
  arcCenter: {
    width: 108,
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
    paddingTop: 14,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  heroPriceLabel: {
    fontSize: 11,
    fontWeight: '600',
    marginBottom: 3,
  },
  heroPriceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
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
    paddingVertical: 9,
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
    paddingVertical: 13,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderRadius: 12,
  },
  optionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  optionCode: {
    fontSize: 15,
    fontWeight: '800',
    width: 40,
  },
  optionPrimary: {
    fontSize: 14,
    fontWeight: '600',
  },
  cityGroupTag: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  cityGroupText: {
    fontSize: 10,
    fontWeight: '700',
  },
  optionSecondary: {
    fontSize: 11,
  },
  airportFilterWrap: {
    paddingHorizontal: 14,
    paddingBottom: 10,
    gap: 10,
  },
  airportSearchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  airportSearchInput: {
    flex: 1,
    fontSize: 13,
    padding: 0,
  },
  regionTabRow: {
    gap: 7,
    paddingRight: 8,
  },
  regionTab: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  regionTabText: {
    fontSize: 11,
    fontWeight: '700',
  },
  emptySearchWrap: {
    paddingVertical: 32,
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  emptySearchText: {
    fontSize: 12,
    textAlign: 'center',
  },
});
