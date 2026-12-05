import React, { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import { generateFallbackSearch } from '../api/mockData';
import { TransportType } from '../api/types';
import {
  addDays,
  formatCompactMD,
  formatIsoDate,
  formatWeekdayShort,
  parseIsoDate,
} from '../constants/aviation';
import { useTheme } from '../theme/ThemeProvider';
import { tabularNums } from '../theme/tokens';

interface DatePriceStripProps {
  transportType: TransportType;
  origin: string;
  destination: string;
  selectedDate: string;
  airlines: string[];
  tripMultiplier: number;
  onSelectDate: (iso: string) => void;
  onOpenCalendar?: () => void;
}

export function DatePriceStrip({
  transportType,
  origin,
  destination,
  selectedDate,
  airlines,
  tripMultiplier,
  onSelectDate,
  onOpenCalendar,
}: DatePriceStripProps) {
  const { palette } = useTheme();

  const { items, minPrice, canStepBack } = useMemo(() => {
    const center = parseIsoDate(selectedDate);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Ensure 5 visible days cleanly fitted with zero edge clipping
    let start = addDays(center, -2);
    if (start < today) start = today;

    const list = [0, 1, 2, 3, 4].map((offset) => {
      const d = addDays(start, offset);
      const iso = formatIsoDate(d);
      const res = generateFallbackSearch({
        transport_type: transportType,
        origin,
        destination,
        date: iso,
        airlines,
      });
      const baseLowest = res.offers[0]?.total_price ?? (transportType === 'train' ? 360 : 1380);
      const price = Math.round(baseLowest * tripMultiplier);
      return { iso, price };
    });

    const lowest = Math.min(...list.map((i) => i.price));
    const prevDay = addDays(center, -1);
    return { items: list, minPrice: lowest, canStepBack: prevDay >= today };
  }, [transportType, origin, destination, selectedDate, airlines, tripMultiplier]);

  const stepDay = (delta: number) => {
    const next = addDays(parseIsoDate(selectedDate), delta);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (next < today) return;
    Haptics.selectionAsync();
    onSelectDate(formatIsoDate(next));
  };

  return (
    <View style={styles.wrap}>
      <Pressable
        disabled={!canStepBack}
        onPress={() => stepDay(-1)}
        hitSlop={8}
        style={[styles.navBtn, { opacity: canStepBack ? 1 : 0.25 }]}
      >
        <Ionicons name="chevron-back" size={14} color={palette.textSecondary} />
      </Pressable>

      <View style={styles.cellsRow}>
        {items.map((item) => {
          const active = item.iso === selectedDate;
          const isCheapest = item.price === minPrice;

          return (
            <Pressable
              key={item.iso}
              onPress={() => {
                if (!active) {
                  Haptics.selectionAsync();
                  onSelectDate(item.iso);
                }
              }}
              style={[
                styles.cell,
                {
                  backgroundColor: active ? palette.accent : palette.surface,
                  borderColor: active ? palette.accent : palette.border,
                },
              ]}
            >
              <Text
                style={[
                  styles.dateText,
                  tabularNums,
                  { color: active ? palette.accentText : palette.textMuted },
                ]}
              >
                {formatCompactMD(item.iso)} {formatWeekdayShort(item.iso)}
              </Text>
              <Text
                style={[
                  styles.priceText,
                  tabularNums,
                  {
                    color: active
                      ? palette.accentText
                      : isCheapest
                        ? palette.success
                        : palette.text,
                  },
                ]}
              >
                ¥{item.price}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <Pressable onPress={() => stepDay(1)} hitSlop={8} style={styles.navBtn}>
        <Ionicons name="chevron-forward" size={14} color={palette.textSecondary} />
      </Pressable>

      {onOpenCalendar && (
        <Pressable
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            onOpenCalendar();
          }}
          style={[
            styles.calendarBtn,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}
        >
          <Ionicons name="calendar-outline" size={13} color={palette.radarArc} />
          <Text style={[styles.calendarText, { color: palette.textSecondary }]}>月历</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    gap: 2,
  },
  navBtn: {
    width: 20,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cellsRow: {
    flex: 1,
    flexDirection: 'row',
    gap: 5,
  },
  cell: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 2,
    borderRadius: 13,
    borderWidth: 1,
    alignItems: 'center',
  },
  dateText: {
    fontSize: 9.5,
    fontWeight: '600',
  },
  priceText: {
    fontSize: 11.5,
    fontWeight: '700',
    marginTop: 3,
  },
  calendarBtn: {
    marginLeft: 3,
    paddingHorizontal: 8,
    paddingVertical: 8,
    borderRadius: 13,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  calendarText: {
    fontSize: 9.5,
    fontWeight: '700',
  },
});
