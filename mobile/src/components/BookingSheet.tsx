import React from 'react';
import { Linking, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import { buildBookingChannels, formatShortDate } from '../constants/aviation';
import { useTheme } from '../theme/ThemeProvider';
import { cardShadow, tabularNums } from '../theme/tokens';

export interface BookingTarget {
  origin: string;
  destination: string;
  date: string;
  price: number;
  carrierCode?: string;
  flightNo?: string;
}

interface BookingSheetProps {
  target: BookingTarget | null;
  onClose: () => void;
}

export function BookingSheet({ target, onClose }: BookingSheetProps) {
  const { palette } = useTheme();
  if (!target) return null;

  const channels = buildBookingChannels(
    target.origin,
    target.destination,
    target.date,
    target.carrierCode
  );

  const handleOpen = async (url: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    await Linking.openURL(url).catch(() => {});
    onClose();
  };

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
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

          <View style={styles.header}>
            <View>
              <Text style={[styles.title, { color: palette.text }]}>直达购票</Text>
              <Text style={[styles.sub, tabularNums, { color: palette.textMuted }]}>
                {target.origin} → {target.destination} · {formatShortDate(target.date)}
                {target.flightNo ? ` · ${target.flightNo}` : ''} · 含税 ¥
                {Math.round(target.price).toLocaleString('en-US')}
              </Text>
            </View>
            <Pressable onPress={onClose} hitSlop={12}>
              <Ionicons name="close" size={20} color={palette.textMuted} />
            </Pressable>
          </View>

          <View style={styles.channelList}>
            {channels.map((ch, idx) => (
              <Pressable
                key={ch.id}
                onPress={() => handleOpen(ch.url)}
                style={[
                  styles.channelRow,
                  {
                    backgroundColor: palette.surfaceMuted,
                    borderColor: idx === 0 ? palette.radarArc : palette.border,
                  },
                ]}
              >
                <View style={styles.channelLeft}>
                  <Text style={[styles.channelName, { color: palette.text }]}>{ch.name}</Text>
                  <Text style={[styles.channelTag, { color: palette.textMuted }]}>{ch.tag}</Text>
                </View>
                <Ionicons name="open-outline" size={16} color={palette.radarArc} />
              </Pressable>
            ))}
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.36)',
    justifyContent: 'flex-end',
    paddingHorizontal: 14,
    paddingBottom: 24,
  },
  sheet: {
    borderRadius: 26,
    borderWidth: 1,
    paddingHorizontal: 18,
    paddingBottom: 18,
  },
  handleWrap: {
    alignItems: 'center',
    paddingTop: 10,
    paddingBottom: 6,
  },
  handle: {
    width: 34,
    height: 4,
    borderRadius: 2,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginTop: 4,
    marginBottom: 14,
  },
  title: {
    fontSize: 16,
    fontWeight: '800',
  },
  sub: {
    fontSize: 12,
    marginTop: 3,
    fontWeight: '500',
  },
  channelList: {
    gap: 8,
  },
  channelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 13,
    borderRadius: 14,
    borderWidth: 1,
  },
  channelLeft: {
    flex: 1,
    paddingRight: 10,
  },
  channelName: {
    fontSize: 14,
    fontWeight: '700',
  },
  channelTag: {
    fontSize: 11,
    marginTop: 2,
  },
});
