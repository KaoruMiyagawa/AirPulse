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
  {
    code: 'TG',
    shortName: '泰航',
    fullName: '泰国国际航空',
    group: 'intl',
    dotColor: '#7E22CE',
    freeCheckedKg: 25,
    baggageAddonFee: 0,
    cabinRule: '含 25kg 托运 · 曼谷直飞',
    bookingUrl: 'https://www.thaiairways.com/',
  },
  {
    code: 'MH',
    shortName: '马航',
    fullName: '马来西亚航空',
    group: 'intl',
    dotColor: '#1E40AF',
    freeCheckedKg: 20,
    baggageAddonFee: 0,
    cabinRule: '含 20kg 托运 · 吉隆坡枢纽',
    bookingUrl: 'https://www.malaysiaairlines.com/',
  },
  {
    code: 'LH',
    shortName: '汉莎',
    fullName: '汉莎航空',
    group: 'intl',
    dotColor: '#0B1F4B',
    freeCheckedKg: 23,
    baggageAddonFee: 0,
    cabinRule: '含 23kg 托运 · 欧洲干线',
    bookingUrl: 'https://www.lufthansa.com/',
  },
  {
    code: 'AF',
    shortName: '法航',
    fullName: '法国航空',
    group: 'intl',
    dotColor: '#1D4ED8',
    freeCheckedKg: 23,
    baggageAddonFee: 0,
    cabinRule: '含 23kg 托运 · 巴黎直飞',
    bookingUrl: 'https://www.airfrance.com.cn/',
  },
  {
    code: 'BA',
    shortName: '英航',
    fullName: '英国航空',
    group: 'intl',
    dotColor: '#1E3A8A',
    freeCheckedKg: 23,
    baggageAddonFee: 0,
    cabinRule: '含 23kg 托运 · 希思罗直飞',
    bookingUrl: 'https://www.britishairways.com/',
  },
  {
    code: 'EK',
    shortName: '阿联酋',
    fullName: '阿联酋航空',
    group: 'intl',
    dotColor: '#B91C1C',
    freeCheckedKg: 30,
    baggageAddonFee: 0,
    cabinRule: '含 30kg 托运 · 迪拜旗舰',
    bookingUrl: 'https://www.emirates.com/cn/chinese/',
  },
  {
    code: 'QF',
    shortName: '澳航',
    fullName: '澳洲航空',
    group: 'intl',
    dotColor: '#DC2626',
    freeCheckedKg: 30,
    baggageAddonFee: 0,
    cabinRule: '含 30kg 托运 · 澳新直飞',
    bookingUrl: 'https://www.qantas.com/',
  },
  {
    code: 'UA',
    shortName: '美联航',
    fullName: '美国联合航空',
    group: 'intl',
    dotColor: '#0369A1',
    freeCheckedKg: 23,
    baggageAddonFee: 0,
    cabinRule: '含 23kg 托运 · 跨太平洋',
    bookingUrl: 'https://www.united.com/',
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
    code: 'AQ',
    shortName: '九元',
    fullName: '九元航空',
    group: 'lcc',
    dotColor: '#F97316',
    freeCheckedKg: 0,
    baggageAddonFee: 150,
    cabinRule: '仅手提 7kg · 托运 +¥150',
    bookingUrl: 'https://www.9air.com/',
  },
  {
    code: 'KN',
    shortName: '中联航',
    fullName: '中国联合航空',
    group: 'lcc',
    dotColor: '#E11D48',
    freeCheckedKg: 0,
    baggageAddonFee: 140,
    cabinRule: '仅手提 10kg · 托运 +¥140',
    bookingUrl: 'https://www.flycua.com/',
  },
  {
    code: '8L',
    shortName: '祥鹏',
    fullName: '祥鹏航空',
    group: 'lcc',
    dotColor: '#DC2626',
    freeCheckedKg: 0,
    baggageAddonFee: 160,
    cabinRule: '仅手提 7kg · 托运 +¥160',
    bookingUrl: 'https://www.luckyair.net/',
  },
  {
    code: 'PN',
    shortName: '西部',
    fullName: '西部航空',
    group: 'lcc',
    dotColor: '#EA580C',
    freeCheckedKg: 0,
    baggageAddonFee: 160,
    cabinRule: '仅手提 7kg · 托运 +¥160',
    bookingUrl: 'https://www.westair.cn/',
  },
  {
    code: 'UO',
    shortName: '港快',
    fullName: '香港快运',
    group: 'lcc',
    dotColor: '#7C3AED',
    freeCheckedKg: 0,
    baggageAddonFee: 200,
    cabinRule: '仅随身包 · 托运 +¥200',
    bookingUrl: 'https://www.hkexpress.com/',
  },
  {
    code: 'TR',
    shortName: '酷航',
    fullName: '新加坡酷航',
    group: 'lcc',
    dotColor: '#EAB308',
    freeCheckedKg: 0,
    baggageAddonFee: 220,
    cabinRule: '仅手提 10kg · 托运 +¥220',
    bookingUrl: 'https://www.flyscoot.com/',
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
  {
    code: 'AK',
    shortName: '亚航',
    fullName: '亚洲航空',
    group: 'lcc',
    dotColor: '#EF4444',
    freeCheckedKg: 0,
    baggageAddonFee: 190,
    cabinRule: '仅手提 7kg · 托运 +¥190',
    bookingUrl: 'https://www.airasia.com/',
  },
];

