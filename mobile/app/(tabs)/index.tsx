import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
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
import { SPRING_SNAPPY, tabularNums } from '../../src/theme/tokens';

export default function RadarScreen() {
  const { palette } = useTheme();
  const router = useRouter();
  const {
    preferredAirlines,
    isBackendOnline,
    searchFlights,
    addWatch,
    parseAndCreateWatch,
  } = useAppStore();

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
  const initializedRef = useRef(false);

  // Sync initial preferred airlines once
  useEffect(() => {
    if (!initializedRef.current && preferredAirlines.length > 0) {
      initializedRef.current = true;
    }
  }, [preferredAirlines]);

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
          `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`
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
    runScan(origin, destination, date, selectedAirlines);
  }, [origin, destination, date, selectedAirlines, runScan]);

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
      return `已创建登机牌监控：${q.origin}→${q.destination} (${q.date}) · ${targetTxt}`;
    }
    return null;
  };

  const lowestPrice = offers.length > 0 ? Math.min(...offers.map((o) => o.total_price)) : null;

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: palette.bg }]} edges={['top']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 6 : 0}
      >
        {/* Top Cockpit Header */}
        <View style={styles.header}>
          <View style={styles.brandRow}>
            <Text style={[styles.brand, { color: palette.text }]}>AIRPULSE</Text>
            <View
              style={[
                styles.statusDot,
                { backgroundColor: isBackendOnline ? palette.success : palette.warning },
              ]}
            />
            <Text style={[styles.statusLabel, tabularNums, { color: palette.textMuted }]}>
              {isBackendOnline ? 'LIVE' : 'DEMO'}
            </Text>
          </View>

          {/* Transport Switch Capsule */}
          <View
            style={[
              styles.modeCapsule,
              { backgroundColor: palette.surfaceMuted, borderColor: palette.border },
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
        </View>

        {trainHint && (
          <View style={styles.hintWrap}>
            <Text style={[styles.hintText, { color: palette.textMuted }]}>
              高铁动车雷达通道即将上线 · 当前仅启用机票底价扫描
            </Text>
          </View>
        )}

        {/* Airline Magnetic Capsule Bar */}
        <View style={styles.airlinesWrap}>
          <AirlineCapsules selected={selectedAirlines} onToggle={handleToggleAirline} />
        </View>

        {/* Route One-Line Card */}
        <RouteStripCard
          origin={origin}
          destination={destination}
          date={date}
          onChangeOrigin={setOrigin}
          onChangeDestination={setDestination}
          onSwap={handleSwap}
          onChangeDate={setDate}
        />

        {/* Pull-to-Scan Radar Area + Results */}
        <GestureDetector gesture={pullGesture}>
          <Animated.ScrollView
            style={styles.flex}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            onScroll={scrollHandler}
            scrollEventThrottle={16}
          >
            <RadarScanner
              pullDistance={pullDistance}
              isScanning={isScanning}
              readyToRelease={readyToRelease}
            />

            {/* Results Metadata Bar */}
            <View style={styles.metaBar}>
              <Text style={[styles.metaLeft, tabularNums, { color: palette.textMuted }]}>
                {offers.length} 条含税航线 {lastUpdated ? `· ${lastUpdated}` : ''}
              </Text>
              <Pressable
                style={styles.manualScanBtn}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                  runScan();
                }}
              >
                <Ionicons name="refresh" size={13} color={palette.accent} />
                <Text style={[styles.manualScanText, { color: palette.accent }]}>雷达重扫</Text>
              </Pressable>
            </View>

            {offers.length === 0 && !isScanning ? (
              <View
                style={[
                  styles.emptyBox,
                  { backgroundColor: palette.surface, borderColor: palette.border },
                ]}
              >
                <Ionicons name="airplane-outline" size={24} color={palette.textMuted} />
                <Text style={[styles.emptyTitle, { color: palette.text }]}>
                  当前筛选航司暂无直飞报价
                </Text>
                <Text style={[styles.emptySub, { color: palette.textMuted }]}>
                  点选上方航司胶囊放宽筛选，或下拉雷达重新扫描
                </Text>
              </View>
            ) : (
              offers.map((offer, idx) => (
                <OfferCard
                  key={`${offer.flight_no}-${offer.carrier_code}-${idx}`}
                  offer={offer}
                  index={idx}
                  isLowest={lowestPrice !== null && offer.total_price === lowestPrice}
                  onPinWatch={handlePinWatch}
                />
              ))
            )}
          </Animated.ScrollView>
        </GestureDetector>

        {/* Floating Bottom Agent Command Capsule */}
        <AgentCapsule onSubmitPrompt={handleAgentPrompt} />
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
    paddingHorizontal: 16,
    paddingTop: 6,
    paddingBottom: 10,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  brand: {
    fontSize: 16,
    fontWeight: '900',
    letterSpacing: 1.8,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginLeft: 2,
  },
  statusLabel: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  modeCapsule: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 999,
    borderWidth: 1,
    padding: 3,
  },
  modePillActive: {
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 999,
  },
  modeTextActive: {
    fontSize: 12,
    fontWeight: '700',
  },
  modePillDisabled: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    opacity: 0.55,
  },
  modeTextDisabled: {
    fontSize: 12,
    fontWeight: '600',
  },
  hintWrap: {
    paddingHorizontal: 18,
    paddingBottom: 6,
  },
  hintText: {
    fontSize: 11,
    fontWeight: '500',
  },
  airlinesWrap: {
    marginBottom: 10,
  },
  scrollContent: {
    paddingBottom: 24,
  },
  metaBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 8,
  },
  metaLeft: {
    fontSize: 11,
    fontWeight: '600',
  },
  manualScanBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  manualScanText: {
    fontSize: 11,
    fontWeight: '700',
  },
  emptyBox: {
    marginHorizontal: 16,
    marginTop: 12,
    borderRadius: 16,
    borderWidth: 1,
    padding: 28,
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
