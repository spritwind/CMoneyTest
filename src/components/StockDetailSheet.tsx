import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  Calendar,
  Crosshair,
  Landmark,
  Lock,
  Mic,
  Minus,
  Plus,
  ShieldAlert,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  BRANCH_CAMP_META,
  formatCurrency,
  type BranchCamp,
  type HoldingItem,
} from '../data/portfolioData';
import type { RadarDimension } from './HexFlowRadar';

interface EnrichedHolding extends HoldingItem {
  marketValue: number;
  weightPct: number;
  pnlAmount: number | null;
  pnlPct: number | null;
}

interface StockDetailSheetProps {
  holding: EnrichedHolding | null;
  allHoldings: EnrichedHolding[];
  totalValue: number;
  aiChainPct: number;
  weightedBeta: number;
  privacyMode: boolean;
  initialDimension: RadarDimension;
  initialBranchCamp: BranchCamp;
  onClose: () => void;
  onUpdateLots: (code: string, delta: number) => void;
  onClearPosition: (code: string) => void;
  onUpdateCost: (code: string, newCost: number, silent?: boolean) => void;
  onVoiceApply: (targetCode: string, lots: number, cost: number, transcript: string) => void;
  onOpenPaywall: (triggerStock: string) => void;
}

type SandboxQuestion = 'average_down' | 'trim_half' | 'tomorrow_watch' | null;
const CAMP_KEYS: BranchCamp[] = ['daytrader', 'swing', 'foreign_branch', 'retail_margin'];

