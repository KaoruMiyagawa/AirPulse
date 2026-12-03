import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  Extrapolation,
  interpolate,
  SharedValue,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Line, Path } from 'react-native-svg';
import { useTheme } from '../theme/ThemeProvider';
import { tabularNums } from '../theme/tokens';

export const RADAR_TRIGGER_THRESHOLD = 78;

interface RadarScannerProps {
  pullDistance: SharedValue<number>;
  isScanning: boolean;
  readyToRelease: boolean;
}

export function RadarScanner({ pullDistance, isScanning, readyToRelease }: RadarScannerProps) {
  const { palette } = useTheme();
  const sweepDeg = useSharedValue(0);

  useEffect(() => {
    if (isScanning) {
      sweepDeg.value = 0;
      sweepDeg.value = withRepeat(
        withTiming(360, { duration: 1100, easing: Easing.linear }),
        -1,
        false
      );
    } else {
      sweepDeg.value = withTiming(0, { duration: 220 });
    }
  }, [isScanning, sweepDeg]);

  const containerStyle = useAnimatedStyle(() => {
    const height = isScanning
      ? 92
      : interpolate(pullDistance.value, [0, RADAR_TRIGGER_THRESHOLD * 1.4], [0, 96], Extrapolation.CLAMP);
    const opacity = isScanning
      ? 1
      : interpolate(pullDistance.value, [12, 48], [0, 1], Extrapolation.CLAMP);
    return { height, opacity };
  });

  const sweepStyle = useAnimatedStyle(() => {
    const angle = isScanning
      ? sweepDeg.value
      : interpolate(pullDistance.value, [0, RADAR_TRIGGER_THRESHOLD], [-75, 45], Extrapolation.CLAMP);
    return {
      transform: [{ rotate: `${angle}deg` }],
    };
  });

  const label = isScanning
    ? 'RADAR SWEEP · 正在扫描含税底价'
    : readyToRelease
      ? 'LOCKED · 松手立即触发全网扫描'
      : 'PULL · 下拉展开航空比价雷达';

  return (
    <Animated.View style={[styles.wrapper, containerStyle]}>
      <View style={styles.inner}>
        <View style={styles.radarBox}>
          <Svg width={140} height={64} viewBox="0 0 140 64">
            {/* Concentric radar arcs */}
            <Path
              d="M 16 62 A 54 54 0 0 1 124 62"
              stroke={palette.radarGrid}
              strokeWidth={1.2}
              fill="none"
            />
            <Path
              d="M 34 62 A 36 36 0 0 1 106 62"
              stroke={palette.radarGrid}
              strokeWidth={1}
              strokeDasharray="3 4"
              fill="none"
            />
            <Path
              d="M 52 62 A 18 18 0 0 1 88 62"
              stroke={palette.radarGrid}
              strokeWidth={1}
              fill="none"
            />
            {/* Crosshair ticks */}
            <Line x1={70} y1={8} x2={70} y2={62} stroke={palette.radarGrid} strokeWidth={1} />
            <Line x1={12} y1={62} x2={128} y2={62} stroke={palette.border} strokeWidth={1} />
            <Circle cx={70} cy={62} r={3.5} fill={palette.radarArc} />
          </Svg>

          {/* Rotating sweep beam */}
          <Animated.View style={[styles.sweepAnchor, sweepStyle]}>
            <View style={[styles.sweepBeam, { backgroundColor: palette.radarArc }]} />
          </Animated.View>
        </View>

        <Text
          style={[
            styles.label,
            tabularNums,
            { color: isScanning || readyToRelease ? palette.radarArc : palette.textMuted },
          ]}
        >
          {label}
        </Text>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  inner: {
    alignItems: 'center',
    paddingBottom: 10,
  },
  radarBox: {
    width: 140,
    height: 64,
    alignItems: 'center',
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  sweepAnchor: {
    position: 'absolute',
    bottom: 0,
    left: 69,
    width: 2,
    height: 54,
    transformOrigin: 'bottom',
  },
  sweepBeam: {
    width: 2,
    height: 52,
    borderRadius: 1,
    opacity: 0.9,
  },
  label: {
    marginTop: 4,
    fontSize: 10,
    fontWeight: '600',
    letterSpacing: 1.1,
  },
});
