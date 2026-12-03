import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { TripOffer } from '../api/types';
import { AIRLINE_MAP, formatDuration, formatTimeHM } from '../constants/aviation';
import { TRAIN_TYPE_MAP } from '../constants/rail';
import { PRESS_IN_TIMING, PRESS_OUT_TIMING, PRESS_RETENTION } from '../theme/motion';
import { useTheme } from '../theme/ThemeProvider';
import { tabularNums } from '../theme/tokens';
import { RollingPrice } from './RollingPrice';

interface OfferCardProps {
  offer: TripOffer;
  displayPrice: number;
  includeCheckedBag: boolean;
  seatLabel?: string;
  index: number;
  isLowest: boolean;
  isLast: boolean;
  onPinWatch: (offer: TripOffer) => void;
  onOpenBooking: (offer: TripOffer, displayPrice: number) => void;
}

export function OfferCard({
  offer,
  displayPrice,
  includeCheckedBag,
  seatLabel,
  isLowest,
  isLast,
  onPinWatch,
  onOpenBooking,
}: OfferCardProps) {
  const { palette } = useTheme();
  const scale = useSharedValue(1);
  const isTrain = offer.transport_type === 'train';
  const airline = !isTrain ? AIRLINE_MAP[offer.carrier_code] : undefined;
  const trainType = isTrain ? TRAIN_TYPE_MAP[offer.carrier_code] : undefined;
  const hasAddonApplied = !isTrain && includeCheckedBag && (airline?.baggageAddonFee ?? 0) > 0;

  const rowAnim = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handleWatch = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onPinWatch(offer);
  };

  return (
    <Animated.View style={rowAnim}>
      <Pressable
        pressRetentionOffset={PRESS_RETENTION}
        onPressIn={() => scale.set(withTiming(0.98, PRESS_IN_TIMING))}
        onPressOut={() => scale.set(withTiming(1, PRESS_OUT_TIMING))}
        onPress={() => {
          Haptics.selectionAsync();
          onOpenBooking(offer, displayPrice);
        }}
        style={[
          styles.row,
          !isLast && {
            borderBottomWidth: StyleSheet.hairlineWidth,
            borderBottomColor: palette.hairline,
          },
        ]}
      >
        <View style={styles.leftCol}>
          {/* Carrier & Flight/Train No */}
          <View style={styles.carrierLine}>
            <View
              style={[
                styles.dot,
                {
                  backgroundColor: isTrain
                    ? trainType?.dotColor ?? palette.radarArc
                    : airline?.dotColor ?? palette.radarArc,
                },
              ]}
            />
            <Text style={[styles.carrierName, { color: palette.text }]}>
              {isTrain
                ? trainType?.shortName ?? offer.carrier_name
                : airline?.shortName ?? offer.carrier_name}
            </Text>
            <Text style={[styles.flightNo, tabularNums, { color: palette.textMuted }]}>
              {offer.flight_no}
            </Text>
            {isLowest && (
              <Text style={[styles.lowestTag, { color: palette.success }]}>· 最低</Text>
            )}
          </View>

          {/* Clean Time Pair */}
          <View style={styles.timeLine}>
            <Text style={[styles.time, tabularNums, { color: palette.text }]}>
              {formatTimeHM(offer.depart_at)}
            </Text>
            <Text style={[styles.arrow, { color: palette.textMuted }]}>→</Text>
            <Text style={[styles.time, tabularNums, { color: palette.text }]}>
              {formatTimeHM(offer.arrive_at)}
            </Text>
            <Text style={[styles.duration, tabularNums, { color: palette.textMuted }]}>
              {formatDuration(offer.depart_at, offer.arrive_at)}
            </Text>
          </View>

          {/* Baggage / Train Feature Transparency Line */}
          <Text
            style={[
              styles.taxLine,
              tabularNums,
              { color: hasAddonApplied ? palette.warning : palette.textMuted },
            ]}
          >
            {isTrain
              ? `${trainType?.feature ?? '铁路直达'} · ${seatLabel ?? '二等座'} 有票`
              : `${airline?.cabinRule ?? '含机建燃油'}${hasAddonApplied ? ' (已计入)' : ''}`}
          </Text>
        </View>

        {/* Right Price + Subtle Watch Icon */}
        <View style={styles.rightCol}>
          <View style={styles.priceCol}>
            <RollingPrice
              value={displayPrice}
              fontSize={22}
              color={isLowest ? palette.success : palette.text}
              currencyColor={palette.textMuted}
            />
            <Text style={[styles.bookHint, { color: palette.textMuted }]}>
              {isTrain ? `${seatLabel ?? '二等座'} · 12306` : '含税 · 点击购票'}
            </Text>
          </View>

          <Pressable
            onPress={handleWatch}
            hitSlop={10}
            style={[styles.watchIconBtn, { backgroundColor: palette.surfaceMuted }]}
          >
            <Ionicons name="add" size={16} color={palette.text} />
          </Pressable>
        </View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 15,
  },
  leftCol: {
    flex: 1,
    paddingRight: 10,
  },
  carrierLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  carrierName: {
    fontSize: 13,
    fontWeight: '600',
  },
  flightNo: {
    fontSize: 12,
    fontWeight: '500',
  },
  lowestTag: {
    fontSize: 11,
    fontWeight: '700',
  },
  timeLine: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
    marginTop: 4,
  },
  time: {
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: -0.4,
  },
  arrow: {
    fontSize: 12,
  },
  duration: {
    fontSize: 11,
    fontWeight: '500',
    marginLeft: 3,
  },
  taxLine: {
    fontSize: 11,
    marginTop: 4,
    fontWeight: '500',
  },
  rightCol: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  priceCol: {
    alignItems: 'flex-end',
  },
  bookHint: {
    fontSize: 9,
    marginTop: 1,
    fontWeight: '500',
  },
  watchIconBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
