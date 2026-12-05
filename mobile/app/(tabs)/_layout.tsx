import React, { useEffect, useState } from 'react';
import {
  LayoutChangeEvent,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from 'react-native';
import { Tabs, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { AgentModal } from '../../src/components/AgentCapsule';
import { useAppStore } from '../../src/store/AppStore';
import {
  EASE_OUT,
  PRESS_IN_TIMING,
  PRESS_OUT_TIMING,
  PRESS_RETENTION,
  SPRING_LENS,
} from '../../src/theme/motion';
import { useTheme } from '../../src/theme/ThemeProvider';

interface FloatingTabBarProps {
  state: {
    index: number;
    routes: { key: string; name: string }[];
  };
  onOpenAgent: () => void;
}

const ROUTE_PATHS: Record<string, '/' | '/deals' | '/boarding' | '/settings'> = {
  index: '/',
  deals: '/deals',
  boarding: '/boarding',
  settings: '/settings',
};

const ROUTE_TO_SLOT: Record<string, number> = {
  index: 0,
  deals: 1,
  boarding: 3,
  settings: 4,
};

const TAB_META: Record<
  string,
  { label: string; icon: keyof typeof Ionicons.glyphMap; activeIcon: keyof typeof Ionicons.glyphMap }
> = {
  index: { label: '雷达', icon: 'compass-outline', activeIcon: 'compass' },
  deals: { label: '捡漏', icon: 'flame-outline', activeIcon: 'flame' },
  boarding: { label: '登机牌', icon: 'ticket-outline', activeIcon: 'ticket' },
  settings: { label: '设置', icon: 'options-outline', activeIcon: 'options' },
};

function LiquidGlassTabBar({ state, onOpenAgent }: FloatingTabBarProps) {
  const { palette, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const [pillWidth, setPillWidth] = useState(356);
  const orbScale = useSharedValue(1);
  const activeRouteName = state.routes[state.index]?.name ?? 'index';
  const activeSlot = ROUTE_TO_SLOT[activeRouteName] ?? 0;

  const padH = 6;
  const slotWidth = Math.max(48, (pillWidth - padH * 2) / 5);

  const lensX = useSharedValue(padH + activeSlot * slotWidth);
  const lensScaleX = useSharedValue(1);

  useEffect(() => {
    const targetX = padH + activeSlot * slotWidth;
    lensX.set(withSpring(targetX, SPRING_LENS));
    lensScaleX.set(
      withSequence(
        withTiming(1.08, { duration: 90, easing: EASE_OUT }),
        withSpring(1, SPRING_LENS)
      )
    );
  }, [activeSlot, slotWidth, lensX, lensScaleX]);

  const onLayoutDock = (e: LayoutChangeEvent) => {
    const w = Math.floor(e.nativeEvent.layout.width);
    if (w > 180) setPillWidth(w);
  };

  const lensAnimStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: lensX.value }, { scaleX: lensScaleX.value }],
  }));

  const orbStyle = useAnimatedStyle(() => ({
    transform: [{ scale: orbScale.value }],
  }));

  // Authentic Apple iOS 26 Liquid Glass material on web + clean translucent fallback on native
  const glassDockWebStyle: ViewStyle =
    Platform.OS === 'web'
      ? ({
          backdropFilter: 'blur(26px) saturate(190%)',
          WebkitBackdropFilter: 'blur(26px) saturate(190%)',
          boxShadow: isDark
            ? '0 12px 34px rgba(0,0,0,0.48), inset 0 1px 0 rgba(255,255,255,0.20), inset 0 -1px 0 rgba(255,255,255,0.06)'
            : '0 12px 32px rgba(15,23,42,0.12), inset 0 1.5px 0 rgba(255,255,255,0.92), inset 0 -1px 0 rgba(15,23,42,0.05)',
        } as unknown as ViewStyle)
      : {
          shadowColor: palette.shadowColor,
          shadowOffset: { width: 0, height: 10 },
          shadowOpacity: isDark ? 0.45 : 0.12,
          shadowRadius: 24,
          elevation: 8,
        };

  const glassLensWebStyle: ViewStyle =
    Platform.OS === 'web'
      ? ({
          boxShadow: isDark
            ? '0 2px 10px rgba(0,0,0,0.30), inset 0 1px 0 rgba(255,255,255,0.26)'
            : '0 3px 12px rgba(15,23,42,0.09), inset 0 1.5px 0 rgba(255,255,255,0.98)',
        } as unknown as ViewStyle)
      : {};

  const renderTab = (routeName: string) => {
    const idx = state.routes.findIndex((r) => r.name === routeName);
    const focused = state.index === idx;
    const meta = TAB_META[routeName];
    if (!meta) return null;

    return (
      <Pressable
        key={routeName}
        onPress={() => {
          Haptics.selectionAsync();
          if (!focused) {
            router.navigate(ROUTE_PATHS[routeName] ?? '/');
          }
        }}
        style={styles.tabItem}
      >
        <Ionicons
          name={focused ? meta.activeIcon : meta.icon}
          size={18}
          color={focused ? (isDark ? '#FFFFFF' : '#0066FF') : palette.textMuted}
        />
        <Text
          style={[
            styles.tabLabel,
            { color: focused ? (isDark ? '#FFFFFF' : '#0066FF') : palette.textMuted },
          ]}
        >
          {meta.label}
        </Text>
      </Pressable>
    );
  };

  return (
    <View
      pointerEvents="box-none"
      style={[
        styles.dockOuter,
        {
          paddingBottom: Math.max(insets.bottom, Platform.OS === 'ios' ? 14 : 12),
        },
      ]}
    >
      <View
        onLayout={onLayoutDock}
        style={[
          styles.dockPill,
          glassDockWebStyle,
          {
            backgroundColor: isDark
              ? 'rgba(22, 26, 36, 0.56)'
              : 'rgba(255, 255, 255, 0.58)',
            borderColor: isDark
              ? 'rgba(255, 255, 255, 0.16)'
              : 'rgba(255, 255, 255, 0.78)',
          },
        ]}
      >
        {/* Sliding Liquid Glass Lens */}
        <Animated.View
          pointerEvents="none"
          style={[
            styles.liquidLens,
            glassLensWebStyle,
            lensAnimStyle,
            {
              width: slotWidth,
              backgroundColor: isDark
                ? 'rgba(255, 255, 255, 0.14)'
                : 'rgba(255, 255, 255, 0.82)',
              borderColor: isDark
                ? 'rgba(255, 255, 255, 0.22)'
                : 'rgba(255, 255, 255, 0.96)',
            },
          ]}
        />

        {/* Left Pair: 雷达 · 捡漏 */}
        {renderTab('index')}
        {renderTab('deals')}

        {/* Dead-Center Symmetrical Agent Glass Orb */}
        <View style={styles.orbSlot}>
          <Pressable
            pressRetentionOffset={PRESS_RETENTION}
            onPressIn={() => orbScale.set(withTiming(0.95, PRESS_IN_TIMING))}
            onPressOut={() => orbScale.set(withTiming(1, PRESS_OUT_TIMING))}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              onOpenAgent();
            }}
          >
            <Animated.View
              style={[
                styles.agentOrb,
                orbStyle,
                {
                  backgroundColor: isDark ? 'rgba(59, 130, 246, 0.24)' : 'rgba(17, 19, 24, 0.88)',
                  borderColor: isDark ? 'rgba(96, 165, 250, 0.45)' : 'rgba(255, 255, 255, 0.35)',
                },
              ]}
            >
              <Ionicons
                name="sparkles"
                size={17}
                color={isDark ? '#60A5FA' : '#FFFFFF'}
              />
            </Animated.View>
          </Pressable>
        </View>

        {/* Right Pair: 登机牌 · 设置 */}
        {renderTab('boarding')}
        {renderTab('settings')}
      </View>
    </View>
  );
}

