import { generateFallbackSearch } from '../api/mockData';
import { TransportType } from '../api/types';
import {
  addDays,
  AIRLINE_MAP,
  AIRPORTS,
  formatIsoDate,
  formatShortDate,
  getAirportCity,
  isSameAirportCity,
} from '../constants/aviation';
import { TRAIN_TYPE_MAP } from '../constants/rail';
import { AirRailComparison, canCompareAirRail, computeAirRailComparison } from './airVsRail';

export interface AgentOfferItem {
  id: string;
  transportType: TransportType;
  origin: string;
  originCity: string;
  destination: string;
  destCity: string;
  date: string;
  carrierCode: string;
  carrierShort: string;
  flightNo: string;
  price: number;
  note: string;
}

export type AgentReplyPayload =
  | {
      kind: 'offers';
      text: string;
      offers: AgentOfferItem[];
    }
  | {
      kind: 'air_vs_rail';
      text: string;
      origin: string;
      destination: string;
      date: string;
      comparison: AirRailComparison;
    }
  | {
      kind: 'watch_created';
      text: string;
      routeLabel: string;
      targetPrice: number | null;
    }
  | {
      kind: 'info';
      text: string;
    };

function extractCities(prompt: string): string[] {
  const hits: { idx: number; code: string }[] = [];
  const seenCities = new Set<string>();

  // Prefer city-group entries first so "上海" maps to SHA, "北京" to BJS, etc.
  const ordered = [...AIRPORTS].sort((a, b) => Number(Boolean(b.isCityGroup)) - Number(Boolean(a.isCityGroup)));
  for (const ap of ordered) {
    if (seenCities.has(ap.city)) continue;
    const idx = prompt.indexOf(ap.city);
    if (idx !== -1) {
      seenCities.add(ap.city);
      hits.push({ idx, code: ap.code });
    }
  }
  hits.sort((a, b) => a.idx - b.idx);
  return hits.map((h) => h.code);
}

function extractDate(prompt: string): string {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const md = prompt.match(/(\d{1,2})\s*月\s*(\d{1,2})\s*[日号]?/);
  if (md) {
    const m = Number(md[1]);
    const d = Number(md[2]);
    if (m >= 1 && m <= 12 && d >= 1 && d <= 31) {
      let year = today.getFullYear();
      const candidate = new Date(year, m - 1, d);
      if (candidate < today) {
        year += 1;
      }
      return formatIsoDate(new Date(year, m - 1, d));
    }
  }

  if (prompt.includes('明天')) return formatIsoDate(addDays(today, 1));
  if (prompt.includes('后天')) return formatIsoDate(addDays(today, 2));

  if (prompt.includes('下周末')) {
    const daysToSat = ((6 - today.getDay() + 7) % 7) + 7;
    return formatIsoDate(addDays(today, daysToSat));
  }
  if (prompt.includes('周末')) {
    const daysToSat = (6 - today.getDay() + 7) % 7 || 7;
    return formatIsoDate(addDays(today, daysToSat));
  }
  if (prompt.includes('下周五')) {
    const daysToFri = ((5 - today.getDay() + 7) % 7) + 7;
    return formatIsoDate(addDays(today, daysToFri));
  }
  if (prompt.includes('周五')) {
    const daysToFri = (5 - today.getDay() + 7) % 7 || 7;
    return formatIsoDate(addDays(today, daysToFri));
  }

  return formatIsoDate(addDays(today, 7));
}

export function classifyAgentIntent(prompt: string): 'compare' | 'watch' | 'search' {
  if (/高铁还是飞|飞机还是高铁|坐高铁还是|空铁|哪个划算|飞还是坐车/.test(prompt)) {
    return 'compare';
  }
  if (/提醒|监控|蹲|盯|低于|以内|\d+\s*内/.test(prompt)) {
    return 'watch';
  }
  return 'search';
}

const INSPIRATION_DESTS = ['SYX', 'CTU', 'XIY', 'OSA', 'SEL', 'BKK', 'HKG', 'KUL', 'TYO', 'SIN'];

