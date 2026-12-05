import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { apiClient, DEFAULT_BASE_URL } from '../api/client';
import {
  buildAdviceFromHistory,
  createInitialDemoWatches,
  fallbackParsePrompt,
  generate30DayHistory,
  generateFallbackSearch,
} from '../api/mockData';
import { EnrichedWatch, SearchQuery, SearchResult, TransportType, Watch, WatchRule } from '../api/types';
import { acquireExpoPushToken } from '../services/notifications';

const KEY_BASE_URL = 'airpulse.baseUrl';
const KEY_AIRLINES = 'airpulse.preferredAirlines';
const KEY_NOTIF_ENABLED = 'airpulse.notificationsEnabled';
const KEY_DEVICE_ID = 'airpulse.deviceId';
const KEY_DEFAULT_ORIGIN = 'airpulse.defaultOrigin';
const KEY_ALERT_STRATEGY = 'airpulse.alertStrategy';
const KEY_QUIET_ENABLED = 'airpulse.quietHoursEnabled';
const KEY_QUIET_PRESET = 'airpulse.quietHoursPreset';

export type AlertStrategy = 'target_and_low' | 'target_only';
export type QuietHoursPreset = '23:00-07:30' | '22:00-08:00' | '00:00-07:00';

export interface RadarRouteRequest {
  transportType: TransportType;
  origin: string;
  destination: string;
  date: string;
}

