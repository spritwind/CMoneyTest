// 《籌碼 K 線｜AI 聰明錢護盤雷達》核心台股承諾層模擬資料庫（升級版：完整 4 類分點陣營 + 五層成本座標尺 + 成交日期反推）

export type BranchCamp = 'daytrader' | 'swing' | 'foreign_branch' | 'retail_margin';

export interface FlowSource {
  id: string;
  name: string;
  subLabel: string;
  category: 'inst' | 'etf' | BranchCamp;
  position: 'top' | 'bottom';
  totalNetYi: number; // 億元
  badge?: string;
}

export interface StockFlowLink {
  sourceId: string;
  sourceName: string;
  amountYi: number; // 正=買超流入(紅), 負=賣超流出(綠)
  lots: number; // 張數
  estCost: number; // 推估進出均價
  note: string;
}

export interface DatePricePreset {
  dateLabel: string; // e.g. '11/12'
  price: number;
  tag?: string;
}

export interface HoldingItem {
  code: string;
  name: string;
  broker: '元大' | '富邦' | '國泰';
  sector: string;
  isAiChain: boolean;
  beta: number;
  lots: number; // 持有張數 (1張 = 1000股)
  price: number; // 今日收盤價
  changePct: number; // 今日漲跌幅 %
  userCost: number | null; // 用戶均價 (null = 尚未填寫，展現漸進揭露！)
  recentDates: DatePricePreset[]; // 選成交日期自動反推均價
  // 五層成本座標尺之 4 大聰明錢基準（另加用戶自身成本為第 5 層）
  costs: {
    swingAvg: number; // 🟢 波段高手分點近 20-60 日推估均價
    etfAvg: number; // 🟣 主/被動 ETF & 投信近 60 日推估均價
    instAvg: number; // 🔵 外資分點近 20 日買超推估均價
    dayTraderAvg: number; // 🔴 今日隔日沖分點買超加權均價
    retailAvg: number; // 散戶融資近 60 日推估均價（輔助對照）
  };
  // 分點狙擊陣營指標
  dayTraderRatioPct: number;
  dayTraderLots: number;
  dayTraderDumpZone: [number, number];
  dayTraderHistory: {
    samples: number;
    pullbackProb: number;
    avgNextDayPct: string;
  };
  swingWinRatePct: number; // 波段高手分點近季隔 5 日勝率 %
  swingStreakDays: number; // 連續建倉天數（正=連買, 負=連賣）
  marginDeltaLots: number; // 散戶融資近 5 日增減張數
  // 社群情緒與警示
  alertLevel: 'red' | 'yellow' | 'green';
  alertTitle: string;
  alertSummary: string;
  forumBuzzMultiple: number;
  forumBullPct: number;
  supportPrice: number;
  resistancePrice: number;
  // 維度一：三大法人 + 主/被動式 ETF 資金流連線
  instEtfFlows: StockFlowLink[];
  // 維度二：分點狙擊 4 大陣營連線
  branchFlows: Record<BranchCamp, StockFlowLink[]>;
}

export const INST_ETF_SOURCES: FlowSource[] = [
  { id: 'foreign', name: '外資', subLabel: '三大法人', category: 'inst', position: 'top', totalNetYi: -186.4 },
  { id: 'trust', name: '投信', subLabel: '連買護盤', category: 'inst', position: 'top', totalNetYi: +42.8 },
  { id: 'dealer', name: '自營商', subLabel: '避險調節', category: 'inst', position: 'top', totalNetYi: -19.2 },
  { id: '00981A', name: '主動統一台股', subLabel: '00981A 規模#1', category: 'etf', position: 'bottom', totalNetYi: -12.1, badge: '主動' },
  { id: '00406A', name: '主動中信收益', subLabel: '00406A 規模#2', category: 'etf', position: 'bottom', totalNetYi: +17.3, badge: '主動' },
  { id: '00988A', name: '主動統一全球', subLabel: '00988A 月#1', category: 'etf', position: 'bottom', totalNetYi: +6.8, badge: '主動' },
  { id: 'passive_etf', name: '被動高息換股', subLabel: '0056/00940等', category: 'etf', position: 'bottom', totalNetYi: +9.4, badge: '被動' },
];

export const BRANCH_CAMP_META: Record<
  BranchCamp,
  {
    label: string;
    shortLabel: string;
    dotColor: string;
    accentText: string;
    activePill: string;
    summaryTitle: string;
    summaryDetail: string;
    beamColorIn: string;
  }
