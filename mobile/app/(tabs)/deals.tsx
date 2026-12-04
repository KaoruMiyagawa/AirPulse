import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import { BookingSheet, BookingTarget } from '../../src/components/BookingSheet';
import {
  addDays,
  AIRLINE_MAP,
  formatIsoDate,
  formatShortDate,
  getAirportCity,
  isSameAirportCity,
} from '../../src/constants/aviation';
import { useAppStore } from '../../src/store/AppStore';
import { useTheme } from '../../src/theme/ThemeProvider';
import { cardShadow, tabularNums } from '../../src/theme/tokens';

type DealCategory = 'all' | 'domestic' | 'asia' | 'sea' | 'longhaul' | 'weekend';

interface DealTemplate {
  id: string;
  category: Exclude<DealCategory, 'all'>;
  defaultOrigin: string;
  destination: string;
  destCity: string;
  carrierCode: string;
  daysAhead: number;
  price: number;
  normalPrice: number;
  dropPercent: number;
  note: string;
}

interface DealItem extends DealTemplate {
  origin: string;
  originCity: string;
}

const CATEGORIES: { key: DealCategory; label: string }[] = [
  { key: 'all', label: '全部捡漏' },
  { key: 'domestic', label: '国内错峰' },
  { key: 'asia', label: '日韩港澳' },
  { key: 'sea', label: '东南亚' },
  { key: 'longhaul', label: '洲际特价' },
  { key: 'weekend', label: '周末往返' },
];

const DEAL_ORIGIN_HUBS = ['SHA', 'BJS', 'CAN', 'SZX', 'CTU', 'HGH', 'CKG', 'XIY'] as const;

const DEAL_TEMPLATES: DealTemplate[] = [
  {
    id: 'deal-osa',
    category: 'asia',
    defaultOrigin: 'SHA',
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
    id: 'deal-sel',
    category: 'weekend',
    defaultOrigin: 'SHA',
    destination: 'SEL',
    destCity: '首尔',
    carrierCode: 'KE',
    daysAhead: 6,
    price: 980,
    normalPrice: 1390,
    dropPercent: 29,
    note: '周五晚飞周日回 · 大韩含 23kg 托运',
  },
  {
    id: 'deal-bkk',
    category: 'sea',
    defaultOrigin: 'CAN',
    destination: 'BKK',
    destCity: '曼谷',
    carrierCode: 'TG',
    daysAhead: 10,
    price: 1260,
    normalPrice: 1840,
    dropPercent: 32,
    note: '泰航含 25kg 托运 · 免签说走就走',
  },
  {
    id: 'deal-syx',
    category: 'domestic',
    defaultOrigin: 'BJS',
    destination: 'SYX',
    destCity: '三亚',
    carrierCode: 'HU',
    daysAhead: 9,
    price: 540,
    normalPrice: 890,
    dropPercent: 39,
    note: '海航五星直飞 · 含 20kg 免费托运',
  },
  {
    id: 'deal-ctu',
    category: 'domestic',
    defaultOrigin: 'SHA',
    destination: 'CTU',
    destCity: '成都',
    carrierCode: '3U',
    daysAhead: 8,
    price: 460,
    normalPrice: 740,
    dropPercent: 38,
    note: '川航错峰含税直飞 · 特色餐食 + 20kg 行李',
  },
  {
    id: 'deal-tyo',
    category: 'asia',
    defaultOrigin: 'SHA',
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
    id: 'deal-sin',
    category: 'sea',
    defaultOrigin: 'BJS',
    destination: 'SIN',
    destCity: '新加坡',
    carrierCode: 'SQ',
    daysAhead: 18,
    price: 1790,
    normalPrice: 2480,
    dropPercent: 28,
    note: '新航含 25kg 托运 · 机上免费 Wi-Fi',
  },
  {
    id: 'deal-hkg',
    category: 'weekend',
    defaultOrigin: 'SZX',
    destination: 'HKG',
    destCity: '香港',
    carrierCode: 'CX',
    daysAhead: 7,
    price: 760,
    normalPrice: 1020,
    dropPercent: 25,
    note: '国泰直飞特惠 · 含 23kg 托运',
  },
  {
    id: 'deal-kul',
    category: 'sea',
    defaultOrigin: 'CTU',
    destination: 'KUL',
    destCity: '吉隆坡',
    carrierCode: 'MH',
    daysAhead: 13,
    price: 1180,
    normalPrice: 1690,
    dropPercent: 30,
    note: '马航免签直飞 · 含 20kg 免费托运',
  },
  {
    id: 'deal-xiy',
    category: 'domestic',
    defaultOrigin: 'HGH',
    destination: 'XIY',
    destCity: '西安',
    carrierCode: 'MU',
    daysAhead: 5,
    price: 410,
    normalPrice: 660,
    dropPercent: 38,
    note: '东航直飞低价窗口 · 含 23kg 行李',
  },
  {
    id: 'deal-lon',
    category: 'longhaul',
    defaultOrigin: 'SHA',
    destination: 'LON',
    destCity: '伦敦',
    carrierCode: 'BA',
    daysAhead: 26,
    price: 3890,
    normalPrice: 5450,
    dropPercent: 29,
    note: '英航希思罗直飞 · 近期罕见含税低价',
  },
  {
    id: 'deal-par',
    category: 'longhaul',
    defaultOrigin: 'BJS',
    destination: 'PAR',
    destCity: '巴黎',
    carrierCode: 'AF',
    daysAhead: 29,
    price: 4120,
    normalPrice: 5720,
    dropPercent: 28,
    note: '法航戴高乐直飞 · 含 23kg 托运行李',
  },
  {
    id: 'deal-dxb',
    category: 'longhaul',
    defaultOrigin: 'CAN',
    destination: 'DXB',
    destCity: '迪拜',
    carrierCode: 'EK',
    daysAhead: 21,
    price: 3360,
    normalPrice: 4680,
    dropPercent: 28,
    note: '阿联酋航空 A380 执飞 · 含 30kg 行李',
  },
  {
    id: 'deal-syd',
    category: 'longhaul',
    defaultOrigin: 'SZX',
    destination: 'SYD',
    destCity: '悉尼',
    carrierCode: 'QF',
    daysAhead: 24,
    price: 3580,
    normalPrice: 4920,
    dropPercent: 27,
    note: '澳航反季特惠 · 含 30kg 免费托运',
  },
];

