export type AirlineGroup = 'big3' | 'domestic' | 'intl' | 'lcc';

export interface AirlineInfo {
  code: string;
  shortName: string;
  fullName: string;
  group: AirlineGroup;
  dotColor: string;
  freeCheckedKg: number;
  baggageAddonFee: number;
  cabinRule: string;
  bookingUrl: string;
}

export const AIRLINE_GROUP_LABELS: Record<AirlineGroup, string> = {
  big3: '国内三大航',
  domestic: '国内口碑航司',
  intl: '港澳台与国际',
  lcc: '低成本航司',
};

export const AIRLINES: AirlineInfo[] = [
  // 国内三大航
  {
    code: 'MU',
    shortName: '东航',
    fullName: '中国东方航空',
    group: 'big3',
    dotColor: '#D92D20',
    freeCheckedKg: 23,
    baggageAddonFee: 0,
    cabinRule: '含 23kg 托运 · 可改签',
    bookingUrl: 'https://www.ceair.com/',
  },
  {
    code: 'CZ',
    shortName: '南航',
    fullName: '中国南方航空',
    group: 'big3',
    dotColor: '#1570EF',
    freeCheckedKg: 23,
    baggageAddonFee: 0,
    cabinRule: '含 23kg 托运 · 可退改',
    bookingUrl: 'https://www.csair.com/',
  },
  {
    code: 'CA',
    shortName: '国航',
    fullName: '中国国际航空',
    group: 'big3',
    dotColor: '#B42318',
    freeCheckedKg: 23,
    baggageAddonFee: 0,
    cabinRule: '含 23kg 托运 · 可退改',
    bookingUrl: 'https://www.airchina.com.cn/',
  },
  // 国内口碑航司
  {
    code: 'HU',
    shortName: '海航',
    fullName: '海南航空',
    group: 'domestic',
    dotColor: '#E11D48',
    freeCheckedKg: 20,
    baggageAddonFee: 0,
    cabinRule: '五星航司 · 含 20kg 托运',
    bookingUrl: 'https://www.hnair.com/',
  },
  {
    code: 'MF',
    shortName: '厦航',
    fullName: '厦门航空',
    group: 'domestic',
    dotColor: '#0284C7',
    freeCheckedKg: 20,
    baggageAddonFee: 0,
    cabinRule: '含 20kg 托运 · 餐食口碑佳',
    bookingUrl: 'https://www.xiamenair.com/',
  },
  {
    code: 'HO',
    shortName: '吉祥',
    fullName: '吉祥航空',
    group: 'domestic',
    dotColor: '#9D174D',
    freeCheckedKg: 20,
    baggageAddonFee: 0,
    cabinRule: '含 20kg 托运 · 宽体机常飞',
    bookingUrl: 'https://www.juneyaoair.com/',
  },
  {
    code: 'ZH',
    shortName: '深航',
    fullName: '深圳航空',
    group: 'domestic',
    dotColor: '#DC2626',
    freeCheckedKg: 20,
    baggageAddonFee: 0,
    cabinRule: '含 20kg 托运 · 可改签',
    bookingUrl: 'https://www.shenzhenair.com/',
  },
  {
    code: '3U',
    shortName: '川航',
    fullName: '四川航空',
    group: 'domestic',
    dotColor: '#EA580C',
    freeCheckedKg: 20,
    baggageAddonFee: 0,
    cabinRule: '含 20kg 托运 · 特色川味餐',
    bookingUrl: 'https://www.sichuanair.com/',
  },
  {
    code: 'SC',
    shortName: '山航',
    fullName: '山东航空',
    group: 'domestic',
    dotColor: '#2563EB',
    freeCheckedKg: 20,
    baggageAddonFee: 0,
    cabinRule: '含 20kg 托运 · 准点率高',
    bookingUrl: 'https://www.sda.cn/',
  },
  // 港澳台与国际
  {
    code: 'NH',
    shortName: 'ANA',
    fullName: '全日空航空',
    group: 'intl',
    dotColor: '#1D4ED8',
    freeCheckedKg: 46,
    baggageAddonFee: 0,
    cabinRule: '含 2×23kg 托运 · 五星服务',
    bookingUrl: 'https://www.ana.co.jp/zh/cn/',
  },
  {
    code: 'JL',
    shortName: '日航',
    fullName: '日本航空',
    group: 'intl',
    dotColor: '#BE123C',
    freeCheckedKg: 46,
    baggageAddonFee: 0,
    cabinRule: '含 2×23kg 托运 · 腿部宽敞',
    bookingUrl: 'https://www.jal.co.jp/cn/zhs/',
  },
  {
    code: 'CX',
    shortName: '国泰',
    fullName: '国泰航空',
    group: 'intl',
    dotColor: '#0F766E',
    freeCheckedKg: 23,
    baggageAddonFee: 0,
    cabinRule: '含 23kg 托运 · 影音体验佳',
    bookingUrl: 'https://www.cathaypacific.com/',
  },
  {
    code: 'SQ',
    shortName: '新航',
    fullName: '新加坡航空',
    group: 'intl',
    dotColor: '#CA8A04',
    freeCheckedKg: 25,
    baggageAddonFee: 0,
    cabinRule: '含 25kg 托运 · 免费 Wi-Fi',
    bookingUrl: 'https://www.singaporeair.com/',
  },
  {
    code: 'KE',
    shortName: '大韩',
    fullName: '大韩航空',
    group: 'intl',
    dotColor: '#0EA5E9',
    freeCheckedKg: 23,
    baggageAddonFee: 0,
    cabinRule: '含 23kg 托运 · 可退改',
    bookingUrl: 'https://www.koreanair.com/',
  },
  // 低成本航司
  {
    code: '9C',
    shortName: '春秋',
    fullName: '春秋航空',
    group: 'lcc',
    dotColor: '#12B76A',
    freeCheckedKg: 0,
    baggageAddonFee: 180,
    cabinRule: '仅手提 7kg · 托运 +¥180',
    bookingUrl: 'https://www.ch.com/',
  },
  {
    code: 'MM',
    shortName: '乐桃',
    fullName: '乐桃航空',
    group: 'lcc',
    dotColor: '#C026D3',
    freeCheckedKg: 0,
    baggageAddonFee: 210,
    cabinRule: '仅手提 7kg · 托运 +¥210',
    bookingUrl: 'https://www.flypeach.com/',
  },
];

