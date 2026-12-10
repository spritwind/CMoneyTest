import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  Flame,
  Landmark,
  Lock,
  Minus,
  Plus,
  ShieldAlert,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { formatCurrency, type HoldingItem } from '../data/portfolioData';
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
  onClose: () => void;
  onUpdateLots: (code: string, delta: number) => void;
  onClearPosition: (code: string) => void;
  onUpdateCost: (code: string, newCost: number) => void;
  onOpenPaywall: (triggerStock: string) => void;
}

type SandboxQuestion = 'average_down' | 'trim_half' | 'tomorrow_watch' | null;

export default function StockDetailSheet({
  holding,
  allHoldings,
  totalValue,
  aiChainPct,
  weightedBeta,
  privacyMode,
  initialDimension,
  onClose,
  onUpdateLots,
  onClearPosition,
  onUpdateCost,
  onOpenPaywall,
}: StockDetailSheetProps) {
  const [flowTab, setFlowTab] = useState<RadarDimension>(initialDimension);
  const [costInput, setCostInput] = useState<string>('');
  const [editingCost, setEditingCost] = useState(false);
  const [activeQuestion, setActiveQuestion] = useState<SandboxQuestion>(null);

  useEffect(() => {
    setFlowTab(initialDimension);
    setEditingCost(false);
    setActiveQuestion(null);
    setCostInput('');
  }, [holding?.code, initialDimension]);

  if (!holding) return null;

  // 計算 4 層聰明錢推估成本座標尺範圍
  const costPoints = [
    { key: 'daytrader', label: '隔日沖均價', short: '隔日沖', value: holding.costs.dayTraderAvg, color: 'bg-amber-400 text-amber-300 border-amber-400' },
    { key: 'etf', label: '主被動ETF均價', short: 'ETF', value: holding.costs.etfAvg, color: 'bg-sky-400 text-sky-300 border-sky-400' },
    { key: 'inst', label: '法人60日均價', short: '法人', value: holding.costs.instAvg, color: 'bg-violet-400 text-violet-300 border-violet-400' },
    { key: 'retail', label: '散戶融資均價', short: '散戶', value: holding.costs.retailAvg, color: 'bg-slate-400 text-slate-300 border-slate-400' },
  ];

  const allVals = [
    ...costPoints.map((c) => c.value),
    holding.price,
    ...(holding.userCost !== null ? [holding.userCost] : []),
  ];
  const minVal = Math.min(...allVals) * 0.985;
  const maxVal = Math.max(...allVals) * 1.015;
  const toPercent = (v: number) => Math.max(4, Math.min(96, ((v - minVal) / (maxVal - minVal || 1)) * 100));

  const saveCost = (valStr?: string) => {
    const num = Number(valStr ?? costInput);
    if (!Number.isNaN(num) && num > 0) {
      onUpdateCost(holding.code, Number(num.toFixed(2)));
      setEditingCost(false);
      setCostInput('');
    }
  };

  // 與隔日沖／法人成本差距計算
  const diffVsDayTraderPct =
    holding.userCost !== null
      ? (((holding.userCost - holding.costs.dayTraderAvg) / holding.costs.dayTraderAvg) * 100).toFixed(1)
      : null;
  const diffVsInstPct =
    holding.userCost !== null
      ? (((holding.userCost - holding.costs.instAvg) / holding.costs.instAvg) * 100).toFixed(1)
      : null;

  // 合規版焦慮沙盤即時試算（純數學與歷史統計，絕不輸出買賣明牌）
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
              ? `仍高於今日隔日沖分點均價 ${holding.costs.dayTraderAvg}；且過去 ${holding.dayTraderHistory.samples} 次同型隔日沖結構，次日開高走低機率達 ${holding.dayTraderHistory.pullbackProb}%。`
              : `已低於今日隔日沖分點均價 ${holding.costs.dayTraderAvg}，成本相對具備緩衝。`}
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
          • <strong>下檔籌碼觀察區</strong>：法人推估成本 {holding.costs.instAvg} ／ 近期支撐 {holding.supportPrice}；若量縮守穩代表長線籌碼尚未鬆動。
        </p>
        <div className="mt-2 text-[10px] text-slate-400">
          ※ 本分析為客觀歷史分點數據整理，不構成投資建議。
        </div>
      </div>
    );
  };

  const flows = flowTab === 'inst_etf' ? holding.instEtfFlows : holding.dayTraderFlows;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 backdrop-blur-xs sm:items-center sm:p-4">
      <div className="max-h-[90vh] w-full max-w-[430px] overflow-y-auto rounded-t-3xl border border-slate-700/80 bg-[#0d1425] p-4 pb-6 shadow-2xl sm:rounded-3xl">
        {/* 頂部把手與標題 */}
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-slate-700 sm:hidden" />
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

        {/* ⭐ 核心誘餌區：4 大聰明錢成本座標尺（誘發用戶主動更新真實進出成本！） */}
        <div className="mt-4 rounded-2xl border border-amber-500/35 bg-gradient-to-br from-slate-900 via-[#111930] to-amber-950/20 p-3.5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="flex items-center gap-1.5 text-xs font-bold text-amber-300">
                <Sparkles className="h-3.5 w-3.5" />
                四大聰明錢成本座標尺
              </div>
              <div className="text-[10px] text-slate-400">
                隔日沖 × 主被動 ETF × 法人 × 散戶推估均價 vs 你的站位
              </div>
            </div>

            <button
              onClick={() => {
                setEditingCost((v) => !v);
                setCostInput(holding.userCost !== null ? String(holding.userCost) : String(holding.price));
              }}
              className="rounded-lg border border-amber-400/50 bg-amber-500/15 px-2.5 py-1 text-[11px] font-bold text-amber-200 hover:bg-amber-500/25 cursor-pointer"
            >
              {holding.userCost === null ? '⚡ 補填我的成本' : '更新成本'}
            </button>
          </div>

          {/* 快速輸入 / 更新我的成本（支援 1 鍵範例填入，Demo 超順手！） */}
          {(editingCost || holding.userCost === null) && (
            <div className="mt-2.5 rounded-xl border border-amber-400/30 bg-slate-950/80 p-2.5">
              <div className="mb-1.5 text-[11px] font-semibold text-amber-200">
                {holding.userCost === null
                  ? '填入你的均價，1 秒看你是「跟大戶同車」還是「幫隔日沖抬轎」：'
                  : '更新你的最新進場均價（加減碼後同步校準站位）：'}
              </div>
              <div className="flex items-center gap-1.5">
                <input
                  type="number"
                  step="0.5"
                  value={costInput}
                  onChange={(e) => setCostInput(e.target.value)}
                  placeholder={`輸入均價 (現價 ${holding.price})`}
                  className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 font-num text-xs text-white focus:border-amber-400 focus:outline-none"
                />
                <button
                  onClick={() => saveCost()}
                  className="shrink-0 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-extrabold text-slate-950 hover:bg-amber-400 cursor-pointer"
                >
                  確認
                </button>
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5 text-[10px]">
                <span className="text-slate-400">快速試算：</span>
                <button
                  onClick={() => saveCost(String(Number((holding.costs.instAvg * 0.985).toFixed(1))))}
                  className="rounded-md bg-slate-800 px-2 py-0.5 text-sky-300 hover:bg-slate-700 cursor-pointer"
                >
                  低於法人 ({Number((holding.costs.instAvg * 0.985).toFixed(1))})
                </button>
                <button
                  onClick={() => saveCost(String(Number((holding.costs.retailAvg * 1.015).toFixed(1))))}
                  className="rounded-md bg-slate-800 px-2 py-0.5 text-rose-300 hover:bg-slate-700 cursor-pointer"
                >
                  追高套牢 ({Number((holding.costs.retailAvg * 1.015).toFixed(1))})
                </button>
              </div>
            </div>
          )}

          {/* 橫軸視覺化座標尺 */}
          <div className="relative mb-2 mt-5 px-1">
            <div className="h-2 w-full rounded-full bg-gradient-to-r from-sky-900/80 via-slate-700 to-rose-900/80" />
            {/* 現價刻度 */}
            <div
              className="absolute -top-3.5 -translate-x-1/2 text-center"
              style={{ left: `${toPercent(holding.price)}%` }}
            >
              <div className="mx-auto h-5 w-0.5 bg-white/80" />
            </div>

            {/* 四大主力標記點 */}
            {costPoints.map((pt) => (
              <div
                key={pt.key}
                className="absolute top-0 -translate-x-1/2"
                style={{ left: `${toPercent(pt.value)}%` }}
                title={`${pt.label}: ${pt.value}`}
              >
                <div className={`h-2.5 w-2.5 -translate-y-0.5 rounded-full border border-slate-950 ${pt.color.split(' ')[0]}`} />
              </div>
            ))}

            {/* 你的成本大釘針 */}
            {holding.userCost !== null && (
              <div
                className="absolute -top-5 -translate-x-1/2"
                style={{ left: `${toPercent(holding.userCost)}%` }}
              >
                <span className="rounded bg-white px-1.5 py-0.5 font-num text-[9.5px] font-extrabold text-slate-950 shadow">
                  我 {holding.userCost}
                </span>
              </div>
            )}
          </div>

          {/* 四大推估成本數據格 */}
          <div className="mt-3 grid grid-cols-2 gap-1.5 font-num text-[11px]">
            {costPoints.map((pt) => {
              const userHigher = holding.userCost !== null && holding.userCost > pt.value;
              return (
                <div
                  key={pt.key}
                  className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-950/70 px-2.5 py-1.5"
                >
                  <span className="flex items-center gap-1.5 text-slate-300">
                    <span className={`h-2 w-2 rounded-full ${pt.color.split(' ')[0]}`} />
                    {pt.label}
                  </span>
                  <span className={`font-bold ${userHigher ? 'text-rose-300' : 'text-emerald-300'}`}>
                    {pt.value}
                  </span>
                </div>
              );
            })}
          </div>

          {/* AI 成本站位白話解讀 */}
          {holding.userCost !== null && (
            <div className="mt-2.5 rounded-xl bg-slate-950/75 px-3 py-2 text-[11px] leading-relaxed text-slate-200">
              {Number(diffVsDayTraderPct) > 2 ? (
                <span>
                  ⚠️ 你的均價高於今日隔日沖分點成本{' '}
                  <strong className="text-amber-300">+{diffVsDayTraderPct}%</strong>、高於法人推估均價{' '}
                  <strong className="text-rose-300">{Number(diffVsInstPct) >= 0 ? '+' : ''}{diffVsInstPct}%</strong>。明日若開高至{' '}
                  <strong className="text-white">
                    {holding.dayTraderDumpZone[0]}–{holding.dayTraderDumpZone[1]}
                  </strong>
                  ，隔日沖分點將搶先進入獲利調節區。
                </span>
              ) : (
                <span>
                  ✅ 你的成本站位優異（相對法人推估均價{' '}
                  <strong className="text-emerald-300">{diffVsInstPct}%</strong>），具備較厚成本保護墊，較不易被隔日沖洗盤震出場。
                </span>
              )}
            </div>
          )}

          <div className="mt-2 text-[9.5px] text-slate-500">
            ※ 隔日沖／ETF／法人／散戶成本均為依合法授權公開籌碼推估之加權均價估值，非精確持倉成本。
          </div>
        </div>

        {/* 雙維度明細：誰在動這檔（隔日沖分點 vs 法人與主被動ETF） */}
        <div className="mt-3.5 rounded-2xl border border-slate-800 bg-slate-900/60 p-3">
          <div className="mb-2.5 grid grid-cols-2 gap-1 rounded-xl bg-slate-950 p-1 text-[11px] font-bold">
            <button
              onClick={() => setFlowTab('daytrader')}
              className={`flex items-center justify-center gap-1 rounded-lg py-1.5 cursor-pointer ${
                flowTab === 'daytrader' ? 'bg-amber-500/20 text-amber-200' : 'text-slate-400'
              }`}
            >
              <Flame className="h-3.5 w-3.5" />
              隔日沖分點 ({holding.dayTraderRatioPct}%)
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

          {/* 情境式付費牆 CTA */}
          <button
            onClick={() => onOpenPaywall(`${holding.code} ${holding.name}`)}
            className="mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-500/10 py-2 text-[11px] font-bold text-amber-300 hover:bg-amber-500/20 cursor-pointer"
          >
            <Lock className="h-3.5 w-3.5" />
            查看 15 大隔日沖分點歷史回測與明日倒貨預警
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
