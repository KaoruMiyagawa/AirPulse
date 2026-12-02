export interface AirlineInfo {
  code: string;
  shortName: string;
  fullName: string;
  dotColor: string;
}

export const AIRLINES: AirlineInfo[] = [
  { code: 'MU', shortName: '东航', fullName: '中国东方航空', dotColor: '#D92D20' },
  { code: 'CZ', shortName: '南航', fullName: '中国南方航空', dotColor: '#1570EF' },
  { code: 'CA', shortName: '国航', fullName: '中国国际航空', dotColor: '#B42318' },
  { code: '9C', shortName: '春秋', fullName: '春秋航空', dotColor: '#12B76A' },
  { code: 'NH', shortName: 'ANA', fullName: '全日空', dotColor: '#1D4ED8' },
];

export const AIRLINE_MAP: Record<string, AirlineInfo> = Object.fromEntries(
  AIRLINES.map((a) => [a.code, a])
);

export interface AirportInfo {
  code: string;
  city: string;
  airport: string;
}

export const AIRPORTS: AirportInfo[] = [
  { code: 'PVG', city: '上海', airport: '浦东 T1/T2' },
  { code: 'SHA', city: '上海', airport: '虹桥' },
  { code: 'NRT', city: '东京', airport: '成田' },
  { code: 'HND', city: '东京', airport: '羽田' },
  { code: 'TYO', city: '东京', airport: '全机场' },
  { code: 'KIX', city: '大阪', airport: '关西' },
  { code: 'PEK', city: '北京', airport: '首都' },
  { code: 'PKX', city: '北京', airport: '大兴' },
  { code: 'CAN', city: '广州', airport: '白云' },
  { code: 'SZX', city: '深圳', airport: '宝安' },
  { code: 'CTU', city: '成都', airport: '双流' },
  { code: 'HGH', city: '杭州', airport: '萧山' },
  { code: 'HKG', city: '香港', airport: '赤鱲角' },
];

export const AIRPORT_MAP: Record<string, AirportInfo> = Object.fromEntries(
  AIRPORTS.map((a) => [a.code, a])
);

export function getAirportCity(code: string): string {
  return AIRPORT_MAP[code]?.city ?? code;
}

export function formatIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDays(base: Date, days: number): Date {
  const copy = new Date(base);
  copy.setDate(copy.getDate() + days);
  return copy;
}

export function formatShortDate(iso: string): string {
  const parts = iso.split('-');
  if (parts.length !== 3) return iso;
  const date = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  const weekdays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
  return `${Number(parts[1])}月${Number(parts[2])}日 ${weekdays[date.getDay()]}`;
}

export function formatTimeHM(isoDatetime: string): string {
  const match = isoDatetime.match(/T(\d{2}:\d{2})/);
  if (match) return match[1];
  const d = new Date(isoDatetime);
  if (Number.isNaN(d.getTime())) return '--:--';
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export function formatDuration(departIso: string, arriveIso: string): string {
  const dep = new Date(departIso).getTime();
  const arr = new Date(arriveIso).getTime();
  if (Number.isNaN(dep) || Number.isNaN(arr) || arr <= dep) return '2h 45m';
  const mins = Math.round((arr - dep) / 60000);
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}
