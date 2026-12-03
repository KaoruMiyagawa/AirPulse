import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import {
  AIRLINE_GROUP_LABELS,
  AIRLINE_MAP,
  AirlineGroup,
  AirlineInfo,
  AIRLINES,
  FEATURED_AIRLINE_CODES,
} from '../constants/aviation';
import { PRESS_IN_TIMING, PRESS_OUT_TIMING, PRESS_RETENTION } from '../theme/motion';
import { useTheme } from '../theme/ThemeProvider';
import { tabularNums } from '../theme/tokens';
import { SpringSheet } from './SpringSheet';

const GROUPS: AirlineGroup[] = ['big3', 'domestic', 'intl', 'lcc'];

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
  onClearAll?: () => void;
}

export function AirlineCapsules({ selected, onToggle, onClearAll }: AirlineCapsulesProps) {
  const { palette } = useTheme();
  const [sheetOpen, setSheetOpen] = useState(false);

  const visibleAirlines = useMemo(() => {
    const orderedCodes = Array.from(new Set([...selected, ...FEATURED_AIRLINE_CODES]));
    return orderedCodes
      .map((code) => AIRLINE_MAP[code])
      .filter((a): a is AirlineInfo => Boolean(a));
  }, [selected]);

  const clearSelection = () => {
    Haptics.selectionAsync();
    if (onClearAll) {
      onClearAll();
    } else {
      selected.forEach((code) => onToggle(code));
    }
  };

  // Tapping 全部 when already active opens the full 16-airline grouped filter sheet;
  // tapping it when airlines are selected clears back to all.
  const handleTapAll = () => {
    if (selected.length === 0) {
      Haptics.selectionAsync();
      setSheetOpen(true);
    } else {
      clearSelection();
    }
  };

  return (
    <>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.row}
      >
        {/* All / Filter Sheet Capsule */}
        <Pressable
          onPress={handleTapAll}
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
            全部
          </Text>
          <Ionicons
            name={selected.length === 0 ? 'options-outline' : 'close-circle-outline'}
            size={12}
            color={selected.length === 0 ? palette.accentText : palette.textMuted}
          />
        </Pressable>

        {visibleAirlines.map((airline) => (
          <MagneticCapsule
            key={airline.code}
            airline={airline}
            selected={selected.includes(airline.code)}
            onPress={() => onToggle(airline.code)}
          />
        ))}

        {/* Full 16-Airline Grouped Sheet Trigger */}
        <Pressable
          onPress={() => {
            Haptics.selectionAsync();
            setSheetOpen(true);
          }}
          style={[
            styles.moreBtn,
            { backgroundColor: palette.surfaceMuted, borderColor: palette.border },
          ]}
        >
          <Text style={[styles.moreText, { color: palette.text }]}>
            {AIRLINES.length} 家航司
          </Text>
          <Ionicons name="chevron-down" size={13} color={palette.textSecondary} />
        </Pressable>
      </ScrollView>

      {/* Phone-Framed Reanimated Spring Filter Sheet */}
      <SpringSheet visible={sheetOpen} onClose={() => setSheetOpen(false)} maxHeightPercent={0.74}>
        <View style={styles.sheetHeader}>
          <View>
            <Text style={[styles.sheetTitle, { color: palette.text }]}>筛选航空公司</Text>
            <Text style={[styles.sheetSub, { color: palette.textMuted }]}>
              {selected.length > 0 ? `已选 ${selected.length} 家航司` : `当前不限航司（覆盖全部 ${AIRLINES.length} 家）`}
            </Text>
          </View>
          {selected.length > 0 && (
            <Pressable onPress={clearSelection} hitSlop={10}>
              <Text style={[styles.clearText, { color: palette.radarArc }]}>清空</Text>
            </Pressable>
          )}
        </View>

        <ScrollView style={styles.sheetScroll} showsVerticalScrollIndicator={false}>
          {GROUPS.map((group) => {
            const items = AIRLINES.filter((a) => a.group === group);
            return (
              <View key={group} style={styles.groupBlock}>
                <Text style={[styles.groupTitle, { color: palette.textMuted }]}>
                  {AIRLINE_GROUP_LABELS[group]}
                </Text>
                <View style={styles.grid}>
                  {items.map((airline) => {
                    const isSel = selected.includes(airline.code);
                    return (
                      <Pressable
                        key={airline.code}
                        onPress={() => {
                          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                          onToggle(airline.code);
                        }}
                        style={[
                          styles.gridChip,
                          {
                            backgroundColor: isSel ? palette.accent : palette.surfaceMuted,
                            borderColor: isSel ? palette.accent : palette.border,
                          },
                        ]}
                      >
                        <View style={[styles.dot, { backgroundColor: airline.dotColor }]} />
                        <Text
                          style={[
                            styles.gridName,
                            { color: isSel ? palette.accentText : palette.text },
                          ]}
                        >
                          {airline.shortName}
                        </Text>
                        <Text
                          style={[
                            styles.gridCode,
                            tabularNums,
                            {
                              color: isSel ? palette.accentText : palette.textMuted,
                              opacity: isSel ? 0.65 : 0.9,
                            },
                          ]}
                        >
                          {airline.code}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            );
          })}
        </ScrollView>

        <Pressable
          onPress={() => {
            Haptics.selectionAsync();
            setSheetOpen(false);
          }}
          style={[styles.doneBtn, { backgroundColor: palette.accent }]}
        >
          <Text style={[styles.doneText, { color: palette.accentText }]}>完成筛选</Text>
        </Pressable>
      </SpringSheet>
    </>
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
  moreBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
  },
  moreText: {
    fontSize: 12,
    fontWeight: '600',
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
  },
  sheetTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  sheetSub: {
    fontSize: 11,
    marginTop: 2,
  },
  clearText: {
    fontSize: 13,
    fontWeight: '700',
  },
  sheetScroll: {
    marginVertical: 6,
  },
  groupBlock: {
    marginBottom: 14,
  },
  groupTitle: {
    fontSize: 11,
    fontWeight: '700',
    marginBottom: 8,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  gridChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 12,
    borderWidth: 1,
  },
  gridName: {
    fontSize: 13,
    fontWeight: '600',
  },
  gridCode: {
    fontSize: 11,
    fontWeight: '600',
  },
  doneBtn: {
    marginTop: 6,
    paddingVertical: 12,
    borderRadius: 14,
    alignItems: 'center',
  },
  doneText: {
    fontSize: 14,
    fontWeight: '700',
  },
});
