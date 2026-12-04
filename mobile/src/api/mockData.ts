import { addDays, AIRLINE_MAP, AIRPORT_MAP, formatIsoDate, isSameAirportCity } from '../constants/aviation';
import { RAIL_STATION_MAP, TRAIN_TYPE_MAP } from '../constants/rail';
import {
  Advice,
  EnrichedWatch,
  PriceSnapshot,
  SearchQuery,
  SearchResult,
  TripOffer,
  WatchRule,
} from './types';

const RAIL_CORRIDORS: Record<string, { fare: number; mins: number; hasC: boolean }> = {
  'BJS-SHA': { fare: 553, mins: 268, hasC: false },
  'HGH-SHA': { fare: 73, mins: 48, hasC: true },
  'NKG-SHA': { fare: 139, mins: 72, hasC: true },
  'CAN-SZX': { fare: 79, mins: 34, hasC: true },
  'BJS-TSN': { fare: 55, mins: 30, hasC: true },
  'CKG-CTU': { fare: 154, mins: 78, hasC: true },
  'SHA-WUH': { fare: 336, mins: 235, hasC: false },
  'BJS-XIY': { fare: 515, mins: 265, hasC: false },
  'CAN-CSX': { fare: 314, mins: 145, hasC: false },
};

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function generateFallbackTrainSearch(query: SearchQuery): SearchResult {
  const now = new Date();
  if (!RAIL_STATION_MAP[query.origin] || !RAIL_STATION_MAP[query.destination]) {
    return { offers: [], fetched_at: now.toISOString() };
  }

  const pairKey = [query.origin, query.destination].sort().join('-');
  const corridor = RAIL_CORRIDORS[pairKey];
  const allCodes = corridor?.hasC ? ['G0', 'C0', 'D0', 'Z0', 'K0'] : ['G0', 'D0', 'Z0', 'K0'];
  const types =
    query.airlines.length > 0
      ? allCodes.filter((c) => query.airlines.includes(c))
      : allCodes;

  const routeSeed = hashSeed(`train-${query.origin}-${query.destination}-${query.date}`);
  const hourMap: Record<string, number> = { G0: 8, C0: 10, D0: 11, Z0: 19, K0: 21 };
  const fareScale: Record<string, number> = { G0: 1.0, C0: 0.92, D0: 0.68, Z0: 0.56, K0: 0.36 };
  const timeScale: Record<string, number> = { G0: 1.0, C0: 1.08, D0: 1.45, Z0: 2.35, K0: 2.85 };

  const offers: TripOffer[] = types.map((code, idx) => {
    const info = TRAIN_TYPE_MAP[code];
    const baseHsr = corridor?.fare ?? 420 + (routeSeed % 120);
    const baseMins = corridor?.mins ?? 210 + (routeSeed % 90);
    const jitter = ((routeSeed + idx * 31) % 7) * 5 - 15;
    const total = Math.max(35, Math.round(baseHsr * (fareScale[code] ?? 1)) + jitter);
    const durMins = Math.max(25, Math.round(baseMins * (timeScale[code] ?? 1)));
    const depHour = hourMap[code] ?? 9;
    const depMin = ((routeSeed + idx * 13) % 12) * 5;

    const dep = new Date(
      `${query.date}T${String(depHour).padStart(2, '0')}:${String(depMin).padStart(2, '0')}:00`
    );
    const arr = new Date(dep.getTime() + durMins * 60000);
    const pad = (n: number) => String(n).padStart(2, '0');
    const fmt = (d: Date) =>
      `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:00`;

    return {
      transport_type: 'train',
      carrier_code: code,
      carrier_name: info?.fullName ?? '高铁',
      flight_no: `${info?.prefix ?? 'G'}${12 + ((routeSeed + idx * 89) % 880)}`,
      depart_at: fmt(dep),
      arrive_at: fmt(arr),
      base_price: total,
      tax_fee: 0,
      total_price: total,
      currency: 'CNY',
      source: 'demo_train',
      fetched_at: now.toISOString(),
    };
  });

  offers.sort((a, b) => a.total_price - b.total_price);
  return { offers, fetched_at: now.toISOString() };
}