export default function DealsScreen() {
  const { palette } = useTheme();
  const router = useRouter();
  const { addWatch, defaultOrigin } = useAppStore();
  const [category, setCategory] = useState<DealCategory>('all');
  const [originFilter, setOriginFilter] = useState<string>(defaultOrigin);
  const [bookingTarget, setBookingTarget] = useState<BookingTarget | null>(null);

  useEffect(() => {
    setOriginFilter(defaultOrigin);
  }, [defaultOrigin]);

  const originChips = useMemo(() => {
    const hubs: string[] = [defaultOrigin, ...DEAL_ORIGIN_HUBS.filter((c) => c !== defaultOrigin)];
    return ['ALL', ...hubs];
  }, [defaultOrigin]);

  const filtered = useMemo<DealItem[]>(() => {
    const byCat =
      category === 'all' ? DEAL_TEMPLATES : DEAL_TEMPLATES.filter((d) => d.category === category);

    return byCat
      .filter((d) => originFilter === 'ALL' || !isSameAirportCity(originFilter, d.destination))
      .map((d) => {
        const effectiveOrigin = originFilter === 'ALL' ? d.defaultOrigin : originFilter;
        const offset =
          originFilter === 'ALL' || effectiveOrigin === d.defaultOrigin
            ? 0
            : ((effectiveOrigin.charCodeAt(0) + d.destination.charCodeAt(0)) % 5 - 2) * 30;
        const price = Math.max(320, d.price + offset);
        const normalPrice = Math.max(price + 180, d.normalPrice + offset);
        const dropPercent = Math.round(((normalPrice - price) / normalPrice) * 100);
        return {
          ...d,
          origin: effectiveOrigin,
          originCity: getAirportCity(effectiveOrigin),
          price,
          normalPrice,
          dropPercent,
        };
      });
  }, [category, originFilter]);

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

      {/* Departure City Pills */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.filterScroll}
        contentContainerStyle={styles.filterRow}
      >
        {originChips.map((code) => {
          const active = originFilter === code;
          const label = code === 'ALL' ? '全国出发' : `${getAirportCity(code)}出发`;
          return (
            <Pressable
              key={code}
              onPress={() => {
                Haptics.selectionAsync();
                setOriginFilter(code);
              }}
              style={[
                styles.catPill,
                {
                  backgroundColor: active ? palette.text : palette.surface,
                  borderColor: active ? palette.text : palette.border,
                },
              ]}
            >
              <Text
                style={[
                  styles.catText,
                  { color: active ? palette.bg : palette.textSecondary },
                ]}
              >
                {label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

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
