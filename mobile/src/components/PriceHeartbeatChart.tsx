import React, { useCallback, useMemo, useState } from 'react';
import { LayoutChangeEvent, StyleSheet, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { runOnJS, useSharedValue } from 'react-native-reanimated';
import Svg, {
  Circle,
  Defs,
  Line,
  LinearGradient,
  Path,
  Stop,
} from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import { Advice, PriceSnapshot } from '../api/types';
import { useTheme } from '../theme/ThemeProvider';
import { tabularNums } from '../theme/tokens';

interface PriceHeartbeatChartProps {
  history: PriceSnapshot[];
  targetPrice: number | null;
  advice: Advice;
}

const CHART_HEIGHT = 128;
const PAD_X = 12;
const PAD_TOP = 16;
const PAD_BOTTOM = 16;

function formatMonthDay(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(5, 10);
  return `${d.getMonth() + 1}/${d.getDate()}`;
}

export function PriceHeartbeatChart({
  history,
  targetPrice,
  advice,
}: PriceHeartbeatChartProps) {
  const { palette } = useTheme();
  const [chartWidth, setChartWidth] = useState(296);
  const [activeIndex, setActiveIndex] = useState(Math.max(0, history.length - 1));
  const lastHapticIndex = useSharedValue(-1);

  const onLayout = (e: LayoutChangeEvent) => {
    const w = Math.floor(e.nativeEvent.layout.width);
    if (w > 40) setChartWidth(w);
  };

  const geometry = useMemo(() => {
    const count = history.length;
    const prices = history.map((h) => h.total_price);
    const minVal = Math.min(...prices, targetPrice ?? Infinity);
    const maxVal = Math.max(...prices, targetPrice ?? -Infinity);
    const span = Math.max(80, maxVal - minVal);
    const minP = minVal - span * 0.12;
    const maxP = maxVal + span * 0.12;
    const innerW = Math.max(1, chartWidth - PAD_X * 2);
    const innerH = CHART_HEIGHT - PAD_TOP - PAD_BOTTOM;

    const coords = history.map((item, idx) => {
      const x = PAD_X + (count > 1 ? (idx / (count - 1)) * innerW : innerW / 2);
      const ratio = (item.total_price - minP) / Math.max(1, maxP - minP);
      const y = PAD_TOP + innerH * (1 - ratio);
      return { x, y, item };
    });

    const linePath = coords
      .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
      .join(' ');

    const areaPath =
      coords.length > 0
        ? `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${CHART_HEIGHT} L ${coords[0].x.toFixed(1)} ${CHART_HEIGHT} Z`
        : '';

    const targetY =
      targetPrice !== null
        ? PAD_TOP + innerH * (1 - (targetPrice - minP) / Math.max(1, maxP - minP))
        : null;

    return { coords, linePath, areaPath, targetY, innerW };
  }, [history, targetPrice, chartWidth]);

  const handleSelectPoint = useCallback((idx: number) => {
    setActiveIndex(idx);
    Haptics.selectionAsync();
  }, []);

  const scrubGesture = Gesture.Pan()
    .activeOffsetX([-4, 4])
    .onBegin((e) => {
      if (history.length <= 1) return;
      const ratio = Math.max(0, Math.min(1, (e.x - PAD_X) / geometry.innerW));
      const idx = Math.round(ratio * (history.length - 1));
      if (idx !== lastHapticIndex.value) {
        lastHapticIndex.value = idx;
        runOnJS(handleSelectPoint)(idx);
      }
    })
    .onUpdate((e) => {
      if (history.length <= 1) return;
      const ratio = Math.max(0, Math.min(1, (e.x - PAD_X) / geometry.innerW));
      const idx = Math.round(ratio * (history.length - 1));
      if (idx !== lastHapticIndex.value) {
        lastHapticIndex.value = idx;
        runOnJS(handleSelectPoint)(idx);
      }
    })
    .onFinalize(() => {
      lastHapticIndex.value = -1;
    });

  const safeIdx = Math.min(Math.max(0, activeIndex), Math.max(0, geometry.coords.length - 1));
  const activePoint = geometry.coords[safeIdx];
  const shouldBuy = advice.pattern.reasons.length > 0;

  return (
    <View style={[styles.container, { borderTopColor: palette.border }]}>
      {/* Live Scrubbing Readout Header */}
      <View style={styles.headerRow}>
        <View>
          <Text style={[styles.sectionTag, { color: palette.textMuted }]}>
            近 30 天含税价心跳 · 按住滑动刻度
          </Text>
          {activePoint && (
            <View style={styles.readoutRow}>
              <Text style={[styles.readoutPrice, tabularNums, { color: palette.text }]}>
                ¥{Math.round(activePoint.item.total_price).toLocaleString('en-US')}
              </Text>
              <Text style={[styles.readoutDate, tabularNums, { color: palette.textSecondary }]}>
                {formatMonthDay(activePoint.item.fetched_at)}
              </Text>
            </View>
          )}
        </View>

        <View style={styles.statRight}>
          <Text style={[styles.statLabel, { color: palette.textMuted }]}>30 日最低</Text>
          <Text style={[styles.statValue, tabularNums, { color: palette.success }]}>
            ¥{Math.round(advice.pattern.historical_low).toLocaleString('en-US')}
          </Text>
        </View>
      </View>

      {/* Interactive SVG Heartbeat Curve */}
      <GestureDetector gesture={scrubGesture}>
        <View style={styles.chartBox} onLayout={onLayout}>
          <Svg width={chartWidth} height={CHART_HEIGHT}>
            <Defs>
              <LinearGradient id="airpulseArea" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0%" stopColor={palette.radarArc} stopOpacity={0.20} />
                <Stop offset="100%" stopColor={palette.radarArc} stopOpacity={0} />
              </LinearGradient>
            </Defs>

            {/* Target price threshold line */}
            {geometry.targetY !== null && (
              <Line
                x1={PAD_X}
                y1={geometry.targetY}
                x2={chartWidth - PAD_X}
                y2={geometry.targetY}
                stroke={palette.success}
                strokeWidth={1}
                strokeDasharray="4 4"
                opacity={0.75}
              />
            )}

            {/* Area & heartbeat line */}
            {geometry.areaPath ? (
              <Path d={geometry.areaPath} fill="url(#airpulseArea)" />
            ) : null}
            {geometry.linePath ? (
              <Path
                d={geometry.linePath}
                fill="none"
                stroke={palette.radarArc}
                strokeWidth={2.2}
                strokeLinejoin="round"
                strokeLinecap="round"
              />
            ) : null}

            {/* Active scrubbing crosshair & beacon */}
            {activePoint && (
              <>
                <Line
                  x1={activePoint.x}
                  y1={PAD_TOP - 6}
                  x2={activePoint.x}
                  y2={CHART_HEIGHT - 4}
                  stroke={palette.textMuted}
                  strokeWidth={1}
                  strokeDasharray="2 3"
                />
                <Circle
                  cx={activePoint.x}
                  cy={activePoint.y}
                  r={8}
                  fill={palette.heroGlow}
                />
                <Circle
                  cx={activePoint.x}
                  cy={activePoint.y}
                  r={4}
                  fill={palette.radarArc}
                  stroke={palette.surface}
                  strokeWidth={1.8}
                />
              </>
            )}
          </Svg>
        </View>
      </GestureDetector>

      {/* Agent Timing Advice Banner */}
      <View
        style={[
          styles.adviceCard,
          {
            backgroundColor: shouldBuy ? palette.successSoft : palette.surfaceMuted,
            borderColor: shouldBuy ? palette.success : palette.border,
          },
        ]}
      >
        <View style={styles.adviceHeader}>
          <View style={styles.adviceTitleRow}>
            <Ionicons
              name={shouldBuy ? 'flash' : 'pulse'}
              size={14}
              color={shouldBuy ? palette.success : palette.accent}
            />
            <Text
              style={[
                styles.adviceTitle,
                { color: shouldBuy ? palette.success : palette.text },
              ]}
            >
              Agent 出手时机建议
            </Text>
          </View>
          <View
            style={[
              styles.verdictPill,
              { backgroundColor: shouldBuy ? palette.success : palette.text },
            ]}
          >
            <Text style={[styles.verdictText, { color: shouldBuy ? '#FFFFFF' : palette.bg }]}>
              {shouldBuy ? '建议出手' : '继续蹲守'}
            </Text>
          </View>
        </View>

        <Text style={[styles.adviceBody, { color: palette.textSecondary }]}>
          {advice.advice}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 12,
    paddingHorizontal: 14,
    paddingBottom: 14,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  sectionTag: {
    fontSize: 10,
    fontWeight: '600',
    letterSpacing: 0.4,
  },
  readoutRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
    marginTop: 2,
  },
  readoutPrice: {
    fontSize: 20,
    fontWeight: '800',
  },
  readoutDate: {
    fontSize: 12,
    fontWeight: '600',
  },
  statRight: {
    alignItems: 'flex-end',
  },
  statLabel: {
    fontSize: 10,
    fontWeight: '600',
  },
  statValue: {
    fontSize: 14,
    fontWeight: '700',
    marginTop: 1,
  },
  chartBox: {
    width: '100%',
    height: CHART_HEIGHT,
    marginVertical: 4,
  },
  adviceCard: {
    marginTop: 8,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  adviceHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  adviceTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  adviceTitle: {
    fontSize: 12,
    fontWeight: '700',
  },
  verdictPill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
  },
  verdictText: {
    fontSize: 10,
    fontWeight: '800',
  },
  adviceBody: {
    fontSize: 12,
    lineHeight: 18,
  },
});