export function generateFallbackSearch(query: SearchQuery): SearchResult {
  if (query.transport_type === 'train') {
    return generateFallbackTrainSearch(query);
  }
  const now = new Date();
  if (isSameAirportCity(query.origin, query.destination)) {
    return { offers: [], fetched_at: now.toISOString() };
  }

  const originRegion = AIRPORT_MAP[query.origin]?.region ?? 'domestic';
  const destRegion = AIRPORT_MAP[query.destination]?.region ?? 'domestic';
  const regions = new Set([originRegion, destRegion]);
  const pair = new Set([query.origin, query.destination]);

  let tier: 'domestic' | 'hmt' | 'jp_kr' | 'sea' | 'middle_east' | 'europe' | 'oceania' | 'americas' = 'domestic';
  if (regions.has('americas_oceania')) {
    tier = pair.has('SYD') || pair.has('MEL') || pair.has('AKL') ? 'oceania' : 'americas';
  } else if (regions.has('europe_me')) {
    tier = pair.has('DXB') || pair.has('DOH') || pair.has('IST') ? 'middle_east' : 'europe';
  } else if (regions.has('sea')) {
    tier = 'sea';
  } else if (regions.has('jp_kr')) {
    tier = 'jp_kr';
  } else if (regions.has('hmt')) {
    tier = 'hmt';
  }

  const carrierMap: Record<typeof tier, string[]> = {
    domestic: ['MU', 'CZ', 'CA', 'HO', '9C', 'AQ', 'KN', '8L', 'PN', 'HU', 'MF', 'ZH', '3U', 'SC'],
    hmt: ['MU', 'CZ', 'CA', 'CX', 'HO', '9C', 'UO'],
    jp_kr: ['MU', 'CZ', 'CA', 'HO', 'NH', 'JL', 'KE', '9C', 'AQ', 'MM'],
    sea: ['MU', 'CZ', 'CA', 'HO', 'SQ', 'TG', 'MH', '9C', 'AQ', 'AK', 'TR'],
    middle_east: ['CA', 'MU', 'CZ', 'EK'],
    europe: ['CA', 'MU', 'CZ', 'LH', 'AF', 'BA', 'EK'],
    oceania: ['CZ', 'MU', 'CA', 'QF', 'SQ', 'TR'],
    americas: ['CA', 'MU', 'CZ', 'UA', 'CX'],
  };

  const allCodes = carrierMap[tier];
  const carriers =
    query.airlines.length > 0
      ? allCodes.filter((c) => query.airlines.includes(c))
      : allCodes.slice(0, 9);

  const tierProfile: Record<typeof tier, { surcharge: number; tax: number; mins: number; step: number }> = {
    domestic: { surcharge: 0, tax: 90, mins: 125, step: 10 },
    hmt: { surcharge: 320, tax: 260, mins: 145, step: 10 },
    jp_kr: { surcharge: 420, tax: 340, mins: 170, step: 10 },
    sea: { surcharge: 640, tax: 390, mins: 295, step: 20 },
    middle_east: { surcharge: 1980, tax: 680, mins: 540, step: 50 },
    europe: { surcharge: 2680, tax: 860, mins: 690, step: 50 },
    oceania: { surcharge: 2490, tax: 790, mins: 630, step: 50 },
    americas: { surcharge: 3480, tax: 980, mins: 780, step: 50 },
  };

  const baseTable: Record<string, { hour: number; base: number; longHaul?: boolean }> = {
    MU: { hour: 9, base: 640 },
    CZ: { hour: 11, base: 680 },
    CA: { hour: 13, base: 740 },
    HU: { hour: 10, base: 660 },
    MF: { hour: 14, base: 690 },
    HO: { hour: 12, base: 560 },
    ZH: { hour: 15, base: 670 },
    '3U': { hour: 16, base: 630 },
    SC: { hour: 8, base: 620 },
    NH: { hour: 10, base: 1290 },
    JL: { hour: 14, base: 1340 },
    CX: { hour: 11, base: 1180 },
    SQ: { hour: 13, base: 1480 },
    KE: { hour: 12, base: 1120 },
    TG: { hour: 14, base: 1320 },
    MH: { hour: 16, base: 1260 },
    LH: { hour: 11, base: 3580, longHaul: true },
    AF: { hour: 12, base: 3620, longHaul: true },
    BA: { hour: 11, base: 3690, longHaul: true },
    EK: { hour: 23, base: 3180, longHaul: true },
    QF: { hour: 19, base: 3290, longHaul: true },
    UA: { hour: 15, base: 4280, longHaul: true },
    '9C': { hour: 18, base: 390 },
    AQ: { hour: 7, base: 360 },
    KN: { hour: 19, base: 390 },
    '8L': { hour: 17, base: 410 },
    PN: { hour: 20, base: 400 },
    UO: { hour: 21, base: 690 },
    TR: { hour: 22, base: 820 },
    MM: { hour: 20, base: 460 },
    AK: { hour: 21, base: 520 },
  };

  const profile = tierProfile[tier];
  const routeSeed = hashSeed(`${query.origin}-${query.destination}-${query.date}`);

  const offers: TripOffer[] = carriers.map((code, idx) => {
    const info = baseTable[code] ?? { hour: 10, base: 680 };
    const variance = ((routeSeed + idx * 73) % 15) * profile.step - 7 * profile.step;
    let extra = 0;
    if (tier !== 'domestic' && !info.longHaul) {
      if (['NH', 'JL', 'CX', 'UO', 'SQ', 'TR', 'KE', 'TG', 'MH'].includes(code)) {
        extra = ['europe', 'oceania', 'americas'].includes(tier) ? profile.surcharge - 750 : 0;
      } else {
        extra = profile.surcharge;
      }
    }
    const base = Math.max(260, info.base + extra + variance);
    const tax = profile.tax + ((routeSeed + idx) % 3) * (tier === 'domestic' ? 0 : 30);
    const depMinute = ((routeSeed + idx * 17) % 12) * 5;
    const durMins = profile.mins + ((routeSeed + idx * 13) % 8) * 5;

    const dep = new Date(`${query.date}T${String(info.hour).padStart(2, '0')}:${String(depMinute).padStart(2, '0')}:00`);
    const arr = new Date(dep.getTime() + durMins * 60000);
    const pad = (n: number) => String(n).padStart(2, '0');
    const fmt = (d: Date) =>
      `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:00`;

    return {
      transport_type: query.transport_type,
      carrier_code: code,
      carrier_name: AIRLINE_MAP[code]?.fullName ?? code,
      flight_no: `${code}${510 + ((routeSeed + idx * 197) % 8200)}`,
      depart_at: fmt(dep),
      arrive_at: fmt(arr),
      base_price: base,
      tax_fee: tax,
      total_price: base + tax,
      currency: 'CNY',
      source: 'demo_radar',
      fetched_at: now.toISOString(),
    };
  });

  offers.sort((a, b) => a.total_price - b.total_price);
  return { offers, fetched_at: now.toISOString() };
}

