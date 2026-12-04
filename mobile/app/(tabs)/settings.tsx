import React, { useRef, useState } from 'react';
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
import { AIRPORT_MAP } from '../../src/constants/aviation';
import {
  AlertStrategy,
  QuietHoursPreset,
  useAppStore,
} from '../../src/store/AppStore';
import { useTheme } from '../../src/theme/ThemeProvider';
import { tabularNums, ThemeMode } from '../../src/theme/tokens';

const APP_VERSION = '1.0.0';
const DEV_TAP_TARGET = 5;

const THEME_OPTIONS: { mode: ThemeMode; label: string }[] = [
  { mode: 'light', label: '极简纸白' },
  { mode: 'dark', label: '深空暗黑' },
  { mode: 'system', label: '跟随系统' },
];

const HOME_ORIGIN_CODES = [
  'SHA',
  'BJS',
  'CAN',
  'SZX',
  'CTU',
  'HGH',
  'CKG',
  'XIY',
  'NKG',
  'WUH',
  'CSX',
  'XMN',
  'TAO',
  'KMG',
  'HKG',
] as const;

const ALERT_STRATEGY_OPTIONS: { key: AlertStrategy; label: string }[] = [
  { key: 'target_and_low', label: '目标价 + 异常低位' },
  { key: 'target_only', label: '仅跌破目标价' },
];