export default function TabsLayout() {
  const [agentOpen, setAgentOpen] = useState(false);
  const { parseAndCreateWatch, addWatch, defaultOrigin, requestRadarRoute } = useAppStore();
  const router = useRouter();

  const handleCreateWatchFromPrompt = async (prompt: string) => {
    const res = await parseAndCreateWatch(prompt);
    if (res.clarification) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      return { text: `需要补充：${res.clarification.join('、')}`, created: false };
    }
    if (res.watch) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      const q = res.watch.query;
      return {
        text: `已为你生成 30 分钟后台蹲守登机牌：`,
        routeLabel: `${q.origin} → ${q.destination} (${q.date})`,
        targetPrice: res.watch.target_price,
        created: true,
      };
    }
    return { text: '未能解析该监控需求，可以换个说法试试。', created: false };
  };

  return (
    <>
      <Tabs
        screenOptions={{
          headerShown: false,
          animation: 'none',
        }}
        tabBar={(props) => (
          <LiquidGlassTabBar state={props.state} onOpenAgent={() => setAgentOpen(true)} />
        )}
      >
        <Tabs.Screen name="index" options={{ title: '雷达' }} />
        <Tabs.Screen name="deals" options={{ title: '捡漏' }} />
        <Tabs.Screen name="boarding" options={{ title: '登机牌' }} />
        <Tabs.Screen name="settings" options={{ title: '设置' }} />
      </Tabs>

      <AgentModal
        visible={agentOpen}
        onClose={() => setAgentOpen(false)}
        defaultOrigin={defaultOrigin}
        onCreateWatchFromPrompt={handleCreateWatchFromPrompt}
        onQuickWatchOffer={async (offer) => {
          await addWatch({
            query: {
              transport_type: offer.transportType,
              origin: offer.origin,
              destination: offer.destination,
              date: offer.date,
              airlines: [offer.carrierCode],
            },
            target_price: Math.max(200, offer.price - 40),
            active: true,
          });
        }}
        onJumpToRadar={(params) => {
          requestRadarRoute(params);
          setAgentOpen(false);
          router.navigate('/');
        }}
        onJumpToBoarding={() => {
          setAgentOpen(false);
          router.navigate('/boarding');
        }}
      />
    </>
  );
}

const styles = StyleSheet.create({
  dockOuter: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    paddingHorizontal: 14,
  },
  dockPill: {
    width: '100%',
    maxWidth: 368,
    height: 58,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 6,
  },
  liquidLens: {
    position: 'absolute',
    left: 0,
    top: 5,
    height: 46,
    borderRadius: 999,
    borderWidth: 1,
  },
  tabItem: {
    flex: 1,
    height: 46,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  tabLabel: {
    fontSize: 10,
    fontWeight: '700',
  },
  orbSlot: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  agentOrb: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