export function generate30DayHistory(anchorPrice: number, seedKey: string): PriceSnapshot[] {
  const seed = hashSeed(seedKey);
  const now = new Date();
  const points: PriceSnapshot[] = [];

  for (let i = 29; i >= 0; i--) {
    const day = addDays(now, -i);
    const wave = Math.sin((i + (seed % 7)) * 0.45) * 140;
    const micro = (((seed >> (i % 12)) + i * 37) % 9 - 4) * 22;
    // Slight dip near the end to showcase realistic price movement
    const trend = i < 4 ? -60 + i * 18 : 0;
    const price = i === 0 ? anchorPrice : Math.max(320, Math.round((anchorPrice + 95 + wave + micro + trend) / 10) * 10);

    points.push({
      fetched_at: day.toISOString(),
      total_price: price,
      currency: 'CNY',
      source: 'demo_history',
    });
  }
  return points;
}

export function buildAdviceFromHistory(history: PriceSnapshot[], targetPrice: number | null): Advice {
  const prices = history.map((h) => h.total_price);
  const current = prices[prices.length - 1] ?? 1200;
  const sorted = [...prices].sort((a, b) => a - b);
  const low = sorted[0] ?? current;
  const p10 = sorted[Math.max(0, Math.floor(sorted.length * 0.1))] ?? low;
  const belowCount = prices.filter((p) => p < current).length;
  const percentile = Math.round((belowCount / Math.max(1, prices.length)) * 100);
  const prev = prices[prices.length - 2] ?? current;
  const dropPercent = prev > 0 ? Number((((prev - current) / prev) * 100).toFixed(1)) : 0;

  const reasons: Advice['pattern']['reasons'] = [];
  if (targetPrice !== null && current <= targetPrice) reasons.push('target_price');
  if (current <= p10) reasons.push('unusually_low');

  let advice: string;
  if (targetPrice !== null && current <= targetPrice) {
    advice = `已击穿目标价 ¥${targetPrice}，处于近 30 天前 ${Math.max(1, percentile)}% 低位，建议立即锁定舱位。`;
  } else if (current <= p10) {
    advice = `当前含税价处于近 30 天低谷（前 10% 分位），周中放舱窗口通常仅维持 6-12 小时，建议果断出手。`;
  } else if (percentile <= 35) {
    advice = `价格低于近 30 天均值，距历史低点差 ¥${current - low}，可再蹲守 1-2 个扫描周期观察周二凌晨调价。`;
  } else {
    advice = `当前处于近 30 天中高位（第 ${percentile}% 分位），建议继续蹲守，预计出发前 14 天仍有回落空间。`;
  }

  return {
    pattern: {
      current_total_price: current,
      historical_low: low,
      prior_30d_samples: history.length,
      prior_30d_p10: p10,
      percentile_30d: percentile,
      drop_percent: dropPercent,
      reasons,
    },
    advice,
  };
}

