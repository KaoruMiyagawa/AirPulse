import React, { useCallback, useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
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
import { AgentCapsule } from '../../src/components/AgentCapsule';
import { AirlineCapsules } from '../../src/components/AirlineCapsules';
import { OfferCard } from '../../src/components/OfferCard';
import { RADAR_TRIGGER_THRESHOLD, RadarScanner } from '../../src/components/RadarScanner';
import { RouteStripCard } from '../../src/components/RouteStripCard';
import { addDays, formatIsoDate } from '../../src/constants/aviation';
import { useAppStore } from '../../src/store/AppStore';
import { useTheme } from '../../src/theme/ThemeProvider';
import { cardShadow, SPRING_SNAPPY } from '../../src/theme/tokens';

export default function RadarScreen() {
  const { palette, isDark, toggleLightDark } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { isBackendOnline, searchFlights, addWatch, parseAndCreateWatch } = useAppStore();

  const [origin, setOrigin] = useState('PVG');
  const [destination, setDestination] = useState('NRT');
  const [date, setDate] = useState(() => formatIsoDate(addDays(new Date(), 7)));
  const [selectedAirlines, setSelectedAirlines] = useState<string[]>([]);
  const [offers, setOffers] = useState<TripOffer[]>([]);
  const [isScanning, setIsScanning] = useState(false);
  const [readyToRelease, setReadyToRelease] = useState(false);
  const [trainHint, setTrainHint] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);

  const pullDistance = useSharedValue(0);
  const scrollY = useSharedValue(0);
  const thresholdCrossed = useSharedValue(false);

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
        const now = new Date();
        setLastUpdated(
          `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
        );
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
      const now = new Date();
      setLastUpdated(
        `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
      );
    };
    void loadOffers();
    return () => {
      cancelled = true;
    };
  }, [origin, destination, date, selectedAirlines, searchFlights]);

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

  const handleAgentPrompt = async (prompt: string): Promise<string | null> => {
    const res = await parseAndCreateWatch(prompt);
    if (res.clarification) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      return `需要补充信息：${res.clarification.join('、')}`;
    }
    if (res.watch) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      const q = res.watch.query;
      const targetTxt = res.watch.target_price ? `目标 ≤ ¥${res.watch.target_price}` : '智能低价提醒';
      return `已创建登机牌监控：${q.origin} → ${q.destination} (${q.date}) · ${targetTxt}`;
    }
    return null;
  };

  const lowestOffer = offers.length > 0 ? offers[0] : null;
  const dockOffset = Math.max(insets.bottom, Platform.OS === 'ios' ? 14 : 12) + 64;

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: palette.bg }]} edges={['top']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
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
            <View
              style={[
                styles.modeCapsule,
                { backgroundColor: palette.surfaceMuted },
              ]}
            >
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
            contentContainerStyle={[styles.scrollContent, { paddingBottom: dockOffset + 76 }]}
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
              lowestOffer={lowestOffer}
              offerCount={offers.length}
              onChangeOrigin={setOrigin}
              onChangeDestination={setDestination}
              onSwap={handleSwap}
              onChangeDate={setDate}
              onWatchLowest={handlePinWatch}
            />

            {/* Airline Filter Capsules */}
            <View style={styles.airlinesWrap}>
              <AirlineCapsules selected={selectedAirlines} onToggle={handleToggleAirline} />
            </View>

            {/* Section Header */}
            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, { color: palette.textMuted }]}>
                全部直飞报价{lastUpdated ? ` · 更新于 ${lastUpdated}` : ''}
              </Text>
              <Pressable
                style={styles.scanLink}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                  runScan();
                }}
              >
                <Ionicons name="refresh" size={12} color={palette.radarArc} />
                <Text style={[styles.scanLinkText, { color: palette.radarArc }]}>重扫</Text>
              </Pressable>
            </View>

            {/* Grouped Elevated Flight List */}
            {offers.length === 0 && !isScanning ? (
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
                {offers.map((offer, idx) => (
                  <OfferCard
                    key={`${offer.flight_no}-${offer.carrier_code}-${idx}`}
                    offer={offer}
                    index={idx}
                    isLowest={lowestOffer !== null && offer.total_price === lowestOffer.total_price}
                    isLast={idx === offers.length - 1}
                    onPinWatch={handlePinWatch}
                  />
                ))}
              </View>
            )}
          </Animated.ScrollView>
        </GestureDetector>

        {/* Floating Agent Command Capsule above Pill Dock */}
        <View style={[styles.agentFloat, { bottom: dockOffset }]}>
          <AgentCapsule onSubmitPrompt={handleAgentPrompt} />
        </View>
      </KeyboardAvoidingView>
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
    paddingBottom: 12,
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
  airlinesWrap: {
    marginTop: 16,
    marginBottom: 18,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 22,
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.2,
  },
  scanLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  scanLinkText: {
    fontSize: 12,
    fontWeight: '600',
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
  agentFloat: {
    position: 'absolute',
    left: 0,
    right: 0,
  },
});
