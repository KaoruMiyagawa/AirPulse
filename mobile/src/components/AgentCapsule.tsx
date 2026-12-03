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
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeProvider';
import { SpringSheet } from './SpringSheet';

interface AgentModalProps {
  visible: boolean;
  onClose: () => void;
  onSubmitPrompt: (prompt: string) => Promise<string | null>;
}

const QUICK_PROMPTS = [
  '下周五上海飞东京，只看东航，2000 内提醒我',
  '下周五上海坐高铁去北京，复兴号 600 内提醒',
  '12月20日广州飞大阪，1500 内提醒',
];

export function AgentModal({ visible, onClose, onSubmitPrompt }: AgentModalProps) {
  const { palette } = useTheme();
  const [text, setText] = useState('');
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
      if (msg) {
        setFeedback(msg);
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <SpringSheet visible={visible} onClose={onClose} maxHeightPercent={0.62}>
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <View style={[styles.sparkBadge, { backgroundColor: palette.radarArc }]}>
            <Ionicons name="sparkles" size={12} color="#FFFFFF" />
          </View>
          <Text style={[styles.title, { color: palette.text }]}>AirPulse Agent</Text>
        </View>
        <Pressable onPress={onClose} hitSlop={12}>
          <Ionicons name="close" size={20} color={palette.textMuted} />
        </Pressable>
      </View>

      <Text style={[styles.subtitle, { color: palette.textMuted }]}>
        说一句自然语言，自动生成 30 分钟后台蹲守登机牌
      </Text>

      <View style={styles.chipsCol}>
        {QUICK_PROMPTS.map((q) => (
          <Pressable
            key={q}
            onPress={() => handleSend(q)}
            style={[
              styles.chip,
              { backgroundColor: palette.surfaceMuted, borderColor: palette.border },
            ]}
          >
            <Text style={[styles.chipText, { color: palette.textSecondary }]} numberOfLines={1}>
              “{q}”
            </Text>
            <Ionicons name="arrow-forward" size={13} color={palette.textMuted} />
          </Pressable>
        ))}
      </View>

      {feedback && (
        <View
          style={[
            styles.feedbackBox,
            { backgroundColor: palette.successSoft, borderColor: palette.success },
          ]}
        >
          <Ionicons name="checkmark-circle" size={15} color={palette.success} />
          <Text style={[styles.feedbackText, { color: palette.text }]}>{feedback}</Text>
        </View>
      )}

      <View
        style={[
          styles.inputBar,
          {
            backgroundColor: palette.capsuleBg,
            borderColor: palette.border,
          },
        ]}
      >
        <TextInput
          value={text}
          onChangeText={setText}
          onSubmitEditing={() => handleSend()}
          returnKeyType="send"
          placeholder="例如：下周五上海飞东京，2000 内提醒"
          placeholderTextColor={palette.capsulePlaceholder}
          style={[styles.input, { color: palette.capsuleText }]}
        />
        <Pressable
          onPress={() => handleSend()}
          disabled={busy || !text.trim()}
          style={[
            styles.sendBtn,
            {
              backgroundColor: text.trim() ? palette.radarArc : 'rgba(255,255,255,0.14)',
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
    </SpringSheet>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 2,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sparkBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 16,
    fontWeight: '800',
  },
  subtitle: {
    fontSize: 12,
    marginTop: 6,
    marginBottom: 12,
  },
  chipsCol: {
    gap: 7,
    marginBottom: 14,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 13,
    paddingVertical: 10,
    borderRadius: 13,
    borderWidth: 1,
    gap: 8,
  },
  chipText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '500',
  },
  feedbackBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 12,
  },
  feedbackText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
  },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 999,
    borderWidth: 1,
    paddingLeft: 16,
    paddingRight: 6,
    paddingVertical: 6,
    gap: 8,
  },
  input: {
    flex: 1,
    fontSize: 13,
    paddingVertical: 6,
  },
  sendBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
