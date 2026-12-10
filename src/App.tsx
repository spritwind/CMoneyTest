import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  BellRing,
  CheckCircle2,
  Crosshair,
  Database,
  Eye,
  EyeOff,
  Gauge,
  Landmark,
  Layers,
  Lock,
  Mic,
  Minus,
  Newspaper,
  Plus,
  PlusCircle,
  Radar,
  RotateCcw,
  Share2,
  ShieldCheck,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
  Trash2,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import {
  BRANCH_CAMP_META,
  INITIAL_HOLDINGS,
  MACRO_NEWS_EVENTS,
  computePortfolioMetrics,
  formatCurrency,
  type BranchCamp,
  type HoldingItem,
} from './data/portfolioData';
import HexFlowRadar, { type RadarDimension } from './components/HexFlowRadar';
import StockDetailSheet from './components/StockDetailSheet';
import OnboardingModal from './components/OnboardingModal';
import { PaywallModal, SharePersonaModal } from './components/PaywallAndShareModals';
import PitchGuidePanel from './components/PitchGuidePanel';

type AppTab = 'radar' | 'stress' | 'portfolio';

export default function App() {
  const [holdings, setHoldings] = useState<HoldingItem[]>(INITIAL_HOLDINGS);
  // 亮點 0：PM 視角對照組 A（傳統靜態庫存表）vs 實驗組 B（AI 聰明錢護盤雷達）
  const [experimentMode, setExperimentMode] = useState<'B' | 'A'>('B');
  // 隱私漸進模式：隱藏總金額，只顯示部位比例％
  const [privacyMode, setPrivacyMode] = useState(false);

  const [activeTab, setActiveTab] = useState<AppTab>('radar');
  const [radarDimension, setRadarDimension] = useState<RadarDimension>('inst_etf');
  const [branchCamp, setBranchCamp] = useState<BranchCamp>('daytrader');
  const [selectedCode, setSelectedCode] = useState<string | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);

  // 盤後 1 秒確認卡（滑桿微調張數，解決原本只有 ±1 張操作麻煩的痛點！）
  const [checkInDelta, setCheckInDelta] = useState<number>(0);
  const [checkInDone, setCheckInDone] = useState<string | null>(null);

  // 大盤壓力測試滑桿（-10% ~ +10%）
  const [marketShockPct, setMarketShockPct] = useState<number>(-5);
  // 時事新聞衝擊翻譯機選擇
  const [selectedNewsId, setSelectedNewsId] = useState<string>(MACRO_NEWS_EVENTS[0].id);

  // 彈窗狀態
  const [onboardingOpen, setOnboardingOpen] = useState(false);
  const [paywallOpen, setPaywallOpen] = useState(false);
  const [paywallStock, setPaywallStock] = useState('3231 緯創');
  const [isProTrial, setIsProTrial] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);

  // CSAT Guardrail 埋點（連動真實後端 /api/telemetry）
  const [feedbackMap, setFeedbackMap] = useState<Record<string, 'helpful' | 'vague'>>({});
  const [telemetry, setTelemetry] = useState({ csatRate: 93, helpfulCount: 142, vagueCount: 11 });
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/telemetry')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data && typeof data.csatRate === 'number') {
          setTelemetry({
            csatRate: data.csatRate,
            helpfulCount: data.helpfulCount,
            vagueCount: data.vagueCount,
          });
        }
      })
      .catch(() => {});
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
  };

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  const sendTelemetry = (type: string, stockCode?: string, detail?: string) => {
    fetch('/api/telemetry', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type, stockCode, detail }),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data && typeof data.csatRate === 'number') {
          setTelemetry({
            csatRate: data.csatRate,
            helpfulCount: data.helpfulCount,
            vagueCount: data.vagueCount,
          });
        }
      })
      .catch(() => {});
  };

  const metrics = useMemo(() => computePortfolioMetrics(holdings), [holdings]);

  const activeHolding = useMemo(
    () => metrics.holdings.find((h) => h.code === selectedCode) || null,
    [metrics.holdings, selectedCode]
  );

  // 部位微調函數（2 秒更新，全站即時連動重算！）
  const handleUpdateLots = (code: string, delta: number) => {
    setHoldings((prev) =>
      prev.map((h) => {
        if (h.code !== code) return h;
        const nextLots = Math.max(0, Number((h.lots + delta).toFixed(2)));
        return { ...h, lots: nextLots };
      })
    );
  };

  const handleClearPosition = (code: string) => {
    setHoldings((prev) => prev.map((h) => (h.code === code ? { ...h, lots: 0 } : h)));
    showToast(`已標記 ${code} 出清，總集中度與風險已即時重算`);
  };

  const handleUpdateCost = (code: string, newCost: number, silent = false) => {
    setHoldings((prev) => prev.map((h) => (h.code === code ? { ...h, userCost: newCost } : h)));
    if (!silent) {
      showToast(`✅ 已更新 ${code} 均價為 ${newCost}，五層聰明錢站位已即時校準！`);
    }
  };

  const handleVoiceApply = (targetCode: string, lots: number, cost: number, transcript: string) => {
    setHoldings((prev) =>
      prev.map((h) => (h.code === targetCode ? { ...h, lots, userCost: cost } : h))
    );
    sendTelemetry('voice_input', targetCode, transcript);
    showToast(`🎙 語音更新成功：「${transcript}」→ 已同步 ${lots} 張・成本 ${cost} 元`);
  };

  const handleResetDemo = () => {
    setHoldings(INITIAL_HOLDINGS);
    setCheckInDelta(0);
    setCheckInDone(null);
    setSelectedCode(null);
    setSheetOpen(false);
    showToast('已重置為 6 檔上班族跨券商範例庫存');
  };

  const handleConfirmCheckIn = (deltaToApply: number) => {
    const wistron = holdings.find((h) => h.code === '3231');
    const curLots = wistron?.lots ?? 0;
    const nextLots = Math.max(0, Number((curLots + deltaToApply).toFixed(2)));
    if (deltaToApply !== 0) {
      handleUpdateLots('3231', deltaToApply);
      if (nextLots === 0) {
        setCheckInDone('已同步：3231 緯創全數出清！AI 供應鏈集中度與隔日沖風險已即時下調。');
      } else {
        setCheckInDone(
          `已同步：3231 緯創 ${deltaToApply > 0 ? `+${deltaToApply}` : deltaToApply} 張（現持有 ${nextLots} 張），全站風險已即時重算！`
        );
      }
    } else {
      setCheckInDone('已確認今日未異動，明日開盤 09:05 繼續替你盯緊隔日沖分點！');
    }
    setCheckInDelta(0);
    sendTelemetry('checkin', '3231', `delta:${deltaToApply}`);
  };

  const handleFeedback = (code: string, type: 'helpful' | 'vague') => {
    setFeedbackMap((prev) => ({ ...prev, [code]: type }));
    sendTelemetry(type, code);
    showToast(
      type === 'helpful'
        ? '感謝回饋！已紀錄為高價值預警訊號（CSAT 埋點已同步）'
        : '已收到誤判／籠統回饋，AI 將調降此類訊號優先級'
    );
  };

  const handleOpenPaywall = (stockLabel: string) => {
    setPaywallStock(stockLabel);
    setPaywallOpen(true);
    sendTelemetry('paywall_view', stockLabel);
  };

  const handleSelectHex = (code: string) => {
    setSelectedCode(code);
    setSheetOpen(true);
  };

  // 預警卡：依用戶真實部位權重自動排序紅／黃燈
  const urgentAlerts = useMemo(
    () =>
      metrics.holdings
        .filter((h) => h.alertLevel === 'red' || h.alertLevel === 'yellow')
        .sort((a, b) => (a.alertLevel === 'red' ? -1 : 1) - (b.alertLevel === 'red' ? -1 : 1) || b.weightPct - a.weightPct)
        .slice(0, 2),
    [metrics.holdings]
  );

  // 大盤壓力測試計算
  const stressPct = Number((marketShockPct * metrics.weightedBeta).toFixed(1));
  const stressAmount = (metrics.totalValue * stressPct) / 100;

  // 時事新聞衝擊計算
  const selectedNews = MACRO_NEWS_EVENTS.find((n) => n.id === selectedNewsId) || MACRO_NEWS_EVENTS[0];
  const newsAnalysis = useMemo(() => {
    let affectedWeight = 0;
    let affectedCount = 0;
    const rows = metrics.holdings.map((h) => {
      const imp = selectedNews.impacts[h.code] || { direction: 'neutral' as const, sensitivity: 0, path: '無顯著直接關聯' };
      if (imp.direction !== 'neutral') {
        affectedWeight += h.weightPct;
        affectedCount += 1;
      }
      return { holding: h, impact: imp };
    });
    return {
      rows: rows.sort((a, b) => Math.abs(b.impact.sensitivity) - Math.abs(a.impact.sensitivity)),
      affectedWeight: Math.round(affectedWeight),
      affectedCount,
    };
  }, [metrics.holdings, selectedNews]);

  return (
    <div className="min-h-screen bg-[radial-gradient(ellipse_at_top,#121d38_0%,#040711_55%)] text-slate-100 sm:flex sm:items-start sm:justify-center sm:py-5">
      {/* 手機 App 框架（手機滿版、電腦置中 430px 旗艦深色玻璃外框） */}
      <div className="relative flex min-h-screen w-full flex-col bg-[#070c18] bg-[radial-gradient(ellipse_at_top,rgba(245,158,11,0.07),transparent_42%)] sm:min-h-[848px] sm:max-w-[430px] sm:overflow-hidden sm:rounded-[36px] sm:border sm:border-white/12 sm:shadow-[0_25px_90px_-15px_rgba(0,0,0,0.95),0_0_0_1px_rgba(255,255,255,0.04)]">
        {/* 浮動回饋 Toast */}
        {toast && (
          <div className="fixed left-1/2 top-4 z-50 w-[90%] max-w-[390px] -translate-x-1/2 rounded-2xl border border-amber-400/50 bg-[#111932]/95 px-4 py-2.5 text-center text-xs font-bold text-amber-100 shadow-2xl backdrop-blur-md">
            {toast}
          </div>
        )}

        {/* 亮點 0：頂部 PM 對照組 A / 實驗組 B 一秒切換條 */}
        <div className="border-b border-white/8 bg-[#0b1224]/95 px-3.5 py-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-bold tracking-wider text-indigo-300/90">PM DEMO</span>
            <div className="grid grid-cols-2 rounded-xl border border-white/10 bg-[#050812] p-0.5 text-[10px] font-bold">
              <button
                onClick={() => setExperimentMode('A')}
                className={`rounded-lg px-2.5 py-1 transition cursor-pointer ${
                  experimentMode === 'A'
                    ? 'bg-slate-700/90 text-white shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                對照組 A：傳統損益表
              </button>
              <button
                onClick={() => setExperimentMode('B')}
                className={`rounded-lg px-2.5 py-1 transition cursor-pointer ${
                  experimentMode === 'B'
                    ? 'bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 text-slate-950 shadow-sm shadow-amber-500/30'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                實驗組 B：AI 護盤雷達
              </button>
            </div>
          </div>
        </div>

        {/* App 主標題列 */}
        <header className="sticky top-0 z-30 border-b border-white/8 bg-[#070c18]/90 px-3.5 py-2.5 backdrop-blur-xl">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8.5 w-8.5 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 via-orange-500 to-rose-500 text-slate-950 shadow-lg shadow-amber-500/25 ring-1 ring-white/20">
                <Radar className="h-4.5 w-4.5" />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <h1 className="text-[14px] font-black tracking-tight text-white">籌碼 K 線｜AI 護盤雷達</h1>
                  {isProTrial && (
                    <span className="rounded-md bg-amber-400/20 px-1.5 py-0.5 text-[9px] font-extrabold text-amber-300 ring-1 ring-amber-400/40">
                      PRO
                    </span>
                  )}
                </div>
                <p className="text-[10px] text-slate-400">
                  {experimentMode === 'A'
                    ? '傳統靜態記帳庫存（對照組）'
                    : `承諾層庫存 · 跨 3 家券商 ${metrics.holdings.length} 檔`}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setPrivacyMode((v) => !v)}
                className={`flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-[10px] font-bold transition cursor-pointer active:scale-95 ${
                  privacyMode
                    ? 'border-indigo-400/60 bg-indigo-500/20 text-indigo-100'
                    : 'border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/[0.08] hover:text-white'
                }`}
                title="隱私模式：隱藏總金額，僅看部位比例"
              >
                {privacyMode ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                {privacyMode ? '隱私中' : '金額'}
              </button>

              <button
                onClick={() => setOnboardingOpen(true)}
                className="flex items-center gap-1 rounded-xl border border-amber-400/45 bg-amber-500/15 px-2.5 py-1.5 text-[10px] font-bold text-amber-200 transition hover:bg-amber-500/25 active:scale-95 cursor-pointer"
              >
                <PlusCircle className="h-3.5 w-3.5" />
                匯入
              </button>
            </div>
          </div>
        </header>

        {/* ================= 對照組 A：傳統靜態庫存損益表 ================= */}
        {experimentMode === 'A' ? (
          <main className="flex-1 space-y-4 p-4">
            <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
              <div className="text-xs text-slate-400">總庫存市值（需手動逐筆輸入）</div>
              <div className="mt-1 font-num text-2xl font-bold text-white">
                {formatCurrency(metrics.totalValue, privacyMode)}
              </div>
              <div className="mt-1 font-num text-xs text-slate-400">
                未實現損益：
                <span className={metrics.totalPnl >= 0 ? 'text-rose-400' : 'text-emerald-400'}>
                  {formatCurrency(metrics.totalPnl, privacyMode, true)} ({metrics.totalPnlPct >= 0 ? '+' : ''}
                  {metrics.totalPnlPct.toFixed(2)}%)
                </span>
              </div>
            </div>

            <div className="overflow-hidden rounded-xl border border-slate-800 bg-slate-900/40">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-800 bg-slate-900 text-[11px] text-slate-400">
                  <tr>
                    <th className="px-3 py-2.5">股票</th>
                    <th className="px-2 py-2.5 text-right">張數</th>
                    <th className="px-2 py-2.5 text-right">現價/均價</th>
                    <th className="px-3 py-2.5 text-right">損益%</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70 font-num">
                  {metrics.holdings.map((h) => (
                    <tr key={h.code}>
                      <td className="px-3 py-2.5">
                        <div className="font-semibold text-slate-200">{h.name}</div>
                        <div className="text-[10px] text-slate-500">{h.code}</div>
                      </td>
                      <td className="px-2 py-2.5 text-right text-slate-300">{h.lots}</td>
                      <td className="px-2 py-2.5 text-right">
                        <div className="text-slate-200">{h.price}</div>
                        <div className="text-[10px] text-slate-500">{h.userCost ?? '未填'}</div>
                      </td>
                      <td
                        className={`px-3 py-2.5 text-right font-semibold ${
                          h.pnlPct === null
                            ? 'text-slate-500'
                            : h.pnlPct >= 0
                            ? 'text-rose-400'
                            : 'text-emerald-400'
                        }`}
                      >
                        {h.pnlPct === null ? '—' : `${h.pnlPct >= 0 ? '+' : ''}${h.pnlPct.toFixed(1)}%`}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="rounded-xl border border-rose-500/25 bg-rose-950/15 p-3.5 text-xs leading-relaxed text-slate-300">
              <div className="font-bold text-rose-300">為什麼傳統庫存留不住人？（痛點對照）</div>
              <ul className="mt-1.5 list-disc space-y-1 pl-4 text-[11px] text-slate-400">
                <li>跟券商 App 長得一模一樣，花時間手輸卻沒給任何新洞察。</li>
                <li>只看到綠油油虧損引發「鴕鳥心態」，賠錢後更不想打開。</li>
                <li>完全看不出「6 檔其實 74% 全押 AI」或「明日隔日沖均價在哪」。</li>
              </ul>
              <button
                onClick={() => setExperimentMode('B')}
                className="mt-3 w-full rounded-xl bg-amber-500 py-2 text-xs font-extrabold text-slate-950 cursor-pointer"
              >
                切回實驗組 B：體驗 AI 聰明錢護盤雷達 →
              </button>
            </div>
          </main>
        ) : (
          /* ================= 實驗組 B：AI 聰明錢護盤雷達 ================= */
          <main className="flex-1 space-y-3.5 overflow-y-auto px-3.5 pb-24 pt-3">
            {/* 頂部精簡承諾層資產＋體質摘要條（旗艦高質感玻璃卡） */}
            <div className="glass-card rounded-3xl px-4 py-3.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-1.5 text-[10px] font-semibold text-slate-400">
                    <span>跨 3 券商總部位（元大 · 富邦 · 國泰）</span>
                    {metrics.missingCostCount > 0 && (
                      <button
                        onClick={() => handleSelectHex('2317')}
                        className="rounded-md bg-amber-400/20 px-1.5 py-0.5 text-[9.5px] font-bold text-amber-200 ring-1 ring-amber-400/35 hover:bg-amber-400/30 cursor-pointer"
                      >
                        {metrics.missingCostCount} 檔待補成本
                      </button>
                    )}
                  </div>
                  <div className="mt-1 flex items-baseline gap-2 font-num">
                    <span className="text-[22px] font-black tracking-tight text-white">
                      {formatCurrency(metrics.totalValue, privacyMode)}
                    </span>
                    <span
                      className={`rounded-md px-1.5 py-0.5 text-[11px] font-extrabold ${
                        metrics.totalPnl >= 0
                          ? 'bg-rose-500/15 text-rose-300'
                          : 'bg-emerald-500/15 text-emerald-300'
                      }`}
                    >
                      {metrics.totalPnlPct >= 0 ? '+' : ''}
                      {metrics.totalPnlPct.toFixed(1)}%
                    </span>
                  </div>
                </div>

                <div className="text-right font-num">
                  <div className="text-[10px] text-slate-400">AI 鏈集中 / Beta</div>
                  <div className="mt-1 flex items-center justify-end gap-1.5">
                    <span
                      className={`rounded-lg px-2 py-0.5 text-xs font-black ${
                        metrics.aiChainPct >= 65
                          ? 'bg-rose-500/20 text-rose-300 ring-1 ring-rose-500/35'
                          : 'bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-500/35'
                      }`}
                    >
                      {metrics.aiChainPct}%
                    </span>
                    <span className="rounded-lg bg-amber-500/15 px-1.5 py-0.5 text-xs font-extrabold text-amber-300">
                      {metrics.weightedBeta}x
                    </span>
                  </div>
                </div>
              </div>

              {/* 承諾層 AI 體質微標籤 */}
              <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-white/8 pt-2.5 text-[10.5px]">
                <span className="truncate text-slate-300">
                  <strong className="text-amber-300">AI 畫像：</strong>
                  {metrics.personaTitle}（{metrics.aboveWhalePct}% 部位高於法人成本）
                </span>
                <button
                  onClick={() => setShareOpen(true)}
                  className="shrink-0 rounded-lg bg-indigo-500/15 px-2 py-0.5 font-bold text-indigo-300 hover:bg-indigo-500/25 cursor-pointer"
                >
                  分享卡 →
                </button>
              </div>
            </div>

            {/* ================= TAB 1：聰明錢蜂巢雷達（第一屏唯一主角） ================= */}
            {activeTab === 'radar' && (
              <>
                {/* 盤後 1 秒確認卡（滑桿直覺加減碼＋即時預覽新佔比，徹底解決原本只有 ±1 張操作麻煩！） */}
                {!checkInDone ? (
                  (() => {
                    const wistron = metrics.holdings.find((x) => x.code === '3231');
                    const curLots = wistron?.lots ?? 3;
                    const price = wistron?.price ?? 120;
                    const minDelta = -Math.round(curLots);
                    const maxDelta = 5;
                    const previewLots = Math.max(0, Number((curLots + checkInDelta).toFixed(1)));
                    const previewVal = previewLots * 1000 * price;
                    const previewTotal = Math.max(1, metrics.totalValue + checkInDelta * 1000 * price);
                    const previewWeight = Math.round((previewVal / previewTotal) * 100);

                    return (
                      <div className="glass-card rounded-3xl border border-amber-400/30 bg-gradient-to-br from-amber-500/12 via-[#111932] to-[#0c1222] p-3.5">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-start gap-2">
                            <div className="mt-0.5 rounded-xl bg-amber-400/20 p-1.5 text-amber-300">
                              <BellRing className="h-3.5 w-3.5" />
                            </div>
                            <div className="text-[11px] leading-snug text-slate-200">
                              <span className="font-extrabold text-amber-300">盤後 1 秒確認卡</span>
                              <div className="mt-0.5 text-slate-300">
                                今日 <strong className="text-white">3231 緯創</strong> 隔日沖佔 64%，滑一下同步張數：
                              </div>
                            </div>
                          </div>
                          <span
                            className={`shrink-0 rounded-lg px-2 py-0.5 font-num text-[11px] font-black ${
                              checkInDelta > 0
                                ? 'bg-rose-500/20 text-rose-300'
                                : checkInDelta < 0
                                ? 'bg-emerald-500/20 text-emerald-300'
                                : 'bg-white/8 text-slate-300'
                            }`}
                          >
                            {checkInDelta === 0
                              ? '未異動'
                              : previewLots === 0
                              ? '全數出清'
                              : `${checkInDelta > 0 ? '+' : ''}${checkInDelta} 張`}
                          </span>
                        </div>

                        {/* 直覺加減張數滑桿 */}
                        <div className="mt-3 px-0.5">
                          <input
                            type="range"
                            min={minDelta}
                            max={maxDelta}
                            step={1}
                            value={checkInDelta}
                            onChange={(e) => setCheckInDelta(Number(e.target.value))}
                            className="fintech-slider w-full cursor-pointer"
                            aria-label="今日緯創異動張數滑桿"
                          />
                          <div className="mt-1 flex justify-between font-num text-[9.5px] text-slate-400">
                            <span>出清 ({minDelta}張)</span>
                            <span>0（沒動）</span>
                            <span>加碼 +{maxDelta}張</span>
                          </div>
                        </div>

                        {/* 即時預覽 ＋ 1 鍵確認列 */}
                        <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-white/8 pt-2.5">
                          <div className="font-num text-[10.5px] text-slate-300">
                            調整後：<strong className="text-white">{previewLots} 張</strong>
                            <span className="ml-1.5 text-amber-300">(佔比 {previewWeight}%)</span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            {checkInDelta !== 0 && (
                              <button
                                onClick={() => setCheckInDelta(0)}
                                className="rounded-xl border border-white/10 bg-white/5 px-2.5 py-1.5 text-[10.5px] font-bold text-slate-300 hover:bg-white/10 cursor-pointer"
                              >
                                歸零
                              </button>
                            )}
                            <button
                              onClick={() => handleConfirmCheckIn(checkInDelta)}
                              className={`rounded-xl px-3 py-1.5 text-[11px] font-extrabold transition active:scale-95 cursor-pointer ${
                                checkInDelta === 0
                                  ? 'border border-white/15 bg-white/10 text-white hover:bg-white/15'
                                  : 'bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 shadow-md shadow-amber-500/25 hover:brightness-110'
                              }`}
                            >
                              {checkInDelta === 0
                                ? '確認沒動'
                                : previewLots === 0
                                ? '確認出清'
                                : `確認同步 (${checkInDelta > 0 ? `+${checkInDelta}` : checkInDelta}張)`}
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })()
                ) : (
                  <div className="flex items-center justify-between gap-2 rounded-2xl border border-emerald-500/35 bg-emerald-950/25 px-3.5 py-2.5 text-[11px] text-emerald-200">
                    <span className="flex items-center gap-1.5">
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                      {checkInDone}
                    </span>
                    <button
                      onClick={() => setCheckInDone(null)}
                      className="shrink-0 font-bold text-emerald-300/90 hover:text-white cursor-pointer"
                    >
                      再調整
                    </button>
                  </div>
                )}

                {/* ⭐ 視覺核彈主角：雙維度動態蜂巢資金流光束圖（法人/ETF ＋ 4 大陣營分點狙擊） */}
                <HexFlowRadar
                  holdings={metrics.holdings}
                  dimension={radarDimension}
                  branchCamp={branchCamp}
                  onDimensionChange={setRadarDimension}
                  onBranchCampChange={setBranchCamp}
                  selectedCode={selectedCode}
                  onSelectStock={handleSelectHex}
                />

                {/* AI 承諾層一句話總結（依維度與分點陣營即時切換） */}
                <div className="rounded-2xl border border-indigo-500/30 bg-indigo-950/20 px-3.5 py-2.5 text-xs leading-relaxed text-slate-200">
                  <div className="mb-1 flex items-center justify-between text-[10.5px]">
                    <span className="flex items-center gap-1 font-bold text-indigo-300">
                      <Sparkles className="h-3.5 w-3.5" />
                      {radarDimension === 'inst_etf'
                        ? 'AI 聰明錢總結（法人 / 主被動 ETF）'
                        : `AI 分點狙擊總結（${BRANCH_CAMP_META[branchCamp].shortLabel}）`}
                    </span>
                    <span className="flex items-center gap-1 text-[9.5px] text-slate-400">
                      <Database className="h-3 w-3 text-emerald-400" />
                      確定性資料庫計算
                    </span>
                  </div>
                  {radarDimension === 'inst_etf' ? (
                    <p>
                      今日<strong>主動中信 00406A</strong> 與投信加碼你的 <strong>2330 台積電</strong>；但{' '}
                      <strong>00981A 主動統一台股</strong> 與外資同步調節 <strong>3231 緯創</strong>（佔你{' '}
                      {Math.round(metrics.holdings.find((x) => x.code === '3231')?.weightPct || 0)}%），點六角格可拉滑桿試算五層成本站位。
                    </p>
                  ) : branchCamp === 'daytrader' ? (
                    <p>
                      你目前有 <strong className="text-amber-300">{metrics.dayTraderExposedPct}%</strong> 部位處於隔日沖干擾區！{' '}
                      <strong>3231 緯創</strong> 隔日沖均價 <strong>119.5</strong>，明日若開高{' '}
                      <strong>121.5–124.0</strong> 易遇凱基台北／富邦建國獲利調節（歷史機率 72%）。
                    </p>
                  ) : branchCamp === 'swing' ? (
                    <p>
                      近季隔 5 日勝率 61% 的<strong>波段高手分點</strong>已連 4 日共同建倉 <strong>3231 緯創</strong>（推估均價{' '}
                      <strong className="text-emerald-300">108.2</strong>）與 <strong>2330 台積電</strong>（1,018），點擊六角格對照你的進場站位。
                    </p>
                  ) : branchCamp === 'foreign_branch' ? (
                    <p>
                      <strong>摩根士丹利與高盛</strong>連 3 日調節 <strong>2382 廣達</strong>，緯創近 20 日外資買超均價{' '}
                      <strong className="text-sky-300">111.0</strong>；可切換五層成本尺檢查你是否位於外資成本上方。
                    </p>
                  ) : (
                    <p>
                      近 5 日網路散戶融資急增湧入 <strong>3231 緯創</strong>（散戶推估均價{' '}
                      <strong className="text-violet-300">124.2</strong>）與 <strong>2382 廣達</strong>，籌碼趨於凌亂，留意短線震盪放大。
                    </p>
                  )}
                </div>

                {/* 亮點 2：盤後 30 秒「你的持股專屬」紅黃燈預警區 */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between px-1">
                    <span className="flex items-center gap-1.5 text-xs font-extrabold text-white">
                      <AlertTriangle className="h-3.5 w-3.5 text-amber-400" />
                      盤後 30 秒・依你的倉位權重排序預警
                    </span>
                    <span className="text-[10px] text-slate-400">CSAT {telemetry.csatRate}%</span>
                  </div>

                  {urgentAlerts.map((h) => {
                    const isRed = h.alertLevel === 'red';
                    const fb = feedbackMap[h.code];
                    return (
                      <div
                        key={h.code}
                        className={`rounded-2xl border p-3.5 shadow-lg ${
                          isRed
                            ? 'border-rose-500/45 bg-gradient-to-br from-rose-950/35 via-[#0f1629] to-[#0f1629]'
                            : 'border-amber-500/40 bg-gradient-to-br from-amber-950/25 via-[#0f1629] to-[#0f1629]'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span
                                className={`rounded-md px-1.5 py-0.5 text-[10px] font-extrabold ${
                                  isRed ? 'bg-rose-500 text-white' : 'bg-amber-400 text-slate-950'
                                }`}
                              >
                                {isRed ? '紅燈高警戒' : '黃燈背離'}
                              </span>
                              <span className="font-num text-sm font-extrabold text-white">
                                {h.code} {h.name}
                              </span>
                              <span className="text-[11px] font-bold text-slate-300">
                                佔你 {Math.round(h.weightPct)}%
                              </span>
                              {h.pnlPct !== null && (
                                <span
                                  className={`font-num text-[11px] font-bold ${
                                    h.pnlPct >= 0 ? 'text-rose-400' : 'text-emerald-400'
                                  }`}
                                >
                                  ({h.pnlPct >= 0 ? '+' : ''}
                                  {h.pnlPct.toFixed(1)}%)
                                </span>
                              )}
                            </div>
                            <div className="mt-1 text-xs font-bold text-amber-200">{h.alertTitle}</div>
                          </div>
                        </div>

                        <p className="mt-1.5 text-[11.5px] leading-relaxed text-slate-300">{h.alertSummary}</p>

                        {/* 確定性數據防幻覺標籤 */}
                        <div className="mt-2 flex flex-wrap items-center justify-between gap-1 text-[10px] text-slate-400">
                          <span className="inline-flex items-center gap-1 rounded bg-slate-900 px-1.5 py-0.5 text-emerald-300/90">
                            <ShieldCheck className="h-3 w-3" />
                            CMoney 分點/ETF 資料庫確定性計算（非 AI 臆測）
                          </span>
                          <button
                            onClick={() => handleSelectHex(h.code)}
                            className="font-bold text-sky-300 hover:underline cursor-pointer"
                          >
                            開成本座標尺 →
                          </button>
                        </div>

                        {/* 情境付費牆入口 + Guardrail CSAT 埋點 */}
                        <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-slate-800/80 pt-2.5">
                          <button
                            onClick={() => handleOpenPaywall(`${h.code} ${h.name}`)}
                            className="flex items-center gap-1 rounded-lg border border-amber-500/40 bg-amber-500/10 px-2.5 py-1.5 text-[10.5px] font-bold text-amber-300 hover:bg-amber-500/20 cursor-pointer"
                          >
                            <Lock className="h-3 w-3" />
                            分點明細與回測
                          </button>

                          <div className="flex items-center gap-1.5">
                            {fb ? (
                              <span className="text-[10.5px] font-semibold text-emerald-300">
                                {fb === 'helpful' ? '✓ 已記為有幫助' : '✓ 已收錄回饋'}
                              </span>
                            ) : (
                              <>
                                <button
                                  onClick={() => handleFeedback(h.code, 'helpful')}
                                  className="flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2 py-1 text-[10.5px] text-slate-300 hover:border-emerald-400 hover:text-emerald-300 cursor-pointer"
                                >
                                  <ThumbsUp className="h-3 w-3" />
                                  有幫助
                                </button>
                                <button
                                  onClick={() => handleFeedback(h.code, 'vague')}
                                  className="flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2 py-1 text-[10.5px] text-slate-300 hover:border-rose-400 hover:text-rose-300 cursor-pointer"
                                >
                                  <ThumbsDown className="h-3 w-3" />
                                  誤判/籠統
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            )}

            {/* ================= TAB 2：時事新聞衝擊 × 隱藏曝險壓力測試 ================= */}
            {activeTab === 'stress' && (
              <>
                {/* 亮點 3：你以為分散，其實全押同一籃 X 光 */}
                <div className="rounded-2xl border border-rose-500/35 bg-gradient-to-br from-rose-950/25 via-[#0f1629] to-[#0f1629] p-4">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-xs font-extrabold text-rose-300">
                      <Layers className="h-4 w-4" />
                      隱藏供應鏈曝險 X 光
                    </span>
                    <span className="rounded-md bg-rose-500/20 px-2 py-0.5 font-num text-[11px] font-extrabold text-rose-200">
                      組合 Beta {metrics.weightedBeta}x
                    </span>
                  </div>

                  <p className="mt-2 text-sm font-extrabold leading-snug text-white">
                    你雖然分散在 3 家券商買了 {metrics.holdings.length} 檔股票，但其實有{' '}
                    <span className="text-rose-400">{metrics.aiChainPct}%</span> 壓在同一條 AI 供應鏈！
                  </p>

                  {/* 連動進度條 */}
                  <div className="mt-3">
                    <div className="mb-1 flex justify-between font-num text-[11px]">
                      <span className="font-bold text-rose-300">AI 伺服器 / 半導體連動 {metrics.aiChainPct}%</span>
                      <span className="text-sky-300">防禦 / 航運 {100 - metrics.aiChainPct}%</span>
                    </div>
                    <div className="flex h-3 w-full overflow-hidden rounded-full bg-slate-800">
                      <div
                        className="bg-gradient-to-r from-amber-500 to-rose-500 transition-all duration-300"
                        style={{ width: `${metrics.aiChainPct}%` }}
                      />
                      <div
                        className="bg-sky-500/80 transition-all duration-300"
                        style={{ width: `${100 - metrics.aiChainPct}%` }}
                      />
                    </div>
                  </div>

                  {/* 跨券商分佈（精確加總 100%） */}
                  <div className="mt-3 grid grid-cols-3 gap-1.5 text-center font-num text-[10.5px]">
                    {(() => {
                      const entries = Object.entries(metrics.brokerTotals);
                      let acc = 0;
                      return entries.map(([broker, val], idx) => {
                        const pct =
                          metrics.totalValue <= 0
                            ? 0
                            : idx === entries.length - 1
                            ? Math.max(0, 100 - acc)
                            : Math.round((val / metrics.totalValue) * 100);
                        acc += pct;
                        return (
                          <div key={broker} className="rounded-xl border border-slate-800 bg-slate-950/70 py-1.5">
                            <div className="text-slate-400">{broker}券商</div>
                            <div className="font-bold text-white">{pct}%</div>
                          </div>
                        );
                      });
                    })()}
                  </div>
                </div>

                {/* 大盤壓力測試互動滑桿 */}
                <div className="rounded-2xl border border-slate-800 bg-[#0f1629] p-4">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-xs font-extrabold text-amber-300">
                      <Gauge className="h-4 w-4" />
                      大盤情境壓力測試（即時試算）
                    </span>
                    <span className="font-num text-xs font-bold text-slate-300">
                      台股 {marketShockPct >= 0 ? '+' : ''}
                      {marketShockPct}%
                    </span>
                  </div>

                  <div className="mt-3 rounded-xl border border-slate-800 bg-slate-950/80 p-3 text-center font-num">
                    <div className="text-[11px] text-slate-400">
                      若台股單週波動{' '}
                      <strong className="text-white">
                        {marketShockPct >= 0 ? '+' : ''}
                        {marketShockPct}%
                      </strong>
                      ，你的這包持股預估連動：
                    </div>
                    <div
                      className={`mt-1 text-2xl font-black ${
                        stressPct >= 0 ? 'text-rose-400' : 'text-emerald-400'
                      }`}
                    >
                      {stressPct >= 0 ? '+' : ''}
                      {stressPct}%
                    </div>
                    <div
                      className={`mt-0.5 text-sm font-bold ${
                        stressAmount >= 0 ? 'text-rose-300' : 'text-emerald-300'
                      }`}
                    >
                      約 {formatCurrency(stressAmount, privacyMode, true)}
                    </div>
                  </div>

                  <div className="mt-3">
                    <input
                      type="range"
                      min={-10}
                      max={10}
                      step={1}
                      value={marketShockPct}
                      onChange={(e) => setMarketShockPct(Number(e.target.value))}
                      className="fintech-slider w-full cursor-pointer"
                    />
                    <div className="mt-1.5 flex justify-between font-num text-[10px] text-slate-500">
                      <span>急跌 -10%</span>
                      <span>回檔 -5%</span>
                      <span>0%</span>
                      <span>反彈 +5%</span>
                      <span>急漲 +10%</span>
                    </div>
                  </div>
                </div>

                {/* ⭐ 總經 / 個股時事衝擊翻譯機（合規版：曝險佔比 × 傳導路徑） */}
                <div className="rounded-2xl border border-slate-800 bg-[#0f1629] p-4">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-xs font-extrabold text-sky-300">
                      <Newspaper className="h-4 w-4" />
                      今日時事對「我的持倉」衝擊翻譯機
                    </span>
                    <span className="text-[10px] text-slate-400">合規傳導分析</span>
                  </div>

                  {/* 新聞事件切換晶片 */}
                  <div className="mt-2.5 flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
                    {MACRO_NEWS_EVENTS.map((ev) => (
                      <button
                        key={ev.id}
                        onClick={() => setSelectedNewsId(ev.id)}
                        className={`shrink-0 rounded-xl border px-2.5 py-1.5 text-[11px] font-bold transition cursor-pointer ${
                          selectedNewsId === ev.id
                            ? 'border-sky-400 bg-sky-500/20 text-sky-200'
                            : 'border-slate-800 bg-slate-950 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        #{ev.tag}
                      </button>
                    ))}
                  </div>

                  {/* 選中新聞與曝險翻譯 */}
                  <div className="mt-2.5 rounded-xl border border-slate-800 bg-slate-950/75 p-3">
                    <div className="text-xs font-extrabold leading-snug text-white">
                      {selectedNews.headline}
                    </div>
                    <div className="mt-1 flex items-center justify-between text-[10px] text-slate-500">
                      <span>來源：{selectedNews.source}</span>
                      <span>{selectedNews.timeAgo}</span>
                    </div>

                    <div className="mt-2.5 rounded-lg bg-sky-950/40 px-2.5 py-2 text-[11px] leading-relaxed text-sky-100">
                      <strong>對你的曝險翻譯：</strong>直接牽動你{' '}
                      <strong className="text-amber-300">
                        {newsAnalysis.affectedCount} / {metrics.holdings.length} 檔（佔部位 {newsAnalysis.affectedWeight}%）
                      </strong>
                      。{selectedNews.overallPath}
                    </div>

                    <div className="mt-2.5 space-y-1.5">
                      {newsAnalysis.rows
                        .filter((r) => r.impact.direction !== 'neutral')
                        .map(({ holding, impact }) => {
                          const isBenefit = impact.direction === 'benefit';
                          return (
                            <div
                              key={holding.code}
                              onClick={() => handleSelectHex(holding.code)}
                              className="cursor-pointer rounded-lg border border-slate-800/80 bg-slate-900/70 px-2.5 py-2 transition hover:border-slate-600"
                            >
                              <div className="flex items-center justify-between text-[11px]">
                                <span className="font-bold text-white">
                                  {holding.code} {holding.name}{' '}
                                  <span className="font-normal text-slate-400">(佔{Math.round(holding.weightPct)}%)</span>
                                </span>
                                <span
                                  className={`inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[10px] font-bold ${
                                    isBenefit
                                      ? 'bg-rose-500/20 text-rose-300'
                                      : 'bg-emerald-500/20 text-emerald-300'
                                  }`}
                                >
                                  {isBenefit ? (
                                    <TrendingUp className="h-3 w-3" />
                                  ) : (
                                    <TrendingDown className="h-3 w-3" />
                                  )}
                                  {isBenefit ? '歷史正向傳導' : '歷史承壓族群'}
                                </span>
                              </div>
                              <p className="mt-1 text-[10.5px] text-slate-400">{impact.path}</p>
                            </div>
                          );
                        })}
                    </div>

                    <div className="mt-2 text-[9.5px] text-slate-500">
                      ※ 僅呈現產業連動曝險與歷史傳導路徑，絕不提供個股買賣建議。
                    </div>
                  </div>
                </div>
              </>
            )}

            {/* ================= TAB 3：2 秒微調清單 × AI 持股人格 × Pitch 小抄 ================= */}
            {activeTab === 'portfolio' && (
              <>
                {/* AI 承諾層持股人格卡（可匿名分享同學會） */}
                <div className="rounded-2xl border border-indigo-500/40 bg-gradient-to-br from-indigo-950/50 via-[#10172d] to-amber-950/25 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="rounded bg-indigo-500/25 px-2 py-0.5 text-[10px] font-bold text-indigo-200">
                        AI 承諾層持股人格診斷
                      </span>
                      <h3 className="mt-1.5 text-lg font-black text-white">「{metrics.personaTitle}」</h3>
                      <div className="text-[11px] font-semibold text-amber-300">{metrics.personaTag}</div>
                    </div>
                    <button
                      onClick={() => setShareOpen(true)}
                      className="flex shrink-0 items-center gap-1 rounded-xl bg-amber-500 px-2.5 py-2 text-[11px] font-extrabold text-slate-950 shadow cursor-pointer"
                    >
                      <Share2 className="h-3.5 w-3.5" />
                      匿名分享
                    </button>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-slate-300">{metrics.personaInsight}</p>
                </div>

                {/* 2 秒微調跨券商持股清單 */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between px-1">
                    <span className="text-xs font-extrabold text-white">
                      跨券商 2 秒快調（滑桿／日期／語音即時連動）
                    </span>
                    <button
                      onClick={handleResetDemo}
                      className="flex items-center gap-1 text-[10.5px] text-slate-400 hover:text-white cursor-pointer"
                    >
                      <RotateCcw className="h-3 w-3" />
                      重置範例
                    </button>
                  </div>

                  {/* 快捷語音示範條（點擊立即開啟緯創並帶入或讓用戶展示語音） */}
                  <button
                    onClick={() => {
                      handleVoiceApply('3231', 4, 115, '緯創 115 塊買 4 張');
                      setSelectedCode('3231');
                      setSheetOpen(true);
                    }}
                    className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-amber-400/45 bg-amber-500/12 px-3 py-2 text-[11px] font-extrabold text-amber-200 transition hover:bg-amber-500/20 cursor-pointer"
                  >
                    <Mic className="h-3.5 w-3.5 text-amber-400" />
                    一鍵模擬語音更新：「緯創 115 塊買 4 張」並展開五層成本尺
                  </button>

                  {metrics.holdings.map((h) => (
                    <div
                      key={h.code}
                      className="rounded-2xl border border-slate-800 bg-[#0f1629] p-3 transition hover:border-slate-700"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div onClick={() => handleSelectHex(h.code)} className="cursor-pointer">
                          <div className="flex items-center gap-1.5">
                            <span className="font-num text-sm font-extrabold text-white">{h.code}</span>
                            <span className="text-sm font-bold text-slate-100">{h.name}</span>
                            <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[9.5px] text-slate-300">
                              {h.broker}
                            </span>
                            <span className="rounded bg-amber-500/15 px-1.5 py-0.5 font-num text-[9.5px] font-bold text-amber-300">
                              {Math.round(h.weightPct)}%
                            </span>
                          </div>
                          <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 font-num text-[11px] text-slate-400">
                            <span>{h.lots} 張</span>
                            <span>現價 {h.price}</span>
                            <span>
                              {h.userCost !== null ? (
                                <>
                                  成本 <strong className="text-slate-200">{h.userCost}</strong>
                                </>
                              ) : (
                                <span className="font-bold text-amber-300">⚡ 未填成本（點看座標）</span>
                              )}
                            </span>
                          </div>
                        </div>

                        {/* 2 秒微調按鈕群 */}
                        <div className="flex shrink-0 items-center gap-1">
                          <button
                            onClick={() => handleUpdateLots(h.code, h.lots < 1 ? -0.1 : -1)}
                            className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700 cursor-pointer"
                            title="減碼"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={() => handleUpdateLots(h.code, h.lots < 1 ? 0.1 : 1)}
                            className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700 cursor-pointer"
                            title="加碼"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={() => handleClearPosition(h.code)}
                            className="flex h-7 w-7 items-center justify-center rounded-lg border border-rose-500/35 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20 cursor-pointer"
                            title="已出清"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* 底部快速比對：波段高手 / 隔日沖均價 / 開五層成本尺 */}
                      <div className="mt-2 flex items-center justify-between border-t border-slate-800/80 pt-2 text-[10.5px]">
                        <span className="font-num text-slate-400">
                          高手 <strong className="text-emerald-300">{h.costs.swingAvg}</strong> · 外資{' '}
                          <strong className="text-sky-300">{h.costs.instAvg}</strong> · 隔日沖{' '}
                          <strong className="text-rose-300">{h.costs.dayTraderAvg}</strong>
                        </span>
                        <button
                          onClick={() => handleSelectHex(h.code)}
                          className="shrink-0 font-bold text-indigo-300 hover:text-indigo-200 cursor-pointer"
                        >
                          五層成本尺 →
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {/* 收合式 Pitch 7 題考官提詞卡 + 券商 API 三階段策略 */}
                <PitchGuidePanel
                  csatRate={telemetry.csatRate}
                  helpfulCount={telemetry.helpfulCount}
                  vagueCount={telemetry.vagueCount}
                />
              </>
            )}

            {/* 合規頁尾聲明 */}
            <div className="pb-2 pt-1 text-center text-[9.5px] leading-relaxed text-slate-500">
              ※ 分點隔日沖均價依當日分點買超加權計算；法人／波段／ETF 成本為近 20–60 日買超區間加權推估（模擬資料）。分點資料須依合法授權取得，統計歸類僅供客觀風險對照，不構成任何買賣建議。
            </div>
          </main>
        )}

        {/* 手機底部高質感玻璃 3-Tab 導覽列（僅實驗組 B 顯示） */}
        {experimentMode === 'B' && (
          <nav className="sticky bottom-0 z-30 border-t border-white/10 bg-[#070c18]/92 px-2.5 py-2 backdrop-blur-xl">
            <div className="grid grid-cols-3 gap-1.5 text-[10.5px] font-bold">
              <button
                onClick={() => setActiveTab('radar')}
                className={`relative flex flex-col items-center gap-0.5 rounded-2xl py-1.5 transition cursor-pointer ${
                  activeTab === 'radar'
                    ? 'bg-gradient-to-b from-amber-500/20 to-amber-500/5 text-amber-300 ring-1 ring-amber-400/30'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {activeTab === 'radar' && (
                  <span className="absolute top-0 h-0.5 w-8 rounded-full bg-amber-400" />
                )}
                <div className="flex items-center gap-0.5">
                  {radarDimension === 'branch' ? (
                    <Crosshair className="h-4 w-4" />
                  ) : (
                    <Landmark className="h-4 w-4" />
                  )}
                </div>
                <span>聰明錢雷達</span>
              </button>

              <button
                onClick={() => setActiveTab('stress')}
                className={`relative flex flex-col items-center gap-0.5 rounded-2xl py-1.5 transition cursor-pointer ${
                  activeTab === 'stress'
                    ? 'bg-gradient-to-b from-sky-500/20 to-sky-500/5 text-sky-300 ring-1 ring-sky-400/30'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {activeTab === 'stress' && (
                  <span className="absolute top-0 h-0.5 w-8 rounded-full bg-sky-400" />
                )}
                <Activity className="h-4 w-4" />
                <span>時事 × 壓測</span>
              </button>

              <button
                onClick={() => setActiveTab('portfolio')}
                className={`relative flex flex-col items-center gap-0.5 rounded-2xl py-1.5 transition cursor-pointer ${
                  activeTab === 'portfolio'
                    ? 'bg-gradient-to-b from-indigo-500/20 to-indigo-500/5 text-indigo-300 ring-1 ring-indigo-400/30'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {activeTab === 'portfolio' && (
                  <span className="absolute top-0 h-0.5 w-8 rounded-full bg-indigo-400" />
                )}
                <Sparkles className="h-4 w-4" />
                <span>部位與 Pitch</span>
              </button>
            </div>
          </nav>
        )}

        {/* 個股承諾層抽屜（五層成本座標尺 + 3 種 1 秒輸入 + 分點狙擊/ETF明細 + 合規焦慮沙盤） */}
        <StockDetailSheet
          holding={sheetOpen ? activeHolding : null}
          allHoldings={metrics.holdings}
          totalValue={metrics.totalValue}
          aiChainPct={metrics.aiChainPct}
          weightedBeta={metrics.weightedBeta}
          privacyMode={privacyMode}
          initialDimension={radarDimension}
          initialBranchCamp={branchCamp}
          onClose={() => setSheetOpen(false)}
          onUpdateLots={handleUpdateLots}
          onClearPosition={handleClearPosition}
          onUpdateCost={handleUpdateCost}
          onVoiceApply={handleVoiceApply}
          onOpenPaywall={handleOpenPaywall}
        />

        {/* 3 秒零壓匯入彈窗 */}
        <OnboardingModal
          open={onboardingOpen}
          privacyMode={privacyMode}
          onTogglePrivacy={() => setPrivacyMode((v) => !v)}
          onCompleteImport={(mode) => {
            setOnboardingOpen(false);
            setExperimentMode('B');
            setActiveTab('radar');
            showToast(
              mode === 'email'
                ? '✉️ Gmail 自動轉寄同步成功！日後買賣張數、均價與手續費全自動更新'
                : mode === 'screenshot'
                ? '🎉 端側安全匯入 6 檔持股！點擊任一六角格對照五層聰明錢成本'
                : '已載入上班族 6 檔跨券商範例庫存！'
            );
          }}
          onClose={() => setOnboardingOpen(false)}
        />

        {/* 結果導向情境付費牆 Modal（支援 A/B 文案切換） */}
        <PaywallModal
          open={paywallOpen}
          triggerStock={paywallStock}
          onClose={() => setPaywallOpen(false)}
          onStartTrial={() => {
            setIsProTrial(true);
            setPaywallOpen(false);
            sendTelemetry('pro_trial', paywallStock);
            showToast('👑 已啟用 7 天 PRO 體驗！15 大隔日沖分點與歷史回測已解鎖');
          }}
        />

        {/* 匿名分享同學會人格卡 Modal */}
        <SharePersonaModal
          open={shareOpen}
          personaTitle={metrics.personaTitle}
          personaTag={metrics.personaTag}
          personaInsight={metrics.personaInsight}
          aiChainPct={metrics.aiChainPct}
          aboveWhalePct={metrics.aboveWhalePct}
          weightedBeta={metrics.weightedBeta}
          onClose={() => setShareOpen(false)}
        />
      </div>
    </div>
  );
}