export function createInitialDemoWatches(): EnrichedWatch[] {
  const nextWeek = formatIsoDate(addDays(new Date(), 9));
  const twoWeeks = formatIsoDate(addDays(new Date(), 16));
  const threeWeeks = formatIsoDate(addDays(new Date(), 23));

  const specs: {
    id: string;
    origin: string;
    destination: string;
    date: string;
    airlines: string[];
    target: number;
    current: number;
    prev: number;
  }[] = [
    {
      id: 'demo-pvg-nrt',
      origin: 'PVG',
      destination: 'NRT',
      date: nextWeek,
      airlines: ['MU', 'NH'],
      target: 1850,
      current: 1790,
      prev: 1960,
    },
    {
      id: 'demo-sha-pek',
      origin: 'SHA',
      destination: 'PEK',
      date: twoWeeks,
      airlines: ['MU', 'CA'],
      target: 780,
      current: 830,
      prev: 790,
    },
    {
      id: 'demo-can-kix',
      origin: 'CAN',
      destination: 'KIX',
      date: threeWeeks,
      airlines: ['CZ', '9C'],
      target: 1500,
      current: 1540,
      prev: 1620,
    },
  ];

  return specs.map((s) => {
    const history = generate30DayHistory(s.current, s.id);
    if (history.length >= 2) {
      history[history.length - 2] = { ...history[history.length - 2], total_price: s.prev };
    }
    return {
      id: s.id,
      query: {
        transport_type: 'flight',
        origin: s.origin,
        destination: s.destination,
        date: s.date,
        airlines: s.airlines,
      },
      target_price: s.target,
      active: true,
      currentPrice: s.current,
      previousPrice: s.prev,
      history,
      advice: buildAdviceFromHistory(history, s.target),
      lastScannedAt: new Date().toISOString(),
    };
  });
}

