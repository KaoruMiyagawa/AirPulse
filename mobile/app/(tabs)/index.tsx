import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  runOnJS,
  useAnimatedScrollHandler,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { TransportType, TripOffer } from '../../src/api/types';
import { AirVsRailCard } from '../../src/components/AirVsRailCard';
import { AirlineCapsules } from '../../src/components/AirlineCapsules';
import { BookingSheet, BookingTarget } from '../../src/components/BookingSheet';
import { DatePriceStrip } from '../../src/components/DatePriceStrip';
import { OfferCard } from '../../src/components/OfferCard';
import { PriceHeatmapSheet } from '../../src/components/PriceHeatmapSheet';
import { RADAR_TRIGGER_THRESHOLD, RadarScanner } from '../../src/components/RadarScanner';
import { RouteStripCard } from '../../src/components/RouteStripCard';
import { TrainTypeCapsules } from '../../src/components/TrainTypeCapsules';
import { addDays, AIRLINE_MAP, formatIsoDate, parseIsoDate } from '../../src/constants/aviation';
import { RAIL_STATION_MAP, SEAT_CLASSES, SeatClass } from '../../src/constants/rail';
import { useAppStore } from '../../src/store/AppStore';
import { SPRING_SETTLE } from '../../src/theme/motion';
import { useTheme } from '../../src/theme/ThemeProvider';
import { cardShadow } from '../../src/theme/tokens';
import { computeAirRailComparison, toRailCityCode } from '../../src/utils/airVsRail';

