import React, { useCallback, useEffect, useMemo, useState } from 'react';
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
import { TripOffer } from '../../src/api/types';
import { AirlineCapsules } from '../../src/components/AirlineCapsules';
import { BookingSheet, BookingTarget } from '../../src/components/BookingSheet';
import { DatePriceStrip } from '../../src/components/DatePriceStrip';
import { OfferCard } from '../../src/components/OfferCard';
import { RADAR_TRIGGER_THRESHOLD, RadarScanner } from '../../src/components/RadarScanner';
import { RouteStripCard } from '../../src/components/RouteStripCard';
import { addDays, AIRLINE_MAP, formatIsoDate, parseIsoDate } from '../../src/constants/aviation';
import { useAppStore } from '../../src/store/AppStore';
import { useTheme } from '../../src/theme/ThemeProvider';
import { cardShadow, SPRING_SNAPPY } from '../../src/theme/tokens';

export default function RadarScreen() {
  const { palette, isDark, toggleLightDark } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { isBackendOnline, searchFlights, addWatch } = useAppStore();

  const [origin, setOrigin] = useState('SHA');
  const [destination, setDestination] = useState('TYO');
  const [date, setDate] = useState(() => formatIsoDate(addDays(new Date(), 7)));
  const [isRoundTrip, setIsRoundTrip] = useState(false);
  const [returnDate, setReturnDate] = useState(() => formatIsoDate(addDays(new Date(), 11)));
  const [selectedAirlines, setSelectedAirlines] = useState<string[]>([]);
  const [includeCheckedBag, setIncludeCheckedBag] = useState(false);
  const [offers, setOffers] = useState<TripOffer[]>([]);
  const [isScanning, setIsScanning] = useState(false);
  const [readyToRelease, setReadyToRelease] = useState(false);
  const [trainHint, setTrainHint] = useState(false);
  const [bookingTarget, setBookingTarget] = useState<BookingTarget | null>(null);

  const pullDistance = useSharedValue(0);
  const scrollY = useSharedValue(0);
  const thresholdCrossed = useSharedValue(false);

  const tripMultiplier = isRoundTrip ? 1.88 : 1;

  const runScan = useCallback(
    async (
      o = origin,
      d = destination,
      dt = date,
      airlines = selectedAirlines
    ) => {
      setIsScanning(true);
      try {
        const [{ result }] = await Promise.all([
          searchFlights({
            transport_type: 'flight',
            origin: o,
            destination: d,
            date: dt,
            airlines,
          }),
          new Promise((r) => setTimeout(r, 420)),
        ]);
        setOffers(result.offers);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      } finally {
        setIsScanning(false);
        setReadyToRelease(false);
      }
    },
    [origin, destination, date, selectedAirlines, searchFlights]
  );

  useEffect(() => {
    let cancelled = false;
    const loadOffers = async () => {
      const { result } = await searchFlights({
        transport_type: 'flight',
        origin,
        destination,
        date,
        airlines: selectedAirlines,
      });
      if (cancelled) return;
      setOffers(result.offers);
    };
    void loadOffers();
    return () => {
      cancelled = true;
    };
  }, [origin, destination, date, selectedAirlines, searchFlights]);

  const rankedOffers = useMemo(() => {
    return offers
      .map((offer) => {
        const bagFee = includeCheckedBag ? (AIRLINE_MAP[offer.carrier_code]?.baggageAddonFee ?? 0) : 0;
        const displayPrice = Math.round((offer.total_price + bagFee) * tripMultiplier);
        return { offer, displayPrice };
      })
      .sort((a, b) => a.displayPrice - b.displayPrice);
  }, [offers, includeCheckedBag, tripMultiplier]);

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
      pullDistance.value = withSpring(0, SPRING_SNAPPY);
    });

  const handleChangeDate = (nextIso: string) => {
    setDate(nextIso);
    if (parseIsoDate(returnDate) <= parseIsoDate(nextIso)) {
      setReturnDate(formatIsoDate(addDays(parseIsoDate(nextIso), 4)));
    }
  };

  const handleToggleAirline = (code: string) => {
    setSelectedAirlines((prev) =>
      prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code]
    );
  };

  const handleSwap = () => {
    setOrigin(destination);
    setDestination(origin);
  };

  const handlePinWatch = async (offer: TripOffer) => {
    const target = Math.max(300, Math.round((offer.total_price - 100) / 10) * 10);
    await addWatch({
      query: {
        transport_type: 'flight',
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
          <View style={[styles.modeCapsule, { backgroundColor: palette.surfaceMuted }]}>
            <View style={[styles.modePillActive, { backgroundColor: palette.surface }]}>
              <Text style={[styles.modeTextActive, { color: palette.text }]}>✈️ 机票</Text>
            </View>
            <Pressable
              style={styles.modePillDisabled}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setTrainHint(true);
                setTimeout(() => setTrainHint(false), 1800);
              }}
            >
              <Text style={[styles.modeTextDisabled, { color: palette.textMuted }]}>🚄 火车</Text>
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

      {trainHint && (
        <View style={styles.hintWrap}>
          <Text style={[styles.hintText, { color: palette.textMuted }]}>
            高铁通道即将上线 · 当前仅启用机票底价扫描
          </Text>
        </View>
      )}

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

          {/* Hero Flight-Path Instrument */}
          <RouteStripCard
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
          />

          {/* ±3 Days Low-Price Calendar Strip */}
          <View style={styles.stripWrap}>
            <DatePriceStrip
              origin={origin}
              destination={destination}
              selectedDate={date}
              airlines={selectedAirlines}
              tripMultiplier={tripMultiplier}
              onSelectDate={handleChangeDate}
            />
          </View>

          {/* Airline Filter Capsules */}
          <View style={styles.airlinesWrap}>
            <AirlineCapsules
              selected={selectedAirlines}
              onToggle={handleToggleAirline}
              onClearAll={() => setSelectedAirlines([])}
            />
          </View>

          {/* Section Header + Baggage-Inclusive Sort Toggle */}
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: palette.textMuted }]}>
              全部直飞报价
            </Text>

            <View style={styles.sectionActions}>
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

          {/* Grouped Elevated Flight List */}
          {rankedOffers.length === 0 && !isScanning ? (
            <View
              style={[
                styles.emptyBox,
                cardShadow(palette),
                { backgroundColor: palette.surface, borderColor: palette.border },
              ]}
            >
              <Ionicons name="airplane-outline" size={24} color={palette.textMuted} />
              <Text style={[styles.emptyTitle, { color: palette.text }]}>
                当前筛选航司暂无直飞
              </Text>
              <Text style={[styles.emptySub, { color: palette.textMuted }]}>
                取消部分航司筛选或下拉刷新雷达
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
                  index={idx}
                  isLowest={idx === 0}
                  isLast={idx === rankedOffers.length - 1}
                  onPinWatch={handlePinWatch}
                  onOpenBooking={(o, price) =>
                    setBookingTarget({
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
  modePillActive: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  modeTextActive: {
    fontSize: 12,
    fontWeight: '600',
  },
  modePillDisabled: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    opacity: 0.5,
  },
  modeTextDisabled: {
    fontSize: 12,
    fontWeight: '500',
  },
  themeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hintWrap: {
    paddingHorizontal: 22,
    paddingBottom: 6,
  },
  hintText: {
    fontSize: 11,
    fontWeight: '500',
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
