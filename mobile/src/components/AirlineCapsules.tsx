import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
} from 'react-native-reanimated';
import { AIRLINES, AirlineInfo } from '../constants/aviation';
import { useTheme } from '../theme/ThemeProvider';
import { SPRING_SNAPPY, tabularNums } from '../theme/tokens';

interface CapsuleProps {
  airline: AirlineInfo;
  selected: boolean;
  onPress: () => void;
}

function MagneticCapsule({ airline, selected, onPress }: CapsuleProps) {
  const { palette } = useTheme();
  const scale = useSharedValue(1);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    scale.set(
      withSequence(withSpring(0.93, SPRING_SNAPPY), withSpring(1, SPRING_SNAPPY))
    );
    onPress();
  };

  return (
    <Pressable onPress={handlePress}>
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
        <View style={[styles.dot, { backgroundColor: airline.dotColor }]} />
        <Text
          style={[
            styles.name,
            { color: selected ? palette.accentText : palette.text },
          ]}
        >
          {airline.shortName}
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
          {airline.code}
        </Text>
      </Animated.View>
    </Pressable>
  );
}

interface AirlineCapsulesProps {
  selected: string[];
  onToggle: (code: string) => void;
}

export function AirlineCapsules({ selected, onToggle }: AirlineCapsulesProps) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}
    >
      {AIRLINES.map((airline) => (
        <MagneticCapsule
          key={airline.code}
          airline={airline}
          selected={selected.includes(airline.code)}
          onPress={() => onToggle(airline.code)}
        />
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: {
    paddingHorizontal: 18,
    gap: 8,
    paddingVertical: 2,
  },
  capsule: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    gap: 6,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  name: {
    fontSize: 13,
    fontWeight: '600',
  },
  code: {
    fontSize: 11,
    fontWeight: '600',
  },
});
