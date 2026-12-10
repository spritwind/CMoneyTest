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
  { x: 112, y: 148 },
  { x: 190, y: 148 },
  { x: 268, y: 148 },
  { x: 151, y: 218 },
  { x: 229, y: 218 },
  { x: 73, y: 218 },
];

const MARKET_NOISE_HEXES = [
  { x: 34, y: 148, name: '聯發科', net: '-14億' },
  { x: 346, y: 148, name: '智邦', net: '+10億' },
  { x: 307, y: 218, name: '創意', net: '-18億' },
  { x: 34, y: 218, name: '欣興', net: '-17億' },
  { x: 112, y: 282, name: '世芯', net: '+1.3億' },
  { x: 190, y: 282, name: '日月光', net: '+2.6億' },
  { x: 268, y: 282, name: '南亞科', net: '-1.1億' },
];

const CAMP_ORDER: BranchCamp[] = ['daytrader', 'swing', 'foreign_branch', 'retail_margin'];

// 將貝茲曲線的起終點稍微往內縮，讓箭頭尖端俐落停在六角形／卡片外緣而不被遮擋
function buildDirectedCurve(
  src: { x: number; y: number; position: 'top' | 'bottom' },
  hex: { x: number; y: number; radius: number },
  isInflow: boolean
) {
  const srcEdgeY = src.position === 'top' ? src.y + 22 : src.y - 22;
  const hexEdgeY = src.position === 'top' ? hex.y - (hex.radius + 4) : hex.y + (hex.radius + 4);

  const p0 = isInflow ? { x: src.x, y: srcEdgeY } : { x: hex.x, y: hexEdgeY };
  const p2 = isInflow ? { x: hex.x, y: hexEdgeY } : { x: src.x, y: srcEdgeY };

  const midY = (p0.y + p2.y) / 2;
  const bend = src.x < hex.x ? -18 : src.x > hex.x ? 18 : src.position === 'top' ? -10 : 10;
  const ctrlX = (p0.x + p2.x) / 2 + bend;

  return `M ${p0.x.toFixed(1)} ${p0.y.toFixed(1)} Q ${ctrlX.toFixed(1)} ${midY.toFixed(1)} ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
}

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
    sourceCoords.set(s.id, { x, y: 34, position: 'top' });
  });
  bottomSources.forEach((s, idx) => {
    const count = bottomSources.length;
    const step = count === 4 ? 92 : 122;
    const start = count === 4 ? 52 : 68;
    sourceCoords.set(s.id, { x: start + idx * step, y: 326, position: 'bottom' });
  });

  const positionedHoldings = holdings.slice(0, 6).map((h, idx) => {
    const radius = Math.min(39, Math.max(32, 31 + h.weightPct * 0.28));
    return {
      ...h,
      pos: { ...(HEX_SLOTS[idx] || { x: 190, y: 180 }), radius },
    };
  });

  const holdingByCode = new Map(positionedHoldings.map((h) => [h.code, h]));

  const beams: Array<{
    key: string;
    pathD: string;
    amountYi: number;
    code: string;
  }> = [];

  positionedHoldings.forEach((h) => {
    const flows = dimension === 'inst_etf' ? h.instEtfFlows : h.branchFlows[branchCamp];
    flows.forEach((f, idx) => {
      const src = sourceCoords.get(f.sourceId);
      if (!src) return;
      const isInflow = f.amountYi >= 0;
      beams.push({
        key: `${h.code}-${f.sourceId}-${idx}`,
        pathD: buildDirectedCurve(src, h.pos, isInflow),
        amountYi: f.amountYi,
        code: h.code,
      });
    });
  });

  const activeHolding = selectedCode ? holdingByCode.get(selectedCode) : null;
  const inflowColor = dimension === 'inst_etf' ? '#f43f5e' : campMeta.beamColorIn;
  const inflowMarkerId =
    dimension === 'inst_etf'
      ? 'arrow-rose'
      : branchCamp === 'daytrader'
      ? 'arrow-amber'
      : branchCamp === 'swing'
      ? 'arrow-emerald'
      : branchCamp === 'foreign_branch'
      ? 'arrow-sky'
      : 'arrow-violet';

  return (
    <div className="glass-card rounded-3xl p-3.5">
      {/* 頂部一鍵雙維度 Segmented Switch */}
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <div className="grid flex-1 grid-cols-2 rounded-2xl border border-white/10 bg-[#060a15] p-1 text-[11px] font-bold">
          <button
            onClick={() => onDimensionChange('inst_etf')}
            className={`flex items-center justify-center gap-1.5 rounded-xl py-1.5 transition cursor-pointer ${
              dimension === 'inst_etf'
                ? 'bg-gradient-to-r from-sky-500/30 to-indigo-500/30 text-white shadow-inner ring-1 ring-sky-400/50'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Landmark className="h-3.5 w-3.5 text-sky-300" />
            法人 / ETF 維度
          </button>
          <button
            onClick={() => onDimensionChange('branch')}
            className={`flex items-center justify-center gap-1.5 rounded-xl py-1.5 transition cursor-pointer ${
              dimension === 'branch'
                ? 'bg-gradient-to-r from-amber-500/30 to-rose-500/30 text-white shadow-inner ring-1 ring-amber-400/50'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Crosshair className="h-3.5 w-3.5 text-amber-300" />
            分點狙擊維度
          </button>
        </div>

        <button
          onClick={() => setShowMarketNoise((v) => !v)}
          className={`flex shrink-0 items-center gap-1 rounded-xl border px-2.5 py-2 text-[10px] font-semibold transition cursor-pointer ${
            showMarketNoise
              ? 'border-indigo-400/50 bg-indigo-500/20 text-indigo-100'
              : 'border-white/10 bg-slate-900/80 text-slate-400 hover:text-white'
          }`}
          title="對比：全市場雜訊 vs 只聚焦我的真實持股"
        >
          <Eye className="h-3 w-3" />
          {showMarketNoise ? '全市場' : '對比市場'}
        </button>
      </div>

      {/* 分點狙擊 4 陣營切換＋情報條 */}
      {dimension === 'branch' && (
        <div className="mb-2.5 space-y-2">
          <div className="grid grid-cols-4 gap-1 text-[10px] font-bold">
            {CAMP_ORDER.map((camp) => {
              const m = BRANCH_CAMP_META[camp];
              const active = branchCamp === camp;
              return (
                <button
                  key={camp}
                  onClick={() => onBranchCampChange(camp)}
                  className={`rounded-xl border px-1 py-1.5 text-center transition cursor-pointer active:scale-95 ${
                    active
                      ? `${m.activePill} shadow-sm`
                      : 'border-white/8 bg-slate-950/70 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {m.label.slice(0, 2)} {m.shortLabel}
                </button>
              );
            })}
          </div>
          <div className="rounded-xl border border-white/10 bg-[#070c18]/90 px-3 py-2 text-[10.5px] leading-snug">
            <div className={`font-bold ${campMeta.accentText}`}>{campMeta.summaryTitle}</div>
            <div className="mt-0.5 text-slate-300">{campMeta.summaryDetail}</div>
          </div>
        </div>
      )}

      {/* 維度說明 + 方向箭頭圖例（置於畫布外上方，清爽零遮擋） */}
      <div className="mb-1.5 flex flex-wrap items-center justify-between gap-1 px-1 text-[10px] text-slate-400">
        <span>
          {dimension === 'inst_etf'
            ? '上：三大法人｜中：你的持股｜下：主/被動 ETF'
            : `追蹤中：${campMeta.label}資金流向與成本`}
        </span>
        <div className="flex items-center gap-2.5 text-[9.5px] font-medium text-slate-300">
          <span className="flex items-center gap-1">
            <span className="inline-block font-bold" style={{ color: inflowColor }}>
              ➜
            </span>
            {dimension === 'branch' && branchCamp === 'daytrader' ? '流入卡位' : '買超流入'}
          </span>
          <span className="flex items-center gap-1">
            <span className="inline-block font-bold text-emerald-400">➜</span>
            賣超流出
          </span>
        </div>
      </div>

      {/* 核心高質感 SVG 動態方向箭頭光束蜂巢畫布 */}
      <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-[radial-gradient(circle_at_50%_48%,#162342_0%,#091021_60%,#050914_100%)] shadow-inner">
        <svg viewBox="0 0 380 364" className="block h-auto w-full select-none">
          <defs>
            <filter id="glowBeam" x="-40%" y="-40%" width="180%" height="180%">
              <feGaussianBlur stdDeviation="2.2" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>

            {/* 高質感六角金屬玻璃漸層 */}
            <linearGradient id="hexGlassBase" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1e2c4d" stopOpacity="0.95" />
              <stop offset="100%" stopColor="#0c1326" stopOpacity="0.98" />
            </linearGradient>
            <linearGradient id="hexGlassAlert" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#881337" stopOpacity="0.72" />
              <stop offset="100%" stopColor="#1f0a17" stopOpacity="0.95" />
            </linearGradient>
            <linearGradient id="hexGlassAmber" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#92400e" stopOpacity="0.72" />
              <stop offset="100%" stopColor="#1c1108" stopOpacity="0.95" />
            </linearGradient>
            <linearGradient id="hexGlassBuy" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#991b1b" stopOpacity="0.58" />
              <stop offset="100%" stopColor="#180d14" stopOpacity="0.95" />
            </linearGradient>
            <linearGradient id="hexGlassGreen" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#065f46" stopOpacity="0.62" />
              <stop offset="100%" stopColor="#081a17" stopOpacity="0.95" />
            </linearGradient>

            {/* 6 種俐落方向箭頭 Marker（自動依路徑切線旋轉 orient="auto"） */}
            {[
              { id: 'arrow-rose', fill: '#fb7185' },
              { id: 'arrow-amber', fill: '#fbbf24' },
              { id: 'arrow-emerald', fill: '#34d399' },
              { id: 'arrow-sky', fill: '#38bdf8' },
              { id: 'arrow-violet', fill: '#c084fc' },
              { id: 'arrow-out', fill: '#4ade80' },
            ].map((m) => (
              <marker
                key={m.id}
                id={m.id}
                viewBox="0 0 10 10"
                refX="7.5"
                refY="5"
                markerWidth="6.2"
                markerHeight="6.2"
                orient="auto"
                markerUnits="userSpaceOnUse"
              >
                <path d="M 1 1.2 L 9 5 L 1 8.8 L 3 5 Z" fill={m.fill} />
              </marker>
            ))}
          </defs>

          {/* 細緻裝飾圓環雷達紋理 */}
          <circle cx="190" cy="182" r="88" fill="none" stroke="rgba(148,163,184,0.06)" strokeDasharray="3 4" />
          <circle cx="190" cy="182" r="134" fill="none" stroke="rgba(148,163,184,0.04)" />

          {showMarketNoise &&
            MARKET_NOISE_HEXES.map((m) => (
              <g key={m.name} opacity="0.25">
                <polygon points={hexPoints(m.x, m.y, 32)} fill="#0f172a" stroke="#334155" strokeWidth="1" />
                <text x={m.x} y={m.y - 2} textAnchor="middle" fill="#64748b" fontSize="8.5" fontWeight="600">
                  {m.name}
                </text>
                <text x={m.x} y={m.y + 10} textAnchor="middle" fill="#475569" fontSize="7.5">
                  {m.net}
                </text>
              </g>
            ))}

          {/* 動態方向光束＋清晰箭頭（流入指向持股，流出從持股指向賣方！） */}
          {beams.map((b) => {
            const isInflow = b.amountYi >= 0;
            const dimmed = selectedCode && selectedCode !== b.code;
            const strokeColor = isInflow ? inflowColor : '#22c55e';
            const markerId = isInflow ? inflowMarkerId : 'arrow-out';
            const strokeWidth = Math.min(2.8, Math.max(1.4, Math.abs(b.amountYi) * 0.85));

            return (
              <g key={b.key} opacity={dimmed ? 0.14 : 0.94}>
                {/* 柔光實線底軌＋箭頭尖端 */}
                <path
                  d={b.pathD}
                  fill="none"
                  stroke={strokeColor}
                  strokeWidth={strokeWidth}
                  strokeOpacity="0.34"
                  markerEnd={`url(#${markerId})`}
                />
                {/* 沿箭頭方向流動的能量光束 */}
                <path
                  d={b.pathD}
                  fill="none"
                  stroke={strokeColor}
                  strokeWidth={strokeWidth}
                  strokeLinecap="round"
                  className="beam-flow"
                  filter={isInflow ? 'url(#glowBeam)' : undefined}
                />
              </g>
            );
          })}

          {/* 上方來源玻璃卡片 */}
          {topSources.map((s) => {
            const c = sourceCoords.get(s.id)!;
            const pos = s.totalNetYi >= 0;
            const accent = dimension === 'branch' ? inflowColor : '#38bdf8';
            return (
              <g key={s.id} transform={`translate(${c.x}, ${c.y})`}>
                <rect
                  x="-51"
                  y="-20"
                  width="102"
                  height="40"
                  rx="11"
                  fill="rgba(12, 19, 36, 0.94)"
                  stroke="rgba(148,163,184,0.24)"
                  strokeWidth="1"
                />
                <rect x="-32" y="-20" width="64" height="2" rx="1" fill={accent} fillOpacity="0.85" />
                <text x="0" y="-3.5" textAnchor="middle" fill="#f8fafc" fontSize="9.8" fontWeight="700">
                  {s.name}
                </text>
                <text x="0" y="11" textAnchor="middle" fill={pos ? '#fda4af' : '#4ade80'} fontSize="8.5" fontWeight="700">
                  {pos ? '+' : ''}
                  {s.totalNetYi.toFixed(1)}億 · {s.subLabel.slice(0, 6)}
                </text>
              </g>
            );
          })}

          {/* 下方來源玻璃卡片 */}
          {bottomSources.map((s) => {
            const c = sourceCoords.get(s.id)!;
            const pos = s.totalNetYi >= 0;
            const w = bottomSources.length === 4 ? 86 : 108;
            const accent = dimension === 'branch' ? inflowColor : s.badge === '主動' ? '#f59e0b' : '#94a3b8';
            return (
              <g key={s.id} transform={`translate(${c.x}, ${c.y})`}>
                <rect
                  x={-w / 2}
                  y="-21"
                  width={w}
                  height="42"
                  rx="11"
                  fill="rgba(12, 19, 36, 0.94)"
                  stroke="rgba(148,163,184,0.24)"
                  strokeWidth="1"
                />
                <rect x={-(w * 0.32)} y="19" width={w * 0.64} height="2" rx="1" fill={accent} fillOpacity="0.85" />
                <text x="0" y="-5" textAnchor="middle" fill="#f8fafc" fontSize="9" fontWeight="700">
                  {s.name}
                </text>
                <text x="0" y="6" textAnchor="middle" fill="#94a3b8" fontSize="7.3">
                  {s.subLabel}
                </text>
                <text x="0" y="16" textAnchor="middle" fill={pos ? '#fda4af' : '#4ade80'} fontSize="8.5" fontWeight="700">
                  {pos ? '+' : ''}
                  {s.totalNetYi.toFixed(1)}億
                </text>
              </g>
            );
          })}

          {/* 中央核心：高質感金屬玻璃持股六角蜂巢 */}
          {positionedHoldings.map((h) => {
            const isSelected = selectedCode === h.code;
            const flows = dimension === 'inst_etf' ? h.instEtfFlows : h.branchFlows[branchCamp];
            const netYi = flows.reduce((s, f) => s + f.amountYi, 0);

            let fillUrl = 'url(#hexGlassBase)';
            let stroke = '#64748b';
            if (dimension === 'branch') {
              if (branchCamp === 'daytrader') {
                fillUrl = h.dayTraderRatioPct >= 50 ? 'url(#hexGlassAmber)' : 'url(#hexGlassBase)';
                stroke = h.dayTraderRatioPct >= 50 ? '#fbbf24' : h.dayTraderRatioPct >= 35 ? '#f59e0b' : '#38bdf8';
              } else if (branchCamp === 'swing') {
                fillUrl = h.swingStreakDays >= 3 ? 'url(#hexGlassGreen)' : 'url(#hexGlassBase)';
                stroke = h.swingStreakDays >= 3 ? '#34d399' : '#64748b';
              } else if (branchCamp === 'foreign_branch') {
                fillUrl = netYi < -1 ? 'url(#hexGlassGreen)' : 'url(#hexGlassBase)';
                stroke = netYi < -1 ? '#4ade80' : '#38bdf8';
              } else {
                fillUrl = h.marginDeltaLots > 1000 ? 'url(#hexGlassAlert)' : 'url(#hexGlassBase)';
                stroke = h.marginDeltaLots > 1000 ? '#c084fc' : '#64748b';
              }
            } else {
              if (h.alertLevel === 'red') {
                fillUrl = 'url(#hexGlassAlert)';
                stroke = '#fb7185';
              } else if (netYi >= 1.5) {
                fillUrl = 'url(#hexGlassBuy)';
                stroke = '#f43f5e';
              } else if (netYi < -0.8) {
                fillUrl = 'url(#hexGlassGreen)';
                stroke = '#4ade80';
              } else {
                fillUrl = 'url(#hexGlassBase)';
                stroke = '#60a5fa';
              }
            }

            const { radius } = h.pos;

            let line1 = `${netYi >= 0 ? '+' : ''}${netYi.toFixed(1)}億`;
            let line1Color = netYi >= 0 ? '#fda4af' : '#86efac';
            let line2 = h.userCost === null ? '⚡ 補成本' : `我 ${h.userCost}`;
            let line2Color = h.userCost === null ? '#fde047' : '#94a3b8';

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
                {/* 外發光光環 */}
                {(isSelected || (dimension === 'branch' && branchCamp === 'daytrader' && h.dayTraderRatioPct >= 50) || h.alertLevel === 'red') && (
                  <polygon
                    points={hexPoints(0, 0, radius + 3.5)}
                    fill="none"
                    stroke={isSelected ? '#ffffff' : stroke}
                    strokeWidth={isSelected ? '1.8' : '1'}
                    strokeOpacity={isSelected ? '0.9' : '0.42'}
                  />
                )}

                <polygon
                  points={hexPoints(0, 0, radius)}
                  fill={fillUrl}
                  stroke={isSelected ? '#ffffff' : stroke}
                  strokeWidth={isSelected ? '2.2' : '1.5'}
                />

                {/* 內層細微玻璃高光邊 */}
                <polygon
                  points={hexPoints(0, 0, radius - 2.2)}
                  fill="none"
                  stroke="rgba(255,255,255,0.08)"
                  strokeWidth="0.8"
                />

                <text x="0" y="-11" textAnchor="middle" fill="#ffffff" fontSize={displayName.length >= 4 ? '9.8' : '11.2'} fontWeight="800">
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
