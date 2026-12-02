import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import Animated, { FadeInDown, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { TripOffer } from '../api/types';
import { AIRLINE_MAP, formatDuration, formatTimeHM } from '../constants/aviation';
import { useTheme } from '../theme/ThemeProvider';
import { SPRING_SNAPPY, tabularNums } from '../theme/tokens';
import { RollingPrice } from './RollingPrice';

interface OfferCardProps {
  offer: TripOffer;
  index: number;
  isLowest: boolean;
  onPinWatch: (offer: TripOffer) => void;
}

export function OfferCard({ offer, index, isLowest, onPinWatch }: OfferCardProps) {
  const { palette } = useTheme();
  const scale = useSharedValue(1);
  const airline = AIRLINE_MAP[offer.carrier_code];

  const cardAnim = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handleWatch = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    scale.value = withSpring(0.97, SPRING_SNAPPY, () => {
      scale.value = withSpring(1, SPRING_SNAPPY);
    });
    onPinWatch(offer);
  };

  return (
    <Animated.View
      entering={FadeInDown.delay(index * 45).springify().damping(20).stiffness(220)}
      style={cardAnim}
    >
      <View
        style={[
          styles.card,
          {
            backgroundColor: palette.surface,
            borderColor: isLowest ? palette.accent : palette.border,
          },
        ]}
      >
        {/* Top metadata line */}
        <View style={styles.topRow}>
          <View style={styles.carrierRow}>
            <View
              style={[
                styles.dot,
                { backgroundColor: airline?.dotColor ?? palette.accent },
              ]}
            />
            <Text style={[styles.carrierName, { color: palette.text }]}>
              {airline?.shortName ?? offer.carrier_name}
            </Text>
            <Text style={[styles.flightNo, tabularNums, { color: palette.textMuted }]}>
              {offer.flight_no}
            </Text>
            {isLowest && (
              <View style={[styles.lowestPill, { backgroundColor: palette.accentSoft }]}>
                <Text style={[styles.lowestText, { color: palette.accent }]}>最低含税</Text>
              </View>
            )}
          </View>

          <Pressable
            onPress={handleWatch}
            style={[
              styles.watchBtn,
              { backgroundColor: palette.surfaceMuted, borderColor: palette.border },
            ]}
            hitSlop={8}
          >
            <Ionicons name="radio-outline" size={13} color={palette.text} />
            <Text style={[styles.watchText, { color: palette.text }]}>蹲守</Text>
          </Pressable>
        </View>

        {/* Main instrument body */}
        <View style={styles.bodyRow}>
          <View style={styles.timeBlock}>
            <View style={styles.timePair}>
              <Text style={[styles.time, tabularNums, { color: palette.text }]}>
                {formatTimeHM(offer.depart_at)}
              </Text>
              <View style={styles.arcWrap}>
                <View style={[styles.arcLine, { backgroundColor: palette.borderStrong }]} />
                <Text style={[styles.duration, tabularNums, { color: palette.textMuted }]}>
                  {formatDuration(offer.depart_at, offer.arrive_at)}
                </Text>
              </View>
              <Text style={[styles.time, tabularNums, { color: palette.text }]}>
                {formatTimeHM(offer.arrive_at)}
              </Text>
            </View>

            <View style={styles.breakdownRow}>
              <View style={[styles.taxBadge, { backgroundColor: palette.successSoft }]}>
                <Text style={[styles.taxBadgeText, { color: palette.success }]}>含机建燃油</Text>
              </View>
              {offer.base_price !== null && offer.tax_fee !== null && (
                <Text style={[styles.breakdownText, tabularNums, { color: palette.textMuted }]}>
                  票价 ¥{Math.round(offer.base_price)} + 税费 ¥{Math.round(offer.tax_fee)}
                </Text>
              )}
            </View>
          </View>

          <View style={styles.priceBlock}>
            <RollingPrice
              value={offer.total_price}
              fontSize={25}
              color={isLowest ? palette.accent : palette.text}
            />
            <Text style={[styles.finalLabel, { color: palette.textMuted }]}>最终付款价</Text>
          </View>
        </View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    marginHorizontal: 16,
    marginBottom: 10,
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 13,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  carrierRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  carrierName: {
    fontSize: 13,
    fontWeight: '700',
  },
  flightNo: {
    fontSize: 12,
    fontWeight: '600',
  },
  lowestPill: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
  },
  lowestText: {
    fontSize: 10,
    fontWeight: '700',
  },
  watchBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
  },
  watchText: {
    fontSize: 11,
    fontWeight: '600',
  },
  bodyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  timeBlock: {
    flex: 1,
    paddingRight: 10,
  },
  timePair: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  time: {
    fontSize: 19,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  arcWrap: {
    alignItems: 'center',
    minWidth: 52,
  },
  arcLine: {
    width: 44,
    height: 1,
    marginBottom: 3,
  },
  duration: {
    fontSize: 10,
    fontWeight: '600',
  },
  breakdownRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 8,
    flexWrap: 'wrap',
  },
  taxBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 5,
  },
  taxBadgeText: {
    fontSize: 10,
    fontWeight: '700',
  },
  breakdownText: {
    fontSize: 11,
    fontWeight: '500',
  },
  priceBlock: {
    alignItems: 'flex-end',
  },
  finalLabel: {
    fontSize: 10,
    marginTop: 2,
    fontWeight: '500',
  },
});
