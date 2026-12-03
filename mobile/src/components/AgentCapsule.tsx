import React, { useState } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import Animated, { FadeInUp, FadeOutDown } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeProvider';
import { cardShadow } from '../theme/tokens';

interface AgentCapsuleProps {
  onSubmitPrompt: (prompt: string) => Promise<string | null>;
}

const QUICK_PROMPTS = [
  '下周五上海飞东京，只看东航，2000 内提醒我',
  '下周上海飞北京，国航 800 内提醒',
];

export function AgentCapsule({ onSubmitPrompt }: AgentCapsuleProps) {
  const { palette } = useTheme();
  const [text, setText] = useState('');
  const [focused, setFocused] = useState(false);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const handleSend = async (input?: string) => {
    const prompt = (input ?? text).trim();
    if (!prompt || busy) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setBusy(true);
    setFeedback(null);
    Keyboard.dismiss();

    try {
      const msg = await onSubmitPrompt(prompt);
      setText('');
      setFocused(false);
      if (msg) {
        setFeedback(msg);
        setTimeout(() => setFeedback(null), 3200);
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.container}>
      {feedback && (
        <Animated.View
          entering={FadeInUp.springify().damping(22)}
          exiting={FadeOutDown.duration(180)}
          style={[
            styles.toast,
            cardShadow(palette),
            { backgroundColor: palette.surfaceElevated, borderColor: palette.border },
          ]}
        >
          <Ionicons name="checkmark-circle" size={16} color={palette.success} />
          <Text style={[styles.toastText, { color: palette.text }]} numberOfLines={2}>
            {feedback}
          </Text>
        </Animated.View>
      )}

      {focused && !text && (
        <Animated.View entering={FadeInUp.duration(160)} style={styles.chipsRow}>
          {QUICK_PROMPTS.map((q) => (
            <Pressable
              key={q}
              onPress={() => handleSend(q)}
              style={[
                styles.chip,
                cardShadow(palette),
                { backgroundColor: palette.surfaceElevated, borderColor: palette.border },
              ]}
            >
              <Text style={[styles.chipText, { color: palette.textSecondary }]} numberOfLines={1}>
                “{q}”
              </Text>
            </Pressable>
          ))}
        </Animated.View>
      )}

      <View
        style={[
          styles.capsule,
          cardShadow(palette),
          {
            backgroundColor: palette.capsuleBg,
            borderColor: focused ? palette.radarArc : palette.border,
          },
        ]}
      >
        <View style={[styles.sparkBadge, { backgroundColor: palette.radarArc }]}>
          <Ionicons name="sparkles" size={12} color="#FFFFFF" />
        </View>

        <TextInput
          value={text}
          onChangeText={setText}
          onFocus={() => {
            Haptics.selectionAsync();
            setFocused(true);
          }}
          onBlur={() => setFocused(false)}
          onSubmitEditing={() => handleSend()}
          returnKeyType="send"
          placeholder="对 Agent 说：下周五上海飞东京，2000 内提醒"
          placeholderTextColor={palette.capsulePlaceholder}
          style={[styles.input, { color: palette.capsuleText }]}
        />

        <Pressable
          onPress={() => handleSend()}
          disabled={busy || !text.trim()}
          style={[
            styles.sendBtn,
            {
              backgroundColor: text.trim() ? palette.radarArc : 'rgba(255,255,255,0.12)',
            },
          ]}
        >
          {busy ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <Ionicons name="arrow-up" size={15} color="#FFFFFF" />
          )}
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 18,
  },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 8,
  },
  toastText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
  },
  chipsRow: {
    gap: 6,
    marginBottom: 8,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 14,
    borderWidth: 1,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '500',
  },
  capsule: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 999,
    borderWidth: 1,
    paddingLeft: 8,
    paddingRight: 6,
    paddingVertical: 6,
    gap: 9,
  },
  sparkBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  input: {
    flex: 1,
    fontSize: 13,
    paddingVertical: 6,
  },
  sendBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
