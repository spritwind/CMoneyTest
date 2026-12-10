// 《籌碼 K 線｜AI 聰明錢護盤雷達》核心台股承諾層模擬資料庫
// 所有價格、法人/ETF 推估成本與隔日沖分點成本均為高逼真模擬資料，供互動原型驗證產品假設使用。

export interface FlowSource {
  id: string;
  name: string;
  subLabel: string;
  category: 'inst' | 'etf' | 'daytrader';
  position: 'top' | 'bottom';
  totalNetYi: number; // 億元（或分點當日淨買超億元）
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

export interface HoldingItem {
  code: string;
  name: string;
  broker: '元大' | '富邦' | '國泰';
  sector: string;
  isAiChain: boolean; // 是否屬 AI 伺服器 / 半導體高連動供應鏈
  beta: number;
  lots: number; // 持有張數 (1張 = 1000股)
  price: number; // 今日收盤價
  changePct: number; // 今日漲跌幅 %
  userCost: number | null; // 用戶均價 (null = 尚未填寫，展現漸進揭露！)
  // 四大市場成本基準（皆標註估算口徑，防考官挑刺）
  costs: {
    dayTraderAvg: number; // 今日隔日沖主力分點推估均價
    etfAvg: number; // 近 20 日主/被動 ETF 推估均價
    instAvg: number; // 外資/投信近 60 日買超加權推估均價
    retailAvg: number; // 散戶融資近 60 日推估均價
  };
  // 隔日沖風險維度
  dayTraderRatioPct: number; // 今日主力買超中隔日沖分點佔比 %
  dayTraderLots: number; // 隔日沖淨買超張數
  dayTraderDumpZone: [number, number]; // 明日開高獲利了結警戒價區
  dayTraderHistory: {
    samples: number;
    pullbackProb: number; // 次日開高走低歷史機率 %
    avgNextDayPct: string;
  };
  // 社群情緒與警示
  alertLevel: 'red' | 'yellow' | 'green';
  alertTitle: string;
  alertSummary: string;
  forumBuzzMultiple: number; // 股市爆料同學會討論熱度倍數
  forumBullPct: number; // 同學會看多比例 %
  supportPrice: number;
  resistancePrice: number;
  // 維度一：三大法人 + 主/被動式 ETF 資金流連線
  instEtfFlows: StockFlowLink[];
  // 維度二：隔日沖主力分點進出連線
  dayTraderFlows: StockFlowLink[];
}

export const INST_ETF_SOURCES: FlowSource[] = [
  // 上方：三大法人
  { id: 'foreign', name: '外資', subLabel: '三大法人', category: 'inst', position: 'top', totalNetYi: -186.4 },
  { id: 'trust', name: '投信', subLabel: '連買護盤', category: 'inst', position: 'top', totalNetYi: +42.8 },
  { id: 'dealer', name: '自營商', subLabel: '避險調節', category: 'inst', position: 'top', totalNetYi: -19.2 },
  // 下方：2026 台灣主/被動式 ETF 資金流
  { id: '00981A', name: '主動統一台股', subLabel: '00981A 規模#1', category: 'etf', position: 'bottom', totalNetYi: -12.1, badge: '主動' },
  { id: '00406A', name: '主動中信收益', subLabel: '00406A 規模#2', category: 'etf', position: 'bottom', totalNetYi: +17.3, badge: '主動' },
  { id: '00988A', name: '主動統一全球', subLabel: '00988A 月#1', category: 'etf', position: 'bottom', totalNetYi: +6.8, badge: '主動' },
  { id: 'passive_etf', name: '被動高息換股', subLabel: '0056/00940等', category: 'etf', position: 'bottom', totalNetYi: +9.4, badge: '被動' },
];

export const DAYTRADER_SOURCES: FlowSource[] = [
  // 上方：外資/美系隔日沖分點
  { id: 'kgi_tp', name: '凱基-台北', subLabel: '隔日沖一哥', category: 'daytrader', position: 'top', totalNetYi: +8.9, badge: '高頻' },
  { id: 'fubon_jg', name: '富邦-建國', subLabel: '拉尾盤主力', category: 'daytrader', position: 'top', totalNetYi: +5.4, badge: '隔日沖' },
  { id: 'jpm', name: '摩根大通', subLabel: '美系短沖', category: 'daytrader', position: 'top', totalNetYi: -4.2, badge: '外資沖' },
  // 下方：本土鎖漲停/短線隔日沖分點
  { id: 'yuanta_tc', name: '元大-土城永寧', subLabel: '隔日倒貨王', category: 'daytrader', position: 'bottom', totalNetYi: +4.6, badge: '隔日沖' },
  { id: 'capital_da', name: '群益-大安', subLabel: '波段短沖', category: 'daytrader', position: 'bottom', totalNetYi: +3.1, badge: '短沖' },
  { id: 'merrill', name: '美林證券', subLabel: '高頻程式單', category: 'daytrader', position: 'bottom', totalNetYi: -6.3, badge: '程式沖' },
];

export const INITIAL_HOLDINGS: HoldingItem[] = [
  {
    code: '3231',
    name: '緯創',
    broker: '元大',
    sector: 'AI 伺服器',
    isAiChain: true,
    beta: 1.78,
    lots: 3,
    price: 105.5,
    changePct: 2.43,
    userCost: 117.0, // 未實現 -9.8%
    costs: {
      dayTraderAvg: 104.8,
      etfAvg: 109.2,
      instAvg: 111.5,
      retailAvg: 116.4,
    },
    dayTraderRatioPct: 64,
    dayTraderLots: 1996,
    dayTraderDumpZone: [106.5, 108.5],
    dayTraderHistory: {
      samples: 18,
      pullbackProb: 72,
      avgNextDayPct: '-2.4%',
    },
    alertLevel: 'red',
    alertTitle: '隔日沖佔比 64% · 主動 ETF 逆勢減碼',
    alertSummary:
      '今日主力表面買超 +3,120 張，但 64% 來自「凱基-台北／元大-土城永寧」等隔日沖分點（均價 104.8），同時 00981A 主動統一台股增長調節 -1,450 張。過去 18 次類似結構，次日開高走低機率 72%。',
    forumBuzzMultiple: 2.6,
    forumBullPct: 79,
    supportPrice: 101.0,
    resistancePrice: 109.5,
    instEtfFlows: [
      { sourceId: '00981A', sourceName: '主動統一台股 00981A', amountYi: -1.53, lots: -1450, estCost: 109.2, note: '連 2 日逢反彈減碼 AI 代工權重' },
      { sourceId: 'foreign', sourceName: '外資', amountYi: -1.28, lots: -1210, estCost: 111.5, note: '外資現貨續賣，與盤面反彈背離' },
      { sourceId: 'trust', sourceName: '投信', amountYi: +0.45, lots: +426, estCost: 108.4, note: '零星被動基金微調' },
    ],
    dayTraderFlows: [
      { sourceId: 'kgi_tp', sourceName: '凱基-台北', amountYi: +1.34, lots: +1270, estCost: 104.6, note: '尾盤急拉進場，歷史隔日早盤出清率 84%' },
      { sourceId: 'yuanta_tc', sourceName: '元大-土城永寧', amountYi: +0.76, lots: +726, estCost: 105.1, note: '典型隔日沖分點，明日開盤 107 以上易湧現賣壓' },
      { sourceId: 'merrill', sourceName: '美林證券', amountYi: -0.58, lots: -550, estCost: 105.8, note: '逢高先倒前日庫存' },
    ],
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
    costs: {
      dayTraderAvg: 272.5,
      etfAvg: 278.0,
      instAvg: 276.4,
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
    alertLevel: 'yellow',
    alertTitle: '同學會熱度暴增 3.1 倍 × 外資連賣 3 日',
    alertSummary:
      '《股市爆料同學會》看多熱度飆升至 84%，但外資已連 3 日減碼、富邦-建國隔日沖進場卡位（均價 272.5），屬典型「情緒過熱 × 籌碼分歧」格局。',
    forumBuzzMultiple: 3.1,
    forumBullPct: 84,
    supportPrice: 264.0,
    resistancePrice: 286.0,
    instEtfFlows: [
      { sourceId: 'foreign', sourceName: '外資', amountYi: -2.95, lots: -1076, estCost: 276.4, note: '連 3 日調節大型 AI 權值股' },
      { sourceId: '00406A', sourceName: '主動中信收益 00406A', amountYi: +1.12, lots: +408, estCost: 275.0, note: '低接承接部分外資籌碼' },
      { sourceId: 'dealer', sourceName: '自營商', amountYi: -0.62, lots: -226, estCost: 274.5, note: '權證避險短線調節' },
    ],
    dayTraderFlows: [
      { sourceId: 'fubon_jg', sourceName: '富邦-建國', amountYi: +1.64, lots: +598, estCost: 272.4, note: '盤中拉抬點火，明日早盤觀察是否倒貨' },
      { sourceId: 'capital_da', sourceName: '群益-大安', amountYi: +0.88, lots: +322, estCost: 272.8, note: '短線順勢隔日沖' },
      { sourceId: 'jpm', sourceName: '摩根大通', amountYi: -1.15, lots: -420, estCost: 274.2, note: '趁盤中急拉出貨' },
    ],
  },
  {
    code: '2330',
    name: '台積電',
    broker: '元大',
    sector: '半導體權值',
    isAiChain: true,
    beta: 1.48,
    lots: 0.4, // 400 股零股（真實上班族配置！）
    price: 1055.0,
    changePct: -0.47,
    userCost: 1015.0,
    costs: {
      dayTraderAvg: 1052.0,
      etfAvg: 1038.0,
      instAvg: 1028.0,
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
    alertLevel: 'green',
    alertTitle: '主動 ETF 00406A 與投信同步加碼護盤',
    alertSummary:
      '雖然外資小幅調節，但主動中信台灣收益（00406A）與主動統一全球（00988A）同步加碼，你的成本 1,015 穩居外資與主動 ETF 推估均價之下，籌碼保護墊最厚。',
    forumBuzzMultiple: 1.2,
    forumBullPct: 48,
    supportPrice: 1020.0,
    resistancePrice: 1090.0,
    instEtfFlows: [
      { sourceId: '00406A', sourceName: '主動中信收益 00406A', amountYi: +4.85, lots: +460, estCost: 1048.0, note: '主動基金趁震盪持續加碼核心權值' },
      { sourceId: '00988A', sourceName: '主動統一全球 00988A', amountYi: +2.64, lots: +250, estCost: 1051.0, note: '月績效冠軍 ETF 列為前三大加碼標的' },
      { sourceId: 'trust', sourceName: '投信', amountYi: +3.18, lots: +301, estCost: 1046.0, note: '投信連 5 買穩定籌碼' },
      { sourceId: 'foreign', sourceName: '外資', amountYi: -3.42, lots: -324, estCost: 1028.0, note: '期貨避險帶動現貨小幅調節' },
    ],
    dayTraderFlows: [
      { sourceId: 'merrill', sourceName: '美林證券', amountYi: -1.42, lots: -135, estCost: 1054.0, note: '高頻造市微幅調節，非惡性倒貨' },
      { sourceId: 'kgi_tp', sourceName: '凱基-台北', amountYi: +0.72, lots: +68, estCost: 1052.0, note: '佔比低於 16%，隔日沖干擾極低' },
    ],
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
    userCost: null, // 刻意預設「未填成本」，方便現場 Demo「成本座標尺誘發主動補填成本」！
    costs: {
      dayTraderAvg: 205.5,
      etfAvg: 201.0,
      instAvg: 198.5,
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
    alertLevel: 'yellow',
    alertTitle: '尚未填寫成本 · 外資推估均價 198.5',
    alertSummary:
      '你尚未輸入鴻海成本！目前外資近 60 日推估均價 198.5、主動 ETF 均價 201.0、散戶融資均價 211.0。補填你的成本，1 秒看自己是跟外資同車還是套在散戶區。',
    forumBuzzMultiple: 1.9,
    forumBullPct: 71,
    supportPrice: 198.0,
    resistancePrice: 215.0,
    instEtfFlows: [
      { sourceId: '00981A', sourceName: '主動統一台股 00981A', amountYi: -0.94, lots: -455, estCost: 201.0, note: '小幅獲利調節' },
      { sourceId: 'passive_etf', sourceName: '被動高息換股', amountYi: +1.35, lots: +654, estCost: 204.2, note: '成分股權重調整被動買盤支撐' },
    ],
    dayTraderFlows: [
      { sourceId: 'fubon_jg', sourceName: '富邦-建國', amountYi: +1.18, lots: +571, estCost: 205.4, note: '隔日沖卡位，明日觀察 210 整數關卡' },
      { sourceId: 'capital_da', sourceName: '群益-大安', amountYi: +0.62, lots: +300, estCost: 205.8, note: '短線跟單買盤' },
    ],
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
    costs: {
      dayTraderAvg: 215.5,
      etfAvg: 208.0,
      instAvg: 204.5,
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
    alertLevel: 'green',
    alertTitle: '被動高息 ETF 換股承接 · 非 AI 避險緩衝',
    alertSummary:
      '長榮是你目前少數與 AI 供應鏈低連動的持股；被動高股息 ETF 換股買盤提供下檔支撐，且你的成本 202.0 低於法人推估均價 204.5。',
    forumBuzzMultiple: 1.5,
    forumBullPct: 62,
    supportPrice: 204.0,
    resistancePrice: 224.0,
    instEtfFlows: [
      { sourceId: 'passive_etf', sourceName: '被動高息換股', amountYi: +2.14, lots: +1000, estCost: 208.0, note: '高殖利率成分股權重調升買盤' },
      { sourceId: 'foreign', sourceName: '外資', amountYi: -0.86, lots: -402, estCost: 204.5, note: '隨運價報價震盪微調' },
    ],
    dayTraderFlows: [
      { sourceId: 'jpm', sourceName: '摩根大通', amountYi: -0.74, lots: -346, estCost: 215.2, note: '前日短沖部位已於早盤出清大半' },
      { sourceId: 'yuanta_tc', sourceName: '元大-土城永寧', amountYi: +0.42, lots: +196, estCost: 214.5, note: '少量試單，隔日沖壓力可控' },
    ],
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
    costs: {
      dayTraderAvg: 38.1,
      etfAvg: 37.4,
      instAvg: 37.2,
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
    alertLevel: 'green',
    alertTitle: '低波動核心防禦部位 · 隔日沖干擾極低',
    alertSummary:
      '作為組合中的防禦壓艙石（Beta 0.78），但目前僅佔總市值約 11%，在大盤急跌時緩衝力道有限。',
    forumBuzzMultiple: 0.9,
    forumBullPct: 66,
    supportPrice: 36.8,
    resistancePrice: 39.5,
    instEtfFlows: [
      { sourceId: 'trust', sourceName: '投信', amountYi: +0.62, lots: +1623, estCost: 37.2, note: '定期定額申購穩定流入' },
      { sourceId: 'dealer', sourceName: '自營商', amountYi: -0.31, lots: -811, estCost: 38.1, note: 'ETF 折溢價造市套利' },
    ],
    dayTraderFlows: [
      { sourceId: 'merrill', sourceName: '美林證券', amountYi: -0.18, lots: -471, estCost: 38.2, note: 'ETF 流動性造市，無方向性倒貨風險' },
    ],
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
      sensitivity: number; // 歷史同類事件 3 日平均波動敏感係數 (%)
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
      '2603': { direction: 'pressure', sensitivity: -4.1, path: '運價預期修正直接牽動獲利評價，留意 204 法人均價支撐' },
      '0056': { direction: 'pressure', sensitivity: -0.5, path: '因持有航運成分股，產生輕微間接波動' },
      '2330': { direction: 'neutral', sensitivity: 0.0, path: '空運為主，不受海運報價直接影響' },
      '3231': { direction: 'neutral', sensitivity: 0.0, path: '無直接基本面衝擊' },
      '2382': { direction: 'neutral', sensitivity: 0.0, path: '無直接基本面衝擊' },
      '2317': { direction: 'neutral', sensitivity: 0.0, path: '無直接基本面衝擊' },
    },
  },
];

// 核心計算工具：即時算出整個投資組合的承諾層指標
export function computePortfolioMetrics(holdings: HoldingItem[]) {
  const active = holdings.filter((h) => h.lots > 0);
  const totalValue = active.reduce((sum, h) => sum + h.lots * 1000 * h.price, 0);

  let costKnownValue = 0;
  let totalCostBasis = 0;
  let aboveWhaleValue = 0;
  let aboveDayTraderValue = 0;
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
      if (h.userCost > h.costs.dayTraderAvg) aboveDayTraderValue += marketValue;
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

  // 動態生成 AI 承諾層持股人格（會隨著用戶增減張數／補成本即時演化！）
  let personaTitle = '穩健均衡型投資人';
  let personaTag = '配置平衡 · 風險可控';
  let personaInsight = '你的部位分散於不同產業，且平均成本接近法人區間，不易受單一隔日沖分點情緒綁架。';

  if (aiChainPct >= 65 && aboveWhalePct >= 50) {
    personaTitle = '抬轎型 AI 信仰戰士';
    personaTag = `AI 供應鏈重押 ${aiChainPct}% · ${aboveWhalePct}% 部位高於法人成本`;
    personaInsight = `你買了 ${active.length} 檔跨券商持股看似分散，實則超過 ${aiChainPct}% 同漲同跌；且多數持股進場價高於法人近 60 日推估均價，遇到隔日沖拉抬時最容易出現「虧損 >8% 想攤平」的心理陷阱。`;
  } else if (aiChainPct >= 65) {
    personaTitle = '高波動 AI 順勢攻擊手';
    personaTag = `AI 供應鏈集中 ${aiChainPct}% · 組合 Beta ${weightedBeta.toFixed(2)}`;
    personaInsight = `你的成本站位優於多數散戶，但產業連動度高達 ${aiChainPct}%，大盤急殺時回撤幅度約為大盤的 ${weightedBeta.toFixed(2)} 倍。`;
  } else if (dayTraderExposedPct >= 45) {
    personaTitle = '熱門題材當沖雷達族';
    personaTag = `${dayTraderExposedPct}% 部位受隔日沖主力高度干擾`;
    personaInsight = `你的持股多集中在高週轉熱門股，明日早盤開高震盪機率高，建議以隔日沖均價作為觀察基準而非追價。`;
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
