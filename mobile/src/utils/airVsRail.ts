import { generateFallbackSearch } from '../api/mockData';
import { TripOffer } from '../api/types';
import { RAIL_STATION_MAP } from '../constants/rail';

const AIRPORT_TO_RAIL_CITY: Record<string, string> = {
  PVG: 'SHA',
  SHA: 'SHA',
  PEK: 'BJS',
  PKX: 'BJS',
  BJS: 'BJS',
  TFU: 'CTU',
  CTU: 'CTU',
};

export function toRailCityCode(code: string): string | null {
  const mapped = AIRPORT_TO_RAIL_CITY[code] ?? code;
  return RAIL_STATION_MAP[mapped] ? mapped : null;
}

export function canCompareAirRail(origin: string, destination: string): boolean {
  const railOrigin = toRailCityCode(origin);
  const railDest = toRailCityCode(destination);
  return Boolean(railOrigin && railDest && railOrigin !== railDest);
}

function durationMins(offer: TripOffer): number {
  const dep = new Date(offer.depart_at).getTime();
  const arr = new Date(offer.arrive_at).getTime();
  if (Number.isNaN(dep) || Number.isNaN(arr) || arr <= dep) return 150;
  return Math.round((arr - dep) / 60000);
}

export function formatMinutesCN(totalMins: number): string {
  const h = Math.floor(totalMins / 60);
  const m = totalMins % 60;
  if (h <= 0) return `${m}m`;
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

export interface AirRailComparison {
  railOrigin: string;
  railDest: string;
  flightPrice: number;
  flightPureMins: number;
  flightDoorMins: number;
  flightCarrier: string;
  flightNo: string;
  railPrice: number;
  railPureMins: number;
  railDoorMins: number;
  railCarrier: string;
  railNo: string;
  winner: 'flight' | 'rail' | 'tie';
  badge: string;
  summary: string;
}

const FLIGHT_BUFFER_MINS = 120; // 值机、安检、往返机场
const RAIL_BUFFER_MINS = 30; // 提前进站、市区直达

export function computeAirRailComparison(
  origin: string,
  destination: string,
  date: string,
  isRoundTrip = false
): AirRailComparison | null {
  const railOrigin = toRailCityCode(origin);
  const railDest = toRailCityCode(destination);
  if (!railOrigin || !railDest || railOrigin === railDest) return null;

  const flightOffers = generateFallbackSearch({
    transport_type: 'flight',
    origin,
    destination,
    date,
    airlines: [],
  }).offers;

  const railOffers = generateFallbackSearch({
    transport_type: 'train',
    origin: railOrigin,
    destination: railDest,
    date,
    airlines: [],
  }).offers;

  if (flightOffers.length === 0 || railOffers.length === 0) return null;

  const bestFlight = flightOffers[0];
  // Prefer high-speed rail (G/C/D) for fair time comparison; fall back to cheapest
  const bestRail =
    railOffers.find((o) => o.carrier_code === 'G0' || o.carrier_code === 'C0') ??
    railOffers.find((o) => o.carrier_code === 'D0') ??
    railOffers[0];

  const flightPrice = Math.round(bestFlight.total_price * (isRoundTrip ? 1.88 : 1));
  const railPrice = Math.round(bestRail.total_price * (isRoundTrip ? 2.0 : 1));

  const flightPureMins = durationMins(bestFlight);
  const railPureMins = durationMins(bestRail);
  const flightDoorMins = flightPureMins + FLIGHT_BUFFER_MINS;
  const railDoorMins = railPureMins + RAIL_BUFFER_MINS;

  // Score: value 1 hour of door-to-door time at ~¥120
  const flightScore = flightPrice + (flightDoorMins / 60) * 120;
  const railScore = railPrice + (railDoorMins / 60) * 120;

  let winner: 'flight' | 'rail' | 'tie' = 'tie';
  let badge = '空铁势均力敌';
  let summary = '';

  const priceDiff = Math.abs(flightPrice - railPrice);
  const timeDiff = Math.abs(flightDoorMins - railDoorMins);

  if (railScore + 40 < flightScore) {
    winner = 'rail';
    badge = '更推荐高铁';
    if (railPrice <= flightPrice && railDoorMins <= flightDoorMins) {
      summary = `高铁便宜 ¥${priceDiff} 且门到门快 ${formatMinutesCN(timeDiff)}，市区直达更省心`;
    } else if (railDoorMins < flightDoorMins) {
      summary = `算上值机候机，高铁门到门反快 ${formatMinutesCN(timeDiff)}，准点率更高`;
    } else {
      summary = `高铁便宜 ¥${priceDiff}，无行李附加费，性价比更高`;
    }
  } else if (flightScore + 40 < railScore) {
    winner = 'flight';
    badge = '更推荐飞机';
    if (flightPrice <= railPrice && flightDoorMins <= railDoorMins) {
      summary = `机票含税还便宜 ¥${priceDiff}，门到门快 ${formatMinutesCN(timeDiff)}，果断飞`;
    } else if (flightDoorMins < railDoorMins) {
      summary = `长途干线飞机门到门快 ${formatMinutesCN(timeDiff)}，时间成本更低`;
    } else {
      summary = `当前特价含税比高铁还便宜 ¥${priceDiff}，适合趁低价入手`;
    }
  } else {
    summary = `两者综合成本接近（价差 ¥${priceDiff}），看你更看重准点还是时间`;
  }

  return {
    railOrigin,
    railDest,
    flightPrice,
    flightPureMins,
    flightDoorMins,
    flightCarrier: bestFlight.carrier_name,
    flightNo: bestFlight.flight_no,
    railPrice,
    railPureMins,
    railDoorMins,
    railCarrier: bestRail.carrier_name,
    railNo: bestRail.flight_no,
    winner,
    badge,
    summary,
  };
}
