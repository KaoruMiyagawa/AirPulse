import React, { useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Tabs, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import { AgentModal } from '../../src/components/AgentCapsule';
import { useAppStore } from '../../src/store/AppStore';
import { useTheme } from '../../src/theme/ThemeProvider';
import { cardShadow } from '../../src/theme/tokens';

interface FloatingTabBarProps {
  state: {
    index: number;
    routes: { key: string; name: string }[];
  };
  onOpenAgent: () => void;
}

const ROUTE_PATHS: Record<string, '/' | '/boarding' | '/settings'> = {
  index: '/',
  boarding: '/boarding',
  settings: '/settings',
};

const TAB_META: Record<
  string,
  { label: string; icon: keyof typeof Ionicons.glyphMap; activeIcon: keyof typeof Ionicons.glyphMap }
> = {
  index: { label: '雷达', icon: 'compass-outline', activeIcon: 'compass' },
  boarding: { label: '登机牌', icon: 'ticket-outline', activeIcon: 'ticket' },
  settings: { label: '设置', icon: 'options-outline', activeIcon: 'options' },
};

function FloatingPillTabBar({ state, onOpenAgent }: FloatingTabBarProps) {
  const { palette } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();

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
        style={[
          styles.tabItem,
          focused && { backgroundColor: palette.accentSoft },
        ]}
      >
        <Ionicons
          name={focused ? meta.activeIcon : meta.icon}
          size={17}
          color={focused ? palette.text : palette.textMuted}
        />
        <Text
          style={[
            styles.tabLabel,
            { color: focused ? palette.text : palette.textMuted },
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
        style={[
          styles.dockPill,
          cardShadow(palette),
          {
            backgroundColor: palette.dockBg,
            borderColor: palette.dockBorder,
          },
        ]}
      >
        {renderTab('index')}

        {/* Compact Center AI Agent Pill */}
        <Pressable
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            onOpenAgent();
          }}
          style={[styles.agentCenterBtn, { backgroundColor: palette.capsuleBg }]}
        >
          <Ionicons name="sparkles" size={13} color={palette.radarArc} />
          <Text style={[styles.agentCenterText, { color: palette.capsuleText }]}>Agent</Text>
        </Pressable>

        {renderTab('boarding')}
        {renderTab('settings')}
      </View>
    </View>
  );
}

export default function TabsLayout() {
  const [agentOpen, setAgentOpen] = useState(false);
  const { parseAndCreateWatch } = useAppStore();
  const router = useRouter();

  const handleAgentPrompt = async (prompt: string): Promise<string | null> => {
    const res = await parseAndCreateWatch(prompt);
    if (res.clarification) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      return `需要补充：${res.clarification.join('、')}`;
    }
    if (res.watch) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      const q = res.watch.query;
      const targetTxt = res.watch.target_price ? `目标 ≤ ¥${res.watch.target_price}` : '智能低价提醒';
      setTimeout(() => {
        setAgentOpen(false);
        router.navigate('/boarding');
      }, 950);
      return `已生成监控登机牌：${q.origin} → ${q.destination} (${q.date}) · ${targetTxt}`;
    }
    return null;
  };

  return (
    <>
      <Tabs
        screenOptions={{
          headerShown: false,
        }}
        tabBar={(props) => (
          <FloatingPillTabBar state={props.state} onOpenAgent={() => setAgentOpen(true)} />
        )}
      >
        <Tabs.Screen name="index" options={{ title: '雷达' }} />
        <Tabs.Screen name="boarding" options={{ title: '登机牌' }} />
        <Tabs.Screen name="settings" options={{ title: '设置' }} />
      </Tabs>

      <AgentModal
        visible={agentOpen}
        onClose={() => setAgentOpen(false)}
        onSubmitPrompt={handleAgentPrompt}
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
    paddingTop: 4,
  },
  dockPill: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 999,
    borderWidth: 1,
    padding: 4,
    gap: 3,
  },
  tabItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 11,
    paddingVertical: 9,
    borderRadius: 999,
  },
  tabLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  agentCenterBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: 999,
    marginHorizontal: 2,
  },
  agentCenterText: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
});
