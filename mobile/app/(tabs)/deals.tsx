import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import { BookingSheet, BookingTarget } from '../../src/components/BookingSheet';
import { addDays, AIRLINE_MAP, formatIsoDate, formatShortDate } from '../../src/constants/aviation';
import { useAppStore } from '../../src/store/AppStore';
import { useTheme } from '../../src/theme/ThemeProvider';
import { cardShadow, tabularNums } from '../../src/theme/tokens';

type DealCategory = 'all' | 'asia' | 'domestic' | 'weekend';

interface DealItem {
  id: string;
  category: Exclude<DealCategory, 'all'>;
  origin: string;
  originCity: string;
  destination: string;
  destCity: string;
  carrierCode: string;
  daysAhead: number;
  price: number;
  normalPrice: number;
  dropPercent: number;
  note: string;
}

const CATEGORIES: { key: DealCategory; label: string }[] = [
  { key: 'all', label: '全部捡漏' },
  { key: 'asia', label: '日韩亚太' },
  { key: 'domestic', label: '国内错峰' },
  { key: 'weekend', label: '周末往返' },
];

const DEALS: DealItem[] = [
  {
    id: 'deal-sha-osa',
    category: 'asia',
    origin: 'SHA',
    originCity: '上海',
    destination: 'OSA',
    destCity: '大阪',
    carrierCode: 'HO',
    daysAhead: 11,
    price: 1090,
    normalPrice: 1580,
    dropPercent: 31,
    note: '吉祥含 20kg 托运 · 近 30 天历史低谷',
  },
  {
    id: 'deal-sha-icn',
    category: 'weekend',
    origin: 'SHA',
    originCity: '上海',
    destination: 'ICN',
    destCity: '首尔',
    carrierCode: 'KE',
    daysAhead: 6,
    price: 980,
    normalPrice: 1390,
    dropPercent: 29,
    note: '周五晚飞周日回 · 大韩含 23kg 托运',
  },
  {
    id: 'deal-sha-ctu',
    category: 'domestic',
    origin: 'SHA',
    originCity: '上海',
    destination: 'CTU',
    destCity: '成都',
    carrierCode: '3U',
    daysAhead: 8,
    price: 460,
    normalPrice: 740,
    dropPercent: 38,
    note: '川航错峰含税直飞 · 含 20kg 托运',
  },
  {
    id: 'deal-sha-tyo',
    category: 'asia',
    origin: 'SHA',
    originCity: '上海',
    destination: 'TYO',
    destCity: '东京',
    carrierCode: 'NH',
    daysAhead: 14,
    price: 1620,
    normalPrice: 2190,
    dropPercent: 26,
    note: '全日空五星直飞 · 含 2×23kg 行李',
  },
  {
    id: 'deal-can-hkg',
    category: 'weekend',
    origin: 'SHA',
    originCity: '上海',
    destination: 'HKG',
    destCity: '香港',
    carrierCode: 'CX',
    daysAhead: 9,
    price: 790,
    normalPrice: 1020,
    dropPercent: 22,
    note: '国泰直飞特惠 · 含 23kg 托运',
  },
  {
    id: 'deal-bjs-sin',
    category: 'asia',
    origin: 'BJS',
    originCity: '北京',
    destination: 'SIN',
    destCity: '新加坡',
    carrierCode: 'SQ',
    daysAhead: 18,
    price: 1890,
    normalPrice: 2560,
    dropPercent: 26,
    note: '新航含 25kg 托运 · 机上免费 Wi-Fi',
  },
];

