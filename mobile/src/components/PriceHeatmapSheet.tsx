import React, { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import { generateFallbackSearch } from '../api/mockData';
import { TransportType } from '../api/types';
import {
  addDays,
  formatCompactMD,
  formatIsoDate,
  getAirportCity,
} from '../constants/aviation';
import { getRailCity } from '../constants/rail';
import { useTheme } from '../theme/ThemeProvider';
import { tabularNums } from '../theme/tokens';
import { SpringSheet } from './SpringSheet';

interface PriceHeatmapSheetProps {
  visible: boolean;
  onClose: () => void;
  transportType: TransportType;
  origin: string;
  destination: string;
  selectedDate: string;
  airlines: string[];
  tripMultiplier: number;
  onSelectDate: (iso: string) => void;
}

interface DayCell {
  iso: string;
  dayNum: number;
  monthKey: string;
  monthLabel: string;
  price: number;
  tier: 'low' | 'mid' | 'high';
  isToday: boolean;
}

const WEEKDAYS = ['一', '二', '三', '四', '五', '六', '日'];
const HORIZON_DAYS = 35;

export function PriceHeatmapSheet({
  visible,
  onClose,
  transportType,
  origin,
  destination,
  selectedDate,
  airlines,
  tripMultiplier,
  onSelectDate,
}: PriceHeatmapSheetProps) {
  const { palette } = useTheme();

  const { monthGroups, cheapestDay } = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayIso = formatIsoDate(today);

    const raw = Array.from({ length: HORIZON_DAYS }, (_, idx) => {
      const d = addDays(today, idx);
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
      return {
        dateObj: d,
        iso,
        dayNum: d.getDate(),
        monthKey: `${d.getFullYear()}-${d.getMonth() + 1}`,
        monthLabel: `${d.getFullYear()}年${d.getMonth() + 1}月`,
        price,
        isToday: iso === todayIso,
      };
    });

    const sortedPrices = [...raw].map((r) => r.price).sort((a, b) => a - b);
    const p20 = sortedPrices[Math.floor(sortedPrices.length * 0.2)] ?? sortedPrices[0] ?? 0;
    const p80 = sortedPrices[Math.floor(sortedPrices.length * 0.8)] ?? sortedPrices[sortedPrices.length - 1] ?? 0;

    let best = raw[0];
    const groupsMap = new Map<string, { label: string; leadingBlanks: number; days: DayCell[] }>();

    for (const item of raw) {
      if (item.price < best.price) best = item;
      const tier: DayCell['tier'] =
        item.price <= p20 ? 'low' : item.price >= p80 && p80 > p20 ? 'high' : 'mid';
      const cell: DayCell = {
        iso: item.iso,
        dayNum: item.dayNum,
        monthKey: item.monthKey,
        monthLabel: item.monthLabel,
        price: item.price,
        tier,
        isToday: item.isToday,
      };

      let group = groupsMap.get(item.monthKey);
      if (!group) {
        // Monday-based column index (0 = Mon, 6 = Sun)
        const leadingBlanks = (item.dateObj.getDay() + 6) % 7;
        group = { label: item.monthLabel, leadingBlanks, days: [] };
        groupsMap.set(item.monthKey, group);
      }
      group.days.push(cell);
    }

    return {
      monthGroups: Array.from(groupsMap.entries()),
      cheapestDay: best,
    };
  }, [transportType, origin, destination, airlines, tripMultiplier]);

  const routeLabel =
    transportType === 'train'
      ? `${getRailCity(origin)} → ${getRailCity(destination)} · 高铁`
      : `${getAirportCity(origin)} → ${getAirportCity(destination)} · 机票`;

  const handlePick = (iso: string) => {
    Haptics.selectionAsync();
    onSelectDate(iso);
    onClose();
  };

  return (
    <SpringSheet visible={visible} onClose={onClose} maxHeightPercent={0.82}>
      <View style={styles.header}>
        <View>
          <Text style={[styles.title, { color: palette.text }]}>35 天低价热力日历</Text>
          <Text style={[styles.subtitle, { color: palette.textMuted }]}>{routeLabel}</Text>
        </View>
        <Pressable onPress={onClose} hitSlop={12}>
          <Ionicons name="close" size={20} color={palette.textMuted} />
        </Pressable>
      </View>

      {/* Cheapest Day Highlight Banner */}
      {cheapestDay && (
        <View
          style={[
            styles.bestBanner,
            { backgroundColor: palette.successSoft, borderColor: palette.success },
          ]}
        >
          <View style={styles.bestLeft}>
            <Ionicons name="trending-down" size={15} color={palette.success} />
            <Text style={[styles.bestText, tabularNums, { color: palette.text }]}>
              近 35 天最低 <Text style={{ color: palette.success, fontWeight: '800' }}>¥{cheapestDay.price}</Text>
              （{formatCompactMD(cheapestDay.iso)}）
            </Text>
          </View>
          <Pressable
            onPress={() => handlePick(cheapestDay.iso)}
            style={[styles.bestBtn, { backgroundColor: palette.success }]}
          >
            <Text style={styles.bestBtnText}>去这天</Text>
          </Pressable>
        </View>
      )}

      {/* Legend + Weekday Row */}
      <View style={styles.legendRow}>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: palette.success }]} />
          <Text style={[styles.legendText, { color: palette.textMuted }]}>低价窗口</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: palette.borderStrong }]} />
          <Text style={[styles.legendText, { color: palette.textMuted }]}>常规价</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: palette.warning }]} />
          <Text style={[styles.legendText, { color: palette.textMuted }]}>高峰偏贵</Text>
        </View>
      </View>

      <View style={[styles.weekdayRow, { borderBottomColor: palette.hairline }]}>
        {WEEKDAYS.map((w) => (
          <Text key={w} style={[styles.weekdayText, { color: palette.textMuted }]}>
            {w}
          </Text>
        ))}
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {monthGroups.map(([monthKey, group]) => (
          <View key={monthKey} style={styles.monthSection}>
            <Text style={[styles.monthTitle, { color: palette.textSecondary }]}>
              {group.label}
            </Text>
            <View style={styles.grid}>
              {Array.from({ length: group.leadingBlanks }).map((_, i) => (
                <View key={`blank-${monthKey}-${i}`} style={styles.cellSpacer} />
              ))}
              {group.days.map((cell) => {
                const active = cell.iso === selectedDate;
                const cellBg = active
                  ? palette.accent
                  : cell.tier === 'low'
                    ? palette.successSoft
                    : cell.tier === 'high'
                      ? palette.warningSoft
                      : palette.surfaceMuted;

                const priceColor = active
                  ? palette.accentText
                  : cell.tier === 'low'
                    ? palette.success
                    : cell.tier === 'high'
                      ? palette.warning
                      : palette.textSecondary;

                return (
                  <Pressable
                    key={cell.iso}
                    onPress={() => handlePick(cell.iso)}
                    style={[
                      styles.cell,
                      {
                        backgroundColor: cellBg,
                        borderColor: active
                          ? palette.accent
                          : cell.tier === 'low'
                            ? palette.success
                            : 'transparent',
                      },
                    ]}
                  >
                    <View style={styles.cellTopRow}>
                      <Text
                        style={[
                          styles.dayText,
                          tabularNums,
                          { color: active ? palette.accentText : palette.text },
                        ]}
                      >
                        {cell.isToday ? '今' : cell.dayNum}
                      </Text>
                      {cell.tier === 'low' && !active && (
                        <Text style={[styles.lowTag, { color: palette.success }]}>低</Text>
                      )}
                    </View>
                    <Text
                      style={[styles.priceText, tabularNums, { color: priceColor }]}
                      numberOfLines={1}
                    >
                      ¥{cell.price}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        ))}
      </ScrollView>
    </SpringSheet>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingBottom: 10,
  },
  title: {
    fontSize: 16,
    fontWeight: '800',
  },
  subtitle: {
    fontSize: 11,
    marginTop: 2,
  },
  bestBanner: {
    marginHorizontal: 16,
    marginBottom: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  bestLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
  },
  bestText: {
    fontSize: 12,
    fontWeight: '600',
  },
  bestBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  bestBtnText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingHorizontal: 18,
    marginBottom: 8,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  legendDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  legendText: {
    fontSize: 10,
    fontWeight: '600',
  },
  weekdayRow: {
    flexDirection: 'row',
    paddingHorizontal: 14,
    paddingBottom: 6,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  weekdayText: {
    width: '14.285%',
    textAlign: 'center',
    fontSize: 11,
    fontWeight: '700',
  },
  scroll: {
    paddingHorizontal: 14,
  },
  scrollContent: {
    paddingTop: 10,
    paddingBottom: 24,
  },
  monthSection: {
    marginBottom: 14,
  },
  monthTitle: {
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 8,
    paddingHorizontal: 4,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  cellSpacer: {
    width: '14.285%',
    height: 50,
  },
  cell: {
    width: '13.48%',
    marginHorizontal: '0.4%',
    marginBottom: 6,
    borderRadius: 10,
    borderWidth: 1,
    paddingVertical: 6,
    paddingHorizontal: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cellTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  dayText: {
    fontSize: 12,
    fontWeight: '700',
  },
  lowTag: {
    fontSize: 9,
    fontWeight: '800',
  },
  priceText: {
    fontSize: 9.5,
    fontWeight: '700',
    marginTop: 2,
  },
});
