import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { TRAIN_TYPES, TrainTypeInfo } from '../constants/rail';
import { PRESS_IN_TIMING, PRESS_OUT_TIMING, PRESS_RETENTION } from '../theme/motion';
import { useTheme } from '../theme/ThemeProvider';
import { tabularNums } from '../theme/tokens';

function TrainPill({
  info,
  selected,
  onPress,
}: {
  info: TrainTypeInfo;
  selected: boolean;
  onPress: () => void;
}) {
  const { palette } = useTheme();
  const scale = useSharedValue(1);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <Pressable
      pressRetentionOffset={PRESS_RETENTION}
      onPressIn={() => scale.set(withTiming(0.96, PRESS_IN_TIMING))}
      onPressOut={() => scale.set(withTiming(1, PRESS_OUT_TIMING))}
      onPress={() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onPress();
      }}
    >
      <Animated.View
        style={[
          styles.capsule,
          animStyle,
          {
            backgroundColor: selected ? palette.accent : palette.surface,
            borderColor: selected ? palette.accent : palette.border,
          },
        ]}
      >
        <View style={[styles.dot, { backgroundColor: info.dotColor }]} />
        <Text style={[styles.name, { color: selected ? palette.accentText : palette.text }]}>
          {info.shortName}
        </Text>
        <Text
          style={[
            styles.code,
            tabularNums,
            {
              color: selected ? palette.accentText : palette.textMuted,
              opacity: selected ? 0.65 : 0.85,
            },
          ]}
        >
          {info.prefix}
        </Text>
      </Animated.View>
    </Pressable>
  );
}

interface TrainTypeCapsulesProps {
  selected: string[];
  onToggle: (code: string) => void;
  onClearAll: () => void;
}

export function TrainTypeCapsules({
  selected,
  onToggle,
  onClearAll,
}: TrainTypeCapsulesProps) {
  const { palette } = useTheme();

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}
    >
      <Pressable
        onPress={() => {
          Haptics.selectionAsync();
          onClearAll();
        }}
        style={[
          styles.capsule,
          {
            backgroundColor: selected.length === 0 ? palette.accent : palette.surface,
            borderColor: selected.length === 0 ? palette.accent : palette.border,
          },
        ]}
      >
        <Text
          style={[
            styles.name,
            { color: selected.length === 0 ? palette.accentText : palette.text },
          ]}
        >
          全部车型
        </Text>
      </Pressable>

      {TRAIN_TYPES.map((t) => (
        <TrainPill
          key={t.code}
          info={t}
          selected={selected.includes(t.code)}
          onPress={() => onToggle(t.code)}
        />
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: {
    paddingHorizontal: 18,
    gap: 7,
    paddingVertical: 2,
  },
  capsule: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    gap: 5,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  name: {
    fontSize: 12,
    fontWeight: '600',
  },
  code: {
    fontSize: 10,
    fontWeight: '600',
  },
});
