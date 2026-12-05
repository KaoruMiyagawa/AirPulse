import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import { TransportType } from '../api/types';
import { useTheme } from '../theme/ThemeProvider';
import { cardShadow, tabularNums } from '../theme/tokens';
import { AirRailComparison, formatMinutesCN } from '../utils/airVsRail';

interface AirVsRailCardProps {
  comparison: AirRailComparison;
  activeMode: TransportType;
  onSwitchMode: (mode: TransportType) => void;
}

export function AirVsRailCard({
  comparison,
  activeMode,
  onSwitchMode,
}: AirVsRailCardProps) {
  const { palette } = useTheme();

  const targetMode: TransportType =
    comparison.winner === 'rail'
      ? 'train'
      : comparison.winner === 'flight'
        ? 'flight'
        : activeMode === 'flight'
          ? 'train'
          : 'flight';

  const canSwitch = targetMode !== activeMode;

  return (
    <View
      style={[
        styles.card,
        cardShadow(palette),
        { backgroundColor: palette.surface, borderColor: palette.border },
      ]}
    >
      {/* Top Header */}
      <View style={styles.headerRow}>
        <View style={styles.titleLeft}>
          <Ionicons name="git-compare-outline" size={14} color={palette.radarArc} />
          <Text style={[styles.title, { color: palette.text }]}>空铁同屏对比</Text>
          <View
            style={[
              styles.winnerBadge,
              {
                backgroundColor:
                  comparison.winner === 'tie' ? palette.surfaceMuted : palette.successSoft,
              },
            ]}
          >
            <Text
              style={[
                styles.winnerBadgeText,
                {
                  color:
                    comparison.winner === 'tie' ? palette.textSecondary : palette.success,
                },
              ]}
            >
              {comparison.badge}
            </Text>
          </View>
        </View>

        {canSwitch && (
          <Pressable
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              onSwitchMode(targetMode);
            }}
            style={[styles.switchBtn, { backgroundColor: palette.surfaceMuted }]}
          >
            <Text style={[styles.switchBtnText, { color: palette.radarArc }]}>
              切到{targetMode === 'train' ? '高铁' : '机票'}
            </Text>
            <Ionicons name="arrow-forward" size={11} color={palette.radarArc} />
          </Pressable>
        )}
      </View>

      {/* Two-Column Comparison */}
      <View style={styles.columns}>
        <Pressable
          onPress={() => {
            if (activeMode !== 'flight') {
              Haptics.selectionAsync();
              onSwitchMode('flight');
            }
          }}
          style={[
            styles.colBox,
            {
              backgroundColor:
                comparison.winner === 'flight' ? palette.accentSoft : palette.surfaceMuted,
              borderColor:
                activeMode === 'flight' ? palette.radarArc : palette.border,
            },
          ]}
        >
          <View style={styles.colTop}>
            <Ionicons name="airplane" size={12} color={palette.radarArc} />
            <Text style={[styles.colMode, { color: palette.textSecondary }]}>飞机含税</Text>
            {comparison.winner === 'flight' && (
              <Text style={[styles.recTag, { color: palette.success }]}>优</Text>
            )}
          </View>
          <Text style={[styles.colPrice, tabularNums, { color: palette.text }]}>
            ¥{comparison.flightPrice}
          </Text>
          <Text style={[styles.colMeta, tabularNums, { color: palette.textMuted }]}>
            门到门约 {formatMinutesCN(comparison.flightDoorMins)}
          </Text>
          <Text style={[styles.colSubMeta, tabularNums, { color: palette.textMuted }]}>
            飞 {formatMinutesCN(comparison.flightPureMins)} + 候机 2h
          </Text>
        </Pressable>

        <Pressable
          onPress={() => {
            if (activeMode !== 'train') {
              Haptics.selectionAsync();
              onSwitchMode('train');
            }
          }}
          style={[
            styles.colBox,
            {
              backgroundColor:
                comparison.winner === 'rail' ? palette.accentSoft : palette.surfaceMuted,
              borderColor:
                activeMode === 'train' ? palette.radarArc : palette.border,
            },
          ]}
        >
          <View style={styles.colTop}>
            <Ionicons name="train" size={12} color={palette.success} />
            <Text style={[styles.colMode, { color: palette.textSecondary }]}>高铁二等</Text>
            {comparison.winner === 'rail' && (
              <Text style={[styles.recTag, { color: palette.success }]}>优</Text>
            )}
          </View>
          <Text style={[styles.colPrice, tabularNums, { color: palette.text }]}>
            ¥{comparison.railPrice}
          </Text>
          <Text style={[styles.colMeta, tabularNums, { color: palette.textMuted }]}>
            门到门约 {formatMinutesCN(comparison.railDoorMins)}
          </Text>
          <Text style={[styles.colSubMeta, tabularNums, { color: palette.textMuted }]}>
            车程 {formatMinutesCN(comparison.railPureMins)} + 进站 30m
          </Text>
        </Pressable>
      </View>

      {/* One-line Verdict */}
      <Text style={[styles.summaryText, { color: palette.textSecondary }]}>
        {comparison.summary}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    marginHorizontal: 18,
    marginTop: 10,
    borderRadius: 18,
    borderWidth: 1,
    padding: 13,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  titleLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  title: {
    fontSize: 12,
    fontWeight: '800',
  },
  winnerBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
  },
  winnerBadgeText: {
    fontSize: 10,
    fontWeight: '700',
  },
  switchBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  switchBtnText: {
    fontSize: 11,
    fontWeight: '700',
  },
  columns: {
    flexDirection: 'row',
    gap: 8,
  },
  colBox: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 9,
  },
  colTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  colMode: {
    fontSize: 11,
    fontWeight: '600',
    flex: 1,
  },
  recTag: {
    fontSize: 10,
    fontWeight: '800',
  },
  colPrice: {
    fontSize: 18,
    fontWeight: '800',
    marginTop: 4,
  },
  colMeta: {
    fontSize: 11,
    fontWeight: '600',
    marginTop: 2,
  },
  colSubMeta: {
    fontSize: 10,
    marginTop: 1,
  },
  summaryText: {
    fontSize: 11,
    lineHeight: 16,
    marginTop: 9,
  },
});