export const AIRLINE_MAP: Record<string, AirlineInfo> = Object.fromEntries(
  AIRLINES.map((a) => [a.code, a])
);

export const FEATURED_AIRLINE_CODES = ['MU', 'CZ', 'CA', 'HO', '9C', 'AQ', 'NH', 'JL'];

export type AirportRegion = 'domestic' | 'hmt' | 'jp_kr' | 'sea' | 'europe_me' | 'americas_oceania';

export const AIRPORT_REGION_LABELS: Record<'popular' | AirportRegion, string> = {
  popular: '热门',
  domestic: '国内',
  hmt: '港澳台',
  jp_kr: '日韩',
  sea: '东南亚',
  europe_me: '欧非中东',
  americas_oceania: '北美澳新',
};

export interface AirportInfo {
  code: string;
  city: string;
  airport: string;
  region: AirportRegion;
  pinyin: string;
  isCityGroup?: boolean;
  popular?: boolean;
}

export const AIRPORTS: AirportInfo[] = [
  // 国内核心 & 热门城市（城市组优先，具体机场紧随其后）
  { code: 'SHA', city: '上海', airport: '全机场 (浦东/虹桥)', region: 'domestic', pinyin: 'shanghai sh', isCityGroup: true, popular: true },
  { code: 'PVG', city: '上海', airport: '浦东 T1/T2', region: 'domestic', pinyin: 'shanghai pudong' },
  { code: 'BJS', city: '北京', airport: '全机场 (首都/大兴)', region: 'domestic', pinyin: 'beijing bj', isCityGroup: true, popular: true },
  { code: 'PEK', city: '北京', airport: '首都 T2/T3', region: 'domestic', pinyin: 'beijing shoudu' },
  { code: 'PKX', city: '北京', airport: '大兴国际', region: 'domestic', pinyin: 'beijing daxing' },
  { code: 'CAN', city: '广州', airport: '白云 T1/T2', region: 'domestic', pinyin: 'guangzhou baiyun gz', popular: true },
  { code: 'SZX', city: '深圳', airport: '宝安国际', region: 'domestic', pinyin: 'shenzhen baoan sz', popular: true },
  { code: 'CTU', city: '成都', airport: '全机场 (双流/天府)', region: 'domestic', pinyin: 'chengdu shuangliu cd', isCityGroup: true, popular: true },
  { code: 'TFU', city: '成都', airport: '天府国际', region: 'domestic', pinyin: 'chengdu tianfu' },
  { code: 'HGH', city: '杭州', airport: '萧山国际', region: 'domestic', pinyin: 'hangzhou xiaoshan hz', popular: true },
  { code: 'CKG', city: '重庆', airport: '江北国际', region: 'domestic', pinyin: 'chongqing jiangbei cq', popular: true },
  { code: 'XIY', city: '西安', airport: '咸阳国际', region: 'domestic', pinyin: 'xian xianyang xa', popular: true },
  { code: 'NKG', city: '南京', airport: '禄口国际', region: 'domestic', pinyin: 'nanjing lukou nj' },
  { code: 'WUH', city: '武汉', airport: '天河国际', region: 'domestic', pinyin: 'wuhan tianhe wh' },
  { code: 'CSX', city: '长沙', airport: '黄花国际', region: 'domestic', pinyin: 'changsha huanghua cs' },
  { code: 'XMN', city: '厦门', airport: '高崎国际', region: 'domestic', pinyin: 'xiamen gaoqi xm' },
  { code: 'TAO', city: '青岛', airport: '胶东国际', region: 'domestic', pinyin: 'qingdao jiaodong qd' },
  { code: 'KMG', city: '昆明', airport: '长水国际', region: 'domestic', pinyin: 'kunming changshui km' },
  { code: 'SYX', city: '三亚', airport: '凤凰国际', region: 'domestic', pinyin: 'sanya fenghuang sy', popular: true },
  { code: 'HAK', city: '海口', airport: '美兰国际', region: 'domestic', pinyin: 'haikou meilan hk' },
  { code: 'DLC', city: '大连', airport: '周水子国际', region: 'domestic', pinyin: 'dalian dl' },
  { code: 'HRB', city: '哈尔滨', airport: '太平国际', region: 'domestic', pinyin: 'haerbin heb' },
  { code: 'SHE', city: '沈阳', airport: '桃仙国际', region: 'domestic', pinyin: 'shenyang taoxian' },
  { code: 'CGO', city: '郑州', airport: '新郑国际', region: 'domestic', pinyin: 'zhengzhou xinzheng zz' },
  { code: 'TSN', city: '天津', airport: '滨海国际', region: 'domestic', pinyin: 'tianjin binhai tj' },
  { code: 'FOC', city: '福州', airport: '长乐国际', region: 'domestic', pinyin: 'fuzhou changle fz' },
  { code: 'NGB', city: '宁波', airport: '栎社国际', region: 'domestic', pinyin: 'ningbo lishe nb' },
  { code: 'TNA', city: '济南', airport: '遥墙国际', region: 'domestic', pinyin: 'jinan yaoqiang jn' },
  { code: 'HFE', city: '合肥', airport: '新桥国际', region: 'domestic', pinyin: 'hefei xinqiao hf' },
  { code: 'URC', city: '乌鲁木齐', airport: '地窝堡国际', region: 'domestic', pinyin: 'wulumuqi wlmq' },
  { code: 'LXA', city: '拉萨', airport: '贡嘎国际', region: 'domestic', pinyin: 'lasa gongga ls' },
  { code: 'KWE', city: '贵阳', airport: '龙洞堡国际', region: 'domestic', pinyin: 'guiyang gy' },
  { code: 'NNG', city: '南宁', airport: '吴圩国际', region: 'domestic', pinyin: 'nanning nn' },
  { code: 'ZUH', city: '珠海', airport: '金湾机场', region: 'domestic', pinyin: 'zhuhai zh' },

  // 港澳台
  { code: 'HKG', city: '香港', airport: '赤鱲角国际', region: 'hmt', pinyin: 'xianggang hongkong hk', popular: true },
  { code: 'MFM', city: '澳门', airport: '澳门国际', region: 'hmt', pinyin: 'aomen macau mo' },
  { code: 'TPE', city: '台北', airport: '桃园国际', region: 'hmt', pinyin: 'taibei taipei tw', popular: true },
  { code: 'KHH', city: '高雄', airport: '小港国际', region: 'hmt', pinyin: 'gaoxiong kaohsiung' },

  // 日韩
  { code: 'TYO', city: '东京', airport: '全机场 (成田/羽田)', region: 'jp_kr', pinyin: 'dongjing tokyo jp', isCityGroup: true, popular: true },
  { code: 'NRT', city: '东京', airport: '成田国际', region: 'jp_kr', pinyin: 'dongjing chengian narita' },
  { code: 'HND', city: '东京', airport: '羽田国际', region: 'jp_kr', pinyin: 'dongjing yutian haneda' },
  { code: 'OSA', city: '大阪', airport: '全机场 (关西/伊丹)', region: 'jp_kr', pinyin: 'daban osaka jp', isCityGroup: true, popular: true },
  { code: 'KIX', city: '大阪', airport: '关西国际', region: 'jp_kr', pinyin: 'daban guanxi kansai' },
  { code: 'NGO', city: '名古屋', airport: '中部国际', region: 'jp_kr', pinyin: 'mingguwu nagoya' },
  { code: 'FUK', city: '福冈', airport: '福冈机场', region: 'jp_kr', pinyin: 'fugang fukuoka' },
  { code: 'CTS', city: '札幌', airport: '新千岁国际', region: 'jp_kr', pinyin: 'zhahuang sapporo beihaidao' },
  { code: 'OKA', city: '冲绳', airport: '那霸国际', region: 'jp_kr', pinyin: 'chongsheng okinawa naha' },
  { code: 'SEL', city: '首尔', airport: '全机场 (仁川/金浦)', region: 'jp_kr', pinyin: 'shouer seoul kr', isCityGroup: true, popular: true },
  { code: 'ICN', city: '首尔', airport: '仁川国际', region: 'jp_kr', pinyin: 'shouer renchuan incheon' },
  { code: 'GMP', city: '首尔', airport: '金浦国际', region: 'jp_kr', pinyin: 'shouer jinpu gimpo' },
  { code: 'CJU', city: '济州', airport: '济州国际', region: 'jp_kr', pinyin: 'jizhou jeju' },
  { code: 'PUS', city: '釜山', airport: '金海国际', region: 'jp_kr', pinyin: 'fushan busan' },

  // 东南亚
  { code: 'SIN', city: '新加坡', airport: '樟宜国际', region: 'sea', pinyin: 'xinjiapo singapore sg', popular: true },
  { code: 'BKK', city: '曼谷', airport: '全机场 (素万那普/廊曼)', region: 'sea', pinyin: 'mangu bangkok th', isCityGroup: true, popular: true },
  { code: 'DMK', city: '曼谷', airport: '廊曼国际', region: 'sea', pinyin: 'mangu langman donmueang' },
  { code: 'HKT', city: '普吉岛', airport: '普吉国际', region: 'sea', pinyin: 'pujidao phuket' },
  { code: 'CNX', city: '清迈', airport: '清迈国际', region: 'sea', pinyin: 'qingmai chiangmai' },
  { code: 'KUL', city: '吉隆坡', airport: '吉隆坡国际', region: 'sea', pinyin: 'jilongpo kualalumpur my', popular: true },
  { code: 'DPS', city: '巴厘岛', airport: '伍拉·赖国际', region: 'sea', pinyin: 'balidao bali denpasar' },
  { code: 'SGN', city: '胡志明市', airport: '新山一国际', region: 'sea', pinyin: 'huzhiming hochiminh vn' },
  { code: 'HAN', city: '河内', airport: '内排国际', region: 'sea', pinyin: 'henei hanoi vn' },
  { code: 'MNL', city: '马尼拉', airport: '尼诺伊·阿基诺', region: 'sea', pinyin: 'manila ph' },

  // 欧洲 & 中东
  { code: 'LON', city: '伦敦', airport: '全机场 (希思罗/盖特威克)', region: 'europe_me', pinyin: 'lundun london uk', isCityGroup: true, popular: true },
  { code: 'LHR', city: '伦敦', airport: '希思罗国际', region: 'europe_me', pinyin: 'lundun xisiluo heathrow' },
  { code: 'PAR', city: '巴黎', airport: '全机场 (戴高乐/奥利)', region: 'europe_me', pinyin: 'bali paris fr', isCityGroup: true, popular: true },
  { code: 'CDG', city: '巴黎', airport: '戴高乐国际', region: 'europe_me', pinyin: 'bali daigaole' },
  { code: 'FRA', city: '法兰克福', airport: '美因河畔法兰克福', region: 'europe_me', pinyin: 'falankefu frankfurt de' },
  { code: 'AMS', city: '阿姆斯特丹', airport: '史基浦国际', region: 'europe_me', pinyin: 'amusitedan amsterdam nl' },
  { code: 'MUC', city: '慕尼黑', airport: '慕尼黑国际', region: 'europe_me', pinyin: 'munihei munich de' },
  { code: 'FCO', city: '罗马', airport: '菲乌米奇诺', region: 'europe_me', pinyin: 'luoma rome it' },
  { code: 'MAD', city: '马德里', airport: '巴拉哈斯', region: 'europe_me', pinyin: 'madeli madrid es' },
  { code: 'ZRH', city: '苏黎世', airport: '苏黎世国际', region: 'europe_me', pinyin: 'sulishi zurich ch' },
  { code: 'DXB', city: '迪拜', airport: '迪拜国际', region: 'europe_me', pinyin: 'dibai dubai ae', popular: true },
  { code: 'DOH', city: '多哈', airport: '哈马德国际', region: 'europe_me', pinyin: 'duoha doha qa' },
  { code: 'IST', city: '伊斯坦布尔', airport: '伊斯坦布尔国际', region: 'europe_me', pinyin: 'yisitanbuer istanbul tr' },

  // 北美 & 澳新
  { code: 'SYD', city: '悉尼', airport: '金斯福德·史密斯', region: 'americas_oceania', pinyin: 'xini sydney au', popular: true },
  { code: 'MEL', city: '墨尔本', airport: '图拉马林国际', region: 'americas_oceania', pinyin: 'moerben melbourne au' },
  { code: 'AKL', city: '奥克兰', airport: '奥克兰国际', region: 'americas_oceania', pinyin: 'aokelan auckland nz' },
  { code: 'LAX', city: '洛杉矶', airport: '洛杉矶国际', region: 'americas_oceania', pinyin: 'luoshanji losangeles us', popular: true },
  { code: 'SFO', city: '旧金山', airport: '旧金山国际', region: 'americas_oceania', pinyin: 'jiujinshan sanfrancisco us' },
  { code: 'NYC', city: '纽约', airport: '全机场 (肯尼迪/纽瓦克)', region: 'americas_oceania', pinyin: 'niuyue newyork us', isCityGroup: true },
  { code: 'JFK', city: '纽约', airport: '肯尼迪国际', region: 'americas_oceania', pinyin: 'niuyue kennidi' },
  { code: 'YVR', city: '温哥华', airport: '温哥华国际', region: 'americas_oceania', pinyin: 'wengehua vancouver ca' },
  { code: 'YYZ', city: '多伦多', airport: '皮尔逊国际', region: 'americas_oceania', pinyin: 'duolunduo toronto ca' },
];

export const AIRPORT_CITY_GROUPS: string[][] = [
  ['BJS', 'PEK', 'PKX'],
  ['SHA', 'PVG'],
  ['CTU', 'TFU'],
  ['TYO', 'NRT', 'HND'],
  ['OSA', 'KIX'],
  ['SEL', 'ICN', 'GMP'],
  ['BKK', 'DMK'],
  ['LON', 'LHR'],
  ['PAR', 'CDG'],
  ['NYC', 'JFK'],
];

export function isSameAirportCity(a: string, b: string): boolean {
  if (a === b) return true;
  return AIRPORT_CITY_GROUPS.some((group) => group.includes(a) && group.includes(b));
}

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
