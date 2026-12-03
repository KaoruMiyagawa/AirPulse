import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import { BoardingPassCard } from '../../src/components/BoardingPassCard';
import { BookingSheet, BookingTarget } from '../../src/components/BookingSheet';
import { useAppStore } from '../../src/store/AppStore';
import { useTheme } from '../../src/theme/ThemeProvider';
import { cardShadow, tabularNums } from '../../src/theme/tokens';

export default function BoardingScreen() {
  const { palette } = useTheme();
  const router = useRouter();
  const {
    watches,
    rescanWatch,
    toggleWatchActive,
    updateWatchTargetPrice,
    removeWatch,
  } = useAppStore();
  const [bookingTarget, setBookingTarget] = useState<BookingTarget | null>(null);

  const activeCount = watches.filter((w) => w.active).length;

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: palette.bg }]} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={[styles.title, { color: palette.text }]}>登机牌监控</Text>
          <Text style={[styles.subtitle, tabularNums, { color: palette.textMuted }]}>
            {activeCount} 张后台每 30 分钟自动巡检
          </Text>
        </View>

        <Pressable
          onPress={() => {
            Haptics.selectionAsync();
            router.push('/');
          }}
          style={[
            styles.addBtn,
            cardShadow(palette),
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}
        >
          <Ionicons name="add" size={16} color={palette.radarArc} />
          <Text style={[styles.addBtnText, { color: palette.text }]}>新增航线</Text>
        </Pressable>
      </View>

      {/* Subtle Gesture Guide */}
      <View style={styles.guideBar}>
        <Text style={[styles.guideText, { color: palette.textMuted }]}>
          右滑重扫 · 左滑暂停或撕毁 · 点开调目标价或直达购票
        </Text>
      </View>

      <ScrollView
        style={styles.flex}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
      >
        {watches.length === 0 ? (
          <View
            style={[
              styles.emptyCard,
              { backgroundColor: palette.surface, borderColor: palette.border },
            ]}
          >
            <Ionicons name="ticket-outline" size={28} color={palette.textMuted} />
            <Text style={[styles.emptyTitle, { color: palette.text }]}>暂无蹲守登机牌</Text>
            <Text style={[styles.emptyDesc, { color: palette.textMuted }]}>
              点底部中央 Agent 按钮说一句话，或在雷达页点 + 创建监控
            </Text>
          </View>
        ) : (
          watches.map((watch) => (
            <BoardingPassCard
              key={watch.id}
              watch={watch}
              onRescan={rescanWatch}
              onToggleActive={toggleWatchActive}
              onUpdateTargetPrice={updateWatchTargetPrice}
              onOpenBooking={(w) =>
                setBookingTarget({
                  transportType: w.query.transport_type,
                  origin: w.query.origin,
                  destination: w.query.destination,
                  date: w.query.date,
                  price: w.currentPrice,
                  carrierCode: w.query.airlines[0],
                })
              }
              onDelete={removeWatch}
            />
          ))
        )}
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 6,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  subtitle: {
    fontSize: 12,
    marginTop: 2,
    fontWeight: '500',
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
  },
  addBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
  guideBar: {
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  guideText: {
    fontSize: 11,
    fontWeight: '500',
  },
  listContent: {
    paddingBottom: 112,
  },
  emptyCard: {
    marginHorizontal: 16,
    marginTop: 24,
    borderRadius: 18,
    borderWidth: 1,
    padding: 32,
    alignItems: 'center',
    gap: 8,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '700',
    marginTop: 4,
  },
  emptyDesc: {
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 18,
  },
});