export const AIRLINE_MAP: Record<string, AirlineInfo> = Object.fromEntries(
  AIRLINES.map((a) => [a.code, a])
);

export const FEATURED_AIRLINE_CODES = ['MU', 'CZ', 'CA', 'HO', 'NH', 'JL', '9C'];

export interface AirportInfo {
  code: string;
  city: string;
  airport: string;
  isCityGroup?: boolean;
}

export const AIRPORTS: AirportInfo[] = [
  { code: 'SHA', city: '上海', airport: '全机场 (浦东/虹桥)', isCityGroup: true },
  { code: 'TYO', city: '东京', airport: '全机场 (成田/羽田)', isCityGroup: true },
  { code: 'BJS', city: '北京', airport: '全机场 (首都/大兴)', isCityGroup: true },
  { code: 'OSA', city: '大阪', airport: '全机场 (关西/伊丹)', isCityGroup: true },
  { code: 'PVG', city: '上海', airport: '浦东 T1/T2' },
  { code: 'NRT', city: '东京', airport: '成田' },
  { code: 'HND', city: '东京', airport: '羽田' },
  { code: 'KIX', city: '大阪', airport: '关西' },
  { code: 'PEK', city: '北京', airport: '首都' },
  { code: 'PKX', city: '北京', airport: '大兴' },
  { code: 'CAN', city: '广州', airport: '白云' },
  { code: 'SZX', city: '深圳', airport: '宝安' },
  { code: 'CTU', city: '成都', airport: '双流' },
  { code: 'HGH', city: '杭州', airport: '萧山' },
  { code: 'HKG', city: '香港', airport: '赤鱲角' },
  { code: 'SIN', city: '新加坡', airport: '樟宜' },
  { code: 'ICN', city: '首尔', airport: '仁川' },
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

export function parseIsoDate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y || 2026, (m || 1) - 1, d || 1);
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

export function formatCompactMD(iso: string): string {
  const parts = iso.split('-');
  if (parts.length !== 3) return iso;
  return `${Number(parts[1])}/${Number(parts[2])}`;
}

export function formatWeekdayShort(iso: string): string {
  const parts = iso.split('-');
  if (parts.length !== 3) return '';
  const date = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  return ['日', '一', '二', '三', '四', '五', '六'][date.getDay()] ?? '';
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

export interface BookingChannel {
  id: string;
  name: string;
  tag: string;
  url: string;
}

export function buildBookingChannels(
  origin: string,
  destination: string,
  date: string,
  carrierCode?: string
): BookingChannel[] {
  const airline = carrierCode ? AIRLINE_MAP[carrierCode] : undefined;
  const channels: BookingChannel[] = [];

  if (airline) {
    channels.push({
      id: 'official',
      name: `${airline.fullName}官网`,
      tag: '官方直出 · 退改透明',
      url: airline.bookingUrl,
    });
  }

  channels.push(
    {
      id: 'ctrip',
      name: '携程旅行',
      tag: `${origin} → ${destination} · ${date}`,
      url: `https://flights.ctrip.com/online/list/oneway-${origin.toLowerCase()}-${destination.toLowerCase()}?depdate=${date}`,
    },
    {
      id: 'fliggy',
      name: '飞猪旅行',
      tag: '航司旗舰店比价',
      url: `https://sjipiao.fliggy.com/flight_search_result.htm?depCity=${origin}&arrCity=${destination}&depDate=${date}`,
    },
    {
      id: 'google',
      name: 'Google Flights',
      tag: '全球航司含税比价',
      url: `https://www.google.com/travel/flights?q=Flights%20to%20${destination}%20from%20${origin}%20on%20${date}`,
    }
  );

  return channels;
}
