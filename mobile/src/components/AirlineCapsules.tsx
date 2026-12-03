import React, { useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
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
import { useTheme } from '../theme/ThemeProvider';
import { cardShadow, SPRING_SNAPPY, tabularNums } from '../theme/tokens';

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
      onPressIn={() => scale.set(withSpring(0.93, SPRING_SNAPPY))}
      onPressOut={() => scale.set(withSpring(1, SPRING_SNAPPY))}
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

  // Pin selected airlines to front so active filters are always visible
  const visibleAirlines = useMemo(() => {
    const orderedCodes = Array.from(new Set([...selected, ...FEATURED_AIRLINE_CODES]));
    return orderedCodes
      .map((code) => AIRLINE_MAP[code])
      .filter((a): a is AirlineInfo => Boolean(a));
  }, [selected]);

  const handleClear = () => {
    Haptics.selectionAsync();
    if (onClearAll) {
      onClearAll();
    } else {
      selected.forEach((code) => onToggle(code));
    }
  };

  return (
    <>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.row}
      >
        {/* All / Reset Capsule */}
        <Pressable
          onPress={handleClear}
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
            全部 {AIRLINES.length} 家
          </Text>
          <Ionicons name="chevron-down" size={13} color={palette.textSecondary} />
        </Pressable>
      </ScrollView>

      {/* Grouped Airline Selector Modal */}
      <Modal
        visible={sheetOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setSheetOpen(false)}
      >
        <Pressable style={styles.backdrop} onPress={() => setSheetOpen(false)}>
          <Pressable
            style={[
              styles.sheet,
              cardShadow(palette),
              { backgroundColor: palette.surfaceElevated, borderColor: palette.border },
            ]}
            onPress={() => {}}
          >
            <View style={styles.handleWrap}>
              <View style={[styles.handle, { backgroundColor: palette.borderStrong }]} />
            </View>

            <View style={styles.sheetHeader}>
              <View>
                <Text style={[styles.sheetTitle, { color: palette.text }]}>筛选航空公司</Text>
                <Text style={[styles.sheetSub, { color: palette.textMuted }]}>
                  {selected.length > 0 ? `已选 ${selected.length} 家航司` : '当前不限航司（覆盖全部 16 家）'}
                </Text>
              </View>
              {selected.length > 0 && (
                <Pressable onPress={handleClear} hitSlop={10}>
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
          </Pressable>
        </Pressable>
      </Modal>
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
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.38)',
    justifyContent: 'flex-end',
    paddingHorizontal: 12,
    paddingBottom: 20,
  },
  sheet: {
    borderRadius: 26,
    borderWidth: 1,
    maxHeight: '72%',
    paddingHorizontal: 18,
    paddingBottom: 16,
  },
  handleWrap: {
    alignItems: 'center',
    paddingTop: 10,
    paddingBottom: 4,
  },
  handle: {
    width: 34,
    height: 4,
    borderRadius: 2,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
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