export default function DealsScreen() {
  const { palette } = useTheme();
  const router = useRouter();
  const { addWatch } = useAppStore();
  const [category, setCategory] = useState<DealCategory>('all');
  const [bookingTarget, setBookingTarget] = useState<BookingTarget | null>(null);

  const filtered = useMemo(
    () => (category === 'all' ? DEALS : DEALS.filter((d) => d.category === category)),
    [category]
  );

  const handleWatchDeal = async (deal: DealItem, isoDate: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    await addWatch({
      query: {
        transport_type: 'flight',
        origin: deal.origin,
        destination: deal.destination,
        date: isoDate,
        airlines: [deal.carrierCode],
      },
      target_price: Math.max(300, deal.price - 50),
      active: true,
    });
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    router.navigate('/boarding');
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: palette.bg }]} edges={['top']}>
      <View style={styles.header}>
        <View>
          <Text style={[styles.title, { color: palette.text }]}>特价捡漏</Text>
          <Text style={[styles.subtitle, { color: palette.textMuted }]}>
            按 30 天历史跌幅实时精选 · 全部含机建燃油
          </Text>
        </View>
      </View>

      {/* Category Filter Pills */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.filterScroll}
        contentContainerStyle={styles.filterRow}
      >
        {CATEGORIES.map((cat) => {
          const active = cat.key === category;
          return (
            <Pressable
              key={cat.key}
              onPress={() => {
                Haptics.selectionAsync();
                setCategory(cat.key);
              }}
              style={[
                styles.catPill,
                {
                  backgroundColor: active ? palette.accent : palette.surface,
                  borderColor: active ? palette.accent : palette.border,
                },
              ]}
            >
              <Text
                style={[
                  styles.catText,
                  { color: active ? palette.accentText : palette.textSecondary },
                ]}
              >
                {cat.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <ScrollView
        style={styles.flex}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
      >
        {filtered.map((deal) => {
          const isoDate = formatIsoDate(addDays(new Date(), deal.daysAhead));
          const airline = AIRLINE_MAP[deal.carrierCode];

          return (
            <Pressable
              key={deal.id}
              onPress={() => {
                Haptics.selectionAsync();
                setBookingTarget({
                  origin: deal.origin,
                  destination: deal.destination,
                  date: isoDate,
                  price: deal.price,
                  carrierCode: deal.carrierCode,
                });
              }}
              style={[
                styles.card,
                cardShadow(palette),
                { backgroundColor: palette.surface, borderColor: palette.border },
              ]}
            >
              <View style={styles.cardTop}>
                <View style={styles.routeLeft}>
                  <View style={styles.routeCodeRow}>
                    <Text style={[styles.routeCode, tabularNums, { color: palette.text }]}>
                      {deal.originCity} → {deal.destCity}
                    </Text>
                    <View style={[styles.dropBadge, { backgroundColor: palette.successSoft }]}>
                      <Text style={[styles.dropText, tabularNums, { color: palette.success }]}>
                        ▼ {deal.dropPercent}%
                      </Text>
                    </View>
                  </View>
                  <Text style={[styles.metaText, tabularNums, { color: palette.textMuted }]}>
                    {formatShortDate(isoDate)} · {airline?.shortName ?? deal.carrierCode}{' '}
                    {deal.carrierCode}
                  </Text>
                </View>

                <View style={styles.priceRight}>
                  <Text style={[styles.priceMain, tabularNums, { color: palette.success }]}>
                    ¥{deal.price.toLocaleString('en-US')}
                  </Text>
                  <Text style={[styles.priceStrike, tabularNums, { color: palette.textMuted }]}>
                    均价 ¥{deal.normalPrice}
                  </Text>
                </View>
              </View>

              <View style={[styles.cardFooter, { borderTopColor: palette.hairline }]}>
                <Text style={[styles.noteText, { color: palette.textSecondary }]} numberOfLines={1}>
                  {deal.note}
                </Text>

                <Pressable
                  onPress={() => handleWatchDeal(deal, isoDate)}
                  style={[styles.watchBtn, { backgroundColor: palette.surfaceMuted }]}
                  hitSlop={8}
                >
                  <Ionicons name="notifications-outline" size={12} color={palette.text} />
                  <Text style={[styles.watchBtnText, { color: palette.text }]}>蹲守</Text>
                </Pressable>
              </View>
            </Pressable>
          );
        })}
      </ScrollView>

      <BookingSheet target={bookingTarget} onClose={() => setBookingTarget(null)} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 18,
    paddingTop: 8,
    paddingBottom: 10,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  subtitle: {
    fontSize: 12,
    marginTop: 2,
    fontWeight: '500',
  },
  filterScroll: {
    maxHeight: 42,
    marginBottom: 8,
  },
  filterRow: {
    paddingHorizontal: 18,
    gap: 8,
    alignItems: 'center',
  },
  catPill: {
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
  },
  catText: {
    fontSize: 12,
    fontWeight: '600',
  },
  listContent: {
    paddingHorizontal: 18,
    paddingTop: 4,
    paddingBottom: 112,
    gap: 12,
  },
  card: {
    borderRadius: 20,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 12,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  routeLeft: {
    flex: 1,
  },
  routeCodeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  routeCode: {
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  dropBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
  },
  dropText: {
    fontSize: 10,
    fontWeight: '800',
  },
  metaText: {
    fontSize: 12,
    marginTop: 4,
    fontWeight: '500',
  },
  priceRight: {
    alignItems: 'flex-end',
  },
  priceMain: {
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  priceStrike: {
    fontSize: 10,
    textDecorationLine: 'line-through',
    marginTop: 1,
  },
  cardFooter: {
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  noteText: {
    flex: 1,
    fontSize: 11,
    fontWeight: '500',
  },
  watchBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  watchBtnText: {
    fontSize: 11,
    fontWeight: '700',
  },
});
