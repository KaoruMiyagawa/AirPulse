export type TransportType = 'flight' | 'train';
export type AlertReason = 'target_price' | 'unusually_low';
export type MissingField = 'origin' | 'destination' | 'date' | 'airlines' | 'target_price';

export interface SearchQuery {
  transport_type: TransportType;
  origin: string;
  destination: string;
  date: string; // YYYY-MM-DD
  airlines: string[];
}

export interface TripOffer {
  transport_type: TransportType;
  carrier_code: string;
  carrier_name: string;
  flight_no: string;
  depart_at: string;
  arrive_at: string;
  base_price: number | null;
  tax_fee: number | null;
  total_price: number;
  currency: 'CNY';
  source: string;
  fetched_at: string;
}

export interface SearchResult {
  offers: TripOffer[];
  fetched_at: string;
}

export interface WatchRule {
  query: SearchQuery;
  target_price: number | null;
  active: boolean;
}

export interface Watch extends WatchRule {
  id: string;
}

export interface PriceSnapshot {
  fetched_at: string;
  total_price: number;
  currency: 'CNY';
  source: string;
  push_ticket?: string | null;
}

export interface PricePattern {
  current_total_price: number;
  historical_low: number;
  prior_30d_samples: number;
  prior_30d_p10: number | null;
  percentile_30d: number | null;
  drop_percent: number | null;
  reasons: AlertReason[];
}

export interface Advice {
  pattern: PricePattern;
  advice: string;
}

export interface ParseRequest {
  prompt: string;
}

export interface IntentClarification {
  missing_fields: MissingField[];
}

export type AgentParseResult =
  | { status: 'created'; watch: Watch; summary?: string }
  | { status: 'rule'; rule: WatchRule; summary?: string }
  | { status: 'clarification'; missing_fields: MissingField[] };

export interface PushTokenPayload {
  token: string;
}

export interface ScanFailure {
  watch_id: string;
  error: string;
}

export interface ScanResult {
  checked: number;
  snapshots_written: number;
  no_offers: number;
  notifications_sent: number;
  failures: ScanFailure[];
}

export interface EnrichedWatch extends Watch {
  currentPrice: number;
  previousPrice: number;
  history: PriceSnapshot[];
  advice: Advice;
  lastScannedAt: string;
  isScanning?: boolean;
}