export function buildLocalSearchOrCompareReply(
  prompt: string,
  defaultOrigin: string
): AgentReplyPayload {
  const intent = classifyAgentIntent(prompt);
  const cities = extractCities(prompt);
  const date = extractDate(prompt);
  const wantTrain = /高铁|动车|火车|复兴号|12306/.test(prompt);

  let origin = defaultOrigin;
  let destination: string | null = null;
  if (cities.length >= 2) {
    origin = cities[0];
    destination = cities[1];
  } else if (cities.length === 1) {
    if (prompt.includes('去哪') || prompt.includes('哪里') || prompt.includes('出发')) {
      origin = cities[0];
    } else if (!isSameAirportCity(cities[0], defaultOrigin)) {
      destination = cities[0];
    } else {
      origin = cities[0];
    }
  }

  // 1. Air vs Rail comparison Q&A
  if (intent === 'compare') {
    const targetDest = destination ?? (origin === 'BJS' ? 'SHA' : 'BJS');
    if (canCompareAirRail(origin, targetDest)) {
      const comparison = computeAirRailComparison(origin, targetDest, date, false);
      if (comparison) {
        return {
          kind: 'air_vs_rail',
          text: `${formatShortDate(date)} ${getAirportCity(origin)} → ${getAirportCity(targetDest)} 空铁综合对比已算好：`,
          origin,
          destination: targetDest,
          date,
          comparison,
        };
      }
    }
    return {
      kind: 'info',
      text: `${getAirportCity(origin)} → ${getAirportCity(targetDest)} 暂不支持高铁直达，建议直接搜索机票比价。`,
    };
  }

  // 2. Specific route price search
  if (destination && !isSameAirportCity(origin, destination)) {
    const mode: TransportType = wantTrain && canCompareAirRail(origin, destination) ? 'train' : 'flight';
    const res = generateFallbackSearch({
      transport_type: mode,
      origin,
      destination,
      date,
      airlines: [],
    });
    const top3: AgentOfferItem[] = res.offers.slice(0, 3).map((o, idx) => ({
      id: `${origin}-${destination}-${o.flight_no}-${idx}`,
      transportType: mode,
      origin,
      originCity: getAirportCity(origin),
      destination,
      destCity: getAirportCity(destination),
      date,
      carrierCode: o.carrier_code,
      carrierShort:
        mode === 'train'
          ? TRAIN_TYPE_MAP[o.carrier_code]?.shortName ?? o.carrier_name
          : AIRLINE_MAP[o.carrier_code]?.shortName ?? o.carrier_name,
      flightNo: o.flight_no,
      price: Math.round(o.total_price),
      note:
        mode === 'train'
          ? TRAIN_TYPE_MAP[o.carrier_code]?.feature ?? '铁路直达'
          : AIRLINE_MAP[o.carrier_code]?.cabinRule ?? '含税直飞',
    }));

    return {
      kind: 'offers',
      text: `为你找到 ${formatShortDate(date)} ${getAirportCity(origin)} → ${getAirportCity(destination)} 最低 3 趟${mode === 'train' ? '车次' : '直飞航班'}：`,
      offers: top3,
    };
  }

  // 3. Inspiration ("去哪最便宜")
  const candidates = INSPIRATION_DESTS.filter((d) => !isSameAirportCity(origin, d)).map((dest) => {
    const res = generateFallbackSearch({
      transport_type: 'flight',
      origin,
      destination: dest,
      date,
      airlines: [],
    });
    const best = res.offers[0];
    return { dest, best };
  });

  candidates.sort((a, b) => (a.best?.total_price ?? 99999) - (b.best?.total_price ?? 99999));

  const top3: AgentOfferItem[] = candidates
    .slice(0, 3)
    .filter((c) => Boolean(c.best))
    .map((c, idx) => {
      const o = c.best!;
      return {
        id: `insp-${origin}-${c.dest}-${idx}`,
        transportType: 'flight',
        origin,
        originCity: getAirportCity(origin),
        destination: c.dest,
        destCity: getAirportCity(c.dest),
        date,
        carrierCode: o.carrier_code,
        carrierShort: AIRLINE_MAP[o.carrier_code]?.shortName ?? o.carrier_name,
        flightNo: o.flight_no,
        price: Math.round(o.total_price),
        note: AIRLINE_MAP[o.carrier_code]?.cabinRule ?? '含税直飞',
      };
    });

  return {
    kind: 'offers',
    text: `${formatShortDate(date)} 从${getAirportCity(origin)}出发，这 3 个目的地目前最划算：`,
    offers: top3,
  };
}