> = {
  daytrader: {
    label: '🔴 隔日沖分點',
    shortLabel: '隔日沖',
    dotColor: 'bg-rose-500',
    accentText: 'text-amber-300',
    activePill: 'border-rose-500/60 bg-rose-500/20 text-rose-200',
    summaryTitle: '凱基-台北、富邦-建國、元大-土城永寧',
    summaryDetail: '緯創今日買超佔比 64%・當日加權均價 119.5 元・過去 18 次同型結構隔日開高走低機率 72%',
    beamColorIn: '#f59e0b',
  },
  swing: {
    label: '🟢 波段高手分點',
    shortLabel: '波段高手',
    dotColor: 'bg-emerald-400',
    accentText: 'text-emerald-300',
    activePill: 'border-emerald-500/60 bg-emerald-500/20 text-emerald-200',
    summaryTitle: '凱基-松山、統一-敦南、兆豐-中壢（近季隔 5 日勝率 61%）',
    summaryDetail: '連 4 日共同建倉台積電與緯創低檔・緯創推估波段均價 108.2 元（具備明顯成本優勢）',
    beamColorIn: '#34d399',
  },
  foreign_branch: {
    label: '🔵 外資分點',
    shortLabel: '外資分點',
    dotColor: 'bg-sky-400',
    accentText: 'text-sky-300',
    activePill: 'border-sky-500/60 bg-sky-500/20 text-sky-200',
    summaryTitle: '摩根士丹利、高盛、瑞銀（近 20 日波段資金）',
    summaryDetail: '緯創近 20 日買超推估均價 111.0 元；廣達連 3 日高盛與大摩逢高減碼',
    beamColorIn: '#38bdf8',
  },
  retail_margin: {
    label: '🟣 散戶融資',
    shortLabel: '散戶融資',
    dotColor: 'bg-violet-400',
    accentText: 'text-violet-300',
    activePill: 'border-violet-500/60 bg-violet-500/20 text-violet-200',
    summaryTitle: '網路散戶主要融資券商（近 5 日融資增減追蹤）',
    summaryDetail: '緯創與廣達近 5 日融資急增、推估散戶均價高懸 123–290 區間，籌碼趨於凌亂',
    beamColorIn: '#a78bfa',
  },
};

export const BRANCH_CAMP_SOURCES: Record<BranchCamp, FlowSource[]> = {
  daytrader: [
    { id: 'kgi_tp', name: '凱基-台北', subLabel: '隔日沖一哥', category: 'daytrader', position: 'top', totalNetYi: +8.9, badge: '隔日沖' },
    { id: 'fubon_jg', name: '富邦-建國', subLabel: '拉尾盤主力', category: 'daytrader', position: 'top', totalNetYi: +5.4, badge: '隔日沖' },
    { id: 'jpm', name: '摩根大通', subLabel: '美系短沖', category: 'daytrader', position: 'top', totalNetYi: -4.2, badge: '外資沖' },
    { id: 'yuanta_tc', name: '元大-土城永寧', subLabel: '隔日倒貨王', category: 'daytrader', position: 'bottom', totalNetYi: +4.6, badge: '隔日沖' },
    { id: 'capital_da', name: '群益-大安', subLabel: '波段短沖', category: 'daytrader', position: 'bottom', totalNetYi: +3.1, badge: '短沖' },
    { id: 'merrill', name: '美林證券', subLabel: '高頻程式單', category: 'daytrader', position: 'bottom', totalNetYi: -6.3, badge: '程式沖' },
  ],
  swing: [
    { id: 'kgi_ss', name: '凱基-松山', subLabel: '隔5日勝率64%', category: 'swing', position: 'top', totalNetYi: +6.4, badge: '高手' },
    { id: 'uni_dn', name: '統一-敦南', subLabel: '隔5日勝率61%', category: 'swing', position: 'top', totalNetYi: +4.8, badge: '高手' },
    { id: 'mega_zl', name: '兆豐-中壢', subLabel: '波段地緣分點', category: 'swing', position: 'top', totalNetYi: +3.2, badge: '地緣' },
    { id: 'ctbc_tp', name: '中國信託-台北', subLabel: '長線大戶', category: 'swing', position: 'bottom', totalNetYi: +5.1, badge: '波段' },
    { id: 'esun_hc', name: '玉山-新竹', subLabel: '竹科實戶', category: 'swing', position: 'bottom', totalNetYi: +3.9, badge: '地緣' },
    { id: 'sinopac_ty', name: '永豐金-桃園', subLabel: '波段獲利點', category: 'swing', position: 'bottom', totalNetYi: -2.4, badge: '調節' },
  ],
  foreign_branch: [
    { id: 'ms', name: '摩根士丹利', subLabel: '大摩外資', category: 'foreign_branch', position: 'top', totalNetYi: -14.2, badge: '外資' },
    { id: 'gs', name: '高盛證券', subLabel: '美系投行', category: 'foreign_branch', position: 'top', totalNetYi: -9.8, badge: '外資' },
    { id: 'ubs', name: '瑞士銀行', subLabel: '歐系長線', category: 'foreign_branch', position: 'top', totalNetYi: +7.6, badge: '長線' },
    { id: 'citi', name: '花旗環球', subLabel: '科技權值單', category: 'foreign_branch', position: 'bottom', totalNetYi: +4.2, badge: '外資' },
    { id: 'hsbc', name: '香港匯豐', subLabel: '被動配置', category: 'foreign_branch', position: 'bottom', totalNetYi: -5.1, badge: '調節' },
    { id: 'nomura', name: '野村證券', subLabel: '日系資金', category: 'foreign_branch', position: 'bottom', totalNetYi: +2.8, badge: '外資' },
  ],
  retail_margin: [
    { id: 'yuanta_hq', name: '元大-營業部', subLabel: '散戶融資大宗', category: 'retail_margin', position: 'top', totalNetYi: +7.4, badge: '融資增' },
    { id: 'cathay_net', name: '國泰-綜合', subLabel: 'App年輕散戶', category: 'retail_margin', position: 'top', totalNetYi: +5.9, badge: '融資增' },
    { id: 'fubon_net', name: '富邦-數位', subLabel: '存股/當沖', category: 'retail_margin', position: 'top', totalNetYi: +4.1, badge: '追價' },
    { id: 'sino_net', name: '永豐金-大戶投', subLabel: '定期定額族', category: 'retail_margin', position: 'bottom', totalNetYi: +3.6, badge: '零股增' },
    { id: 'kgi_net', name: '凱基-數位', subLabel: '融資追高單', category: 'retail_margin', position: 'bottom', totalNetYi: +2.9, badge: '融資增' },
    { id: 'capital_net', name: '群益-網路', subLabel: '短線散戶', category: 'retail_margin', position: 'bottom', totalNetYi: -1.8, badge: '停損' },
  ],
};

