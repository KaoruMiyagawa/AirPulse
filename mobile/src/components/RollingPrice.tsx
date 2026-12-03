import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
} from 'react-native-reanimated';
import { tabularNums } from '../theme/tokens';

const DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];

interface DigitWheelProps {
  digit: number;
  index: number;
  fontSize: number;
  lineHeight: number;
  color: string;
}

function DigitWheel({ digit, index, fontSize, lineHeight, color }: DigitWheelProps) {
  const translateY = useSharedValue(-digit * lineHeight);

  useEffect(() => {
    translateY.set(
      withDelay(
        index * 28,
        withSpring(-digit * lineHeight, {
          duration: 340,
          dampingRatio: 0.92,
          reduceMotion: ReduceMotion.System,
        })
      )
    );
  }, [digit, index, lineHeight, translateY]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }));

  return (
    <View style={{ height: lineHeight, overflow: 'hidden' }}>
      <Animated.View style={animStyle}>
        {DIGITS.map((d) => (
          <Text
            key={d}
            style={[
              styles.digit,
              tabularNums,
              { fontSize, lineHeight, color, height: lineHeight },
            ]}
          >
            {d}
          </Text>
        ))}
      </Animated.View>
    </View>
  );
}

interface RollingPriceProps {
  value: number;
  fontSize?: number;
  color: string;
  currencyColor?: string;
}

export function RollingPrice({
  value,
  fontSize = 26,
  color,
  currencyColor,
}: RollingPriceProps) {
  const lineHeight = Math.round(fontSize * 1.18);
  const formatted = Math.max(0, Math.round(value)).toLocaleString('en-US');

  return (
    <View style={styles.row}>
      <Text
        style={[
          styles.currency,
          tabularNums,
          { fontSize: Math.round(fontSize * 0.56), color: currencyColor ?? color },
        ]}
      >
        ¥
      </Text>
      {formatted.split('').map((ch, idx) => {
        if (ch >= '0' && ch <= '9') {
          return (
            <DigitWheel
              key={`${idx}-${formatted.length}`}
              digit={Number(ch)}
              index={idx}
              fontSize={fontSize}
              lineHeight={lineHeight}
              color={color}
            />
          );
        }
        return (
          <Text
            key={`sep-${idx}`}
            style={[styles.digit, tabularNums, { fontSize, lineHeight, color }]}
          >
            {ch}
          </Text>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  currency: {
    fontWeight: '600',
    marginRight: 2,
  },
  digit: {
    fontWeight: '700',
    letterSpacing: -0.4,
  },
});
