import { BookingChannel } from './aviation';

export type SeatClass = 'second' | 'first' | 'business';

export interface SeatClassInfo {
  key: SeatClass;
  label: string;
  multiplier: number;
}

export const SEAT_CLASSES: SeatClassInfo[] = [
  { key: 'second', label: '二等座', multiplier: 1.0 },
  { key: 'first', label: '一等座', multiplier: 1.6 },
  { key: 'business', label: '商务座', multiplier: 3.1 },
];

export interface TrainTypeInfo {
  code: string;
  shortName: string;
  fullName: string;
  prefix: string;
  dotColor: string;
  feature: string;
}

export const TRAIN_TYPES: TrainTypeInfo[] = [
  {
    code: 'G0',
    shortName: '复兴号',
    fullName: '复兴号高铁',
    prefix: 'G',
    dotColor: '#D92D20',
    feature: '350km/h 标杆车 · 静音车厢',
  },
  {
    code: 'D0',
    shortName: '动车',
    fullName: '和谐号动车',
    prefix: 'D',
    dotColor: '#0284C7',
    feature: '动车直达 · 免费选座',
  },
  {
    code: 'C0',
    shortName: '城际',
    fullName: '城际高铁',
    prefix: 'C',
    dotColor: '#0E9F6E',
    feature: '城际快线 · 随到随走',
  },
  {
    code: 'Z0',
    shortName: '直达',
    fullName: '直达特快',
    prefix: 'Z',
    dotColor: '#7C3AED',
    feature: '夕发朝至 · 软卧/硬卧',
  },
  {
    code: 'K0',
    shortName: '普快',
    fullName: '普速快车',
    prefix: 'K',
    dotColor: '#D97706',
    feature: '高性价比 · 硬座/硬卧',
  },
];

export const TRAIN_TYPE_MAP: Record<string, TrainTypeInfo> = Object.fromEntries(
  TRAIN_TYPES.map((t) => [t.code, t])
);

export interface RailStationInfo {
  code: string;
  city: string;
  station: string;
}

export const RAIL_STATIONS: RailStationInfo[] = [
  { code: 'SHA', city: '上海', station: '虹桥站' },
  { code: 'BJS', city: '北京', station: '北京南站' },
  { code: 'HGH', city: '杭州', station: '杭州东站' },
  { code: 'NKG', city: '南京', station: '南京南站' },
  { code: 'CAN', city: '广州', station: '广州南站' },
  { code: 'SZX', city: '深圳', station: '深圳北站' },
  { code: 'CTU', city: '成都', station: '成都东站' },
  { code: 'WUH', city: '武汉', station: '武汉站' },
  { code: 'XIY', city: '西安', station: '西安北站' },
  { code: 'CKG', city: '重庆', station: '重庆北站' },
  { code: 'CSX', city: '长沙', station: '长沙南站' },
  { code: 'TSN', city: '天津', station: '天津西站' },
  { code: 'XMN', city: '厦门', station: '厦门北站' },
];

export const RAIL_STATION_MAP: Record<string, RailStationInfo> = Object.fromEntries(
  RAIL_STATIONS.map((s) => [s.code, s])
);

export function getRailStationName(code: string): string {
  return RAIL_STATION_MAP[code]?.station ?? '高铁站';
}

export function getRailCity(code: string): string {
  return RAIL_STATION_MAP[code]?.city ?? code;
}

export function buildTrainBookingChannels(
  origin: string,
  destination: string,
  date: string,
  trainNo?: string
): BookingChannel[] {
  const fromCity = getRailCity(origin);
  const toCity = getRailCity(destination);
  return [
    {
      id: '12306',
      name: '铁路 12306 官方',
      tag: trainNo ? `${trainNo} · 官方原价无手续费` : '官方直出 · 原价无附加费',
      url: 'https://kyfw.12306.cn/otn/leftTicket/init',
    },
    {
      id: 'ctrip-train',
      name: '携程火车票',
      tag: `${fromCity} → ${toCity} · ${date}`,
      url: `https://trains.ctrip.com/webapp/train/list?ticketName=${encodeURIComponent(fromCity)}-${encodeURIComponent(toCity)}&dDate=${date}`,
    },
    {
      id: 'fliggy-train',
      name: '飞猪高铁 / 火车',
      tag: '支持智能候补与在线选座',
      url: 'https://train.fliggy.com/',
    },
  ];
}