export default function StockDetailSheet({
  holding,
  allHoldings,
  totalValue,
  aiChainPct,
  weightedBeta,
  privacyMode,
  initialDimension,
  initialBranchCamp,
  onClose,
  onUpdateLots,
  onClearPosition,
  onUpdateCost,
  onVoiceApply,
  onOpenPaywall,
}: StockDetailSheetProps) {
  const [flowTab, setFlowTab] = useState<RadarDimension>(initialDimension);
  const [branchCamp, setBranchCamp] = useState<BranchCamp>(initialBranchCamp);
  const [activeQuestion, setActiveQuestion] = useState<SandboxQuestion>(null);
  const [dateFeedback, setDateFeedback] = useState<string | null>(null);

  // 語音輸入狀態（支援真實 Web Speech API + 穩定 0.8s 模擬語音 Demo）
  const [voiceState, setVoiceState] = useState<'idle' | 'listening' | 'simulating' | 'done'>('idle');
  const [voiceTranscript, setVoiceTranscript] = useState<string>('');

  useEffect(() => {
    setFlowTab(initialDimension);
    setBranchCamp(initialBranchCamp);
    setActiveQuestion(null);
    setDateFeedback(null);
    setVoiceState('idle');
    setVoiceTranscript('');
  }, [holding?.code, initialDimension, initialBranchCamp]);

  if (!holding) return null;

  // 五層成本座標尺（4 層聰明錢基準 + 第 5 層：你的成本滑桿）
  const smartMoneyLevels = [
    {
      key: 'swing',
      label: '波段高手均價',
      short: '波段高手',
      dot: 'bg-emerald-400',
      text: 'text-emerald-300',
      value: holding.costs.swingAvg,
    },
    {
      key: 'etf',
      label: '主被動 ETF / 投信',
      short: 'ETF/投信',
      dot: 'bg-violet-400',
      text: 'text-violet-300',
      value: holding.costs.etfAvg,
    },
    {
      key: 'inst',
      label: '外資分點推估',
      short: '外資分點',
      dot: 'bg-sky-400',
      text: 'text-sky-300',
      value: holding.costs.instAvg,
    },
    {
      key: 'daytrader',
      label: '今日隔日沖均價',
      short: '隔日沖',
      dot: 'bg-rose-500',
      text: 'text-rose-300',
      value: holding.costs.dayTraderAvg,
    },
  ];

  // 滑桿與視覺軸範圍完全對齊（讓手指一滑，上方釘針 1:1 絲滑移動！）
  const allRefVals = [
    ...smartMoneyLevels.map((c) => c.value),
    holding.costs.retailAvg,
    holding.price,
    ...(holding.userCost !== null ? [holding.userCost] : []),
  ];
  const rawMin = Math.min(...allRefVals);
  const rawMax = Math.max(...allRefVals);
  const step = holding.price < 60 ? 0.2 : holding.price > 500 ? 5 : 0.5;
  const sliderMin = Number((Math.floor((rawMin * 0.94) / step) * step).toFixed(2));
  const sliderMax = Number((Math.ceil((rawMax * 1.05) / step) * step).toFixed(2));
  const toPercent = (v: number) =>
    Math.max(2, Math.min(98, ((v - sliderMin) / (sliderMax - sliderMin || 1)) * 100));

  const effectiveSliderCost = holding.userCost ?? holding.price;

  // 即時動態站位紅綠燈判讀（會隨滑桿拖拉、選日期、語音輸入毫秒級切換！）
  const getCostStatusBadge = (cost: number | null) => {
    if (cost === null) {
      return {
        tone: 'border-amber-400/40 bg-amber-500/10 text-amber-200',
        badge: '⚡ 尚未設定你的成本',
        detail: '拖動下方滑桿、點成交日期或按模擬語音，1 秒看你站在五層戰場哪裡！',
      };
    }

    const diffSwing = ((cost - holding.costs.swingAvg) / holding.costs.swingAvg) * 100;
    const diffInst = ((cost - holding.costs.instAvg) / holding.costs.instAvg) * 100;
    const diffDayTrader = ((cost - holding.costs.dayTraderAvg) / holding.costs.dayTraderAvg) * 100;

    if (cost <= holding.costs.swingAvg) {
      return {
        tone: 'border-emerald-500/45 bg-emerald-950/35 text-emerald-200',
        badge: `🟢 低於波段高手 ${diffSwing.toFixed(1)}%（安全同車）`,
        detail: `你的均價低於波段高手（${holding.costs.swingAvg}）與外資（${holding.costs.instAvg}），籌碼保護墊最厚，不易被隔日沖洗出場。`,
      };
    }
    if (cost <= holding.costs.instAvg) {
      return {
        tone: 'border-sky-500/45 bg-sky-950/35 text-sky-200',
        badge: `🔵 位於法人安全帶（低於外資 ${diffInst.toFixed(1)}%）`,
        detail: `高於波段高手 +${diffSwing.toFixed(1)}%，但仍低於外資分點（${holding.costs.instAvg}）與隔日沖均價（${holding.costs.dayTraderAvg}），成本相對穩健。`,
      };
    }
    if (cost < holding.costs.dayTraderAvg) {
      return {
        tone: 'border-amber-500/45 bg-amber-950/35 text-amber-200',
        badge: `🟡 高於外資 +${diffInst.toFixed(1)}%（貼近隔日沖均價）`,
        detail: `成本介於外資（${holding.costs.instAvg}）與今日隔日沖均價（${holding.costs.dayTraderAvg}）之間；短線震盪時宜留意隔日沖獲利調節區。`,
      };
    }
    return {
      tone: 'border-rose-500/50 bg-rose-950/40 text-rose-200',
      badge: `🔴 高於波段高手 +${diffSwing.toFixed(1)}% 且位於隔日沖均價上方`,
      detail: `你的成本高於今日隔日沖均價（${holding.costs.dayTraderAvg}）+${diffDayTrader.toFixed(1)}%！明日開盤進入 ${holding.dayTraderDumpZone[0]}–${holding.dayTraderDumpZone[1]} 易遭隔日沖倒貨壓力，過去 ${holding.dayTraderHistory.samples} 次同型結構開高走低機率 ${holding.dayTraderHistory.pullbackProb}%。`,
    };
  };

  const statusInfo = getCostStatusBadge(holding.userCost);

  // 2. 選成交日期自動帶入均價
  const handlePickDate = (dateLabel: string, price: number) => {
    onUpdateCost(holding.code, price, true);
    setDateFeedback(`已依 ${dateLabel} 當日均價 ${price} 自動帶入，可再拖滑桿微調`);
  };

  // 3A. 穩定 0.8s 模擬語音快捷 Demo（面試現場零翻車！）
  const isWistron = holding.code === '3231';
  const simLots = isWistron ? 4 : Math.max(2, Math.round(holding.lots) + 1);
  const simPrice = isWistron ? 115 : Number((holding.costs.instAvg * 1.02).toFixed(1));
  const simPhrase = isWistron
    ? '緯創 115 塊買 4 張'
    : `${holding.name} ${simPrice} 塊買 ${simLots} 張`;

  const handleSimulatedVoice = () => {
    if (voiceState === 'simulating' || voiceState === 'listening') return;
    setVoiceState('simulating');
    setVoiceTranscript('正在擷取語音波形…');
    setTimeout(() => {
      setVoiceTranscript(`辨識結果：「${simPhrase}」`);
    }, 380);
    setTimeout(() => {
      onVoiceApply(holding.code, simLots, simPrice, simPhrase);
      setVoiceState('done');
      setDateFeedback(`語音已自動填入：${holding.name}｜${simLots} 張｜成本 ${simPrice} 元`);
    }, 800);
  };

  // 3B. 真實瀏覽器 Web Speech API 語音識別（支援中文自然口說，如「緯創 115 塊買 4 張」）
  const handleRealVoice = () => {
    const win = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        maxAlternatives: number;
        onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
        onerror: (() => void) | null;
        onend: (() => void) | null;
        start: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        maxAlternatives: number;
        onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
        onerror: (() => void) | null;
        onend: (() => void) | null;
        start: () => void;
      };
    };

    const SR = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SR) {
      // 瀏覽器不支援時平滑改走模擬示範，確保不報錯
      handleSimulatedVoice();
      return;
    }

    try {
      const recognition = new SR();
      recognition.lang = 'zh-TW';
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;
      setVoiceState('listening');
      setVoiceTranscript('請說例如：「緯創 115 塊買 4 張」…');

      recognition.onresult = (event) => {
        const text = event.results[0]?.[0]?.transcript || '';
        setVoiceTranscript(`聽到：「${text}」`);

        // 嘗試從語音句解析「股名/價格/張數」
        const matchedStock =
          allHoldings.find((s) => text.includes(s.name) || text.includes(s.code)) || holding;
        const priceMatch = text.match(/(\d+(?:\.\d+)?)\s*(?:塊|元|左右)?/);
        const lotsMatch = text.match(/(?:買|有|持有)?\s*(\d+(?:\.\d+)?)\s*張/);

        const parsedPrice = priceMatch ? Number(priceMatch[1]) : matchedStock.price;
        const parsedLots = lotsMatch ? Number(lotsMatch[1]) : matchedStock.lots;

        if (parsedPrice > 0) {
          onVoiceApply(matchedStock.code, parsedLots, parsedPrice, text);
          setVoiceState('done');
          setDateFeedback(`語音已同步：${matchedStock.name}｜${parsedLots} 張｜成本 ${parsedPrice} 元`);
        } else {
          setVoiceState('idle');
        }
      };

      recognition.onerror = () => {
        setVoiceState('idle');
        setVoiceTranscript('未偵測到麥克風授權，請點右側「模擬語音」穩定展示！');
      };

      recognition.onend = () => {
        setVoiceState((prev) => (prev === 'listening' ? 'idle' : prev));
      };

      recognition.start();
    } catch {
      handleSimulatedVoice();
    }
  };

  // 合規版焦慮沙盤即時試算
  const renderSandboxAnswer = () => {
    if (!activeQuestion) return null;

    if (activeQuestion === 'average_down') {
      const addLots = holding.lots < 1 ? 0.5 : 2;
      const addVal = addLots * 1000 * holding.price;
      const newTotal = totalValue + addVal;
      const newWeight = Math.round(((holding.marketValue + addVal) / newTotal) * 100);
      const newAvgCost =
        holding.userCost !== null
          ? ((holding.userCost * holding.lots + holding.price * addLots) / (holding.lots + addLots)).toFixed(1)
          : holding.price.toFixed(1);
      const overLimit = newWeight > 25;

      return (
        <div className="mt-2.5 rounded-xl border border-amber-500/35 bg-amber-950/25 p-3 text-xs leading-relaxed text-slate-200">
          <div className="mb-1 font-bold text-amber-300">📊 加碼 {addLots} 張部位試算（客觀紀律檢核）</div>
          <p>
            • 單一標的權重將由 <strong className="text-white">{Math.round(holding.weightPct)}%</strong> 升至{' '}
            <strong className={overLimit ? 'text-rose-400' : 'text-emerald-300'}>{newWeight}%</strong>
            {overLimit ? '（已超過一般散戶單股 25% 風控紀律線）' : '（仍在 25% 紀律線內）'}。
          </p>
          <p className="mt-1">
            • 攤平後新均價約 <strong className="text-white">{newAvgCost}</strong>，
            {Number(newAvgCost) > holding.costs.dayTraderAvg
              ? `仍高於今日隔日沖均價 ${holding.costs.dayTraderAvg}；過去 ${holding.dayTraderHistory.samples} 次同型結構次日開高走低機率達 ${holding.dayTraderHistory.pullbackProb}%。`
              : `已壓低至今日隔日沖均價 ${holding.costs.dayTraderAvg} 下方，相對波段高手均價 ${holding.costs.swingAvg} 更具參考性。`}
          </p>
          <div className="mt-2 text-[10px] text-slate-400">
            ※ 僅呈現部位集中度試算與歷史分點統計，不構成任何個別有價證券買賣建議。
          </div>
        </div>
      );
    }

    if (activeQuestion === 'trim_half') {
      const reducedVal = holding.marketValue * 0.5;
      const newTotal = Math.max(1, totalValue - reducedVal);
      const currentAiVal = allHoldings.filter((x) => x.isAiChain).reduce((s, x) => s + x.marketValue, 0);
      const newAiVal = holding.isAiChain ? currentAiVal - reducedVal : currentAiVal;
      const newAiPct = Math.round((newAiVal / newTotal) * 100);
      const newBeta = (
        allHoldings.reduce((s, x) => {
          const mv = x.code === holding.code ? x.marketValue * 0.5 : x.marketValue;
          return s + (mv / newTotal) * x.beta;
        }, 0)
      ).toFixed(2);

      return (
        <div className="mt-2.5 rounded-xl border border-sky-500/35 bg-sky-950/25 p-3 text-xs leading-relaxed text-slate-200">
          <div className="mb-1 font-bold text-sky-300">🛡️ 若將 {holding.name} 部位減半情境試算</div>
          <p>
            • 釋出資金約 <strong className="text-white">{formatCurrency(reducedVal, privacyMode)}</strong>，單股權重由{' '}
            <strong className="text-white">{Math.round(holding.weightPct)}%</strong> 降至{' '}
            <strong className="text-emerald-300">{Math.round((reducedVal / newTotal) * 100)}%</strong>。
          </p>
          <p className="mt-1">
            • AI 供應鏈連動度由 <strong>{aiChainPct}%</strong> 變動為 <strong className="text-sky-300">{newAiPct}%</strong>；組合 Beta 由{' '}
            <strong>{weightedBeta}</strong> 調整為 <strong className="text-sky-300">{newBeta}</strong>（大盤回檔 -5% 時預估少承受約{' '}
            <strong className="text-emerald-300">
              {formatCurrency(reducedVal * holding.beta * 0.05, privacyMode)}
            </strong>{' '}
            波動）。
          </p>
          <div className="mt-2 text-[10px] text-slate-400">
            ※ 數據為客觀組合敏感度試算，投資決策請依個人風險承受度判斷。
          </div>
        </div>
      );
    }

    return (
      <div className="mt-2.5 rounded-xl border border-indigo-500/35 bg-indigo-950/25 p-3 text-xs leading-relaxed text-slate-200">
        <div className="mb-1 font-bold text-indigo-300">🔎 明日盤中客觀觀察價位與分點訊號</div>
        <p>
          • <strong>隔日沖獲利倒貨警戒區</strong>：
          <span className="font-num font-bold text-amber-300">
            {' '}
            {holding.dayTraderDumpZone[0]} ～ {holding.dayTraderDumpZone[1]}
          </span>
          （高於今日隔日沖均價 {holding.costs.dayTraderAvg} 約 1.5%–3.5%，歷史常見早盤 09:05–09:30 逢高調節）。
        </p>
        <p className="mt-1">
          • <strong>下檔籌碼觀察區</strong>：外資推估均價 {holding.costs.instAvg} ／ 波段高手均價 {holding.costs.swingAvg}；若量縮守穩代表長線籌碼尚未鬆動。
        </p>
        <div className="mt-2 text-[10px] text-slate-400">
          ※ 本分析為客觀歷史分點數據整理，不構成投資建議。
        </div>
      </div>
    );
  };

  const flows = flowTab === 'inst_etf' ? holding.instEtfFlows : holding.branchFlows[branchCamp];

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 backdrop-blur-xs sm:items-center sm:p-4">
      <div className="max-h-[92vh] w-full max-w-[430px] overflow-y-auto rounded-t-3xl border border-slate-700/80 bg-[#0d1425] p-4 pb-6 shadow-2xl sm:rounded-3xl">
        <div className="mx-auto mb-2.5 h-1 w-10 rounded-full bg-slate-700 sm:hidden" />

        {/* 標題與現價 */}
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-num text-lg font-extrabold text-white">{holding.code}</span>
              <h3 className="text-lg font-extrabold text-white">{holding.name}</h3>
              <span className="rounded-md border border-slate-700 bg-slate-800 px-1.5 py-0.5 text-[10px] font-semibold text-slate-300">
                {holding.broker}券商
              </span>
              <span className="rounded-md bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-bold text-amber-300">
                佔你 {Math.round(holding.weightPct)}%
              </span>
            </div>
            <div className="mt-1 flex items-center gap-2.5 font-num text-xs">
              <span className="font-bold text-white">現價 {holding.price}</span>
              <span className={holding.changePct >= 0 ? 'text-rose-400' : 'text-emerald-400'}>
                {holding.changePct >= 0 ? '▲' : '▼'} {Math.abs(holding.changePct)}%
              </span>
              <span className="text-slate-400">· {holding.lots} 張</span>
              {holding.pnlPct !== null && (
                <span className={holding.pnlPct >= 0 ? 'font-bold text-rose-400' : 'font-bold text-emerald-400'}>
                  ({holding.pnlPct >= 0 ? '+' : ''}
                  {holding.pnlPct.toFixed(1)}%)
                </span>
              )}
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-full p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
            aria-label="關閉抽屜"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* ⭐ 升級 1 & 2 核心：五層成本座標尺 ＋ 3 種 1 秒零摩擦輸入（滑桿 / 選成交日期 / 語音＋模擬語音） */}
        <div className="mt-3.5 rounded-2xl border border-amber-500/35 bg-gradient-to-br from-slate-900 via-[#111930] to-amber-950/20 p-3.5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-amber-300">
                <Sparkles className="h-3.5 w-3.5" />
                五層聰明錢成本座標尺
              </div>
              <div className="text-[10px] text-slate-400">
                波段高手｜主被動ETF｜外資｜今日隔日沖 ＋ ⭐ 你的成本
              </div>
            </div>
            <div className="rounded-lg border border-white/20 bg-white/10 px-2 py-1 font-num text-xs font-black text-white">
              {holding.userCost !== null ? `我 ${holding.userCost}` : '未填成本'}
            </div>
          </div>

          {/* 視覺化五層價格戰場軸 */}
          <div className="relative mb-2 mt-7 px-1">
            <div className="h-2.5 w-full rounded-full bg-gradient-to-r from-emerald-900/80 via-sky-900/70 to-rose-900/85" />

            {/* 4 條聰明錢點位 */}
            {smartMoneyLevels.map((pt) => (
              <div
                key={pt.key}
                className="absolute top-0 -translate-x-1/2"
                style={{ left: `${toPercent(pt.value)}%` }}
                title={`${pt.label}: ${pt.value}`}
              >
                <div className={`h-3 w-3 -translate-y-0.5 rounded-full border-2 border-slate-950 ${pt.dot} shadow`} />
              </div>
            ))}

            {/* ⭐ 你的成本發光大釘針 */}
            <div
              className="pointer-events-none absolute -top-6 -translate-x-1/2 transition-all duration-75"
              style={{ left: `${toPercent(effectiveSliderCost)}%` }}
            >
              <span
                className={`whitespace-nowrap rounded-md px-1.5 py-0.5 font-num text-[10px] font-black shadow-lg ${
                  holding.userCost !== null
                    ? 'bg-white text-slate-950'
                    : 'bg-amber-400/90 text-slate-950'
                }`}
              >
                ⭐ {holding.userCost !== null ? `我 ${holding.userCost}` : `拖我 (${holding.price})`}
              </span>
            </div>
          </div>

          {/* 方式 1：直覺拖拉「成本滑桿」（1:1 對應上方五層軸） */}
          <div className="mt-1 px-0.5">
            <div className="mb-1 flex items-center justify-between text-[10px] text-slate-400">
              <span className="flex items-center gap-1 font-semibold text-amber-200">
                <SlidersHorizontal className="h-3 w-3" />
                ① 左右拖拉滑桿，即時試算你的戰場站位
              </span>
              <span className="font-num text-slate-500">
                {sliderMin} ～ {sliderMax}
              </span>
            </div>
            <input
              type="range"
              min={sliderMin}
              max={sliderMax}
              step={step}
              value={effectiveSliderCost}
              onChange={(e) => {
                setDateFeedback(null);
                onUpdateCost(holding.code, Number(e.target.value), true);
              }}
              className="h-2 w-full cursor-pointer accent-amber-400"
              aria-label="我的成本滑桿"
            />
          </div>

          {/* 即時紅黃綠站位動態判讀卡 */}
          <div className={`mt-2.5 rounded-xl border px-3 py-2 text-[11px] leading-relaxed ${statusInfo.tone}`}>
            <div className="font-extrabold">{statusInfo.badge}</div>
            <p className="mt-0.5 text-slate-200/90">{statusInfo.detail}</p>
          </div>

          {/* 四大聰明錢精準數字格 */}
          <div className="mt-2.5 grid grid-cols-2 gap-1.5 font-num text-[11px]">
            {smartMoneyLevels.map((pt) => {
              const userHigher = holding.userCost !== null && holding.userCost > pt.value;
              const diffPct =
                holding.userCost !== null
                  ? (((holding.userCost - pt.value) / pt.value) * 100).toFixed(1)
                  : null;
              return (
                <div
                  key={pt.key}
                  className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-950/75 px-2.5 py-1.5"
                >
                  <span className="flex items-center gap-1.5 text-slate-300">
                    <span className={`h-2 w-2 rounded-full ${pt.dot}`} />
                    <span className="text-[10.5px]">{pt.label}</span>
                  </span>
                  <div className="text-right">
                    <span className={`font-bold ${pt.text}`}>{pt.value}</span>
                    {diffPct !== null && (
                      <span className={`ml-1 text-[9.5px] ${userHigher ? 'text-rose-400' : 'text-emerald-400'}`}>
                        ({Number(diffPct) >= 0 ? '+' : ''}
                        {diffPct}%)
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* 方式 2：「選成交日期」自動反推均價 */}
          <div className="mt-3 rounded-xl border border-slate-800/90 bg-slate-950/70 p-2.5">
            <div className="mb-1.5 flex items-center gap-1 text-[10.5px] font-bold text-sky-200">
              <Calendar className="h-3.5 w-3.5 text-sky-400" />
              ② 忘了買幾塊？點「大概成交日期」自動反推均價
            </div>
            <div className="grid grid-cols-2 gap-1.5 font-num">
              {holding.recentDates.map((d) => {
                const selected = holding.userCost === d.price;
                return (
                  <button
                    key={d.dateLabel}
                    onClick={() => handlePickDate(d.dateLabel, d.price)}
                    className={`flex items-center justify-between rounded-lg border px-2 py-1.5 text-[10.5px] font-semibold transition cursor-pointer ${
                      selected
                        ? 'border-sky-400 bg-sky-500/20 text-white'
                        : 'border-slate-800 bg-slate-900 text-slate-300 hover:border-sky-500/50'
                    }`}
                  >
                    <span>{d.dateLabel}</span>
                    <span className="text-sky-300">收 {d.price}</span>
                  </button>
                );
              })}
            </div>
            {dateFeedback && (
              <div className="mt-1.5 text-[10.5px] font-semibold text-emerald-300">✓ {dateFeedback}</div>
            )}
          </div>

          {/* 方式 3：「語音一句話輸入」＋ 0.8s 穩定模擬語音快捷試播鍵 */}
          <div className="mt-2.5 rounded-xl border border-indigo-500/30 bg-indigo-950/25 p-2.5">
            <div className="mb-1.5 flex items-center justify-between text-[10.5px] font-bold text-indigo-200">
              <span className="flex items-center gap-1">
                <Mic className="h-3.5 w-3.5 text-indigo-400" />
                ③ 語音一句話更新張數與成本
              </span>
              <span className="text-[9.5px] font-normal text-slate-400">Web Speech API</span>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                onClick={handleRealVoice}
                className={`flex shrink-0 items-center gap-1 rounded-lg border px-2.5 py-2 text-[11px] font-bold transition cursor-pointer ${
                  voiceState === 'listening'
                    ? 'border-rose-400 bg-rose-500/25 text-rose-200'
                    : 'border-indigo-400/50 bg-indigo-500/20 text-indigo-100 hover:bg-indigo-500/30'
                }`}
              >
                <Mic className="h-3.5 w-3.5" />
                {voiceState === 'listening' ? '聆聽中…' : '開口說'}
              </button>

              <button
                onClick={handleSimulatedVoice}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-amber-400/50 bg-amber-500/15 px-2.5 py-2 text-[10.5px] font-extrabold text-amber-200 transition hover:bg-amber-500/25 cursor-pointer"
              >
                🎙 模擬語音：「{simPhrase}」
              </button>
            </div>

            {/* 0.8s 語音波形識別動畫 */}
            {(voiceState === 'simulating' || voiceState === 'listening' || voiceTranscript) && (
              <div className="mt-2 flex items-center gap-2 rounded-lg bg-slate-950/80 px-2.5 py-1.5 text-[10.5px]">
                {(voiceState === 'simulating' || voiceState === 'listening') && (
                  <div className="flex h-4 items-center gap-0.5">
                    {[0, 120, 240, 80, 180].map((delay, i) => (
                      <span
                        key={i}
                        className="voice-bar h-3.5 w-0.5 rounded-full bg-amber-400"
                        style={{ animationDelay: `${delay}ms` }}
                      />
                    ))}
                  </div>
                )}
                <span className={voiceState === 'done' ? 'font-bold text-emerald-300' : 'text-amber-200'}>
                  {voiceTranscript}
                </span>
              </div>
            )}
          </div>

          {/* 合規與方法論誠實警語（依需求完整標註） */}
          <div className="mt-2.5 text-[9.5px] leading-relaxed text-slate-500">
            ※ 分點隔日沖均價依當日分點買超加權計算；法人／波段／ETF 成本為近 20–60 日買超區間加權推估（模擬資料），僅供客觀風險對照，不構成買賣建議。
          </div>
        </div>

        {/* 雙維度籌碼明細：分點狙擊（4 陣營）vs 法人／ETF */}
        <div className="mt-3.5 rounded-2xl border border-slate-800 bg-slate-900/60 p-3">
          <div className="mb-2 grid grid-cols-2 gap-1 rounded-xl bg-slate-950 p-1 text-[11px] font-bold">
            <button
              onClick={() => setFlowTab('branch')}
              className={`flex items-center justify-center gap-1 rounded-lg py-1.5 cursor-pointer ${
                flowTab === 'branch' ? 'bg-amber-500/20 text-amber-200' : 'text-slate-400'
              }`}
            >
              <Crosshair className="h-3.5 w-3.5" />
              分點狙擊 ({holding.dayTraderRatioPct}%沖)
            </button>
            <button
              onClick={() => setFlowTab('inst_etf')}
              className={`flex items-center justify-center gap-1 rounded-lg py-1.5 cursor-pointer ${
                flowTab === 'inst_etf' ? 'bg-sky-500/20 text-sky-200' : 'text-slate-400'
              }`}
            >
              <Landmark className="h-3.5 w-3.5" />
              法人 × 主被動ETF
            </button>
          </div>

          {flowTab === 'branch' && (
            <div className="mb-2 grid grid-cols-4 gap-1 text-[9.5px] font-bold">
              {CAMP_KEYS.map((camp) => (
                <button
                  key={camp}
                  onClick={() => setBranchCamp(camp)}
                  className={`rounded-lg border py-1 text-center cursor-pointer ${
                    branchCamp === camp
                      ? BRANCH_CAMP_META[camp].activePill
                      : 'border-slate-800 bg-slate-950 text-slate-400'
                  }`}
                >
                  {BRANCH_CAMP_META[camp].shortLabel}
                </button>
              ))}
            </div>
          )}

          <div className="space-y-2">
            {flows.map((f, idx) => {
              const buy = f.amountYi >= 0;
              return (
                <div
                  key={`${f.sourceId}-${idx}`}
                  className="rounded-xl border border-slate-800/80 bg-slate-950/70 px-3 py-2 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-white">{f.sourceName}</span>
                    <span
                      className={`inline-flex items-center gap-0.5 font-num font-bold ${
                        buy ? 'text-rose-400' : 'text-emerald-400'
                      }`}
                    >
                      {buy ? <ArrowUpRight className="h-3.5 w-3.5" /> : <ArrowDownRight className="h-3.5 w-3.5" />}
                      {buy ? '+' : ''}
                      {f.lots.toLocaleString()} 張 ({buy ? '+' : ''}
                      {f.amountYi.toFixed(2)}億)
                    </span>
                  </div>
                  <div className="mt-1 flex items-center justify-between text-[10.5px] text-slate-400">
                    <span>{f.note}</span>
                    <span className="shrink-0 pl-2 font-num text-amber-300">推估均價 {f.estCost}</span>
                  </div>
                </div>
              );
            })}
          </div>

          <button
            onClick={() => onOpenPaywall(`${holding.code} ${holding.name}`)}
            className="mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-500/10 py-2 text-[11px] font-bold text-amber-300 hover:bg-amber-500/20 cursor-pointer"
          >
            <Lock className="h-3.5 w-3.5" />
            查看 15 大隔日沖與波段高手分點歷史回測
          </button>
        </div>

        {/* 2 秒快速微調部位 */}
        <div className="mt-3.5 flex items-center justify-between rounded-2xl border border-slate-800 bg-slate-900/60 px-3.5 py-2.5">
          <div className="text-xs">
            <div className="font-bold text-white">2 秒同步張數（即時重算全站風險）</div>
            <div className="font-num text-[11px] text-slate-400">
              目前持有 {holding.lots} 張 · 市值 {formatCurrency(holding.marketValue, privacyMode)}
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => onUpdateLots(holding.code, holding.lots < 1 ? -0.1 : -1)}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700 cursor-pointer"
              aria-label="減少張數"
            >
              <Minus className="h-4 w-4" />
            </button>
            <button
              onClick={() => onUpdateLots(holding.code, holding.lots < 1 ? 0.1 : 1)}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700 cursor-pointer"
              aria-label="增加張數"
            >
              <Plus className="h-4 w-4" />
            </button>
            <button
              onClick={() => {
                onClearPosition(holding.code);
                onClose();
              }}
              className="flex h-8 items-center gap-1 rounded-lg border border-rose-500/40 bg-rose-500/10 px-2 text-[11px] font-bold text-rose-300 hover:bg-rose-500/20 cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
              出清
            </button>
          </div>
        </div>

        {/* 回答你問不出口的焦慮（合規版情境沙盤） */}
        <div className="mt-3.5 rounded-2xl border border-slate-800 bg-slate-900/60 p-3.5">
          <div className="mb-2 flex items-center gap-1.5 text-xs font-bold text-slate-200">
            <ShieldAlert className="h-4 w-4 text-indigo-400" />
            針對你的真實部位・AI 焦慮試算沙盤
          </div>
          <div className="flex flex-wrap gap-1.5">
            <button
              onClick={() => setActiveQuestion('average_down')}
              className={`rounded-xl border px-2.5 py-1.5 text-[11px] font-semibold transition cursor-pointer ${
                activeQuestion === 'average_down'
                  ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                  : 'border-slate-700 bg-slate-950 text-slate-300 hover:border-amber-500/50'
              }`}
            >
              <AlertTriangle className="mr-1 inline h-3 w-3 text-amber-400" />
              這檔震盪／套牢，加碼會超標嗎？
            </button>
            <button
              onClick={() => setActiveQuestion('trim_half')}
              className={`rounded-xl border px-2.5 py-1.5 text-[11px] font-semibold transition cursor-pointer ${
                activeQuestion === 'trim_half'
                  ? 'border-sky-400 bg-sky-500/20 text-sky-200'
                  : 'border-slate-700 bg-slate-950 text-slate-300 hover:border-sky-500/50'
              }`}
            >
              先減碼一半，組合風險降多少？
            </button>
            <button
              onClick={() => setActiveQuestion('tomorrow_watch')}
              className={`rounded-xl border px-2.5 py-1.5 text-[11px] font-semibold transition cursor-pointer ${
                activeQuestion === 'tomorrow_watch'
                  ? 'border-indigo-400 bg-indigo-500/20 text-indigo-200'
                  : 'border-slate-700 bg-slate-950 text-slate-300 hover:border-indigo-500/50'
              }`}
            >
              明日盤中注意什麼價位與隔日沖？
            </button>
          </div>
          {renderSandboxAnswer()}
        </div>
      </div>
    </div>
  );
}
