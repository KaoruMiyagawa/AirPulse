import React from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Tabs, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../src/theme/ThemeProvider';
import { cardShadow } from '../../src/theme/tokens';

interface FloatingTabBarProps {
  state: {
    index: number;
    routes: { key: string; name: string }[];
  };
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

function FloatingPillTabBar({ state }: FloatingTabBarProps) {
  const { palette } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();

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
        {state.routes.map((route, index) => {
          const focused = state.index === index;
          const meta = TAB_META[route.name] ?? {
            label: route.name,
            icon: 'ellipse-outline' as const,
            activeIcon: 'ellipse' as const,
          };
          const iconName =
            route.name === 'settings'
              ? focused
                ? 'options'
                : 'options-outline'
              : focused
                ? meta.activeIcon
                : meta.icon;

          const onPress = () => {
            Haptics.selectionAsync();
            if (!focused) {
              const target = ROUTE_PATHS[route.name] ?? '/';
              router.navigate(target);
            }
          };

          return (
            <Pressable
              key={route.key}
              onPress={onPress}
              style={[
                styles.tabItem,
                focused && { backgroundColor: palette.accentSoft },
              ]}
            >
              <Ionicons
                name={iconName}
                size={18}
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
        })}
      </View>
    </View>
  );
}

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
      }}
      tabBar={(props) => <FloatingPillTabBar {...props} />}
    >
      <Tabs.Screen name="index" options={{ title: '雷达' }} />
      <Tabs.Screen name="boarding" options={{ title: '登机牌' }} />
      <Tabs.Screen name="settings" options={{ title: '设置' }} />
    </Tabs>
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
    padding: 5,
    gap: 4,
  },
  tabItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 999,
  },
  tabLabel: {
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: 0.1,
  },
});
