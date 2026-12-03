import React, { useState } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeProvider';
import { cardShadow } from '../theme/tokens';

interface AgentModalProps {
  visible: boolean;
  onClose: () => void;
  onSubmitPrompt: (prompt: string) => Promise<string | null>;
}

const QUICK_PROMPTS = [
  '下周五上海飞东京，只看东航，2000 内提醒我',
  '下周上海飞北京，国航 800 内提醒',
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
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <Pressable style={styles.backdrop} onPress={onClose}>
          <Pressable
            style={[
              styles.sheet,
              cardShadow(palette),
              { backgroundColor: palette.surfaceElevated, borderColor: palette.border },
            ]}
            onPress={() => {}}
          >
            <View style={styles.handleWrap}>
              <View style={[styles.handle, { backgroundColor: palette.borderStrong }]} />
            </View>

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
              一句话创建 30 分钟自动蹲守登机牌，支持指定航司与心理目标价
            </Text>

            {/* Quick Prompt Chips */}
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

            {/* Compact Input Capsule */}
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
                placeholder="输入航线、日期与目标价…"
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
          </Pressable>
        </Pressable>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.36)',
    justifyContent: 'flex-end',
    paddingHorizontal: 14,
    paddingBottom: 24,
  },
  sheet: {
    borderRadius: 26,
    borderWidth: 1,
    paddingHorizontal: 18,
    paddingBottom: 18,
  },
  handleWrap: {
    alignItems: 'center',
    paddingTop: 10,
    paddingBottom: 6,
  },
  handle: {
    width: 34,
    height: 4,
    borderRadius: 2,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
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
