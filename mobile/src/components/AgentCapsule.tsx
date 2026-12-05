import React, { useRef, useState } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import { TransportType } from '../api/types';
import { formatCompactMD } from '../constants/aviation';
import { useTheme } from '../theme/ThemeProvider';
import { tabularNums } from '../theme/tokens';
import {
  AgentOfferItem,
  AgentReplyPayload,
  buildLocalSearchOrCompareReply,
  classifyAgentIntent,
} from '../utils/agentAssistant';
import { formatMinutesCN } from '../utils/airVsRail';
import { SpringSheet } from './SpringSheet';

interface AgentModalProps {
  visible: boolean;
  onClose: () => void;
  defaultOrigin: string;
  onCreateWatchFromPrompt: (prompt: string) => Promise<{
    text: string;
    routeLabel?: string;
    targetPrice?: number | null;
    created?: boolean;
  }>;
  onQuickWatchOffer: (offer: AgentOfferItem) => Promise<void>;
  onJumpToRadar: (params: {
    transportType: TransportType;
    origin: string;
    destination: string;
    date: string;
  }) => void;
  onJumpToBoarding: () => void;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text?: string;
  payload?: AgentReplyPayload;
}

const QUICK_PROMPTS = [
  { label: '✨ 灵感', prompt: '下周末上海去哪玩最便宜？' },
  { label: '🚄 空铁比价', prompt: '下周五上海去北京坐高铁还是飞机划算？' },
  { label: '🔍 查报价', prompt: '下周五上海飞曼谷多少钱？' },
  { label: '🔔 建监控', prompt: '12月20日广州飞大阪，1500 内提醒' },
];