const CITY_CODE_DICT: [RegExp, string][] = [
  [/上海|浦东/, 'PVG'],
  [/虹桥/, 'SHA'],
  [/东京|成田/, 'NRT'],
  [/羽田/, 'HND'],
  [/大阪|关西/, 'KIX'],
  [/北京|首都/, 'PEK'],
  [/大兴/, 'PKX'],
  [/广州|白云/, 'CAN'],
  [/深圳/, 'SZX'],
  [/成都/, 'CTU'],
  [/杭州/, 'HGH'],
  [/香港/, 'HKG'],
];

const AIRLINE_DICT: [RegExp, string][] = [
  [/东航|东方航空|\bMU\b/i, 'MU'],
  [/南航|南方航空|\bCZ\b/i, 'CZ'],
  [/国航|国际航空|\bCA\b/i, 'CA'],
  [/海航|海南航空|\bHU\b/i, 'HU'],
  [/厦航|厦门航空|\bMF\b/i, 'MF'],
  [/吉祥|\bHO\b/i, 'HO'],
  [/深航|深圳航空|\bZH\b/i, 'ZH'],
  [/川航|四川航空|\b3U\b/i, '3U'],
  [/山航|山东航空|\bSC\b/i, 'SC'],
  [/春秋|\b9C\b/i, '9C'],
  [/ANA|全日空|\bNH\b/i, 'NH'],
  [/日航|日本航空|\bJL\b/i, 'JL'],
  [/国泰|\bCX\b/i, 'CX'],
  [/新航|新加坡航空|\bSQ\b/i, 'SQ'],
  [/大韩|\bKE\b/i, 'KE'],
  [/乐桃|\bMM\b/i, 'MM'],
];

export function fallbackParsePrompt(prompt: string): WatchRule {
  const isTrain = /高铁|动车|火车|复兴号|城际|12306|铁路/.test(prompt);
  const foundAirports: { index: number; code: string }[] = [];
  for (const [regex, code] of CITY_CODE_DICT) {
    const match = prompt.match(regex);
    if (match && match.index !== undefined && !foundAirports.some((f) => f.code === code)) {
      foundAirports.push({ index: match.index, code });
    }
  }
  foundAirports.sort((a, b) => a.index - b.index);

  const origin = foundAirports[0]?.code ?? (isTrain ? 'SHA' : 'PVG');
  const destination =
    foundAirports[1]?.code ?? (isTrain ? (origin === 'BJS' ? 'SHA' : 'BJS') : origin === 'NRT' ? 'PVG' : 'NRT');

  const airlines: string[] = [];
  if (isTrain) {
    if (/复兴号|高铁/.test(prompt)) airlines.push('G0');
    if (/动车/.test(prompt)) airlines.push('D0');
    if (/城际/.test(prompt)) airlines.push('C0');
    if (/直达|特快/.test(prompt)) airlines.push('Z0');
    if (/普快/.test(prompt)) airlines.push('K0');
  } else {
    for (const [regex, code] of AIRLINE_DICT) {
      if (regex.test(prompt)) airlines.push(code);
    }
  }

  const priceMatch = prompt.match(/(\d{2,5})\s*(?:元|块|内|以内|以下)?/);
  const targetPrice = priceMatch ? Number(priceMatch[1]) : isTrain ? 550 : 1800;

  let targetDate = addDays(new Date(), 7);
  if (/下周五/.test(prompt)) {
    const today = new Date();
    const diff = ((5 - today.getDay() + 7) % 7) + 7;
    targetDate = addDays(today, diff);
  } else if (/明天/.test(prompt)) {
    targetDate = addDays(new Date(), 1);
  } else if (/后天/.test(prompt)) {
    targetDate = addDays(new Date(), 2);
  } else {
    const mdMatch = prompt.match(/(\d{1,2})[月/-](\d{1,2})/);
    if (mdMatch) {
      const now = new Date();
      targetDate = new Date(now.getFullYear(), Number(mdMatch[1]) - 1, Number(mdMatch[2]));
      if (targetDate < now) targetDate.setFullYear(now.getFullYear() + 1);
    }
  }

  return {
    query: {
      transport_type: isTrain ? 'train' : 'flight',
      origin,
      destination,
      date: formatIsoDate(targetDate),
      airlines,
    },
    target_price: targetPrice,
    active: true,
  };
}
