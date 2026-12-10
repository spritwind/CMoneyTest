import { useState } from 'react';
import { Crosshair, Eye, Landmark, Sparkles } from 'lucide-react';
import {
  BRANCH_CAMP_META,
  BRANCH_CAMP_SOURCES,
  INST_ETF_SOURCES,
  type BranchCamp,
  type HoldingItem,
} from '../data/portfolioData';

export type RadarDimension = 'inst_etf' | 'branch';

interface EnrichedHolding extends HoldingItem {
  marketValue: number;
  weightPct: number;
  pnlAmount: number | null;
  pnlPct: number | null;
}

interface HexFlowRadarProps {
  holdings: EnrichedHolding[];
  dimension: RadarDimension;
  branchCamp: BranchCamp;
  onDimensionChange: (dim: RadarDimension) => void;
  onBranchCampChange: (camp: BranchCamp) => void;
  selectedCode: string | null;
  onSelectStock: (code: string) => void;
}

function hexPoints(cx: number, cy: number, r: number): string {
  const pts: string[] = [];
  for (let i = 0; i < 6; i++) {
    const angle = (Math.PI / 180) * (60 * i - 30);
    pts.push(`${(cx + r * Math.cos(angle)).toFixed(1)},${(cy + r * Math.sin(angle)).toFixed(1)}`);
  }
  return pts.join(' ');
}

const HEX_SLOTS = [
  { x: 112, y: 146 },
  { x: 190, y: 146 },
  { x: 268, y: 146 },
  { x: 151, y: 214 },
  { x: 229, y: 214 },
  { x: 73, y: 214 },
];

const MARKET_NOISE_HEXES = [
  { x: 34, y: 146, name: '聯發科', net: '-14億' },
  { x: 346, y: 146, name: '智邦', net: '+10億' },
  { x: 307, y: 214, name: '創意', net: '-18億' },
  { x: 34, y: 214, name: '欣興', net: '-17億' },
  { x: 112, y: 278, name: '世芯', net: '+1.3億' },
  { x: 190, y: 278, name: '日月光', net: '+2.6億' },
  { x: 268, y: 278, name: '南亞科', net: '-1.1億' },
];

const CAMP_ORDER: BranchCamp[] = ['daytrader', 'swing', 'foreign_branch', 'retail_margin'];