export function AgentModal({
  visible,
  onClose,
  defaultOrigin,
  onCreateWatchFromPrompt,
  onQuickWatchOffer,
  onJumpToRadar,
  onJumpToBoarding,
}: AgentModalProps) {
  const { palette } = useTheme();
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [watchedIds, setWatchedIds] = useState<Record<string, boolean>>({});
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);

  const appendMessage = (msg: ChatMessage) => {
    setMessages((prev) => [...prev, msg]);
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 80);
  };

  const handleSend = async (input?: string) => {
    const prompt = (input ?? text).trim();
    if (!prompt || busy) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setText('');
    setBusy(true);
    Keyboard.dismiss();

    appendMessage({ id: `u-${Date.now()}`, role: 'user', text: prompt });

    try {
      const intent = classifyAgentIntent(prompt);
      if (intent === 'watch') {
        const res = await onCreateWatchFromPrompt(prompt);
        const payload: AgentReplyPayload = res.created
          ? {
              kind: 'watch_created',
              text: res.text,
              routeLabel: res.routeLabel ?? '监控规则',
              targetPrice: res.targetPrice ?? null,
            }
          : { kind: 'info', text: res.text };
        appendMessage({ id: `a-${Date.now()}`, role: 'assistant', payload });
      } else {
        await new Promise((r) => setTimeout(r, 220));
        const payload = buildLocalSearchOrCompareReply(prompt, defaultOrigin);
        appendMessage({ id: `a-${Date.now()}`, role: 'assistant', payload });
      }
    } finally {
      setBusy(false);
    }
  };

  const handleWatchOffer = async (offer: AgentOfferItem) => {
    if (watchedIds[offer.id]) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    await onQuickWatchOffer(offer);
    setWatchedIds((prev) => ({ ...prev, [offer.id]: true }));
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  return (
    <SpringSheet visible={visible} onClose={onClose} maxHeightPercent={0.82}>
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <View style={[styles.sparkBadge, { backgroundColor: palette.radarArc }]}>
            <Ionicons name="sparkles" size={12} color="#FFFFFF" />
          </View>
          <Text style={[styles.title, { color: palette.text }]}>AirPulse Agent</Text>
        </View>
        <View style={styles.headerActions}>
          {messages.length > 0 && (
            <Pressable
              onPress={() => {
                Haptics.selectionAsync();
                setMessages([]);
              }}
              hitSlop={10}
              style={[styles.clearBtn, { backgroundColor: palette.surfaceMuted }]}
            >
              <Text style={[styles.clearBtnText, { color: palette.textMuted }]}>清空</Text>
            </Pressable>
          )}
          <Pressable onPress={onClose} hitSlop={12}>
            <Ionicons name="close" size={20} color={palette.textMuted} />
          </Pressable>
        </View>
      </View>

      <ScrollView
        ref={scrollRef}
        style={styles.thread}
        contentContainerStyle={styles.threadContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {messages.length === 0 ? (
          <>
            <Text style={[styles.subtitle, { color: palette.textMuted }]}>
              支持查价与目的地灵感、空铁对比问答、以及自然语言创建 30 分钟监控
            </Text>
            <View style={styles.chipsCol}>
              {QUICK_PROMPTS.map((item) => (
                <Pressable
                  key={item.prompt}
                  onPress={() => handleSend(item.prompt)}
                  style={[
                    styles.chip,
                    { backgroundColor: palette.surfaceMuted, borderColor: palette.border },
                  ]}
                >
                  <View style={styles.chipLeft}>
                    <Text style={[styles.chipTag, { color: palette.radarArc }]}>{item.label}</Text>
                    <Text
                      style={[styles.chipText, { color: palette.textSecondary }]}
                      numberOfLines={1}
                    >
                      {item.prompt}
                    </Text>
                  </View>
                  <Ionicons name="arrow-forward" size={13} color={palette.textMuted} />
                </Pressable>
              ))}
            </View>
          </>
        ) : (
          messages.map((msg) => {
            if (msg.role === 'user') {
              return (
                <View key={msg.id} style={styles.userRow}>
                  <View style={[styles.userBubble, { backgroundColor: palette.accent }]}>
                    <Text style={[styles.userBubbleText, { color: palette.accentText }]}>
                      {msg.text}
                    </Text>
                  </View>
                </View>
              );
            }

            const payload = msg.payload;
            if (!payload) return null;

            return (
              <View key={msg.id} style={styles.assistantBlock}>
                <Text style={[styles.assistantText, { color: palette.text }]}>{payload.text}</Text>

                {payload.kind === 'offers' && (
                  <View style={styles.cardsCol}>
                    {payload.offers.map((offer) => {
                      const watched = Boolean(watchedIds[offer.id]);
                      return (
                        <View
                          key={offer.id}
                          style={[
                            styles.offerMiniCard,
                            { backgroundColor: palette.surfaceMuted, borderColor: palette.border },
                          ]}
                        >
                          <View style={styles.offerMiniTop}>
                            <View style={styles.offerMiniRoute}>
                              <Text style={[styles.offerMiniCity, { color: palette.text }]}>
                                {offer.originCity} → {offer.destCity}
                              </Text>
                              <Text
                                style={[styles.offerMiniMeta, tabularNums, { color: palette.textMuted }]}
                              >
                                {formatCompactMD(offer.date)} · {offer.carrierShort} {offer.flightNo}
                              </Text>
                            </View>
                            <Text style={[styles.offerMiniPrice, tabularNums, { color: palette.text }]}>
                              ¥{offer.price}
                            </Text>
                          </View>

                          <Text style={[styles.offerMiniNote, { color: palette.textMuted }]}>
                            {offer.note}
                          </Text>

                          <View style={styles.offerMiniActions}>
                            <Pressable
                              onPress={() => handleWatchOffer(offer)}
                              style={[
                                styles.miniBtn,
                                {
                                  backgroundColor: watched ? palette.successSoft : palette.surface,
                                  borderColor: watched ? palette.success : palette.border,
                                },
                              ]}
                            >
                              <Ionicons
                                name={watched ? 'checkmark' : 'notifications-outline'}
                                size={12}
                                color={watched ? palette.success : palette.text}
                              />
                              <Text
                                style={[
                                  styles.miniBtnText,
                                  { color: watched ? palette.success : palette.text },
                                ]}
                              >
                                {watched ? '已蹲守' : '一键蹲守'}
                              </Text>
                            </Pressable>
                            <Pressable
                              onPress={() => {
                                Haptics.selectionAsync();
                                onJumpToRadar({
                                  transportType: offer.transportType,
                                  origin: offer.origin,
                                  destination: offer.destination,
                                  date: offer.date,
                                });
                              }}
                              style={[styles.miniBtnPrimary, { backgroundColor: palette.radarArc }]}
                            >
                              <Text style={styles.miniBtnPrimaryText}>去雷达比价</Text>
                            </Pressable>
                          </View>
                        </View>
                      );
                    })}
                  </View>
                )}

                {payload.kind === 'air_vs_rail' && (
                  <View
                    style={[
                      styles.compareCard,
                      { backgroundColor: palette.surfaceMuted, borderColor: palette.border },
                    ]}
                  >
                    <View style={styles.compareHeader}>
                      <View style={[styles.winnerPill, { backgroundColor: palette.successSoft }]}>
                        <Text style={[styles.winnerPillText, { color: palette.success }]}>
                          {payload.comparison.badge}
                        </Text>
                      </View>
                      <Text style={[styles.offerMiniMeta, tabularNums, { color: palette.textMuted }]}>
                        {formatCompactMD(payload.date)}
                      </Text>
                    </View>

                    <View style={styles.compareCols}>
                      <View style={[styles.compareCol, { backgroundColor: palette.surface }]}>
                        <Text style={[styles.compareLabel, { color: palette.textMuted }]}>飞机含税</Text>
                        <Text style={[styles.comparePrice, tabularNums, { color: palette.text }]}>
                          ¥{payload.comparison.flightPrice}
                        </Text>
                        <Text style={[styles.compareTime, tabularNums, { color: palette.textMuted }]}>
                          门到门 {formatMinutesCN(payload.comparison.flightDoorMins)}
                        </Text>
                      </View>
                      <View style={[styles.compareCol, { backgroundColor: palette.surface }]}>
                        <Text style={[styles.compareLabel, { color: palette.textMuted }]}>高铁二等</Text>
                        <Text style={[styles.comparePrice, tabularNums, { color: palette.text }]}>
                          ¥{payload.comparison.railPrice}
                        </Text>
                        <Text style={[styles.compareTime, tabularNums, { color: palette.textMuted }]}>
                          门到门 {formatMinutesCN(payload.comparison.railDoorMins)}
                        </Text>
                      </View>
                    </View>

                    <Text style={[styles.compareSummary, { color: palette.textSecondary }]}>
                      {payload.comparison.summary}
                    </Text>

                    <Pressable
                      onPress={() => {
                        Haptics.selectionAsync();
                        onJumpToRadar({
                          transportType: payload.comparison.winner === 'rail' ? 'train' : 'flight',
                          origin:
                            payload.comparison.winner === 'rail'
                              ? payload.comparison.railOrigin
                              : payload.origin,
                          destination:
                            payload.comparison.winner === 'rail'
                              ? payload.comparison.railDest
                              : payload.destination,
                          date: payload.date,
                        });
                      }}
                      style={[styles.fullActionBtn, { backgroundColor: palette.radarArc }]}
                    >
                      <Text style={styles.miniBtnPrimaryText}>
                        切到雷达看{payload.comparison.winner === 'rail' ? '高铁' : '航班'}详情
                      </Text>
                    </Pressable>
                  </View>
                )}

                {payload.kind === 'watch_created' && (
                  <View
                    style={[
                      styles.watchDoneCard,
                      { backgroundColor: palette.successSoft, borderColor: palette.success },
                    ]}
                  >
                    <View style={styles.watchDoneTop}>
                      <Ionicons name="checkmark-circle" size={16} color={palette.success} />
                      <Text style={[styles.watchDoneTitle, { color: palette.text }]}>
                        {payload.routeLabel}
                        {payload.targetPrice ? ` · 目标 ¥${payload.targetPrice}` : ''}
                      </Text>
                    </View>
                    <Pressable
                      onPress={() => {
                        Haptics.selectionAsync();
                        onJumpToBoarding();
                      }}
                      style={[styles.miniBtnPrimary, { backgroundColor: palette.success }]}
                    >
                      <Text style={styles.miniBtnPrimaryText}>去登机牌查看</Text>
                    </Pressable>
                  </View>
                )}
              </View>
            );
          })
        )}

        {busy && (
          <View style={styles.thinkingRow}>
            <ActivityIndicator size="small" color={palette.radarArc} />
            <Text style={[styles.thinkingText, { color: palette.textMuted }]}>
              正在检索实时行情…
            </Text>
          </View>
        )}
      </ScrollView>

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
          placeholder="问价格、比空铁，或直接说想蹲守的航线…"
          placeholderTextColor={palette.capsulePlaceholder}
          style={[styles.input, { color: palette.capsuleText }]}
        />
        <Pressable
          onPress={() => handleSend()}
          disabled={busy || !text.trim()}
          style={[
            styles.sendBtn,
            {
              backgroundColor: text.trim() ? palette.radarArc : palette.borderStrong,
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
    paddingHorizontal: 18,
    paddingBottom: 8,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  clearBtn: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  clearBtnText: {
    fontSize: 11,
    fontWeight: '600',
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
  thread: {
    maxHeight: 420,
  },
  threadContent: {
    paddingHorizontal: 18,
    paddingBottom: 14,
  },
  subtitle: {
    fontSize: 12,
    lineHeight: 18,
    marginBottom: 14,
  },
  chipsCol: {
    gap: 8,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    gap: 8,
  },
  chipLeft: {
    flex: 1,
    gap: 2,
  },
  chipTag: {
    fontSize: 10,
    fontWeight: '800',
  },
  chipText: {
    fontSize: 12,
    fontWeight: '500',
  },
  userRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 10,
  },
  userBubble: {
    maxWidth: '82%',
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: 16,
    borderBottomRightRadius: 4,
  },
  userBubbleText: {
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 18,
  },
  assistantBlock: {
    marginTop: 12,
    gap: 8,
  },
  assistantText: {
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 19,
  },
  cardsCol: {
    gap: 8,
  },
  offerMiniCard: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 11,
    gap: 6,
  },
  offerMiniTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  offerMiniRoute: {
    flex: 1,
    gap: 2,
  },
  offerMiniCity: {
    fontSize: 14,
    fontWeight: '800',
  },
  offerMiniMeta: {
    fontSize: 11,
    fontWeight: '600',
  },
  offerMiniPrice: {
    fontSize: 18,
    fontWeight: '800',
  },
  offerMiniNote: {
    fontSize: 11,
  },
  offerMiniActions: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 2,
  },
  miniBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
  },
  miniBtnText: {
    fontSize: 11,
    fontWeight: '700',
  },
  miniBtnPrimary: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderRadius: 999,
  },
  miniBtnPrimaryText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  compareCard: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
    gap: 9,
  },
  compareHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  winnerPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  winnerPillText: {
    fontSize: 11,
    fontWeight: '800',
  },
  compareCols: {
    flexDirection: 'row',
    gap: 8,
  },
  compareCol: {
    flex: 1,
    borderRadius: 10,
    padding: 9,
    gap: 2,
  },
  compareLabel: {
    fontSize: 10,
    fontWeight: '700',
  },
  comparePrice: {
    fontSize: 17,
    fontWeight: '800',
  },
  compareTime: {
    fontSize: 10,
    fontWeight: '600',
  },
  compareSummary: {
    fontSize: 11.5,
    lineHeight: 17,
  },
  fullActionBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 9,
    borderRadius: 999,
  },
  watchDoneCard: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
    gap: 9,
  },
  watchDoneTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  watchDoneTitle: {
    fontSize: 13,
    fontWeight: '700',
    flex: 1,
  },
  thinkingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 12,
  },
  thinkingText: {
    fontSize: 12,
  },
  inputBar: {
    marginHorizontal: 18,
    marginTop: 6,
    borderRadius: 999,
    borderWidth: 1,
    paddingLeft: 16,
    paddingRight: 6,
    paddingVertical: 6,
    flexDirection: 'row',
    alignItems: 'center',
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
