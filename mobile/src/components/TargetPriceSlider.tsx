import React, { useCallback, useState } from 'react';
import { LayoutChangeEvent, Pressable, StyleSheet, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { runOnJS, useSharedValue } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeProvider';
import { tabularNums } from '../theme/tokens';

interface TargetPriceSliderProps {
  value: number;
  min: number;
  max: number;
  onChange: (nextPrice: number) => void;
}

const STEP = 50;

export function TargetPriceSlider({ value, min, max, onChange }: TargetPriceSliderProps) {
  const { palette } = useTheme();
  const [trackWidth, setTrackWidth] = useState(240);
  const lastStepPrice = useSharedValue(value);

  const onLayout = (e: LayoutChangeEvent) => {
    const w = Math.floor(e.nativeEvent.layout.width);
    if (w > 40) setTrackWidth(w);
  };

  const emitPrice = useCallback(
    (price: number) => {
      Haptics.selectionAsync();
      onChange(price);
    },
    [onChange]
  );

  const span = Math.max(STEP, max - min);

  const panGesture = Gesture.Pan()
    .activeOffsetX([-3, 3])
    .onUpdate((e) => {
      const ratio = Math.max(0, Math.min(1, e.x / Math.max(1, trackWidth)));
      const raw = min + ratio * span;
      const snapped = Math.max(min, Math.min(max, Math.round(raw / STEP) * STEP));
      if (snapped !== lastStepPrice.value) {
        lastStepPrice.value = snapped;
        runOnJS(emitPrice)(snapped);
      }
    });

  const clamped = Math.max(min, Math.min(max, value));
  const fillPercent = ((clamped - min) / span) * 100;

  return (
    <View style={[styles.container, { borderTopColor: palette.hairline }]}>
      <View style={styles.topRow}>
        <Text style={[styles.label, { color: palette.textMuted }]}>心理目标价微调</Text>
        <View style={styles.stepperRow}>
          <Pressable
            onPress={() => emitPrice(Math.max(min, clamped - STEP))}
            style={[styles.stepBtn, { backgroundColor: palette.surfaceMuted }]}
            hitSlop={8}
          >
            <Ionicons name="remove" size={13} color={palette.text} />
          </Pressable>
          <Text style={[styles.priceValue, tabularNums, { color: palette.success }]}>
            ≤ ¥{clamped.toLocaleString('en-US')}
          </Text>
          <Pressable
            onPress={() => emitPrice(Math.min(max, clamped + STEP))}
            style={[styles.stepBtn, { backgroundColor: palette.surfaceMuted }]}
            hitSlop={8}
          >
            <Ionicons name="add" size={13} color={palette.text} />
          </Pressable>
        </View>
      </View>

      <GestureDetector gesture={panGesture}>
        <View style={styles.trackHit} onLayout={onLayout}>
          <View style={[styles.trackBg, { backgroundColor: palette.surfaceMuted }]}>
            <View
              style={[
                styles.trackFill,
                { width: `${fillPercent}%`, backgroundColor: palette.success },
              ]}
            />
          </View>
          <View
            style={[
              styles.thumb,
              {
                left: `${fillPercent}%`,
                backgroundColor: palette.surface,
                borderColor: palette.success,
              },
            ]}
          />
        </View>
      </GestureDetector>

      <View style={styles.boundsRow}>
        <Text style={[styles.boundText, tabularNums, { color: palette.textMuted }]}>¥{min}</Text>
        <Text style={[styles.boundText, tabularNums, { color: palette.textMuted }]}>¥{max}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 10,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  label: {
    fontSize: 11,
    fontWeight: '600',
  },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  stepBtn: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  priceValue: {
    fontSize: 13,
    fontWeight: '800',
    minWidth: 68,
    textAlign: 'center',
  },
  trackHit: {
    height: 26,
    justifyContent: 'center',
  },
  trackBg: {
    height: 5,
    borderRadius: 3,
    overflow: 'hidden',
  },
  trackFill: {
    height: '100%',
    borderRadius: 3,
  },
  thumb: {
    position: 'absolute',
    marginLeft: -10,
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2.5,
  },
  boundsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 2,
  },
  boundText: {
    fontSize: 10,
    fontWeight: '500',
  },
});
