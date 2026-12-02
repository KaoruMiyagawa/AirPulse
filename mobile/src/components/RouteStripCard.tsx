import React, { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import {
  addDays,
  AIRPORTS,
  formatIsoDate,
  formatShortDate,
  getAirportCity,
} from '../constants/aviation';
import { useTheme } from '../theme/ThemeProvider';
import { SPRING_SNAPPY, tabularNums } from '../theme/tokens';

interface RouteStripCardProps {
  origin: string;
  destination: string;
  date: string;
  onChangeOrigin: (code: string) => void;
  onChangeDestination: (code: string) => void;
  onSwap: () => void;
  onChangeDate: (iso: string) => void;
}

export function RouteStripCard({
  origin,
  destination,
  date,
  onChangeOrigin,
  onChangeDestination,
  onSwap,
  onChangeDate,
}: RouteStripCardProps) {
  const { palette } = useTheme();
  const [pickerTarget, setPickerTarget] = useState<'origin' | 'destination' | 'date' | null>(null);
  const rotation = useSharedValue(0);

  const swapAnimStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotation.value}deg` }],
  }));

  const handleSwap = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    rotation.value = withSpring(rotation.value + 180, SPRING_SNAPPY);
    onSwap();
  };

  const upcomingDates = Array.from({ length: 21 }, (_, idx) => formatIsoDate(addDays(new Date(), idx + 1)));

  return (
    <>
      <View
        style={[
          styles.card,
          {
            backgroundColor: palette.surface,
            borderColor: palette.border,
          },
        ]}
      >
        {/* Origin */}
        <Pressable
          style={styles.endpoint}
          onPress={() => {
            Haptics.selectionAsync();
            setPickerTarget('origin');
          }}
        >
          <Text style={[styles.iata, tabularNums, { color: palette.text }]}>{origin}</Text>
          <Text style={[styles.city, { color: palette.textMuted }]}>{getAirportCity(origin)}</Text>
        </Pressable>

        {/* Animated swap button */}
        <Pressable
          onPress={handleSwap}
          style={[
            styles.swapBtn,
            { backgroundColor: palette.surfaceMuted, borderColor: palette.border },
          ]}
          hitSlop={10}
        >
          <Animated.View style={swapAnimStyle}>
            <Ionicons name="swap-horizontal" size={16} color={palette.accent} />
          </Animated.View>
        </Pressable>

        {/* Destination */}
        <Pressable
          style={styles.endpoint}
          onPress={() => {
            Haptics.selectionAsync();
            setPickerTarget('destination');
          }}
        >
          <Text style={[styles.iata, tabularNums, { color: palette.text }]}>{destination}</Text>
          <Text style={[styles.city, { color: palette.textMuted }]}>
            {getAirportCity(destination)}
          </Text>
        </Pressable>

        {/* Vertical divider */}
        <View style={[styles.divider, { backgroundColor: palette.border }]} />

        {/* Date */}
        <Pressable
          style={styles.dateBox}
          onPress={() => {
            Haptics.selectionAsync();
            setPickerTarget('date');
          }}
        >
          <Text style={[styles.dateLabel, { color: palette.textMuted }]}>出发</Text>
          <Text style={[styles.dateValue, tabularNums, { color: palette.text }]} numberOfLines={1}>
            {formatShortDate(date)}
          </Text>
        </Pressable>
      </View>

      {/* Minimalist Sheet Picker */}
      <Modal
        visible={pickerTarget !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setPickerTarget(null)}
      >
        <Pressable style={styles.backdrop} onPress={() => setPickerTarget(null)}>
          <Pressable
            style={[
              styles.sheet,
              { backgroundColor: palette.surfaceElevated, borderColor: palette.border },
            ]}
            onPress={() => {}}
          >
            <View style={styles.sheetHeader}>
              <Text style={[styles.sheetTitle, { color: palette.text }]}>
                {pickerTarget === 'origin'
                  ? '选择出发机场'
                  : pickerTarget === 'destination'
                    ? '选择到达机场'
                    : '选择出发日期'}
              </Text>
              <Pressable onPress={() => setPickerTarget(null)} hitSlop={12}>
                <Ionicons name="close" size={20} color={palette.textMuted} />
              </Pressable>
            </View>

            <ScrollView style={styles.sheetList} showsVerticalScrollIndicator={false}>
              {pickerTarget === 'date'
                ? upcomingDates.map((iso) => {
                    const active = iso === date;
                    return (
                      <Pressable
                        key={iso}
                        style={[
                          styles.optionRow,
                          {
                            borderBottomColor: palette.border,
                            backgroundColor: active ? palette.accentSoft : 'transparent',
                          },
                        ]}
                        onPress={() => {
                          Haptics.selectionAsync();
                          onChangeDate(iso);
                          setPickerTarget(null);
                        }}
                      >
                        <Text
                          style={[
                            styles.optionPrimary,
                            tabularNums,
                            { color: active ? palette.accent : palette.text },
                          ]}
                        >
                          {formatShortDate(iso)}
                        </Text>
                        <Text style={[styles.optionSecondary, tabularNums, { color: palette.textMuted }]}>
                          {iso}
                        </Text>
                      </Pressable>
                    );
                  })
                : AIRPORTS.map((ap) => {
                    const active =
                      (pickerTarget === 'origin' && ap.code === origin) ||
                      (pickerTarget === 'destination' && ap.code === destination);
                    const disabled =
                      (pickerTarget === 'origin' && ap.code === destination) ||
                      (pickerTarget === 'destination' && ap.code === origin);
                    return (
                      <Pressable
                        key={ap.code}
                        disabled={disabled}
                        style={[
                          styles.optionRow,
                          {
                            borderBottomColor: palette.border,
                            backgroundColor: active ? palette.accentSoft : 'transparent',
                            opacity: disabled ? 0.35 : 1,
                          },
                        ]}
                        onPress={() => {
                          Haptics.selectionAsync();
                          if (pickerTarget === 'origin') onChangeOrigin(ap.code);
                          else onChangeDestination(ap.code);
                          setPickerTarget(null);
                        }}
                      >
                        <View style={styles.optionLeft}>
                          <Text
                            style={[
                              styles.optionCode,
                              tabularNums,
                              { color: active ? palette.accent : palette.text },
                            ]}
                          >
                            {ap.code}
                          </Text>
                          <Text style={[styles.optionPrimary, { color: palette.text }]}>
                            {ap.city}
                          </Text>
                        </View>
                        <Text style={[styles.optionSecondary, { color: palette.textMuted }]}>
                          {ap.airport}
                        </Text>
                      </Pressable>
                    );
                  })}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  card: {
    marginHorizontal: 16,
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
  },
  endpoint: {
    alignItems: 'center',
    minWidth: 56,
  },
  iata: {
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  city: {
    fontSize: 11,
    marginTop: 1,
    fontWeight: '500',
  },
  swapBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 8,
  },
  divider: {
    width: 1,
    height: 28,
    marginHorizontal: 12,
  },
  dateBox: {
    flex: 1,
    justifyContent: 'center',
  },
  dateLabel: {
    fontSize: 10,
    fontWeight: '600',
    letterSpacing: 0.5,
  },
  dateValue: {
    fontSize: 14,
    fontWeight: '700',
    marginTop: 2,
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    borderWidth: 1,
    maxHeight: '62%',
    paddingBottom: 28,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  sheetTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  sheetList: {
    paddingHorizontal: 12,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 13,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderRadius: 10,
  },
  optionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  optionCode: {
    fontSize: 16,
    fontWeight: '800',
    width: 44,
  },
  optionPrimary: {
    fontSize: 15,
    fontWeight: '600',
  },
  optionSecondary: {
    fontSize: 12,
  },
});
