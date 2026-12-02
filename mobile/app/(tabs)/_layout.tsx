import React from 'react';
import { Platform, StyleSheet } from 'react-native';
import { Tabs } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../src/theme/ThemeProvider';

export default function TabsLayout() {
  const { palette } = useTheme();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: palette.accent,
        tabBarInactiveTintColor: palette.textMuted,
        tabBarStyle: {
          backgroundColor: palette.tabBarBg,
          borderTopColor: palette.border,
          borderTopWidth: StyleSheet.hairlineWidth,
          height: Platform.OS === 'ios' ? 82 : 64,
          paddingTop: 6,
          paddingBottom: Platform.OS === 'ios' ? 24 : 8,
        },
        tabBarLabelStyle: {
          fontSize: 10,
          fontWeight: '700',
          letterSpacing: 0.6,
        },
      }}
      screenListeners={{
        tabPress: () => {
          Haptics.selectionAsync();
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'RADAR',
          tabBarIcon: ({ focused }) => (
            <Ionicons
              name={focused ? 'radio' : 'radio-outline'}
              size={21}
              color={focused ? palette.accent : palette.textMuted}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="boarding"
        options={{
          title: 'BOARDING',
          tabBarIcon: ({ focused }) => (
            <Ionicons
              name={focused ? 'ticket' : 'ticket-outline'}
              size={21}
              color={focused ? palette.accent : palette.textMuted}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: 'SETTINGS',
          tabBarIcon: ({ focused }) => (
            <Ionicons
              name={focused ? 'options' : 'options-outline'}
              size={21}
              color={focused ? palette.accent : palette.textMuted}
            />
          ),
        }}
      />
    </Tabs>
  );
}
