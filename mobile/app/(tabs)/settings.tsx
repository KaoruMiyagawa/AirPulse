import React, { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import { AirlineCapsules } from '../../src/components/AirlineCapsules';
import { useAppStore } from '../../src/store/AppStore';
import { useTheme } from '../../src/theme/ThemeProvider';
import { tabularNums, ThemeMode } from '../../src/theme/tokens';

const THEME_OPTIONS: Array<{ mode: ThemeMode; label: string }> = [
  { mode: 'system', label: '跟随系统' },
  { mode: 'light', label: '极简纸白' },
  { mode: 'dark', label: '驾驶舱暗黑' },
];

const URL_PRESETS = [
  { label: 'Localhost', url: 'http://localhost:8000' },
  { label: 'Android 模拟器', url: 'http://10.0.2.2:8000' },
  { label: '局域网示例', url: 'http://192.168.1.100:8000' },
];

export default function SettingsScreen() {
  const { mode, setMode, palette } = useTheme();
  const {
    baseUrl,
    setBaseUrl,
    llmApiKey,
    setLlmApiKey,
    preferredAirlines,
    togglePreferredAirline,
    notificationsEnabled,
    pushToken,
    pushStatusNote,
    setNotificationsEnabled,
    isBackendOnline,
    pingBackend,
  } = useAppStore();

  const [urlDraft, setUrlDraft] = useState(baseUrl);
  const [keyDraft, setKeyDraft] = useState(llmApiKey);
  const [revealKey, setRevealKey] = useState(false);
  const [testing, setTesting] = useState(false);
  const [pingResult, setPingResult] = useState<string | null>(null);
  const [keySavedToast, setKeySavedToast] = useState(false);

  const handleSaveAndPing = async (targetUrl?: string) => {
    const next = (targetUrl ?? urlDraft).trim();
    if (!next) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setUrlDraft(next);
    setTesting(true);
    setPingResult(null);
    await setBaseUrl(next);
    const res = await pingBackend();
    setTesting(false);
    if (res.ok) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setPingResult(`已连接 · ${res.latencyMs}ms`);
    } else {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      setPingResult(`未连通 (${res.latencyMs}ms) · 当前自动回退演示数据`);
    }
  };

  const handleSaveKey = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    await setLlmApiKey(keyDraft);
    setKeySavedToast(true);
    setTimeout(() => setKeySavedToast(false), 2000);
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: palette.bg }]} edges={['top']}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: palette.text }]}>仪表盘设置</Text>
        <View style={styles.connPill}>
          <View
            style={[
              styles.connDot,
              { backgroundColor: isBackendOnline ? palette.success : palette.warning },
            ]}
          />
          <Text style={[styles.connText, tabularNums, { color: palette.textMuted }]}>
            {isBackendOnline ? 'BACKEND LIVE' : 'OFFLINE DEMO'}
          </Text>
        </View>
      </View>

      <ScrollView
        style={styles.flex}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* 1. Theme Mode */}
        <Text style={[styles.sectionTitle, { color: palette.textMuted }]}>视觉主题</Text>
        <View
          style={[
            styles.card,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}
        >
          <View style={styles.segmentRow}>
            {THEME_OPTIONS.map((opt) => {
              const active = mode === opt.mode;
              return (
                <Pressable
                  key={opt.mode}
                  onPress={() => {
                    Haptics.selectionAsync();
                    setMode(opt.mode);
                  }}
                  style={[
                    styles.segmentBtn,
                    {
                      backgroundColor: active ? palette.text : palette.surfaceMuted,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.segmentText,
                      { color: active ? palette.bg : palette.textSecondary },
                    ]}
                  >
                    {opt.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* 2. Preferred Airlines */}
        <Text style={[styles.sectionTitle, { color: palette.textMuted }]}>常驻偏好航司</Text>
        <View
          style={[
            styles.cardFlush,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}
        >
          <AirlineCapsules selected={preferredAirlines} onToggle={togglePreferredAirline} />
          <Text style={[styles.helperTextPadded, { color: palette.textMuted }]}>
            已选 {preferredAirlines.length > 0 ? preferredAirlines.join(' / ') : '不限航司'} ·
            作为雷达与 Agent 优先筛选偏好
          </Text>
        </View>

        {/* 3. Native Push Notifications */}
        <Text style={[styles.sectionTitle, { color: palette.textMuted }]}>原生异动推送</Text>
        <View
          style={[
            styles.card,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}
        >
          <View style={styles.switchRow}>
            <View style={styles.switchInfo}>
              <Text style={[styles.rowTitle, { color: palette.text }]}>跌破目标价即刻提醒</Text>
              <Text style={[styles.rowSub, { color: palette.textMuted }]}>
                通过 Expo Push Token 上报 /api/v1/devices/push-token
              </Text>
            </View>
            <Switch
              value={notificationsEnabled}
              onValueChange={(v) => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setNotificationsEnabled(v);
              }}
              trackColor={{ false: palette.borderStrong, true: palette.accent }}
              thumbColor="#FFFFFF"
            />
          </View>

          {pushToken && (
            <View style={[styles.tokenBox, { backgroundColor: palette.surfaceMuted }]}>
              <Ionicons name="notifications-outline" size={13} color={palette.success} />
              <Text
                style={[styles.tokenText, tabularNums, { color: palette.textSecondary }]}
                numberOfLines={1}
                ellipsizeMode="middle"
              >
                {pushToken}
              </Text>
            </View>
          )}
          {pushStatusNote && (
            <Text style={[styles.helperText, { color: palette.textMuted }]}>{pushStatusNote}</Text>
          )}
        </View>

        {/* 4. BYOK LLM API Key */}
        <Text style={[styles.sectionTitle, { color: palette.textMuted }]}>
          BYOK 自定义大模型 API Key
        </Text>
        <View
          style={[
            styles.card,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}
        >
          <View
            style={[
              styles.inputWrap,
              { backgroundColor: palette.surfaceMuted, borderColor: palette.border },
            ]}
          >
            <TextInput
              value={keyDraft}
              onChangeText={setKeyDraft}
              secureTextEntry={!revealKey}
              autoCapitalize="none"
              autoCorrect={false}
              placeholder="sk-...（仅本地安全存储，请求 Agent 时透传）"
              placeholderTextColor={palette.textMuted}
              style={[styles.input, { color: palette.text }]}
            />
            <Pressable
              onPress={() => {
                Haptics.selectionAsync();
                setRevealKey((v) => !v);
              }}
              hitSlop={10}
            >
              <Ionicons
                name={revealKey ? 'eye-off-outline' : 'eye-outline'}
                size={18}
                color={palette.textMuted}
              />
            </Pressable>
          </View>

          <View style={styles.actionRow}>
            <Text style={[styles.helperTextFlex, { color: palette.textMuted }]}>
              {keySavedToast
                ? '✓ 已加密保存至设备 Keychain / Keystore'
                : '通过 X-LLM-API-Key 请求头透传，绝不写入明文日志'}
            </Text>
            <Pressable
              onPress={handleSaveKey}
              style={[styles.primaryBtn, { backgroundColor: palette.text }]}
            >
              <Text style={[styles.primaryBtnText, { color: palette.bg }]}>保存密钥</Text>
            </Pressable>
          </View>
        </View>

        {/* 5. Backend Server URL */}
        <Text style={[styles.sectionTitle, { color: palette.textMuted }]}>后端服务地址</Text>
        <View
          style={[
            styles.card,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}
        >
          <View
            style={[
              styles.inputWrap,
              { backgroundColor: palette.surfaceMuted, borderColor: palette.border },
            ]}
          >
            <TextInput
              value={urlDraft}
              onChangeText={setUrlDraft}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="url"
              placeholder="http://192.168.x.x:8000"
              placeholderTextColor={palette.textMuted}
              style={[styles.input, tabularNums, { color: palette.text }]}
            />
          </View>

          {/* One-tap presets */}
          <View style={styles.presetRow}>
            {URL_PRESETS.map((p) => (
              <Pressable
                key={p.label}
                onPress={() => handleSaveAndPing(p.url)}
                style={[
                  styles.presetChip,
                  { backgroundColor: palette.surfaceMuted, borderColor: palette.border },
                ]}
              >
                <Text style={[styles.presetText, { color: palette.textSecondary }]}>
                  {p.label}
                </Text>
              </Pressable>
            ))}
          </View>

          <View style={styles.actionRow}>
            <Text style={[styles.helperTextFlex, tabularNums, { color: palette.textMuted }]}>
              {pingResult ?? `当前指向 ${baseUrl}`}
            </Text>
            <Pressable
              onPress={() => handleSaveAndPing()}
              disabled={testing}
              style={[styles.primaryBtn, { backgroundColor: palette.accent }]}
            >
              {testing ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text style={[styles.primaryBtnText, { color: '#FFFFFF' }]}>应用并测速</Text>
              )}
            </Pressable>
          </View>
        </View>
      </ScrollView>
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
    paddingBottom: 12,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  connPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  connDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  connText: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  scrollContent: {
    paddingBottom: 40,
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.8,
    paddingHorizontal: 20,
    marginTop: 14,
    marginBottom: 7,
  },
  card: {
    marginHorizontal: 16,
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
  },
  cardFlush: {
    marginHorizontal: 16,
    borderRadius: 16,
    borderWidth: 1,
    paddingVertical: 12,
  },
  segmentRow: {
    flexDirection: 'row',
    gap: 8,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 10,
    alignItems: 'center',
  },
  segmentText: {
    fontSize: 12,
    fontWeight: '700',
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  switchInfo: {
    flex: 1,
  },
  rowTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  rowSub: {
    fontSize: 11,
    marginTop: 2,
  },
  tokenBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 10,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 8,
  },
  tokenText: {
    flex: 1,
    fontSize: 11,
    fontWeight: '500',
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 11,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 9,
    gap: 8,
  },
  input: {
    flex: 1,
    fontSize: 13,
    padding: 0,
  },
  presetRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 10,
    flexWrap: 'wrap',
  },
  presetChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
  },
  presetText: {
    fontSize: 11,
    fontWeight: '600',
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginTop: 10,
  },
  helperText: {
    fontSize: 11,
    marginTop: 8,
  },
  helperTextPadded: {
    fontSize: 11,
    marginTop: 8,
    paddingHorizontal: 14,
  },
  helperTextFlex: {
    flex: 1,
    fontSize: 11,
    lineHeight: 16,
  },
  primaryBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    minWidth: 82,
    alignItems: 'center',
  },
  primaryBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
});