export default function RadarScreen() {
  const { palette, isDark, toggleLightDark } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const {
    isBackendOnline,
    searchFlights,
    addWatch,
    defaultOrigin,
    radarRouteRequest,
    clearRadarRouteRequest,
  } = useAppStore();

  const [transportType, setTransportType] = useState<TransportType>('flight');
  const [origin, setOrigin] = useState(defaultOrigin);
  const [destination, setDestination] = useState(() => (defaultOrigin === 'TYO' ? 'SHA' : 'TYO'));
  const [calendarOpen, setCalendarOpen] = useState(false);
  const lastFlightRoute = useRef({
    origin: defaultOrigin,
    destination: defaultOrigin === 'TYO' ? 'SHA' : 'TYO',
  });
  const lastTrainRoute = useRef({
    origin: RAIL_STATION_MAP[defaultOrigin] ? defaultOrigin : 'SHA',
    destination: defaultOrigin === 'BJS' ? 'SHA' : 'BJS',
  });

  useEffect(() => {
    setOrigin(defaultOrigin);
    setDestination((prev) => (prev === defaultOrigin ? (defaultOrigin === 'TYO' ? 'SHA' : 'TYO') : prev));
    lastFlightRoute.current.origin = defaultOrigin;
    if (RAIL_STATION_MAP[defaultOrigin]) {
      lastTrainRoute.current.origin = defaultOrigin;
      if (lastTrainRoute.current.destination === defaultOrigin) {
        lastTrainRoute.current.destination = defaultOrigin === 'BJS' ? 'SHA' : 'BJS';
      }
    }
  }, [defaultOrigin]);

  const [date, setDate] = useState(() => formatIsoDate(addDays(new Date(), 7)));
  const [isRoundTrip, setIsRoundTrip] = useState(false);
  const [returnDate, setReturnDate] = useState(() => formatIsoDate(addDays(new Date(), 11)));
  const [selectedCarriers, setSelectedCarriers] = useState<string[]>([]);
  const [includeCheckedBag, setIncludeCheckedBag] = useState(false);
  const [seatClass, setSeatClass] = useState<SeatClass>('second');
  const [offers, setOffers] = useState<TripOffer[]>([]);
  const [isScanning, setIsScanning] = useState(false);
  const [readyToRelease, setReadyToRelease] = useState(false);
  const [bookingTarget, setBookingTarget] = useState<BookingTarget | null>(null);

  const pullDistance = useSharedValue(0);
  const scrollY = useSharedValue(0);
  const thresholdCrossed = useSharedValue(false);

  const isTrain = transportType === 'train';
  const activeSeat = SEAT_CLASSES.find((s) => s.key === seatClass) ?? SEAT_CLASSES[0];
  const tripMultiplier = (isRoundTrip ? (isTrain ? 2.0 : 1.88) : 1) * (isTrain ? activeSeat.multiplier : 1);

  useEffect(() => {
    if (!radarRouteRequest) return;
    setTransportType(radarRouteRequest.transportType);
    setOrigin(radarRouteRequest.origin);
    setDestination(radarRouteRequest.destination);
    setDate(radarRouteRequest.date);
    setSelectedCarriers([]);
    clearRadarRouteRequest();
  }, [radarRouteRequest, clearRadarRouteRequest]);

  const airRailComparison = useMemo(
    () => computeAirRailComparison(origin, destination, date, isRoundTrip),
    [origin, destination, date, isRoundTrip]
  );

  const handleSwitchTransport = (next: TransportType) => {
    if (next === transportType) return;
    Haptics.selectionAsync();
    if (next === 'train') {
      lastFlightRoute.current = { origin, destination };
      const mappedOrigin = toRailCityCode(origin);
      const mappedDest = toRailCityCode(destination);
      if (mappedOrigin && mappedDest && mappedOrigin !== mappedDest) {
        setOrigin(mappedOrigin);
        setDestination(mappedDest);
      } else {
        setOrigin(lastTrainRoute.current.origin);
        setDestination(lastTrainRoute.current.destination);
      }
    } else {
      lastTrainRoute.current = { origin, destination };
      setOrigin(lastFlightRoute.current.origin);
      setDestination(lastFlightRoute.current.destination);
    }
    setSelectedCarriers([]);
    setTransportType(next);
  };

  const runScan = useCallback(
    async (
      mode = transportType,
      o = origin,
      d = destination,
      dt = date,
      carriers = selectedCarriers
    ) => {
      setIsScanning(true);
      try {
        const [{ result }] = await Promise.all([
          searchFlights({
            transport_type: mode,
            origin: o,
            destination: d,
            date: dt,
            airlines: carriers,
          }),
          new Promise((r) => setTimeout(r, 360)),
        ]);
        setOffers(result.offers);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      } finally {
        setIsScanning(false);
        setReadyToRelease(false);
      }
    },
    [transportType, origin, destination, date, selectedCarriers, searchFlights]
  );

  useEffect(() => {
    let cancelled = false;
    const loadOffers = async () => {
      const { result } = await searchFlights({
        transport_type: transportType,
        origin,
        destination,
        date,
        airlines: selectedCarriers,
      });
      if (cancelled) return;
      setOffers(result.offers);
    };
    void loadOffers();
    return () => {
      cancelled = true;
    };
  }, [transportType, origin, destination, date, selectedCarriers, searchFlights]);

  const rankedOffers = useMemo(() => {
    return offers
      .map((offer) => {
        const bagFee =
          !isTrain && includeCheckedBag
            ? (AIRLINE_MAP[offer.carrier_code]?.baggageAddonFee ?? 0)
            : 0;
        const displayPrice = Math.round((offer.total_price + bagFee) * tripMultiplier);
        return { offer, displayPrice };
      })
      .sort((a, b) => a.displayPrice - b.displayPrice);
  }, [offers, isTrain, includeCheckedBag, tripMultiplier]);

  const triggerThresholdHaptic = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setReadyToRelease(true);
  }, []);

  const resetReadyState = useCallback(() => {
    setReadyToRelease(false);
  }, []);

  const triggerPullScan = useCallback(() => {
    runScan();
  }, [runScan]);

  const scrollHandler = useAnimatedScrollHandler({
    onScroll: (e) => {
      scrollY.value = e.contentOffset.y;
    },
  });

  const pullGesture = Gesture.Pan()
    .activeOffsetY(14)
    .failOffsetX([-18, 18])
    .onUpdate((e) => {
      if (scrollY.value <= 2 && e.translationY > 0) {
        const damped = Math.min(120, e.translationY * 0.58);
        pullDistance.value = damped;
        if (damped >= RADAR_TRIGGER_THRESHOLD && !thresholdCrossed.value) {
          thresholdCrossed.value = true;
          runOnJS(triggerThresholdHaptic)();
        } else if (damped < RADAR_TRIGGER_THRESHOLD && thresholdCrossed.value) {
          thresholdCrossed.value = false;
          runOnJS(resetReadyState)();
        }
      }
    })
    .onEnd(() => {
      if (thresholdCrossed.value) {
        thresholdCrossed.value = false;
        runOnJS(triggerPullScan)();
      }
      pullDistance.value = withSpring(0, SPRING_SETTLE);
    });

  const handleChangeDate = (nextIso: string) => {
    setDate(nextIso);
    if (parseIsoDate(returnDate) <= parseIsoDate(nextIso)) {
      setReturnDate(formatIsoDate(addDays(parseIsoDate(nextIso), 4)));
    }
  };

  const handleToggleCarrier = (code: string) => {
    setSelectedCarriers((prev) =>
      prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code]
    );
  };

  const handleSwap = () => {
    setOrigin(destination);
    setDestination(origin);
  };

  const handlePinWatch = async (offer: TripOffer) => {
    const step = isTrain ? 20 : 100;
    const target = Math.max(50, Math.round((offer.total_price - step) / 10) * 10);
    await addWatch({
      query: {
        transport_type: transportType,
        origin,
        destination,
        date,
        airlines: [offer.carrier_code],
      },
      target_price: target,
      active: true,
    });
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    router.push('/boarding');
  };

  const lowestEntry = rankedOffers[0] ?? null;
  const dockClearance = Math.max(insets.bottom, Platform.OS === 'ios' ? 14 : 12) + 86;

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: palette.bg }]} edges={['top']}>
      {/* Minimal Editorial Header */}
      <View style={styles.header}>
        <View style={styles.brandRow}>
          <Text style={[styles.brand, { color: palette.text }]}>AirPulse</Text>
          <View
            style={[
              styles.statusDot,
              { backgroundColor: isBackendOnline ? palette.success : palette.warning },
            ]}
          />
        </View>

        <View style={styles.headerRight}>
          {/* Live Dual-Mode Switch: ✈️ 机票 | 🚄 火车 */}
          <View style={[styles.modeCapsule, { backgroundColor: palette.surfaceMuted }]}>
            <Pressable
              onPress={() => handleSwitchTransport('flight')}
              style={[
                styles.modePill,
                !isTrain && { backgroundColor: palette.surface },
              ]}
            >
              <Text
                style={[
                  styles.modeText,
                  { color: !isTrain ? palette.text : palette.textMuted },
                ]}
              >
                ✈️ 机票
              </Text>
            </Pressable>
            <Pressable
              onPress={() => handleSwitchTransport('train')}
              style={[
                styles.modePill,
                isTrain && { backgroundColor: palette.surface },
              ]}
            >
              <Text
                style={[
                  styles.modeText,
                  { color: isTrain ? palette.text : palette.textMuted },
                ]}
              >
                🚄 火车
              </Text>
            </Pressable>
          </View>

          <Pressable
            onPress={() => {
              Haptics.selectionAsync();
              toggleLightDark();
            }}
            style={[styles.themeBtn, { backgroundColor: palette.surfaceMuted }]}
            hitSlop={8}
          >
            <Ionicons
              name={isDark ? 'sunny-outline' : 'moon-outline'}
              size={15}
              color={palette.textSecondary}
            />
          </Pressable>
        </View>
      </View>

      {/* Pull-to-Scan Scroll Area */}
      <GestureDetector gesture={pullGesture}>
        <Animated.ScrollView
          style={styles.flex}
          contentContainerStyle={[styles.scrollContent, { paddingBottom: dockClearance }]}
          showsVerticalScrollIndicator={false}
          onScroll={scrollHandler}
          scrollEventThrottle={16}
        >
          <RadarScanner
            pullDistance={pullDistance}
            isScanning={isScanning}
            readyToRelease={readyToRelease}
          />

          {/* Hero Flight / High-Speed Rail Instrument */}
          <RouteStripCard
            transportType={transportType}
            origin={origin}
            destination={destination}
            date={date}
            isRoundTrip={isRoundTrip}
            returnDate={returnDate}
            lowestOffer={lowestEntry?.offer ?? null}
            lowestDisplayPrice={lowestEntry?.displayPrice ?? null}
            offerCount={rankedOffers.length}
            onChangeOrigin={setOrigin}
            onChangeDestination={setDestination}
            onSwap={handleSwap}
            onChangeDate={handleChangeDate}
            onToggleRoundTrip={setIsRoundTrip}
            onChangeReturnDate={setReturnDate}
            onWatchLowest={handlePinWatch}
            onOpenDateCalendar={() => setCalendarOpen(true)}
          />

          {/* Air vs Rail Side-by-Side Comparison Card (auto-shown on domestic rail corridors) */}
          {airRailComparison && (
            <AirVsRailCard
              comparison={airRailComparison}
              activeMode={transportType}
              onSwitchMode={handleSwitchTransport}
            />
          )}

          {/* 5-Day Low-Price Calendar Strip + 35-Day Heatmap Trigger */}
          <View style={styles.stripWrap}>
            <DatePriceStrip
              transportType={transportType}
              origin={origin}
              destination={destination}
              selectedDate={date}
              airlines={selectedCarriers}
              tripMultiplier={tripMultiplier}
              onSelectDate={handleChangeDate}
              onOpenCalendar={() => setCalendarOpen(true)}
            />
          </View>

          {/* Airline or Train Type Filter Capsules */}
          <View style={styles.airlinesWrap}>
            {isTrain ? (
              <TrainTypeCapsules
                selected={selectedCarriers}
                onToggle={handleToggleCarrier}
                onClearAll={() => setSelectedCarriers([])}
              />
            ) : (
              <AirlineCapsules
                selected={selectedCarriers}
                onToggle={handleToggleCarrier}
                onClearAll={() => setSelectedCarriers([])}
              />
            )}
          </View>

          {/* Section Header + Baggage Toggle (Flight) / Seat Class Switcher (Train) */}
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: palette.textMuted }]}>
              {isTrain ? '全部直达车次' : '全部直飞报价'}
            </Text>

            <View style={styles.sectionActions}>
              {isTrain ? (
                <View style={[styles.seatToggle, { backgroundColor: palette.surfaceMuted }]}>
                  {SEAT_CLASSES.map((s) => {
                    const active = s.key === seatClass;
                    return (
                      <Pressable
                        key={s.key}
                        onPress={() => {
                          Haptics.selectionAsync();
                          setSeatClass(s.key);
                        }}
                        style={[
                          styles.seatPill,
                          active && { backgroundColor: palette.surface },
                        ]}
                      >
                        <Text
                          style={[
                            styles.seatText,
                            { color: active ? palette.text : palette.textMuted },
                          ]}
                        >
                          {s.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              ) : (
                <Pressable
                  onPress={() => {
                    Haptics.selectionAsync();
                    setIncludeCheckedBag((v) => !v);
                  }}
                  style={[
                    styles.bagToggle,
                    {
                      backgroundColor: includeCheckedBag ? palette.heroGlow : palette.surfaceMuted,
                      borderColor: includeCheckedBag ? palette.radarArc : 'transparent',
                    },
                  ]}
                >
                  <Ionicons
                    name="briefcase-outline"
                    size={12}
                    color={includeCheckedBag ? palette.radarArc : palette.textSecondary}
                  />
                  <Text
                    style={[
                      styles.bagToggleText,
                      { color: includeCheckedBag ? palette.radarArc : palette.textSecondary },
                    ]}
                  >
                    含20kg托运
                  </Text>
                </Pressable>
              )}

              <Pressable
                style={styles.scanLink}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                  runScan();
                }}
              >
                <Ionicons name="refresh" size={13} color={palette.radarArc} />
              </Pressable>
            </View>
          </View>

          {/* Grouped Elevated Offer List */}
          {rankedOffers.length === 0 && !isScanning ? (
            <View
              style={[
                styles.emptyBox,
                cardShadow(palette),
                { backgroundColor: palette.surface, borderColor: palette.border },
              ]}
            >
              <Ionicons
                name={isTrain ? 'train-outline' : 'airplane-outline'}
                size={24}
                color={palette.textMuted}
              />
              <Text style={[styles.emptyTitle, { color: palette.text }]}>
                {isTrain ? '当前筛选车型暂无直达车次' : '当前筛选航司暂无直飞'}
              </Text>
              <Text style={[styles.emptySub, { color: palette.textMuted }]}>
                取消筛选条件或下拉刷新雷达
              </Text>
            </View>
          ) : (
            <View
              style={[
                styles.listCard,
                cardShadow(palette),
                { backgroundColor: palette.surface, borderColor: palette.border },
              ]}
            >
              {rankedOffers.map(({ offer, displayPrice }, idx) => (
                <OfferCard
                  key={`${offer.flight_no}-${offer.carrier_code}-${idx}`}
                  offer={offer}
                  displayPrice={displayPrice}
                  includeCheckedBag={includeCheckedBag}
                  seatLabel={activeSeat.label}
                  index={idx}
                  isLowest={idx === 0}
                  isLast={idx === rankedOffers.length - 1}
                  onPinWatch={handlePinWatch}
                  onOpenBooking={(o, price) =>
                    setBookingTarget({
                      transportType,
                      origin,
                      destination,
                      date,
                      price,
                      carrierCode: o.carrier_code,
                      flightNo: o.flight_no,
                    })
                  }
                />
              ))}
            </View>
          )}
        </Animated.ScrollView>
      </GestureDetector>

      <BookingSheet target={bookingTarget} onClose={() => setBookingTarget(null)} />

      <PriceHeatmapSheet
        visible={calendarOpen}
        onClose={() => setCalendarOpen(false)}
        transportType={transportType}
        origin={origin}
        destination={destination}
        selectedDate={date}
        airlines={selectedCarriers}
        tripMultiplier={tripMultiplier}
        onSelectDate={handleChangeDate}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 10,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  brand: {
    fontSize: 21,
    fontWeight: '800',
    letterSpacing: -0.6,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginTop: 2,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  modeCapsule: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 999,
    padding: 3,
  },
  modePill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  modeText: {
    fontSize: 12,
    fontWeight: '600',
  },
  themeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    paddingTop: 4,
  },
  stripWrap: {
    marginTop: 14,
  },
  airlinesWrap: {
    marginTop: 12,
    marginBottom: 16,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.2,
  },
  sectionActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  seatToggle: {
    flexDirection: 'row',
    borderRadius: 999,
    padding: 2,
  },
  seatPill: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
  },
  seatText: {
    fontSize: 11,
    fontWeight: '600',
  },
  bagToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
  },
  bagToggleText: {
    fontSize: 11,
    fontWeight: '600',
  },
  scanLink: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listCard: {
    marginHorizontal: 18,
    borderRadius: 22,
    borderWidth: 1,
    overflow: 'hidden',
  },
  emptyBox: {
    marginHorizontal: 18,
    borderRadius: 22,
    borderWidth: 1,
    padding: 32,
    alignItems: 'center',
    gap: 6,
  },
  emptyTitle: {
    fontSize: 14,
    fontWeight: '700',
    marginTop: 4,
  },
  emptySub: {
    fontSize: 12,
    textAlign: 'center',
  },
});