export const INITIAL_HOLDINGS: HoldingItem[] = [
  {
    code: '3231',
    name: '緯創',
    broker: '元大',
    sector: 'AI 伺服器',
    isAiChain: true,
    beta: 1.78,
    lots: 3,
    price: 120.0,
    changePct: 2.13,
    userCost: 132.5, // 未實現 -9.4%（拉動滑桿或語音 115 即可看見紅→黃→綠即時切換！）
    recentDates: [
      { dateLabel: '11/12', price: 106.5, tag: '低檔區' },
      { dateLabel: '11/25', price: 112.0, tag: '外資區' },
      { dateLabel: '12/03', price: 118.5, tag: '拉抬區' },
      { dateLabel: '昨日 12/09', price: 121.0, tag: '近高點' },
    ],
    costs: {
      swingAvg: 108.2,
      etfAvg: 109.8,
      instAvg: 111.0,
      dayTraderAvg: 119.5,
      retailAvg: 124.2,
    },
    dayTraderRatioPct: 64,
    dayTraderLots: 1996,
    dayTraderDumpZone: [121.5, 124.0],
    dayTraderHistory: {
      samples: 18,
      pullbackProb: 72,
      avgNextDayPct: '-2.4%',
    },
    swingWinRatePct: 61,
    swingStreakDays: 4,
    marginDeltaLots: 3840,
    alertLevel: 'red',
    alertTitle: '隔日沖佔比 64%（均價 119.5）· 主動 ETF 減碼',
    alertSummary:
      '今日主力買超 +3,120 張，但 64% 來自「凱基-台北／富邦-建國」等隔日沖分點（當日加權均價 119.5），同時 00981A 主動統一調節 -1,450 張。過去 18 次類似結構，次日開高走低機率 72%。',
    forumBuzzMultiple: 2.6,
    forumBullPct: 79,
    supportPrice: 111.0,
    resistancePrice: 125.0,
    instEtfFlows: [
      { sourceId: '00981A', sourceName: '主動統一台股 00981A', amountYi: -1.74, lots: -1450, estCost: 109.8, note: '連 2 日逢反彈減碼 AI 代工權重' },
      { sourceId: 'foreign', sourceName: '外資', amountYi: -1.45, lots: -1210, estCost: 111.0, note: '外資現貨續賣，與盤面反彈背離' },
      { sourceId: 'trust', sourceName: '投信', amountYi: +0.51, lots: +426, estCost: 109.8, note: '零星被動基金微調' },
    ],
    branchFlows: {
      daytrader: [
        { sourceId: 'kgi_tp', sourceName: '凱基-台北', amountYi: +1.52, lots: +1270, estCost: 119.3, note: '尾盤急拉進場，歷史隔日早盤出清率 84%' },
        { sourceId: 'fubon_jg', sourceName: '富邦-建國', amountYi: +0.87, lots: +726, estCost: 119.8, note: '典型隔日沖分點，明日開盤 121.5 以上易遇賣壓' },
        { sourceId: 'merrill', sourceName: '美林證券', amountYi: -0.66, lots: -550, estCost: 120.2, note: '逢高先倒前日短沖庫存' },
      ],
      swing: [
        { sourceId: 'kgi_ss', sourceName: '凱基-松山', amountYi: +0.92, lots: +768, estCost: 108.0, note: '近季隔 5 日勝率 64%，連 4 日低檔共同建倉' },
        { sourceId: 'uni_dn', sourceName: '統一-敦南', amountYi: +0.64, lots: +533, estCost: 108.5, note: '波段高手分點，拉回季線分批佈局' },
      ],
      foreign_branch: [
        { sourceId: 'ms', sourceName: '摩根士丹利', amountYi: -1.38, lots: -1150, estCost: 111.0, note: '近 20 日買超均價 111.0，今日逢高獲利調節' },
        { sourceId: 'ubs', sourceName: '瑞士銀行', amountYi: +0.56, lots: +466, estCost: 112.4, note: '歐系資金溫和換手' },
      ],
      retail_margin: [
        { sourceId: 'yuanta_hq', sourceName: '元大-營業部', amountYi: +1.48, lots: +1233, estCost: 123.8, note: '散戶融資近 5 日大增，多追在短線高檔' },
        { sourceId: 'cathay_net', sourceName: '國泰-綜合', amountYi: +0.94, lots: +783, estCost: 124.6, note: '盤中急拉時散戶追價單湧入' },
      ],
    },
  },
  {
    code: '2382',
    name: '廣達',
    broker: '富邦',
    sector: 'AI 伺服器',
    isAiChain: true,
    beta: 1.65,
    lots: 1,
    price: 274.0,
    changePct: 1.48,
    userCost: 289.5,
    recentDates: [
      { dateLabel: '11/12', price: 262.0, tag: '波段底' },
      { dateLabel: '11/25', price: 271.5, tag: '法人區' },
      { dateLabel: '12/03', price: 284.0, tag: '前波高' },
      { dateLabel: '昨日 12/09', price: 270.0, tag: '昨日收' },
    ],
    costs: {
      swingAvg: 264.5,
      etfAvg: 269.0,
      instAvg: 271.2,
      dayTraderAvg: 273.5,
      retailAvg: 288.0,
    },
    dayTraderRatioPct: 51,
    dayTraderLots: 920,
    dayTraderDumpZone: [276.5, 281.0],
    dayTraderHistory: {
      samples: 14,
      pullbackProb: 64,
      avgNextDayPct: '-1.9%',
    },
    swingWinRatePct: 58,
    swingStreakDays: 2,
    marginDeltaLots: 1620,
    alertLevel: 'yellow',
    alertTitle: '同學會熱度暴增 3.1 倍 × 外資分點連賣 3 日',
    alertSummary:
      '《股市爆料同學會》看多熱度飆升至 84%，但摩根士丹利與高盛連 3 日減碼、富邦-建國隔日沖進場卡位（當日均價 273.5），屬情緒過熱與籌碼背離格局。',
    forumBuzzMultiple: 3.1,
    forumBullPct: 84,
    supportPrice: 264.0,
    resistancePrice: 286.0,
    instEtfFlows: [
      { sourceId: 'foreign', sourceName: '外資', amountYi: -2.95, lots: -1076, estCost: 271.2, note: '連 3 日調節大型 AI 權值股' },
      { sourceId: '00406A', sourceName: '主動中信收益 00406A', amountYi: +1.12, lots: +408, estCost: 269.0, note: '低接承接部分外資籌碼' },
      { sourceId: 'dealer', sourceName: '自營商', amountYi: -0.62, lots: -226, estCost: 274.5, note: '權證避險短線調節' },
    ],
    branchFlows: {
      daytrader: [
        { sourceId: 'fubon_jg', sourceName: '富邦-建國', amountYi: +1.64, lots: +598, estCost: 273.4, note: '盤中點火拉抬，明日早盤觀察是否倒貨' },
        { sourceId: 'capital_da', sourceName: '群益-大安', amountYi: +0.88, lots: +322, estCost: 273.8, note: '短線順勢隔日沖' },
        { sourceId: 'jpm', sourceName: '摩根大通', amountYi: -1.15, lots: -420, estCost: 274.2, note: '趁盤中急拉出貨' },
      ],
      swing: [
        { sourceId: 'ctbc_tp', sourceName: '中國信託-台北', amountYi: +1.05, lots: +383, estCost: 264.5, note: '長線波段分點低檔回補' },
        { sourceId: 'sinopac_ty', sourceName: '永豐金-桃園', amountYi: -0.78, lots: -285, estCost: 275.0, note: '波段逢高先收割部分獲利' },
      ],
      foreign_branch: [
        { sourceId: 'gs', sourceName: '高盛證券', amountYi: -2.18, lots: -796, estCost: 271.2, note: '連 3 日賣超主力外資分點' },
        { sourceId: 'ms', sourceName: '摩根士丹利', amountYi: -1.12, lots: -409, estCost: 272.0, note: '同步調節 AI 組裝權值' },
      ],
      retail_margin: [
        { sourceId: 'fubon_net', sourceName: '富邦-數位', amountYi: +1.65, lots: +602, estCost: 286.5, note: '同學會熱議帶動散戶融資進場' },
        { sourceId: 'kgi_net', sourceName: '凱基-數位', amountYi: +1.12, lots: +408, estCost: 289.2, note: '高檔套牢散戶逢反彈攤平' },
      ],
    },
  },
  {
    code: '2330',
    name: '台積電',
    broker: '元大',
    sector: '半導體權值',
    isAiChain: true,
    beta: 1.48,
    lots: 0.4,
    price: 1055.0,
    changePct: -0.47,
    userCost: 1015.0,
    recentDates: [
      { dateLabel: '11/12', price: 1005.0, tag: '季線區' },
      { dateLabel: '11/25', price: 1030.0, tag: '法人區' },
      { dateLabel: '12/03', price: 1065.0, tag: '月線區' },
      { dateLabel: '昨日 12/09', price: 1060.0, tag: '昨日收' },
    ],
    costs: {
      swingAvg: 1018.0,
      etfAvg: 1038.0,
      instAvg: 1028.0,
      dayTraderAvg: 1052.0,
      retailAvg: 1068.0,
    },
    dayTraderRatioPct: 16,
    dayTraderLots: 380,
    dayTraderDumpZone: [1065, 1075],
    dayTraderHistory: {
      samples: 22,
      pullbackProb: 38,
      avgNextDayPct: '+0.6%',
    },
    swingWinRatePct: 68,
    swingStreakDays: 6,
    marginDeltaLots: -420,
    alertLevel: 'green',
    alertTitle: '主動 ETF 00406A × 波段高手分點連 6 日護盤',
    alertSummary:
      '主動中信台灣收益（00406A）與波段高手分點（凱基-松山、玉山-新竹）同步加碼，你的成本 1,015 穩居四大聰明錢均價之下，籌碼保護墊最厚。',
    forumBuzzMultiple: 1.2,
    forumBullPct: 48,
    supportPrice: 1020.0,
    resistancePrice: 1090.0,
    instEtfFlows: [
      { sourceId: '00406A', sourceName: '主動中信收益 00406A', amountYi: +4.85, lots: +460, estCost: 1038.0, note: '主動基金趁震盪持續加碼核心權值' },
      { sourceId: '00988A', sourceName: '主動統一全球 00988A', amountYi: +2.64, lots: +250, estCost: 1042.0, note: '月績效冠軍 ETF 列為前三大加碼標的' },
      { sourceId: 'trust', sourceName: '投信', amountYi: +3.18, lots: +301, estCost: 1036.0, note: '投信連 5 買穩定籌碼' },
      { sourceId: 'foreign', sourceName: '外資', amountYi: -3.42, lots: -324, estCost: 1028.0, note: '期貨避險帶動現貨小幅調節' },
    ],
    branchFlows: {
      daytrader: [
        { sourceId: 'merrill', sourceName: '美林證券', amountYi: -1.42, lots: -135, estCost: 1054.0, note: '高頻造市微幅調節，非惡性倒貨' },
        { sourceId: 'kgi_tp', sourceName: '凱基-台北', amountYi: +0.72, lots: +68, estCost: 1052.0, note: '佔比低於 16%，隔日沖干擾極低' },
      ],
      swing: [
        { sourceId: 'esun_hc', sourceName: '玉山-新竹', amountYi: +2.85, lots: +270, estCost: 1018.0, note: '竹科實戶連 6 日穩定承接' },
        { sourceId: 'kgi_ss', sourceName: '凱基-松山', amountYi: +2.10, lots: +199, estCost: 1022.0, note: '高勝率波段分點持續加碼' },
      ],
      foreign_branch: [
        { sourceId: 'ubs', sourceName: '瑞士銀行', amountYi: +3.24, lots: +307, estCost: 1028.0, note: '歐系長線外資逢回加碼' },
        { sourceId: 'hsbc', sourceName: '香港匯豐', amountYi: -2.45, lots: -232, estCost: 1056.0, note: '被動指數權重微調' },
      ],
      retail_margin: [
        { sourceId: 'sino_net', sourceName: '永豐金-大戶投', amountYi: +1.95, lots: +185, estCost: 1050.0, note: '上班族盤中零股定期定額買盤' },
        { sourceId: 'capital_net', sourceName: '群益-網路', amountYi: -0.92, lots: -87, estCost: 1068.0, note: '短線散戶沒耐心小幅停損' },
      ],
    },
  },
  {
    code: '2317',
    name: '鴻海',
    broker: '國泰',
    sector: 'AI 伺服器',
    isAiChain: true,
    beta: 1.54,
    lots: 1,
    price: 206.5,
    changePct: 0.98,
    userCost: null, // 刻意預設未填成本：Demo 滑桿 / 選成交日期 / 語音 1 秒補填！
    recentDates: [
      { dateLabel: '11/12', price: 194.0, tag: '高手區' },
      { dateLabel: '11/25', price: 201.5, tag: 'ETF區' },
      { dateLabel: '12/03', price: 210.5, tag: '散戶區' },
      { dateLabel: '昨日 12/09', price: 204.5, tag: '昨日收' },
    ],
    costs: {
      swingAvg: 195.5,
      etfAvg: 201.0,
      instAvg: 198.5,
      dayTraderAvg: 205.8,
      retailAvg: 211.0,
    },
    dayTraderRatioPct: 44,
    dayTraderLots: 1420,
    dayTraderDumpZone: [209.0, 212.5],
    dayTraderHistory: {
      samples: 16,
      pullbackProb: 56,
      avgNextDayPct: '-1.1%',
    },
    swingWinRatePct: 60,
    swingStreakDays: 3,
    marginDeltaLots: 980,
    alertLevel: 'yellow',
    alertTitle: '尚未填寫成本 · 波段高手均價 195.5 / 隔日沖 205.8',
    alertSummary:
      '你尚未輸入鴻海成本！用滑桿、點成交日期或一句語音即可 1 秒對照：波段高手均價 195.5、外資 198.5、ETF 201.0、今日隔日沖 205.8。',
    forumBuzzMultiple: 1.9,
    forumBullPct: 71,
    supportPrice: 198.0,
    resistancePrice: 215.0,
    instEtfFlows: [
      { sourceId: '00981A', sourceName: '主動統一台股 00981A', amountYi: -0.94, lots: -455, estCost: 201.0, note: '小幅獲利調節' },
      { sourceId: 'passive_etf', sourceName: '被動高息換股', amountYi: +1.35, lots: +654, estCost: 204.2, note: '成分股權重調整被動買盤支撐' },
    ],
    branchFlows: {
      daytrader: [
        { sourceId: 'fubon_jg', sourceName: '富邦-建國', amountYi: +1.18, lots: +571, estCost: 205.6, note: '隔日沖卡位，明日觀察 210 整數關卡' },
        { sourceId: 'capital_da', sourceName: '群益-大安', amountYi: +0.62, lots: +300, estCost: 206.0, note: '短線跟單買盤' },
      ],
      swing: [
        { sourceId: 'mega_zl', sourceName: '兆豐-中壢', amountYi: +1.14, lots: +552, estCost: 195.5, note: '土城／中壢波段實戶連 3 日吃貨' },
      ],
      foreign_branch: [
        { sourceId: 'citi', sourceName: '花旗環球', amountYi: +1.28, lots: +620, estCost: 198.5, note: '外資波段偏多承接' },
      ],
      retail_margin: [
        { sourceId: 'cathay_net', sourceName: '國泰-綜合', amountYi: +1.06, lots: +513, estCost: 211.0, note: '前波高點套牢散戶解套壓力區' },
      ],
    },
  },
  {
    code: '2603',
    name: '長榮',
    broker: '富邦',
    sector: '貨櫃航運',
    isAiChain: false,
    beta: 1.32,
    lots: 1,
    price: 214.0,
    changePct: -1.16,
    userCost: 202.0,
    recentDates: [
      { dateLabel: '11/12', price: 198.5, tag: '低檔區' },
      { dateLabel: '11/25', price: 206.0, tag: '法人區' },
      { dateLabel: '12/03', price: 219.0, tag: '前波高' },
      { dateLabel: '昨日 12/09', price: 216.5, tag: '昨日收' },
    ],
    costs: {
      swingAvg: 201.5,
      etfAvg: 208.0,
      instAvg: 204.5,
      dayTraderAvg: 215.5,
      retailAvg: 219.5,
    },
    dayTraderRatioPct: 29,
    dayTraderLots: 410,
    dayTraderDumpZone: [218.0, 222.0],
    dayTraderHistory: {
      samples: 15,
      pullbackProb: 47,
      avgNextDayPct: '-0.8%',
    },
    swingWinRatePct: 62,
    swingStreakDays: 3,
    marginDeltaLots: -260,
    alertLevel: 'green',
    alertTitle: '被動高息 ETF 換股承接 · 非 AI 避險緩衝',
    alertSummary:
      '長榮是你目前少數與 AI 供應鏈低連動的持股；被動高股息 ETF 換股買盤提供下檔支撐，且你的成本 202.0 幾乎與波段高手 201.5 同車。',
    forumBuzzMultiple: 1.5,
    forumBullPct: 62,
    supportPrice: 204.0,
    resistancePrice: 224.0,
    instEtfFlows: [
      { sourceId: 'passive_etf', sourceName: '被動高息換股', amountYi: +2.14, lots: +1000, estCost: 208.0, note: '高殖利率成分股權重調升買盤' },
      { sourceId: 'foreign', sourceName: '外資', amountYi: -0.86, lots: -402, estCost: 204.5, note: '隨運價報價震盪微調' },
    ],
    branchFlows: {
      daytrader: [
        { sourceId: 'jpm', sourceName: '摩根大通', amountYi: -0.74, lots: -346, estCost: 215.2, note: '前日短沖部位已於早盤出清大半' },
        { sourceId: 'yuanta_tc', sourceName: '元大-土城永寧', amountYi: +0.42, lots: +196, estCost: 215.8, note: '少量試單，隔日沖壓力可控' },
      ],
      swing: [
        { sourceId: 'uni_dn', sourceName: '統一-敦南', amountYi: +0.96, lots: +448, estCost: 201.5, note: '高息波段大戶逢回加碼' },
      ],
      foreign_branch: [
        { sourceId: 'nomura', sourceName: '野村證券', amountYi: +0.68, lots: +318, estCost: 204.5, note: '日系資金配置高息航運' },
      ],
      retail_margin: [
        { sourceId: 'capital_net', sourceName: '群益-網路', amountYi: -0.52, lots: -243, estCost: 219.5, note: '散戶融資小幅退場，籌碼轉乾淨' },
      ],
    },
  },
  {
    code: '0056',
    name: '元大高股息',
    broker: '國泰',
    sector: '高股息 ETF',
    isAiChain: false,
    beta: 0.78,
    lots: 4,
    price: 38.2,
    changePct: 0.26,
    userCost: 36.8,
    recentDates: [
      { dateLabel: '11/12', price: 36.5, tag: '除息低' },
      { dateLabel: '11/25', price: 37.3, tag: '法人區' },
      { dateLabel: '12/03', price: 38.0, tag: '平盤區' },
      { dateLabel: '昨日 12/09', price: 38.1, tag: '昨日收' },
    ],
    costs: {
      swingAvg: 36.9,
      etfAvg: 37.4,
      instAvg: 37.2,
      dayTraderAvg: 38.1,
      retailAvg: 38.6,
    },
    dayTraderRatioPct: 8,
    dayTraderLots: 120,
    dayTraderDumpZone: [38.8, 39.2],
    dayTraderHistory: {
      samples: 20,
      pullbackProb: 25,
      avgNextDayPct: '+0.1%',
    },
    swingWinRatePct: 65,
    swingStreakDays: 5,
    marginDeltaLots: 110,
    alertLevel: 'green',
    alertTitle: '低波動核心防禦部位 · 隔日沖干擾極低',
    alertSummary:
      '作為組合中的防禦壓艙石（Beta 0.78），但目前僅佔總市值約 10%，在大盤急跌時緩衝力道有限。',
    forumBuzzMultiple: 0.9,
    forumBullPct: 66,
    supportPrice: 36.8,
    resistancePrice: 39.5,
    instEtfFlows: [
      { sourceId: 'trust', sourceName: '投信', amountYi: +0.62, lots: +1623, estCost: 37.4, note: '定期定額申購穩定流入' },
      { sourceId: 'dealer', sourceName: '自營商', amountYi: -0.31, lots: -811, estCost: 38.1, note: 'ETF 折溢價造市套利' },
    ],
    branchFlows: {
      daytrader: [
        { sourceId: 'merrill', sourceName: '美林證券', amountYi: -0.18, lots: -471, estCost: 38.1, note: 'ETF 流動性造市，無方向性倒貨風險' },
      ],
      swing: [
        { sourceId: 'ctbc_tp', sourceName: '中國信託-台北', amountYi: +0.44, lots: +1152, estCost: 36.9, note: '高息存股大戶穩健累積' },
      ],
      foreign_branch: [
        { sourceId: 'citi', sourceName: '花旗環球', amountYi: +0.25, lots: +654, estCost: 37.2, note: '防禦型資金配置' },
      ],
      retail_margin: [
        { sourceId: 'sino_net', sourceName: '永豐金-大戶投', amountYi: +0.58, lots: +1518, estCost: 38.4, note: '上班族定期定額穩定扣款' },
      ],
    },
  },
];

