import { useState } from 'react';
import { Flame, Landmark, Eye, Sparkles } from 'lucide-react';
import {
  DAYTRADER_SOURCES,
  INST_ETF_SOURCES,
  type HoldingItem,
} from '../data/portfolioData';

export type RadarDimension = 'inst_etf' | 'daytrader';

interface EnrichedHolding extends HoldingItem {
  marketValue: number;
  weightPct: number;
  pnlAmount: number | null;
  pnlPct: number | null;
}

interface HexFlowRadarProps {
  holdings: EnrichedHolding[];
  dimension: RadarDimension;
  onDimensionChange: (dim: RadarDimension) => void;
  selectedCode: string | null;
  onSelectStock: (code: string) => void;
}

// 計算標準平頂/尖頂六角形 SVG polygon points
function hexPoints(cx: number, cy: number, r: number): string {
  const pts: string[] = [];
  for (let i = 0; i < 6; i++) {
    const angle = (Math.PI / 180) * (60 * i - 30);
    pts.push(`${(cx + r * Math.cos(angle)).toFixed(1)},${(cy + r * Math.sin(angle)).toFixed(1)}`);
  }
  return pts.join(' ');
}

// 6 個持股六角蜂巢的黃金對稱座標（viewBox 380 x 356）
const HEX_SLOTS = [
  { x: 112, y: 146 },
  { x: 190, y: 146 },
  { x: 268, y: 146 },
  { x: 151, y: 214 },
  { x: 229, y: 214 },
  { x: 73, y: 214 },
];

// 「全市場雜訊對照」背景暗色六角格（用來視覺展示：輸入持股前全市場多混亂，輸入後只聚焦你的6檔！）
const MARKET_NOISE_HEXES = [
  { x: 34, y: 146, name: '聯發科', net: '-14億' },
  { x: 346, y: 146, name: '智邦', net: '+10億' },
  { x: 307, y: 214, name: '創意', net: '-18億' },
  { x: 34, y: 214, name: '欣興', net: '-17億' },
  { x: 112, y: 278, name: '世芯', net: '+1.3億' },
  { x: 190, y: 278, name: '日月光', net: '+2.6億' },
  { x: 268, y: 278, name: '南亞科', net: '-1.1億' },
];

