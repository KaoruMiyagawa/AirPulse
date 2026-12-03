import React, { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  FadeIn,
  LinearTransition,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import Svg, { Circle, Line } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import { EnrichedWatch } from '../api/types';
import { AIRLINE_MAP, formatShortDate, getAirportCity } from '../constants/aviation';
import { getRailCity, TRAIN_TYPE_MAP } from '../constants/rail';
import { springAfterDrag, SPRING_SETTLE } from '../theme/motion';
import { useTheme } from '../theme/ThemeProvider';
import { cardShadow, tabularNums } from '../theme/tokens';
import { PriceHeartbeatChart } from './PriceHeartbeatChart';
import { TargetPriceSlider } from './TargetPriceSlider';

interface BoardingPassCardProps {
  watch: EnrichedWatch;
  onRescan: (id: string) => void;
  onToggleActive: (id: string) => void;
  onUpdateTargetPrice: (id: string, price: number) => void;
  onOpenBooking: (watch: EnrichedWatch) => void;
  onDelete: (id: string) => void;
}

const RESCAN_THRESHOLD = 72;
const ACTIONS_SNAP = -132;
const TEAR_DELETE_THRESHOLD = -195;

export function BoardingPassCard({
  watch,
  onRescan,
  onToggleActive,
  onUpdateTargetPrice,
  onOpenBooking,
  onDelete,
}: BoardingPassCardProps) {
  const { palette } = useTheme();
  const [expanded, setExpanded] = useState(false);

  const translateX = useSharedValue(0);
  const startX = useSharedValue(0);
  const rescanHapticFired = useSharedValue(false);

  const triggerRescan = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    onRescan(watch.id);
  };

  const triggerDelete = () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    onDelete(watch.id);
  };

  const triggerSwipeTick = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const panGesture = Gesture.Pan()
    .activeOffsetX([-12, 12])
    .failOffsetY([-14, 14])
    .onStart(() => {
      startX.value = translateX.value;
      rescanHapticFired.value = false;
    })
    .onUpdate((e) => {
      const next = Math.max(-220, Math.min(108, startX.value + e.translationX));
      translateX.value = next;

      if (next >= RESCAN_THRESHOLD && !rescanHapticFired.value) {
        rescanHapticFired.value = true;
        runOnJS(triggerSwipeTick)();
      }
    })
    .onEnd((e) => {
      if (translateX.value >= RESCAN_THRESHOLD || e.velocityX > 750) {
        translateX.value = withSpring(0, springAfterDrag(e.velocityX));
        runOnJS(triggerRescan)();
      } else if (translateX.value <= TEAR_DELETE_THRESHOLD || e.velocityX < -1100) {
        translateX.value = withSpring(-360, springAfterDrag(e.velocityX));
        runOnJS(triggerDelete)();
      } else if (translateX.value < -52 || e.velocityX < -420) {
        translateX.value = withSpring(ACTIONS_SNAP, springAfterDrag(e.velocityX));
      } else {
        translateX.value = withSpring(0, springAfterDrag(e.velocityX));
      }
    });

  const cardStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
  }));

  const delta = Math.round(watch.currentPrice - watch.previousPrice);
  const isDrop = delta < 0;
  const isFlat = delta === 0;
  const deltaColor = isDrop ? palette.success : isFlat ? palette.textMuted : palette.danger;
  const deltaSoft = isDrop ? palette.successSoft : isFlat ? palette.surfaceMuted : palette.dangerSoft;

  const isTrain = watch.query.transport_type === 'train';
  const airlinesText =
    watch.query.airlines.length > 0
      ? watch.query.airlines
          .map((c) => (isTrain ? TRAIN_TYPE_MAP[c]?.shortName ?? c : AIRLINE_MAP[c]?.shortName ?? c))
          .join(' · ')
      : isTrain
        ? '全车型高铁/火车'
        : '全航司';

  return (
    <Animated.View
      layout={LinearTransition.springify().damping(22).stiffness(210)}
      style={styles.outerWrap}
    >
      {/* Background Swipe Reveal Layer */}
      <View style={styles.underlay}>
        {/* Left reveal (triggered on right swipe) */}
        <View style={[styles.leftReveal, { backgroundColor: palette.radarArc }]}>
          <Ionicons name="radio" size={18} color="#FFFFFF" />
          <Text style={styles.revealText}>松手立即重扫</Text>
        </View>

        {/* Right reveal (triggered on left swipe) */}
        <View style={styles.rightReveal}>
          <Pressable
            style={[styles.actionBtn, { backgroundColor: palette.warning }]}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              translateX.set(withSpring(0, SPRING_SETTLE));
              onToggleActive(watch.id);
            }}
          >
            <Ionicons name={watch.active ? 'pause' : 'play'} size={16} color="#FFFFFF" />
            <Text style={styles.actionBtnText}>{watch.active ? '暂停' : '恢复'}</Text>
          </Pressable>

          <Pressable
            style={[styles.actionBtn, { backgroundColor: palette.danger }]}
            onPress={() => {
              translateX.set(withSpring(0, SPRING_SETTLE));
              triggerDelete();
            }}
          >
            <Ionicons name="cut-outline" size={16} color="#FFFFFF" />
            <Text style={styles.actionBtnText}>撕毁</Text>
          </Pressable>
        </View>
      </View>

      {/* Foreground Physical Boarding Pass */}
      <GestureDetector gesture={panGesture}>
        <Animated.View
          style={[
            styles.ticket,
            cardShadow(palette),
            cardStyle,
            {
              backgroundColor: palette.surface,
              borderColor: palette.border,
              opacity: watch.active ? 1 : 0.62,
            },
          ]}
        >
          <Pressable
            onPress={() => {
              Haptics.selectionAsync();
              if (translateX.get() !== 0) {
                translateX.set(withSpring(0, SPRING_SETTLE));
                return;
              }
              setExpanded((prev) => !prev);
            }}
            style={styles.ticketMainRow}
          >
            {/* Left Boarding Pass Body */}
            <View style={styles.leftBody}>
              <View style={styles.metaLine}>
                <View
                  style={[
                    styles.pulseDot,
                    { backgroundColor: watch.active ? palette.success : palette.textMuted },
                  ]}
                />
                <Text style={[styles.metaTag, { color: palette.textMuted }]}>
                  {watch.active ? '30m 巡检中' : '已暂停'} · {airlinesText}
                </Text>
              </View>

              <View style={styles.routeRow}>
                <View>
                  <Text style={[styles.iata, tabularNums, { color: palette.text }]}>
                    {isTrain ? getRailCity(watch.query.origin) : watch.query.origin}
                  </Text>
                  <Text style={[styles.city, { color: palette.textMuted }]}>
                    {isTrain ? '高铁/火车' : getAirportCity(watch.query.origin)}
                  </Text>
                </View>

                <View style={styles.flightIconWrap}>
                  <View style={[styles.routeDash, { backgroundColor: palette.borderStrong }]} />
                  <Ionicons
                    name={isTrain ? 'train' : 'airplane'}
                    size={13}
                    color={palette.radarArc}
                  />
                  <View style={[styles.routeDash, { backgroundColor: palette.borderStrong }]} />
                </View>

                <View>
                  <Text style={[styles.iata, tabularNums, { color: palette.text }]}>
                    {isTrain ? getRailCity(watch.query.destination) : watch.query.destination}
                  </Text>
                  <Text style={[styles.city, { color: palette.textMuted }]}>
                    {isTrain ? '铁路直达' : getAirportCity(watch.query.destination)}
                  </Text>
                </View>
              </View>

              <View style={styles.subInfoRow}>
                <Text style={[styles.dateChip, tabularNums, { color: palette.textSecondary }]}>
                  {formatShortDate(watch.query.date)}
                </Text>
                {watch.target_price !== null && (
                  <Text style={[styles.targetChip, tabularNums, { color: palette.textMuted }]}>
                    目标 ≤ ¥{Math.round(watch.target_price)}
                  </Text>
                )}
              </View>

              <Text style={[styles.agentInsight, { color: palette.textSecondary }]} numberOfLines={1}>
                ✦ {watch.advice.advice}
              </Text>
            </View>

            {/* Perforated Tear-Off Seam (SVG notches + dashed line) */}
            <View style={styles.seamWrap}>
              <Svg width={16} height={134} viewBox="0 0 16 134">
                <Circle cx={8} cy={0} r={7} fill={palette.notchBg} />
                <Circle cx={8} cy={134} r={7} fill={palette.notchBg} />
                <Line
                  x1={8}
                  y1={12}
                  x2={8}
                  y2={122}
                  stroke={palette.borderStrong}
                  strokeWidth={1.3}
                  strokeDasharray="4 4"
                />
              </Svg>
            </View>

            {/* Right Detachable Price Stub */}
            <View style={styles.rightStub}>
              {watch.isScanning ? (
                <ActivityIndicator size="small" color={palette.accent} />
              ) : (
                <>
                  <Text style={[styles.stubLabel, { color: palette.textMuted }]}>含税最低</Text>
                  <Text style={[styles.stubPrice, tabularNums, { color: palette.text }]}>
                    ¥{Math.round(watch.currentPrice).toLocaleString('en-US')}
                  </Text>

                  <View style={[styles.deltaBadge, { backgroundColor: deltaSoft }]}>
                    <Text style={[styles.deltaText, tabularNums, { color: deltaColor }]}>
                      {isFlat ? '持平' : isDrop ? `▼ ¥${Math.abs(delta)}` : `▲ ¥${delta}`}
                    </Text>
                  </View>

                  <View style={styles.expandHint}>
                    <Ionicons
                      name={expanded ? 'chevron-up' : 'pulse-outline'}
                      size={13}
                      color={palette.textMuted}
                    />
                  </View>
                </>
              )}
            </View>
          </Pressable>

          {/* Expandable 30-day Price Heartbeat Curve + Target Slider + Direct Book */}
          {expanded && (
            <Animated.View entering={FadeIn.duration(200)}>
              <PriceHeartbeatChart
                history={watch.history}
                targetPrice={watch.target_price}
                advice={watch.advice}
              />

              <TargetPriceSlider
                value={watch.target_price ?? Math.max(300, Math.round((watch.currentPrice - 100) / 50) * 50)}
                min={Math.max(200, Math.floor((watch.advice.pattern.historical_low * 0.7) / 50) * 50)}
                max={Math.ceil((Math.max(watch.currentPrice, watch.target_price ?? watch.currentPrice) * 1.3) / 50) * 50}
                onChange={(nextPrice) => onUpdateTargetPrice(watch.id, nextPrice)}
              />

              <View style={styles.bookFooter}>
                <Pressable
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                    onOpenBooking(watch);
                  }}
                  style={[styles.bookNowBtn, { backgroundColor: palette.accent }]}
                >
                  <Ionicons name="airplane-outline" size={14} color={palette.accentText} />
                  <Text style={[styles.bookNowText, { color: palette.accentText }]}>
                    直达购票 · 含税 ¥{Math.round(watch.currentPrice).toLocaleString('en-US')}
                  </Text>
                </Pressable>
              </View>
            </Animated.View>
          )}
        </Animated.View>
      </GestureDetector>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  outerWrap: {
    marginHorizontal: 16,
    marginBottom: 12,
    borderRadius: 18,
    overflow: 'hidden',
  },
  underlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'stretch',
    borderRadius: 18,
  },
  leftReveal: {
    width: 120,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 10,
  },
  revealText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  rightReveal: {
    flexDirection: 'row',
    alignItems: 'stretch',
  },
  actionBtn: {
    width: 66,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  actionBtnText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  ticket: {
    borderRadius: 18,
    borderWidth: 1,
    overflow: 'hidden',
  },
  ticketMainRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    minHeight: 134,
  },
  leftBody: {
    flex: 1,
    paddingLeft: 14,
    paddingRight: 4,
    paddingVertical: 12,
    justifyContent: 'space-between',
  },
  metaLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  pulseDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  metaTag: {
    fontSize: 10,
    fontWeight: '600',
    letterSpacing: 0.3,
  },
  routeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 6,
  },
  iata: {
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  city: {
    fontSize: 10,
    fontWeight: '500',
  },
  flightIconWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  routeDash: {
    width: 14,
    height: 1,
  },
  subInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 6,
  },
  dateChip: {
    fontSize: 12,
    fontWeight: '600',
  },
  targetChip: {
    fontSize: 11,
    fontWeight: '600',
  },
  agentInsight: {
    fontSize: 11,
    marginTop: 6,
    fontWeight: '500',
  },
  seamWrap: {
    width: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rightStub: {
    width: 96,
    paddingRight: 12,
    paddingLeft: 4,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stubLabel: {
    fontSize: 10,
    fontWeight: '600',
  },
  stubPrice: {
    fontSize: 20,
    fontWeight: '800',
    marginTop: 2,
    letterSpacing: -0.4,
  },
  deltaBadge: {
    marginTop: 6,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 999,
  },
  deltaText: {
    fontSize: 10,
    fontWeight: '700',
  },
  expandHint: {
    marginTop: 8,
  },
  bookFooter: {
    paddingHorizontal: 14,
    paddingBottom: 14,
    paddingTop: 4,
  },
  bookNowBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 11,
    borderRadius: 12,
  },
  bookNowText: {
    fontSize: 13,
    fontWeight: '700',
  },
});