// 總經與個股時事衝擊翻譯機（合規版：曝險佔比 × 客觀傳導路徑，絕不給買賣指令）
export interface MacroNewsEvent {
  id: string;
  tag: string;
  headline: string;
  source: string;
  timeAgo: string;
  impacts: Record<
    string,
    {
      direction: 'pressure' | 'benefit' | 'neutral';
      sensitivity: number;
      path: string;
    }
  >;
  overallPath: string;
}

export const MACRO_NEWS_EVENTS: MacroNewsEvent[] = [
  {
    id: 'fed-hawkish',
    tag: '總經利率',
    headline: 'Fed 釋放放緩降息訊號，美國 10 年期公債殖利率升破 4.55%',
    source: 'Bloomberg / CMoney 總經資料庫',
    timeAgo: '28 分鐘前',
    overallPath:
      '美債殖利率跳升將壓抑高估值 AI 科技權值股的折現評價，對高 Beta 部位衝擊顯著；高殖利率防禦型標的（0056、長榮）歷史抗跌性相對較佳。',
    impacts: {
      '3231': { direction: 'pressure', sensitivity: -3.2, path: '高 Beta AI 代工股對利率敏感，叠加隔日沖賣壓易放大開盤震盪' },
      '2382': { direction: 'pressure', sensitivity: -2.8, path: '外資連賣期間遇美債殖利率跳升，提款權值科技機率上升' },
      '2330': { direction: 'pressure', sensitivity: -1.9, path: 'ADR 折溢價承壓，但主動 ETF 內資買盤具下檔緩衝' },
      '2317': { direction: 'pressure', sensitivity: -2.1, path: '隨美股科技指數波動連動' },
      '2603': { direction: 'neutral', sensitivity: -0.4, path: '航運現金流折現受利率影響較低，主要看運價指數' },
      '0056': { direction: 'benefit', sensitivity: +0.3, path: '資金由高成長轉往高股息防禦族群，具避風港效果' },
    },
  },
  {
    id: 'nvda-gb300',
    tag: 'AI 供應鏈',
    headline: 'NVIDIA 傳出上調 GB300 機櫃出貨展望，CoWoS 先進封裝產能再吃緊',
    source: '經濟日報 / CMoney 產業研究',
    timeAgo: '1 小時前',
    overallPath:
      'AI 伺服器與先進封裝鏈屬直接基本面利多，涵蓋你超過 7 成部位；但需留意「利多見報日」若隔日沖分點已提前卡位，短線易出現開高獲利了結賣壓。',
    impacts: {
      '2330': { direction: 'benefit', sensitivity: +2.9, path: 'CoWoS 獨家核心受惠者，主動 ETF 加碼方向一致' },
      '2382': { direction: 'benefit', sensitivity: +3.4, path: '主要機櫃組裝夥伴，惟需觀察外資是否由賣轉買' },
      '2317': { direction: 'benefit', sensitivity: +3.1, path: '主力機櫃供應鏈，直接對應營收動能' },
      '3231': { direction: 'benefit', sensitivity: +2.6, path: '基板與組裝受惠，但今日 64% 隔日沖可能藉利多開高調節' },
      '2603': { direction: 'neutral', sensitivity: 0.0, path: '與 AI 伺服器供應鏈無直接基本面連動' },
      '0056': { direction: 'benefit', sensitivity: +0.9, path: '成分股含部分 AI 概念電子股，溫和受惠' },
    },
  },
  {
    id: 'redsea-freight',
    tag: '航運事件',
    headline: '紅海復航協商出現進展，SCFI 歐洲線運價報價單週回落 8.2%',
    source: 'Reuters / 航運報價追蹤',
    timeAgo: '2 小時前',
    overallPath:
      '屬單一產業事件，僅直接影響你的貨櫃航運部位，對 AI 科技持股幾無傳導影響，凸顯跨產業配置的事件隔離效果。',
    impacts: {
      '2603': { direction: 'pressure', sensitivity: -4.1, path: '運價預期修正直接牽動獲利評價，留意 204.5 法人均價支撐' },
      '0056': { direction: 'pressure', sensitivity: -0.5, path: '因持有航運成分股，產生輕微間接波動' },
      '2330': { direction: 'neutral', sensitivity: 0.0, path: '空運為主，不受海運報價直接影響' },
      '3231': { direction: 'neutral', sensitivity: 0.0, path: '無直接基本面衝擊' },
      '2382': { direction: 'neutral', sensitivity: 0.0, path: '無直接基本面衝擊' },
      '2317': { direction: 'neutral', sensitivity: 0.0, path: '無直接基本面衝擊' },
    },
  },
];