export default function HexFlowRadar({
  holdings,
  dimension,
  branchCamp,
  onDimensionChange,
  onBranchCampChange,
  selectedCode,
  onSelectStock,
}: HexFlowRadarProps) {
  const [showMarketNoise, setShowMarketNoise] = useState(false);

  const sources = dimension === 'inst_etf' ? INST_ETF_SOURCES : BRANCH_CAMP_SOURCES[branchCamp];
  const campMeta = BRANCH_CAMP_META[branchCamp];
  const topSources = sources.filter((s) => s.position === 'top');
  const bottomSources = sources.filter((s) => s.position === 'bottom');

  const sourceCoords = new Map<string, { x: number; y: number; position: 'top' | 'bottom' }>();
  topSources.forEach((s, idx) => {
    const x = topSources.length === 3 ? 68 + idx * 122 : 60 + idx * 90;
    sourceCoords.set(s.id, { x, y: 36, position: 'top' });
  });
  bottomSources.forEach((s, idx) => {
    const count = bottomSources.length;
    const step = count === 4 ? 92 : 122;
    const start = count === 4 ? 52 : 68;
    sourceCoords.set(s.id, { x: start + idx * step, y: 318, position: 'bottom' });
  });

  const positionedHoldings = holdings.slice(0, 6).map((h, idx) => ({
    ...h,
    pos: HEX_SLOTS[idx] || { x: 190, y: 180 },
  }));

  const holdingByCode = new Map(positionedHoldings.map((h) => [h.code, h]));

  const beams: Array<{
    key: string;
    from: { x: number; y: number; position: 'top' | 'bottom' };
    to: { x: number; y: number };
    amountYi: number;
    code: string;
  }> = [];

  positionedHoldings.forEach((h) => {
    const flows = dimension === 'inst_etf' ? h.instEtfFlows : h.branchFlows[branchCamp];
    flows.forEach((f, idx) => {
      const src = sourceCoords.get(f.sourceId);
      if (!src) return;
      beams.push({
        key: `${h.code}-${f.sourceId}-${idx}`,
        from: src,
        to: h.pos,
        amountYi: f.amountYi,
        code: h.code,
      });
    });
  });

  const activeHolding = selectedCode ? holdingByCode.get(selectedCode) : null;
  const inflowColor = dimension === 'inst_etf' ? '#ef4444' : campMeta.beamColorIn;

  return (
    <div className="rounded-2xl border border-slate-800/90 bg-[#0b1120] p-3 shadow-2xl">
      {/* 升級 2：頂部一鍵雙維度 Segmented Switch */}
      <div className="mb-2 flex items-center justify-between gap-2">
        <div className="grid flex-1 grid-cols-2 rounded-xl border border-slate-800 bg-slate-950/90 p-1 text-[11px] font-bold">
          <button
            onClick={() => onDimensionChange('inst_etf')}
            className={`flex items-center justify-center gap-1 rounded-lg py-1.5 transition cursor-pointer ${
              dimension === 'inst_etf'
                ? 'bg-gradient-to-r from-sky-500/25 to-indigo-500/25 text-sky-200 ring-1 ring-sky-400/40'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Landmark className="h-3.5 w-3.5" />
            法人 / ETF 維度
          </button>
          <button
            onClick={() => onDimensionChange('branch')}
            className={`flex items-center justify-center gap-1 rounded-lg py-1.5 transition cursor-pointer ${
              dimension === 'branch'
                ? 'bg-gradient-to-r from-amber-500/25 to-rose-500/25 text-amber-200 ring-1 ring-amber-400/50'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Crosshair className="h-3.5 w-3.5" />
            分點狙擊維度
          </button>
        </div>

        <button
          onClick={() => setShowMarketNoise((v) => !v)}
          className={`flex shrink-0 items-center gap-1 rounded-xl border px-2 py-2 text-[10px] font-semibold transition cursor-pointer ${
            showMarketNoise
              ? 'border-indigo-400/50 bg-indigo-500/15 text-indigo-200'
              : 'border-slate-800 bg-slate-900 text-slate-400 hover:text-slate-200'
          }`}
          title="對比：全市場雜訊 vs 只聚焦我的真實持股"
        >
          <Eye className="h-3 w-3" />
          {showMarketNoise ? '全市場' : '對比市場'}
        </button>
      </div>

      {/* 分點狙擊維度專屬：4 大分點陣營篩選標籤＋勝率/成本情報條 */}
      {dimension === 'branch' && (
        <div className="mb-2 space-y-1.5">
          <div className="grid grid-cols-4 gap-1 text-[10px] font-bold">
            {CAMP_ORDER.map((camp) => {
              const m = BRANCH_CAMP_META[camp];
              const active = branchCamp === camp;
              return (
                <button
                  key={camp}
                  onClick={() => onBranchCampChange(camp)}
                  className={`rounded-lg border px-1 py-1.5 text-center transition cursor-pointer ${
                    active
                      ? m.activePill
                      : 'border-slate-800 bg-slate-950/70 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {m.label.slice(0, 2)} {m.shortLabel}
                </button>
              );
            })}
          </div>
          <div className="rounded-xl border border-slate-800/90 bg-slate-950/75 px-2.5 py-1.5 text-[10.5px] leading-snug">
            <div className={`font-bold ${campMeta.accentText}`}>{campMeta.summaryTitle}</div>
            <div className="mt-0.5 text-slate-300">{campMeta.summaryDetail}</div>
          </div>
        </div>
      )}

      {/* 維度說明 + 乾淨圖例（置於畫布外上方，永不遮擋節點） */}
      <div className="mb-1.5 flex flex-wrap items-center justify-between gap-1 px-1 text-[10px] text-slate-400">
        <span>
          {dimension === 'inst_etf'
            ? '上：三大法人｜中：你的持股｜下：主/被動 ETF'
            : `目前追蹤：${campMeta.label}進出與推估均價`}
        </span>
        <div className="flex items-center gap-2 text-[9.5px] text-slate-300">
          <span className="flex items-center gap-1">
            <span
              className="h-1.5 w-2.5 rounded-full"
              style={{ backgroundColor: inflowColor }}
            />
            {dimension === 'branch' && branchCamp === 'daytrader' ? '隔日沖卡位' : '買超建倉'}
          </span>
          <span className="flex items-center gap-1">
            <span className="h-1.5 w-2.5 rounded-full bg-emerald-400" />
            賣超調節
          </span>
        </div>
      </div>

      {/* 核心 SVG 動態光束蜂巢畫布 */}
      <div className="relative overflow-hidden rounded-xl border border-slate-800/80 bg-[radial-gradient(circle_at_50%_50%,#141e38_0%,#080d1a_75%)]">
        <svg viewBox="0 0 380 356" className="block h-auto w-full select-none">
          <defs>
            <filter id="glowBeam" x="-40%" y="-40%" width="180%" height="180%">
              <feGaussianBlur stdDeviation="2.4" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {showMarketNoise &&
            MARKET_NOISE_HEXES.map((m) => (
              <g key={m.name} opacity="0.26">
                <polygon points={hexPoints(m.x, m.y, 32)} fill="#0f172a" stroke="#334155" strokeWidth="1" />
                <text x={m.x} y={m.y - 2} textAnchor="middle" fill="#64748b" fontSize="8.5" fontWeight="600">
                  {m.name}
                </text>
                <text x={m.x} y={m.y + 10} textAnchor="middle" fill="#475569" fontSize="7.5">
                  {m.net}
                </text>
              </g>
            ))}

          {/* 動態資金流向貝茲光束 */}
          {beams.map((b) => {
            const isInflow = b.amountYi >= 0;
            const startY = b.from.position === 'top' ? b.from.y + 20 : b.from.y - 20;
            const endY = b.from.position === 'top' ? b.to.y - 30 : b.to.y + 30;
            const midY = (startY + endY) / 2;
            const ctrlX = (b.from.x + b.to.x) / 2 + (b.from.x < b.to.x ? -16 : 16);
            const pathD = `M ${b.from.x} ${startY} Q ${ctrlX} ${midY} ${b.to.x} ${endY}`;

            const dimmed = selectedCode && selectedCode !== b.code;
            const strokeColor = isInflow ? inflowColor : '#22c55e';
            const strokeWidth = Math.min(3.2, Math.max(1.3, Math.abs(b.amountYi) * 0.9));

            return (
              <g key={b.key} opacity={dimmed ? 0.14 : 0.9}>
                <path d={pathD} fill="none" stroke={strokeColor} strokeWidth={strokeWidth} strokeOpacity="0.22" />
                <path
                  d={pathD}
                  fill="none"
                  stroke={strokeColor}
                  strokeWidth={strokeWidth}
                  strokeLinecap="round"
                  className={isInflow ? 'beam-inflow' : 'beam-outflow'}
                  filter={isInflow ? 'url(#glowBeam)' : undefined}
                />
              </g>
            );
          })}

          {/* 上方來源節點 */}
          {topSources.map((s) => {
            const c = sourceCoords.get(s.id)!;
            const pos = s.totalNetYi >= 0;
            return (
              <g key={s.id} transform={`translate(${c.x}, ${c.y})`}>
                <rect
                  x="-51"
                  y="-20"
                  width="102"
                  height="40"
                  rx="10"
                  fill="#0f172a"
                  stroke={dimension === 'branch' ? inflowColor : 'rgba(56,189,248,0.45)'}
                  strokeOpacity="0.55"
                  strokeWidth="1.2"
                />
                <text x="0" y="-4" textAnchor="middle" fill="#f8fafc" fontSize="9.8" fontWeight="700">
                  {s.name}
                </text>
                <text x="0" y="11" textAnchor="middle" fill={pos ? '#f87171' : '#4ade80'} fontSize="8.6" fontWeight="700">
                  {pos ? '+' : ''}
                  {s.totalNetYi.toFixed(1)}億 · {s.subLabel.slice(0, 6)}
                </text>
              </g>
            );
          })}

          {/* 下方來源節點 */}
          {bottomSources.map((s) => {
            const c = sourceCoords.get(s.id)!;
            const pos = s.totalNetYi >= 0;
            const w = bottomSources.length === 4 ? 86 : 108;
            return (
              <g key={s.id} transform={`translate(${c.x}, ${c.y})`}>
                <rect
                  x={-w / 2}
                  y="-21"
                  width={w}
                  height="42"
                  rx="10"
                  fill="#0f172a"
                  stroke={dimension === 'branch' ? inflowColor : s.badge === '主動' ? '#f59e0b' : '#64748b'}
                  strokeOpacity="0.5"
                  strokeWidth="1.2"
                />
                <text x="0" y="-5" textAnchor="middle" fill="#f1f5f9" fontSize="9" fontWeight="700">
                  {s.name}
                </text>
                <text x="0" y="6" textAnchor="middle" fill="#94a3b8" fontSize="7.3">
                  {s.subLabel}
                </text>
                <text x="0" y="16.5" textAnchor="middle" fill={pos ? '#f87171' : '#4ade80'} fontSize="8.6" fontWeight="700">
                  {pos ? '+' : ''}
                  {s.totalNetYi.toFixed(1)}億
                </text>
              </g>
            );
          })}

          {/* 中央核心：你的真實持股六角蜂巢 */}
          {positionedHoldings.map((h) => {
            const isSelected = selectedCode === h.code;
            const flows = dimension === 'inst_etf' ? h.instEtfFlows : h.branchFlows[branchCamp];
            const netYi = flows.reduce((s, f) => s + f.amountYi, 0);

            let fill = '#131d35';
            let stroke = '#475569';
            if (dimension === 'branch') {
              if (branchCamp === 'daytrader') {
                fill = h.dayTraderRatioPct >= 50 ? 'rgba(180, 83, 9, 0.36)' : 'rgba(30, 41, 59, 0.9)';
                stroke = h.dayTraderRatioPct >= 50 ? '#f59e0b' : h.dayTraderRatioPct >= 35 ? '#fbbf24' : '#38bdf8';
              } else if (branchCamp === 'swing') {
                fill = h.swingStreakDays >= 3 ? 'rgba(16, 185, 129, 0.24)' : 'rgba(30, 41, 59, 0.9)';
                stroke = h.swingStreakDays >= 3 ? '#34d399' : '#64748b';
              } else if (branchCamp === 'foreign_branch') {
                fill = netYi < -1 ? 'rgba(21, 128, 61, 0.28)' : 'rgba(14, 116, 144, 0.25)';
                stroke = netYi < -1 ? '#22c55e' : '#38bdf8';
              } else {
                fill = h.marginDeltaLots > 1000 ? 'rgba(109, 40, 217, 0.28)' : 'rgba(30, 41, 59, 0.9)';
                stroke = h.marginDeltaLots > 1000 ? '#a78bfa' : '#64748b';
              }
            } else {
              if (h.alertLevel === 'red') {
                fill = 'rgba(159, 18, 57, 0.35)';
                stroke = '#fb7185';
              } else if (netYi >= 1.5) {
                fill = 'rgba(220, 38, 38, 0.25)';
                stroke = '#ef4444';
              } else if (netYi < -0.8) {
                fill = 'rgba(21, 128, 61, 0.28)';
                stroke = '#22c55e';
              } else {
                fill = 'rgba(30, 41, 59, 0.9)';
                stroke = '#60a5fa';
              }
            }

            const radius = Math.min(39, Math.max(32, 31 + h.weightPct * 0.28));

            // 依維度與陣營決定六角格內顯示的關鍵雙行指標
            let line1 = `${netYi >= 0 ? '+' : ''}${netYi.toFixed(1)}億`;
            let line1Color = netYi >= 0 ? '#fca5a5' : '#86efac';
            let line2 = h.userCost === null ? '⚡ 補成本' : `我 ${h.userCost}`;
            let line2Color = h.userCost === null ? '#fcd34d' : '#94a3b8';

            if (dimension === 'branch') {
              if (branchCamp === 'daytrader') {
                line1 = `隔日沖 ${h.dayTraderRatioPct}%`;
                line1Color = h.dayTraderRatioPct >= 50 ? '#fde047' : '#93c5fd';
                line2 = `均價 ${h.costs.dayTraderAvg}`;
                line2Color = '#cbd5e1';
              } else if (branchCamp === 'swing') {
                line1 = `連買${h.swingStreakDays}日`;
                line1Color = '#6ee7b7';
                line2 = `高手 ${h.costs.swingAvg}`;
                line2Color = '#cbd5e1';
              } else if (branchCamp === 'foreign_branch') {
                line1 = `${netYi >= 0 ? '+' : ''}${netYi.toFixed(1)}億`;
                line1Color = netYi >= 0 ? '#7dd3fc' : '#86efac';
                line2 = `外資 ${h.costs.instAvg}`;
                line2Color = '#cbd5e1';
              } else {
                line1 = `融資${h.marginDeltaLots >= 0 ? '+' : ''}${h.marginDeltaLots}`;
                line1Color = h.marginDeltaLots > 800 ? '#d8b4fe' : '#94a3b8';
                line2 = `散戶 ${h.costs.retailAvg}`;
                line2Color = '#cbd5e1';
              }
            }

            const displayName = h.name.length > 4 ? h.name.replace('元大', '') : h.name;

            return (
              <g
                key={h.code}
                transform={`translate(${h.pos.x}, ${h.pos.y})`}
                onClick={() => onSelectStock(h.code)}
                className="cursor-pointer"
              >
                {(isSelected || (dimension === 'branch' && branchCamp === 'daytrader' && h.dayTraderRatioPct >= 50) || h.alertLevel === 'red') && (
                  <polygon
                    points={hexPoints(0, 0, radius + 3.5)}
                    fill="none"
                    stroke={isSelected ? '#ffffff' : stroke}
                    strokeWidth={isSelected ? '2' : '1'}
                    strokeOpacity={isSelected ? '0.9' : '0.45'}
                  />
                )}

                <polygon
                  points={hexPoints(0, 0, radius)}
                  fill={fill}
                  stroke={isSelected ? '#ffffff' : stroke}
                  strokeWidth={isSelected ? '2.2' : '1.6'}
                />

                <text x="0" y="-11" textAnchor="middle" fill="#ffffff" fontSize={displayName.length >= 4 ? '9.8' : '11'} fontWeight="800">
                  {displayName}
                </text>
                <text x="0" y="0" textAnchor="middle" fill="#cbd5e1" fontSize="7.8" fontWeight="600">
                  {h.code} · 佔{Math.round(h.weightPct)}%
                </text>
                <text x="0" y="12" textAnchor="middle" fill={line1Color} fontSize="8.8" fontWeight="800">
                  {line1}
                </text>
                <text x="0" y="22" textAnchor="middle" fill={line2Color} fontSize="7.3" fontWeight={h.userCost === null ? '700' : '500'}>
                  {line2}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* 下方提示條 */}
      <div className="mt-2 flex items-center justify-between gap-2 px-1 text-[10px]">
        <span className="flex items-center gap-1 text-slate-400">
          <Sparkles className="h-3 w-3 text-amber-400" />
          {activeHolding
            ? `已對焦 ${activeHolding.code} ${activeHolding.name} · 再點開啟五層成本尺`
            : '點擊任一六角格，用滑桿／選日期／語音 1 秒對照五層成本'}
        </span>
        <span className="shrink-0 text-slate-500">※ 模擬資料</span>
      </div>
    </div>
  );
}