export default function HexFlowRadar({
  holdings,
  dimension,
  onDimensionChange,
  selectedCode,
  onSelectStock,
}: HexFlowRadarProps) {
  const [showMarketNoise, setShowMarketNoise] = useState(false);

  const sources = dimension === 'inst_etf' ? INST_ETF_SOURCES : DAYTRADER_SOURCES;
  const topSources = sources.filter((s) => s.position === 'top');
  const bottomSources = sources.filter((s) => s.position === 'bottom');

  // 計算上方/下方來源節點座標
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

  // 固定排序使紅燈/高權重個股居最醒目位置
  const positionedHoldings = holdings.slice(0, 6).map((h, idx) => ({
    ...h,
    pos: HEX_SLOTS[idx] || { x: 190, y: 180 },
  }));

  const holdingByCode = new Map(positionedHoldings.map((h) => [h.code, h]));

  // 收集光束連線
  const beams: Array<{
    key: string;
    from: { x: number; y: number; position: 'top' | 'bottom' };
    to: { x: number; y: number };
    amountYi: number;
    code: string;
    isDayTraderMode: boolean;
  }> = [];

  positionedHoldings.forEach((h) => {
    const flows = dimension === 'inst_etf' ? h.instEtfFlows : h.dayTraderFlows;
    flows.forEach((f, idx) => {
      const src = sourceCoords.get(f.sourceId);
      if (!src) return;
      beams.push({
        key: `${h.code}-${f.sourceId}-${idx}`,
        from: src,
        to: h.pos,
        amountYi: f.amountYi,
        code: h.code,
        isDayTraderMode: dimension === 'daytrader',
      });
    });
  });

  const activeHolding = selectedCode ? holdingByCode.get(selectedCode) : null;

  return (
    <div className="rounded-2xl border border-slate-800/90 bg-[#0b1120] p-3 shadow-2xl">
      {/* 雙維度切換 Tab（用戶要求：維度一 法人×主被動ETF ／ 維度二 隔日沖分點×隔日沖成本） */}
      <div className="mb-2.5 flex items-center justify-between gap-2">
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
            法人 × 主被動ETF
          </button>
          <button
            onClick={() => onDimensionChange('daytrader')}
            className={`flex items-center justify-center gap-1 rounded-lg py-1.5 transition cursor-pointer ${
              dimension === 'daytrader'
                ? 'bg-gradient-to-r from-amber-500/25 to-rose-500/25 text-amber-200 ring-1 ring-amber-400/50'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Flame className="h-3.5 w-3.5" />
            隔日沖分點 × 成本
          </button>
        </div>

        <button
          onClick={() => setShowMarketNoise((v) => !v)}
          className={`flex shrink-0 items-center gap-1 rounded-xl border px-2.5 py-2 text-[10px] font-semibold transition cursor-pointer ${
            showMarketNoise
              ? 'border-indigo-400/50 bg-indigo-500/15 text-indigo-200'
              : 'border-slate-800 bg-slate-900 text-slate-400 hover:text-slate-200'
          }`}
          title="對比：全市場雜訊 vs 只聚焦我的真實持股"
        >
          <Eye className="h-3 w-3" />
          {showMarketNoise ? '已疊加全市場' : '對比全市場'}
        </button>
      </div>

      {/* 維度微說明 + 乾淨圖例（不再浮動遮擋上方節點） */}
      <div className="mb-2 flex flex-wrap items-center justify-between gap-1 px-1 text-[10px] text-slate-400">
        <span>
          {dimension === 'inst_etf'
            ? '上：三大法人｜中：你的持股｜下：主/被動ETF'
            : '上下：隔日沖主力分點｜中：隔日沖佔比與均價'}
        </span>
        <div className="flex items-center gap-2 text-[9.5px] text-slate-300">
          <span className="flex items-center gap-1">
            <span className={`h-1.5 w-2.5 rounded-full ${dimension === 'daytrader' ? 'bg-amber-400' : 'bg-rose-500'}`} />
            {dimension === 'daytrader' ? '隔日沖卡位' : '買超流入'}
          </span>
          <span className="flex items-center gap-1">
            <span className="h-1.5 w-2.5 rounded-full bg-emerald-400" />
            賣超流出
          </span>
        </div>
      </div>

      {/* 核心 SVG 動態光束蜂巢畫布 */}
      <div className="relative overflow-hidden rounded-xl border border-slate-800/80 bg-[radial-gradient(circle_at_50%_50%,#141e38_0%,#080d1a_75%)]">
        <svg viewBox="0 0 380 356" className="block h-auto w-full select-none">
          <defs>
            <filter id="glowRed" x="-40%" y="-40%" width="180%" height="180%">
              <feGaussianBlur stdDeviation="2.5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            <filter id="glowAmber" x="-40%" y="-40%" width="180%" height="180%">
              <feGaussianBlur stdDeviation="2.5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* 可選：全市場雜訊背景格（展示輸入真實持股前的資訊過載） */}
          {showMarketNoise &&
            MARKET_NOISE_HEXES.map((m) => (
              <g key={m.name} opacity="0.28">
                <polygon
                  points={hexPoints(m.x, m.y, 32)}
                  fill="#0f172a"
                  stroke="#334155"
                  strokeWidth="1"
                />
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
            const strokeColor = b.isDayTraderMode
              ? isInflow
                ? '#f59e0b' // 隔日沖拉抬買超以琥珀警示光束呈現
                : '#22c55e'
              : isInflow
              ? '#ef4444' // 台股慣例：紅=法人/ETF買超流入
              : '#22c55e'; // 綠=賣超流出

            const strokeWidth = Math.min(3.2, Math.max(1.3, Math.abs(b.amountYi) * 0.9));

            return (
              <g key={b.key} opacity={dimmed ? 0.14 : 0.88}>
                {/* 柔光底線 */}
                <path
                  d={pathD}
                  fill="none"
                  stroke={strokeColor}
                  strokeWidth={strokeWidth}
                  strokeOpacity="0.22"
                />
                {/* 流動光束粒子 */}
                <path
                  d={pathD}
                  fill="none"
                  stroke={strokeColor}
                  strokeWidth={strokeWidth}
                  strokeLinecap="round"
                  className={isInflow ? 'beam-inflow' : 'beam-outflow'}
                  filter={isInflow ? (b.isDayTraderMode ? 'url(#glowAmber)' : 'url(#glowRed)') : undefined}
                />
              </g>
            );
          })}

          {/* 上方來源節點（三大法人 或 外資/主力隔日沖分點） */}
          {topSources.map((s) => {
            const c = sourceCoords.get(s.id)!;
            const pos = s.totalNetYi >= 0;
            return (
              <g key={s.id} transform={`translate(${c.x}, ${c.y})`}>
                <rect
                  x="-49"
                  y="-20"
                  width="98"
                  height="40"
                  rx="10"
                  fill="#0f172a"
                  stroke={dimension === 'daytrader' ? 'rgba(245,158,11,0.5)' : 'rgba(56,189,248,0.4)'}
                  strokeWidth="1.2"
                />
                <text x="0" y="-4" textAnchor="middle" fill="#f8fafc" fontSize="10" fontWeight="700">
                  {s.name}
                </text>
                <text
                  x="0"
                  y="11"
                  textAnchor="middle"
                  fill={pos ? '#f87171' : '#4ade80'}
                  fontSize="9"
                  fontWeight="700"
                >
                  {pos ? '+' : ''}
                  {s.totalNetYi.toFixed(1)}億 · {s.subLabel.slice(0, 4)}
                </text>
              </g>
            );
          })}

          {/* 下方來源節點（主/被動式 ETF 或 本土隔日沖分點） */}
          {bottomSources.map((s) => {
            const c = sourceCoords.get(s.id)!;
            const pos = s.totalNetYi >= 0;
            const w = bottomSources.length === 4 ? 86 : 106;
            return (
              <g key={s.id} transform={`translate(${c.x}, ${c.y})`}>
                <rect
                  x={-w / 2}
                  y="-21"
                  width={w}
                  height="42"
                  rx="10"
                  fill="#0f172a"
                  stroke={
                    dimension === 'daytrader'
                      ? 'rgba(244,63,94,0.45)'
                      : s.badge === '主動'
                      ? 'rgba(245,158,11,0.45)'
                      : 'rgba(148,163,184,0.35)'
                  }
                  strokeWidth="1.2"
                />
                <text x="0" y="-5" textAnchor="middle" fill="#f1f5f9" fontSize="9.2" fontWeight="700">
                  {s.name}
                </text>
                <text x="0" y="6" textAnchor="middle" fill="#94a3b8" fontSize="7.4">
                  {s.subLabel}
                </text>
                <text
                  x="0"
                  y="16.5"
                  textAnchor="middle"
                  fill={pos ? '#f87171' : '#4ade80'}
                  fontSize="8.8"
                  fontWeight="700"
                >
                  {pos ? '+' : ''}
                  {s.totalNetYi.toFixed(1)}億
                </text>
              </g>
            );
          })}

          {/* 中央核心：你的真實持股六角蜂巢（點擊開啟承諾層成本座標抽屜） */}
          {positionedHoldings.map((h) => {
            const isSelected = selectedCode === h.code;
            const flows = dimension === 'inst_etf' ? h.instEtfFlows : h.dayTraderFlows;
            const netYi = flows.reduce((s, f) => s + f.amountYi, 0);

            // 依維度決定六角格視覺警示色
            let fill = '#131d35';
            let stroke = '#475569';
            if (dimension === 'daytrader') {
              if (h.dayTraderRatioPct >= 50) {
                fill = 'rgba(180, 83, 9, 0.36)';
                stroke = '#f59e0b';
              } else if (h.dayTraderRatioPct >= 35) {
                fill = 'rgba(217, 119, 6, 0.22)';
                stroke = '#fbbf24';
              } else {
                fill = 'rgba(30, 41, 59, 0.9)';
                stroke = '#38bdf8';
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

            return (
              <g
                key={h.code}
                transform={`translate(${h.pos.x}, ${h.pos.y})`}
                onClick={() => onSelectStock(h.code)}
                className="cursor-pointer"
              >
                {/* 選中或高警戒外發光環 */}
                {(isSelected || (dimension === 'daytrader' && h.dayTraderRatioPct >= 50) || h.alertLevel === 'red') && (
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

                {/* 持股名稱與代號（超過 4 字自動精簡字級防碰邊） */}
                <text
                  x="0"
                  y="-11"
                  textAnchor="middle"
                  fill="#ffffff"
                  fontSize={h.name.length > 4 ? '9.2' : '11'}
                  fontWeight="800"
                >
                  {h.name.length > 4 ? h.name.replace('元大', '') : h.name}
                </text>
                <text x="0" y="0" textAnchor="middle" fill="#cbd5e1" fontSize="8" fontWeight="600">
                  {h.code} · 佔{Math.round(h.weightPct)}%
                </text>

                {/* 關鍵數據行（依雙維度切換顯示！） */}
                {dimension === 'daytrader' ? (
                  <>
                    <text
                      x="0"
                      y="12"
                      textAnchor="middle"
                      fill={h.dayTraderRatioPct >= 50 ? '#fde047' : '#93c5fd'}
                      fontSize="9"
                      fontWeight="800"
                    >
                      隔日沖 {h.dayTraderRatioPct}%
                    </text>
                    <text x="0" y="22" textAnchor="middle" fill="#cbd5e1" fontSize="7.4">
                      均價 {h.costs.dayTraderAvg}
                    </text>
                  </>
                ) : (
                  <>
                    <text
                      x="0"
                      y="12"
                      textAnchor="middle"
                      fill={netYi >= 0 ? '#fca5a5' : '#86efac'}
                      fontSize="9.2"
                      fontWeight="800"
                    >
                      {netYi >= 0 ? '+' : ''}
                      {netYi.toFixed(1)}億
                    </text>
                    <text
                      x="0"
                      y="22"
                      textAnchor="middle"
                      fill={h.userCost === null ? '#fcd34d' : '#94a3b8'}
                      fontSize="7.3"
                      fontWeight={h.userCost === null ? '700' : '500'}
                    >
                      {h.userCost === null ? '⚡ 點此補成本' : `我 ${h.userCost}`}
                    </text>
                  </>
                )}
              </g>
            );
          })}
        </svg>
      </div>

      {/* 下方提示條：點六角格互動導引 + 合規模擬資料標註 */}
      <div className="mt-2 flex items-center justify-between gap-2 px-1 text-[10px]">
        <span className="flex items-center gap-1 text-slate-400">
          <Sparkles className="h-3 w-3 text-amber-400" />
          {activeHolding
            ? `已對焦：${activeHolding.code} ${activeHolding.name}（再次點擊看成本座標）`
            : '點擊任一持股六角格，對照 4 大聰明錢成本座標'}
        </span>
        <span className="shrink-0 text-slate-500">※ 模擬資料示意</span>
      </div>
    </div>
  );
}