export function computePortfolioMetrics(holdings: HoldingItem[]) {
  const active = holdings.filter((h) => h.lots > 0);
  const totalValue = active.reduce((sum, h) => sum + h.lots * 1000 * h.price, 0);

  let costKnownValue = 0;
  let totalCostBasis = 0;
  let aboveWhaleValue = 0;
  let aiChainValue = 0;
  let weightedBeta = 0;
  let dayTraderExposedValue = 0;

  const brokerTotals: Record<string, number> = { 元大: 0, 富邦: 0, 國泰: 0 };

  const enriched = active.map((h) => {
    const marketValue = h.lots * 1000 * h.price;
    const weightPct = totalValue > 0 ? (marketValue / totalValue) * 100 : 0;
    const pnlAmount = h.userCost !== null ? (h.price - h.userCost) * h.lots * 1000 : null;
    const pnlPct = h.userCost !== null ? ((h.price - h.userCost) / h.userCost) * 100 : null;

    if (h.userCost !== null) {
      costKnownValue += marketValue;
      totalCostBasis += h.userCost * h.lots * 1000;
      if (h.userCost > h.costs.instAvg) aboveWhaleValue += marketValue;
    }

    if (h.isAiChain) aiChainValue += marketValue;
    if (h.dayTraderRatioPct >= 40) dayTraderExposedValue += marketValue;
    weightedBeta += (weightPct / 100) * h.beta;
    brokerTotals[h.broker] = (brokerTotals[h.broker] || 0) + marketValue;

    return { ...h, marketValue, weightPct, pnlAmount, pnlPct };
  });

  const totalPnl = costKnownValue - totalCostBasis;
  const totalPnlPct = totalCostBasis > 0 ? (totalPnl / totalCostBasis) * 100 : 0;
  const aiChainPct = totalValue > 0 ? Math.round((aiChainValue / totalValue) * 100) : 0;
  const aboveWhalePct = costKnownValue > 0 ? Math.round((aboveWhaleValue / costKnownValue) * 100) : 0;
  const dayTraderExposedPct = totalValue > 0 ? Math.round((dayTraderExposedValue / totalValue) * 100) : 0;

  let personaTitle = '穩健均衡型投資人';
  let personaTag = '配置平衡 · 風險可控';
  let personaInsight = '你的部位分散於不同產業，且平均成本接近波段高手與法人區間，不易受單一隔日沖分點情緒綁架。';

  if (aiChainPct >= 65 && aboveWhalePct >= 50) {
    personaTitle = '抬轎型 AI 信仰戰士';
    personaTag = `AI 供應鏈重押 ${aiChainPct}% · ${aboveWhalePct}% 部位高於法人成本`;
    personaInsight = `你買了 ${active.length} 檔跨券商持股看似分散，實則超過 ${aiChainPct}% 同漲同跌；且多數持股進場價高於外資與波段高手推估均價，遇到隔日沖拉抬時最容易出現「虧損 >8% 想攤平」的心理陷阱。`;
  } else if (aiChainPct >= 65) {
    personaTitle = '高波動 AI 順勢攻擊手';
    personaTag = `AI 供應鏈集中 ${aiChainPct}% · 組合 Beta ${weightedBeta.toFixed(2)}`;
    personaInsight = `你的成本站位優於多數散戶，但產業連動度高達 ${aiChainPct}%，大盤急殺時回撤幅度約為大盤的 ${weightedBeta.toFixed(2)} 倍。`;
  } else if (dayTraderExposedPct >= 45) {
    personaTitle = '熱門題材當沖雷達族';
    personaTag = `${dayTraderExposedPct}% 部位受隔日沖主力高度干擾`;
    personaInsight = `你的持股多集中在高週轉熱門股，明日早盤開高震盪機率高，建議以隔日沖均價作為觀察基準。`;
  }

  return {
    holdings: enriched,
    totalValue,
    totalPnl,
    totalPnlPct,
    aiChainPct,
    weightedBeta: Number(weightedBeta.toFixed(2)),
    aboveWhalePct,
    dayTraderExposedPct,
    brokerTotals,
    missingCostCount: active.filter((h) => h.userCost === null).length,
    personaTitle,
    personaTag,
    personaInsight,
  };
}

export function formatCurrency(val: number, privacyMode: boolean, signed = false) {
  if (privacyMode) return 'NT$ •••,•••';
  const abs = Math.round(Math.abs(val)).toLocaleString('zh-TW');
  const prefix = val < 0 ? '-' : signed && val > 0 ? '+' : '';
  return `${prefix}NT$ ${abs}`;
}
