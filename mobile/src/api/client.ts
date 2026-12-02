import {
  Advice,
  AgentParseResult,
  PriceSnapshot,
  ScanResult,
  SearchQuery,
  SearchResult,
  TripOffer,
  Watch,
  WatchRule,
} from './types';

export const DEFAULT_BASE_URL = 'http://localhost:8000';

const REQUEST_TIMEOUT_MS = 6500;

export class ApiError extends Error {
  status: number;
  detail: unknown;

  constructor(message: string, status: number, detail?: unknown) {
    super(message);
    this.status = status;
    this.detail = detail;
  }
}

function toNum(v: unknown): number {
  if (typeof v === 'number') return v;
  const parsed = Number(v);
  return Number.isFinite(parsed) ? parsed : 0;
}

function normalizeOffer(raw: TripOffer): TripOffer {
  return {
    ...raw,
    base_price: raw.base_price === null ? null : toNum(raw.base_price),
    tax_fee: raw.tax_fee === null ? null : toNum(raw.tax_fee),
    total_price: toNum(raw.total_price),
  };
}

function normalizeWatch(raw: Watch): Watch {
  return {
    ...raw,
    target_price: raw.target_price === null ? null : toNum(raw.target_price),
    query: {
      ...raw.query,
      airlines: Array.isArray(raw.query.airlines) ? raw.query.airlines : [],
    },
  };
}

function normalizeSnapshot(raw: PriceSnapshot): PriceSnapshot {
  return {
    ...raw,
    total_price: toNum(raw.total_price),
  };
}

function normalizeAdvice(raw: Advice): Advice {
  return {
    advice: raw.advice,
    pattern: {
      ...raw.pattern,
      current_total_price: toNum(raw.pattern.current_total_price),
      historical_low: toNum(raw.pattern.historical_low),
      prior_30d_p10: raw.pattern.prior_30d_p10 === null ? null : toNum(raw.pattern.prior_30d_p10),
      percentile_30d: raw.pattern.percentile_30d === null ? null : toNum(raw.pattern.percentile_30d),
      drop_percent: raw.pattern.drop_percent === null ? null : toNum(raw.pattern.drop_percent),
    },
  };
}

export class AirPulseClient {
  private baseUrl: string;
  private llmApiKey: string;
  private deviceId: string;

  constructor(baseUrl = DEFAULT_BASE_URL, llmApiKey = '', deviceId = '') {
    this.baseUrl = baseUrl.replace(/\/+$/, '');
    this.llmApiKey = llmApiKey;
    this.deviceId = deviceId;
  }

  setBaseUrl(url: string) {
    this.baseUrl = url.trim().replace(/\/+$/, '') || DEFAULT_BASE_URL;
  }

  getBaseUrl(): string {
    return this.baseUrl;
  }

  setLlmApiKey(key: string) {
    this.llmApiKey = key.trim();
  }

  setDeviceId(id: string) {
    this.deviceId = id.trim();
  }

  private async request<T>(
    path: string,
    options: RequestInit = {},
    attachLlmKey = false
  ): Promise<T> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

    const headers: Record<string, string> = {
      Accept: 'application/json',
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...(this.deviceId ? { 'X-Device-Id': this.deviceId } : {}),
      ...(options.headers as Record<string, string> | undefined),
    };

    if (attachLlmKey && this.llmApiKey) {
      headers['X-LLM-API-Key'] = this.llmApiKey;
    }

    try {
      const res = await fetch(`${this.baseUrl}${path}`, {
        ...options,
        headers,
        signal: controller.signal,
      });

      const text = await res.text();
      const body = text ? JSON.parse(text) : undefined;

      if (!res.ok) {
        throw new ApiError(
          body?.detail ? String(body.detail) : `HTTP ${res.status}`,
          res.status,
          body
        );
      }

      return body as T;
    } finally {
      clearTimeout(timer);
    }
  }

  async checkHealth(): Promise<{ ok: boolean; latencyMs: number }> {
    const start = Date.now();
    try {
      await this.request('/health', { method: 'GET' });
      return { ok: true, latencyMs: Date.now() - start };
    } catch {
      return { ok: false, latencyMs: Date.now() - start };
    }
  }

  async searchTrips(query: SearchQuery): Promise<SearchResult> {
    const params = new URLSearchParams({
      transport_type: query.transport_type,
      origin: query.origin,
      destination: query.destination,
      date: query.date,
    });
    for (const code of query.airlines) {
      params.append('airlines', code);
    }

    const res = await this.request<SearchResult>(`/api/v1/search?${params.toString()}`, {
      method: 'GET',
    });

    return {
      fetched_at: res.fetched_at,
      offers: res.offers.map(normalizeOffer),
    };
  }

  async parseAgentPrompt(prompt: string): Promise<AgentParseResult> {
    const raw = await this.request<Record<string, unknown>>(
      '/api/v1/agent/parse',
      {
        method: 'POST',
        body: JSON.stringify({ prompt }),
      },
      true
    );

    if (Array.isArray(raw.missing_fields)) {
      return {
        status: 'clarification',
        missing_fields: raw.missing_fields as AgentParseResult extends { status: 'clarification' }
          ? AgentParseResult['missing_fields']
          : never,
      };
    }

    if (raw.id && raw.query) {
      return { status: 'created', watch: normalizeWatch(raw as unknown as Watch) };
    }

    if (raw.watch && typeof raw.watch === 'object') {
      return {
        status: 'created',
        watch: normalizeWatch(raw.watch as Watch),
        summary: typeof raw.summary === 'string' ? raw.summary : undefined,
      };
    }

    return {
      status: 'rule',
      rule: raw as unknown as WatchRule,
    };
  }

  async listWatches(): Promise<Watch[]> {
    const rows = await this.request<Watch[]>('/api/v1/watches', { method: 'GET' });
    return rows.map(normalizeWatch);
  }

  async createWatch(rule: WatchRule): Promise<Watch> {
    const created = await this.request<Watch>('/api/v1/watches', {
      method: 'POST',
      body: JSON.stringify(rule),
    });
    return normalizeWatch(created);
  }

  async updateWatch(id: string, patch: Partial<WatchRule>): Promise<Watch> {
    const updated = await this.request<Watch>(`/api/v1/watches/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
    return normalizeWatch(updated);
  }

  async deleteWatch(id: string): Promise<void> {
    await this.request(`/api/v1/watches/${id}`, { method: 'DELETE' });
  }

  async scanWatch(id: string): Promise<ScanResult> {
    return this.request<ScanResult>(`/api/v1/watches/${id}/scan`, { method: 'POST' });
  }

  async getWatchHistory(id: string): Promise<PriceSnapshot[]> {
    const rows = await this.request<PriceSnapshot[]>(`/api/v1/watches/${id}/history`, {
      method: 'GET',
    });
    return rows.map(normalizeSnapshot);
  }

  async getWatchAdvice(id: string): Promise<Advice> {
    const res = await this.request<Advice>(
      `/api/v1/watches/${id}/advice`,
      { method: 'GET' },
      true
    );
    return normalizeAdvice(res);
  }

  async registerPushToken(token: string): Promise<void> {
    await this.request('/api/v1/devices/push-token', {
      method: 'POST',
      body: JSON.stringify({ token }),
    });
  }
}

export const apiClient = new AirPulseClient();