const QUIET_PRESET_OPTIONS: { key: QuietHoursPreset; label: string }[] = [
  { key: '23:00-07:30', label: '23:00 – 07:30' },
  { key: '22:00-08:00', label: '22:00 – 08:00' },
  { key: '00:00-07:00', label: '00:00 – 07:00' },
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
    defaultOrigin,
    setDefaultOrigin,
    preferredAirlines,
    togglePreferredAirline,
    notificationsEnabled,
    alertStrategy,
    setAlertStrategy,
    quietHoursEnabled,
    setQuietHoursEnabled,
    quietHoursPreset,
    setQuietHoursPreset,
    pushToken,
    pushStatusNote,
    setNotificationsEnabled,
    isBackendOnline,
    pingBackend,
  } = useAppStore();

  const [urlDraft, setUrlDraft] = useState(baseUrl);
  const [testing, setTesting] = useState(false);
  const [pingResult, setPingResult] = useState<string | null>(null);
  const [devOptionsOpen, setDevOptionsOpen] = useState(false);
  const [devTapHint, setDevTapHint] = useState<string | null>(null);
  const tapCountRef = useRef(0);
  const tapResetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const selectedOriginInfo = AIRPORT_MAP[defaultOrigin];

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

  const handleVersionTap = () => {
    if (tapResetTimerRef.current) {
      clearTimeout(tapResetTimerRef.current);
    }
    tapCountRef.current += 1;
    const remaining = DEV_TAP_TARGET - tapCountRef.current;

    if (remaining <= 0) {
      tapCountRef.current = 0;
      const nextOpen = !devOptionsOpen;
      setDevOptionsOpen(nextOpen);
      setDevTapHint(nextOpen ? '已开启开发者选项' : '已隐藏开发者选项');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      tapResetTimerRef.current = setTimeout(() => setDevTapHint(null), 2000);
      return;
    }

    if (tapCountRef.current >= 2) {
      Haptics.selectionAsync();
      setDevTapHint(`再点 ${remaining} 次${devOptionsOpen ? '隐藏' : '开启'}开发者选项`);
    }
    tapResetTimerRef.current = setTimeout(() => {
      tapCountRef.current = 0;
      setDevTapHint(null);
    }, 1800);
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: palette.bg }]} edges={['top']}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: palette.text }]}>仪表盘设置</Text>
        {devOptionsOpen && (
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
        )}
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

        {/* 2. Default Origin City */}
        <Text style={[styles.sectionTitle, { color: palette.textMuted }]}>常驻出发城市</Text>
        <View
          style={[
            styles.card,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}
        >
          <View style={styles.cityChipRow}>
            {HOME_ORIGIN_CODES.map((code) => {
              const info = AIRPORT_MAP[code];
              const active = defaultOrigin === code;
              return (
                <Pressable
                  key={code}
                  onPress={() => {
                    Haptics.selectionAsync();
                    setDefaultOrigin(code);
                  }}
                  style={[
                    styles.cityChip,
                    {
                      backgroundColor: active ? palette.text : palette.surfaceMuted,
                      borderColor: active ? palette.text : palette.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.cityChipName,
                      { color: active ? palette.bg : palette.text },
                    ]}
                  >
                    {info?.city ?? code}
                  </Text>
                  <Text
                    style={[
                      styles.cityChipCode,
                      tabularNums,
                      { color: active ? palette.bg : palette.textMuted, opacity: active ? 0.8 : 1 },
                    ]}
                  >
                    {code}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <Text style={[styles.helperText, { color: palette.textMuted }]}>
            当前默认：{selectedOriginInfo ? `${selectedOriginInfo.city} · ${selectedOriginInfo.airport}` : defaultOrigin}，打开雷达页自动带入出发地
          </Text>
        </View>

        {/* 3. Preferred Airlines */}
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

        {/* 4. Price Alert & Quiet Hours */}
        <Text style={[styles.sectionTitle, { color: palette.textMuted }]}>异动提醒与勿扰</Text>
        <View
          style={[
            styles.card,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}
        >
          <View style={styles.switchRow}>
            <View style={styles.switchInfo}>
              <Text style={[styles.rowTitle, { color: palette.text }]}>低价异动实时提醒</Text>
              <Text style={[styles.rowSub, { color: palette.textMuted }]}>
                价格跌破目标价或出现近 30 天低位时通知你
              </Text>
            </View>
            <Switch
              value={notificationsEnabled}
              onValueChange={(v) => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setNotificationsEnabled(v);
              }}
              trackColor={{ false: palette.borderStrong, true: palette.radarArc }}
              thumbColor="#FFFFFF"
            />
          </View>

          {notificationsEnabled && (
            <>
              <View style={[styles.divider, { backgroundColor: palette.border }]} />

              <Text style={[styles.subLabel, { color: palette.textSecondary }]}>提醒触发策略</Text>
              <View style={styles.segmentRow}>
                {ALERT_STRATEGY_OPTIONS.map((opt) => {
                  const active = alertStrategy === opt.key;
                  return (
                    <Pressable
                      key={opt.key}
                      onPress={() => {
                        Haptics.selectionAsync();
                        setAlertStrategy(opt.key);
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

              <View style={[styles.divider, { backgroundColor: palette.border }]} />

              <View style={styles.switchRow}>
                <View style={styles.switchInfo}>
                  <Text style={[styles.rowTitle, { color: palette.text }]}>夜间勿扰时段</Text>
                  <Text style={[styles.rowSub, { color: palette.textMuted }]}>
                    静默时段内暂缓推送，避免凌晨价格波动打扰休息
                  </Text>
                </View>
                <Switch
                  value={quietHoursEnabled}
                  onValueChange={(v) => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    setQuietHoursEnabled(v);
                  }}
                  trackColor={{ false: palette.borderStrong, true: palette.radarArc }}
                  thumbColor="#FFFFFF"
                />
              </View>

              {quietHoursEnabled && (
                <View style={styles.presetRow}>
                  {QUIET_PRESET_OPTIONS.map((opt) => {
                    const active = quietHoursPreset === opt.key;
                    return (
                      <Pressable
                        key={opt.key}
                        onPress={() => {
                          Haptics.selectionAsync();
                          setQuietHoursPreset(opt.key);
                        }}
                        style={[
                          styles.presetChip,
                          {
                            backgroundColor: active ? palette.text : palette.surfaceMuted,
                            borderColor: active ? palette.text : palette.border,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.presetText,
                            tabularNums,
                            { color: active ? palette.bg : palette.textSecondary },
                          ]}
                        >
                          {opt.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              )}
            </>
          )}

          {devOptionsOpen && pushToken && (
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

        {/* 5. About AirPulse (5-tap version to toggle Developer Options) */}
        <Text style={[styles.sectionTitle, { color: palette.textMuted }]}>关于 AirPulse</Text>
        <View
          style={[
            styles.card,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}
        >
          <Pressable onPress={handleVersionTap} style={styles.aboutRow}>
            <View style={styles.switchInfo}>
              <Text style={[styles.rowTitle, { color: palette.text }]}>AirPulse 航脉</Text>
              <Text style={[styles.rowSub, { color: palette.textMuted }]}>
                机票与高铁价格异动雷达
              </Text>
            </View>
            <View
              style={[
                styles.versionBadge,
                { backgroundColor: palette.surfaceMuted, borderColor: palette.border },
              ]}
            >
              <Text style={[styles.versionText, tabularNums, { color: palette.textSecondary }]}>
                v{APP_VERSION}
              </Text>
            </View>
          </Pressable>

          {devTapHint && (
            <Text style={[styles.devHintText, { color: palette.radarArc }]}>{devTapHint}</Text>
          )}

          <View style={[styles.divider, { backgroundColor: palette.border }]} />

          <Text style={[styles.disclaimerText, { color: palette.textMuted }]}>
            展示价格均为单成人含税参考价，最终票价、行李额与退改规则请以航司官网或 12306 实际出票页面为准。
          </Text>
        </View>

        {/* 6. Hidden Developer Options (5-tap version to reveal) */}
        {devOptionsOpen && (
          <>
            <View style={styles.devHeaderRow}>
              <Text style={[styles.sectionTitleInline, { color: palette.textMuted }]}>
                开发者选项 · 后端服务地址
              </Text>
              <Pressable
                onPress={() => {
                  Haptics.selectionAsync();
                  setDevOptionsOpen(false);
                }}
              >
                <Text style={[styles.hideDevText, { color: palette.textMuted }]}>隐藏</Text>
              </Pressable>
            </View>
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
                  style={[styles.primaryBtn, { backgroundColor: palette.radarArc }]}
                >
                  {testing ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <Text style={[styles.primaryBtnText, { color: '#FFFFFF' }]}>应用并测速</Text>
                  )}
                </Pressable>
              </View>
            </View>
          </>
        )}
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
    paddingBottom: 116,
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.8,
    paddingHorizontal: 20,
    marginTop: 14,
    marginBottom: 7,
  },
  sectionTitleInline: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  devHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    marginTop: 14,
    marginBottom: 7,
  },
  hideDevText: {
    fontSize: 11,
    fontWeight: '600',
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
  cityChipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  cityChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
  },
  cityChipName: {
    fontSize: 12,
    fontWeight: '700',
  },
  cityChipCode: {
    fontSize: 10,
    fontWeight: '600',
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginVertical: 12,
  },
  subLabel: {
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 8,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  aboutRow: {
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
    lineHeight: 16,
  },
  versionBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  versionText: {
    fontSize: 11,
    fontWeight: '700',
  },
  devHintText: {
    fontSize: 11,
    fontWeight: '600',
    marginTop: 8,
  },
  disclaimerText: {
    fontSize: 11,
    lineHeight: 17,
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
    paddingVertical: 6,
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
    lineHeight: 16,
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