function generateUuidV4(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

interface AppStoreValue {
  baseUrl: string;
  setBaseUrl: (url: string) => Promise<void>;
  defaultOrigin: string;
  setDefaultOrigin: (code: string) => void;
  preferredAirlines: string[];
  togglePreferredAirline: (code: string) => void;
  notificationsEnabled: boolean;
  alertStrategy: AlertStrategy;
  setAlertStrategy: (strategy: AlertStrategy) => void;
  quietHoursEnabled: boolean;
  setQuietHoursEnabled: (enabled: boolean) => void;
  quietHoursPreset: QuietHoursPreset;
  setQuietHoursPreset: (preset: QuietHoursPreset) => void;
  pushToken: string | null;
  pushStatusNote: string | null;
  setNotificationsEnabled: (enabled: boolean) => Promise<void>;
  isBackendOnline: boolean;
  pingBackend: () => Promise<{ ok: boolean; latencyMs: number }>;
  watches: EnrichedWatch[];
  refreshWatches: () => Promise<void>;
  searchFlights: (query: SearchQuery) => Promise<{ result: SearchResult; fromCacheDemo: boolean }>;
  addWatch: (rule: WatchRule) => Promise<EnrichedWatch>;
  toggleWatchActive: (id: string) => Promise<void>;
  updateWatchTargetPrice: (id: string, targetPrice: number) => Promise<void>;
  removeWatch: (id: string) => Promise<void>;
  rescanWatch: (id: string) => Promise<void>;
  parseAndCreateWatch: (prompt: string) => Promise<{
    watch?: EnrichedWatch;
    clarification?: string[];
    fromDemo: boolean;
  }>;
  radarRouteRequest: RadarRouteRequest | null;
  requestRadarRoute: (req: RadarRouteRequest) => void;
  clearRadarRouteRequest: () => void;
}

const AppStoreContext = createContext<AppStoreValue | null>(null);

async function enrichRemoteWatch(watch: Watch): Promise<EnrichedWatch> {
  const [history, advice] = await Promise.all([
    apiClient.getWatchHistory(watch.id).catch(() => []),
    apiClient.getWatchAdvice(watch.id).catch(() => null),
  ]);

  const effectiveHistory =
    history.length >= 2
      ? history
      : generate30DayHistory(watch.target_price ?? 1400, watch.id);
  const currentPrice = effectiveHistory[effectiveHistory.length - 1]?.total_price ?? 0;
  const previousPrice = effectiveHistory[effectiveHistory.length - 2]?.total_price ?? currentPrice;

  return {
    ...watch,
    currentPrice,
    previousPrice,
    history: effectiveHistory,
    advice: advice ?? buildAdviceFromHistory(effectiveHistory, watch.target_price),
    lastScannedAt:
      effectiveHistory[effectiveHistory.length - 1]?.fetched_at ?? new Date().toISOString(),
  };
}

export function AppStoreProvider({ children }: { children: React.ReactNode }) {
  const [baseUrl, setBaseUrlState] = useState(DEFAULT_BASE_URL);
  const [defaultOrigin, setDefaultOriginState] = useState('SHA');
  const [preferredAirlines, setPreferredAirlines] = useState<string[]>(['MU', 'NH']);
  const [notificationsEnabled, setNotificationsEnabledState] = useState(true);
  const [alertStrategy, setAlertStrategyState] = useState<AlertStrategy>('target_and_low');
  const [quietHoursEnabled, setQuietHoursEnabledState] = useState(true);
  const [quietHoursPreset, setQuietHoursPresetState] = useState<QuietHoursPreset>('23:00-07:30');
  const [pushToken, setPushToken] = useState<string | null>(null);
  const [pushStatusNote, setPushStatusNote] = useState<string | null>(null);
  const [isBackendOnline, setIsBackendOnline] = useState(false);
  const [watches, setWatches] = useState<EnrichedWatch[]>(() => createInitialDemoWatches());
  const [radarRouteRequest, setRadarRouteRequest] = useState<RadarRouteRequest | null>(null);

  const requestRadarRoute = useCallback((req: RadarRouteRequest) => {
    setRadarRouteRequest(req);
  }, []);

  const clearRadarRouteRequest = useCallback(() => {
    setRadarRouteRequest(null);
  }, []);

  const syncPushToken = useCallback(async () => {
    const outcome = await acquireExpoPushToken();
    setPushToken(outcome.token);
    setPushStatusNote(outcome.note ?? null);
    if (outcome.token) {
      await apiClient.registerPushToken(outcome.token).catch(() => {});
    }
  }, []);

  const refreshWatches = useCallback(async () => {
    try {
      const remote = await apiClient.listWatches();
      setIsBackendOnline(true);
      if (remote.length > 0) {
        const enriched = await Promise.all(remote.map(enrichRemoteWatch));
        setWatches(enriched);
      }
    } catch {
      setIsBackendOnline(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      const [
        savedUrl,
        savedAirlines,
        savedNotif,
        savedDeviceId,
        savedOrigin,
        savedStrategy,
        savedQuietEnabled,
        savedQuietPreset,
      ] = await Promise.all([
        AsyncStorage.getItem(KEY_BASE_URL),
        AsyncStorage.getItem(KEY_AIRLINES),
        AsyncStorage.getItem(KEY_NOTIF_ENABLED),
        AsyncStorage.getItem(KEY_DEVICE_ID),
        AsyncStorage.getItem(KEY_DEFAULT_ORIGIN),
        AsyncStorage.getItem(KEY_ALERT_STRATEGY),
        AsyncStorage.getItem(KEY_QUIET_ENABLED),
        AsyncStorage.getItem(KEY_QUIET_PRESET),
      ]);

      if (!active) return;

      const deviceId = savedDeviceId || generateUuidV4();
      if (!savedDeviceId) {
        AsyncStorage.setItem(KEY_DEVICE_ID, deviceId).catch(() => {});
      }
      apiClient.setDeviceId(deviceId);

      if (savedUrl) {
        setBaseUrlState(savedUrl);
        apiClient.setBaseUrl(savedUrl);
      }
      if (savedOrigin) {
        setDefaultOriginState(savedOrigin);
      }
      if (savedAirlines) {
        try {
          const parsed = JSON.parse(savedAirlines);
          if (Array.isArray(parsed)) setPreferredAirlines(parsed);
        } catch {}
      }
      if (savedStrategy === 'target_and_low' || savedStrategy === 'target_only') {
        setAlertStrategyState(savedStrategy);
      }
      if (savedQuietEnabled !== null) {
        setQuietHoursEnabledState(savedQuietEnabled !== 'false');
      }
      if (
        savedQuietPreset === '23:00-07:30' ||
        savedQuietPreset === '22:00-08:00' ||
        savedQuietPreset === '00:00-07:00'
      ) {
        setQuietHoursPresetState(savedQuietPreset);
      }

      const notifOn = savedNotif !== 'false';
      setNotificationsEnabledState(notifOn);

      const health = await apiClient.checkHealth();
      if (!active) return;
      setIsBackendOnline(health.ok);

      if (health.ok) {
        await refreshWatches();
      }
      if (notifOn) {
        await syncPushToken();
      }
    })();

    return () => {
      active = false;
    };
  }, [refreshWatches, syncPushToken]);

  const setBaseUrl = useCallback(async (url: string) => {
    const cleaned = url.trim().replace(/\/+$/, '') || DEFAULT_BASE_URL;
    setBaseUrlState(cleaned);
    apiClient.setBaseUrl(cleaned);
    await AsyncStorage.setItem(KEY_BASE_URL, cleaned);
  }, []);

  const setDefaultOrigin = useCallback((code: string) => {
    setDefaultOriginState(code);
    AsyncStorage.setItem(KEY_DEFAULT_ORIGIN, code).catch(() => {});
  }, []);

  const setAlertStrategy = useCallback((strategy: AlertStrategy) => {
    setAlertStrategyState(strategy);
    AsyncStorage.setItem(KEY_ALERT_STRATEGY, strategy).catch(() => {});
  }, []);

  const setQuietHoursEnabled = useCallback((enabled: boolean) => {
    setQuietHoursEnabledState(enabled);
    AsyncStorage.setItem(KEY_QUIET_ENABLED, String(enabled)).catch(() => {});
  }, []);

  const setQuietHoursPreset = useCallback((preset: QuietHoursPreset) => {
    setQuietHoursPresetState(preset);
    AsyncStorage.setItem(KEY_QUIET_PRESET, preset).catch(() => {});
  }, []);

  const togglePreferredAirline = useCallback((code: string) => {
    setPreferredAirlines((prev) => {
      const next = prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code];
      AsyncStorage.setItem(KEY_AIRLINES, JSON.stringify(next)).catch(() => {});
      return next;
    });
  }, []);

  const setNotificationsEnabled = useCallback(
    async (enabled: boolean) => {
      setNotificationsEnabledState(enabled);
      await AsyncStorage.setItem(KEY_NOTIF_ENABLED, String(enabled));
      if (enabled) {
        await syncPushToken();
      } else {
        setPushStatusNote('已关闭价格异动推送');
      }
    },
    [syncPushToken]
  );

  const pingBackend = useCallback(async () => {
    const res = await apiClient.checkHealth();
    setIsBackendOnline(res.ok);
    if (res.ok) {
      refreshWatches();
    }
    return res;
  }, [refreshWatches]);

  const searchFlights = useCallback(async (query: SearchQuery) => {
    try {
      const result = await apiClient.searchTrips(query);
      setIsBackendOnline(true);
      return { result, fromCacheDemo: false };
    } catch {
      setIsBackendOnline(false);
      return { result: generateFallbackSearch(query), fromCacheDemo: true };
    }
  }, []);

  const addWatch = useCallback(async (rule: WatchRule): Promise<EnrichedWatch> => {
    try {
      const created = await apiClient.createWatch(rule);
      setIsBackendOnline(true);
      const enriched = await enrichRemoteWatch(created);
      setWatches((prev) => [enriched, ...prev]);
      return enriched;
    } catch {
      setIsBackendOnline(false);
      const id = `local-${Date.now()}`;
      const offers = generateFallbackSearch(rule.query).offers;
      const anchor = offers[0]?.total_price ?? rule.target_price ?? 1380;
      const history = generate30DayHistory(anchor, id);
      const prevPrice = history[history.length - 2]?.total_price ?? anchor + 80;
      const enriched: EnrichedWatch = {
        ...rule,
        id,
        currentPrice: anchor,
        previousPrice: prevPrice,
        history,
        advice: buildAdviceFromHistory(history, rule.target_price),
        lastScannedAt: new Date().toISOString(),
      };
      setWatches((prev) => [enriched, ...prev]);
      return enriched;
    }
  }, []);

  const toggleWatchActive = useCallback(async (id: string) => {
    let nextActive = true;
    setWatches((prev) =>
      prev.map((w) => {
        if (w.id !== id) return w;
        nextActive = !w.active;
        return { ...w, active: nextActive };
      })
    );
    await apiClient.updateWatch(id, { active: nextActive }).catch(() => {});
  }, []);

  const updateWatchTargetPrice = useCallback(async (id: string, targetPrice: number) => {
    const rounded = Math.max(200, Math.round(targetPrice / 10) * 10);
    setWatches((prev) =>
      prev.map((w) => {
        if (w.id !== id) return w;
        return {
          ...w,
          target_price: rounded,
          advice: buildAdviceFromHistory(w.history, rounded),
        };
      })
    );
    await apiClient.updateWatch(id, { target_price: rounded }).catch(() => {});
  }, []);

  const removeWatch = useCallback(async (id: string) => {
    setWatches((prev) => prev.filter((w) => w.id !== id));
    await apiClient.deleteWatch(id).catch(() => {});
  }, []);

  const rescanWatch = useCallback(async (id: string) => {
    setWatches((prev) => prev.map((w) => (w.id === id ? { ...w, isScanning: true } : w)));
    try {
      await apiClient.scanWatch(id);
      const [history, advice] = await Promise.all([
        apiClient.getWatchHistory(id),
        apiClient.getWatchAdvice(id),
      ]);
      setIsBackendOnline(true);
      setWatches((prev) =>
        prev.map((w) => {
          if (w.id !== id) return w;
          const currentPrice = history[history.length - 1]?.total_price ?? w.currentPrice;
          const previousPrice = history[history.length - 2]?.total_price ?? w.currentPrice;
          return {
            ...w,
            currentPrice,
            previousPrice,
            history: history.length >= 2 ? history : w.history,
            advice,
            lastScannedAt: new Date().toISOString(),
            isScanning: false,
          };
        })
      );
    } catch {
      // Simulate fresh scan delta on offline demo mode
      await new Promise((r) => setTimeout(r, 550));
      setWatches((prev) =>
        prev.map((w) => {
          if (w.id !== id) return w;
          const delta = (Math.floor(Math.random() * 9) - 5) * 10;
          const nextPrice = Math.max(360, w.currentPrice + delta);
          const nextHistory = [
            ...w.history.slice(1),
            {
              fetched_at: new Date().toISOString(),
              total_price: nextPrice,
              currency: 'CNY' as const,
              source: 'demo_scan',
            },
          ];
          return {
            ...w,
            previousPrice: w.currentPrice,
            currentPrice: nextPrice,
            history: nextHistory,
            advice: buildAdviceFromHistory(nextHistory, w.target_price),
            lastScannedAt: new Date().toISOString(),
            isScanning: false,
          };
        })
      );
    }
  }, []);

  const parseAndCreateWatch = useCallback(
    async (prompt: string) => {
      try {
        const parsed = await apiClient.parseAgentPrompt(prompt);
        setIsBackendOnline(true);
        if (parsed.status === 'clarification') {
          return { clarification: parsed.missing_fields, fromDemo: false };
        }
        if (parsed.status === 'created') {
          const enriched = await enrichRemoteWatch(parsed.watch);
          setWatches((prev) => [enriched, ...prev]);
          return { watch: enriched, fromDemo: false };
        }
        const created = await addWatch(parsed.rule);
        return { watch: created, fromDemo: false };
      } catch {
        setIsBackendOnline(false);
        const rule = fallbackParsePrompt(prompt);
        const created = await addWatch(rule);
        return { watch: created, fromDemo: true };
      }
    },
    [addWatch]
  );

  return (
    <AppStoreContext.Provider
      value={{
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
        watches,
        refreshWatches,
        searchFlights,
        addWatch,
        toggleWatchActive,
        updateWatchTargetPrice,
        removeWatch,
        rescanWatch,
        parseAndCreateWatch,
        radarRouteRequest,
        requestRadarRoute,
        clearRadarRouteRequest,
      }}
    >
      {children}
    </AppStoreContext.Provider>
  );
}

export function useAppStore() {
  const ctx = useContext(AppStoreContext);
  if (!ctx) throw new Error('useAppStore must be used inside AppStoreProvider');
  return ctx;
}
