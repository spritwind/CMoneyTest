import { useState } from 'react';
import {
  BellRing,
  Check,
  Crown,
  FlaskConical,
  Lock,
  Share2,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';

interface PaywallModalProps {
  open: boolean;
  triggerStock: string;
  onClose: () => void;
  onStartTrial: () => void;
}

export function PaywallModal({ open, triggerStock, onClose, onStartTrial }: PaywallModalProps) {
  // 支援面試現場切換 A/B 文案（B 組：結果導向為預設）
  const [variant, setVariant] = useState<'A' | 'B'>('B');
  if (!open) return null;

  const isOutcome = variant === 'B';

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 backdrop-blur-sm sm:items-center sm:p-4">
      <div className="relative w-full max-w-[420px] overflow-hidden rounded-t-3xl border border-amber-500/45 bg-[#0e1629] shadow-2xl sm:rounded-3xl">
        <div className="bg-gradient-to-r from-amber-500/20 via-orange-500/15 to-rose-500/20 px-5 pb-4 pt-5">
          <button
            onClick={onClose}
            className="absolute right-4 top-4 rounded-full p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
            aria-label="關閉"
          >
            <X className="h-5 w-5" />
          </button>

          <div className="mb-2.5 flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/40 bg-amber-500/20 px-2.5 py-0.5 text-[10px] font-bold text-amber-300">
              <Crown className="h-3 w-3" />
              情境式付費牆 · PRO
            </span>
            <div className="inline-flex rounded-lg border border-indigo-400/40 bg-slate-950/75 p-0.5 text-[10px]">
              <button
                onClick={() => setVariant('B')}
                className={`rounded-md px-2 py-0.5 font-bold cursor-pointer ${
                  isOutcome ? 'bg-indigo-500 text-white' : 'text-slate-400'
                }`}
              >
                B組：結果導向
              </button>
              <button
                onClick={() => setVariant('A')}
                className={`rounded-md px-2 py-0.5 font-bold cursor-pointer ${
                  !isOutcome ? 'bg-indigo-500 text-white' : 'text-slate-400'
                }`}
              >
                A組：功能導向
              </button>
            </div>
          </div>

          {isOutcome ? (
            <>
              <h3 className="text-lg font-extrabold leading-snug text-white">
                PRO 用戶上月提前 1 晚掌握<br />{triggerStock || '持股'} 等 3 檔隔日沖倒貨預警
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-300">
                在隔日沖分點開高倒貨前先看清他的均價與歷史回測機率，不再替短線大戶接最後一棒。
              </p>
            </>
          ) : (
            <>
              <h3 className="text-lg font-extrabold text-white">
                解鎖 {triggerStock || '全持股'} 15 大隔日沖分點與歷史回測
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-300">
                升級籌碼 K 線 AI PRO，即可查看完整分點明細、主動式 ETF 每日增減追蹤與進階壓力測試。
              </p>
            </>
          )}
        </div>

        <div className="space-y-3 px-5 py-4">
          {isOutcome && (
            <div className="grid grid-cols-2 gap-2 rounded-2xl border border-emerald-500/25 bg-emerald-500/10 p-2.5 text-center font-num">
              <div>
                <div className="text-base font-extrabold text-emerald-300">提前 1 晚預警</div>
                <div className="text-[10px] text-slate-300">盤後即鎖定隔日沖均價*</div>
              </div>
              <div>
                <div className="text-base font-extrabold text-amber-300">72% 歷史命中</div>
                <div className="text-[10px] text-slate-300">近 18 次同型結構開高走低*</div>
              </div>
            </div>
          )}

          {[
            { icon: Sparkles, text: '15 大隔日沖分點（凱基台北／土城永寧等）當日均價與完整回測' },
            { icon: BellRing, text: '盤後 30 秒專屬預警：主動式 ETF（00981A 等）調倉第一時間推播' },
            { icon: ShieldCheck, text: '基本看盤與庫存管理永久免費，只為深度決策洞察付費' },
          ].map(({ icon: Icon, text }) => (
            <div key={text} className="flex items-start gap-2.5 text-xs text-slate-200">
              <div className="mt-0.5 rounded-lg bg-amber-500/15 p-1 text-amber-400">
                <Icon className="h-3.5 w-3.5" />
              </div>
              <span>{text}</span>
            </div>
          ))}

          <div className="rounded-2xl border border-amber-500/30 bg-slate-900/90 p-3">
            <div className="flex items-baseline justify-between">
              <div>
                <div className="text-[10px] font-bold text-amber-400">7 天免費體驗 · 隨時取消</div>
                <div className="mt-0.5 font-num">
                  <span className="text-2xl font-extrabold text-white">NT$ 490</span>
                  <span className="ml-1 text-xs text-slate-400">/ 月（續訂價）</span>
                </div>
              </div>
              <span className="rounded-lg bg-rose-500/20 px-2 py-1 text-[11px] font-bold text-rose-300">
                限時 7 天 $0
              </span>
            </div>
          </div>

          <button
            onClick={onStartTrial}
            className="w-full rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 py-3 text-sm font-extrabold text-slate-950 shadow-lg shadow-amber-500/20 hover:brightness-110 cursor-pointer"
          >
            開啟 7 天免費體驗（Demo 一鍵解鎖）
          </button>

          <div className="flex items-center justify-between text-[10px] text-slate-500">
            <span className="inline-flex items-center gap-1">
              <FlaskConical className="h-3 w-3 text-indigo-400" />
              *模擬回測數據，供 A/B Paywall 驗證展示
            </span>
            <button onClick={onClose} className="text-slate-400 hover:text-white cursor-pointer">
              先不用
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

interface SharePersonaModalProps {
  open: boolean;
  personaTitle: string;
  personaTag: string;
  personaInsight: string;
  aiChainPct: number;
  aboveWhalePct: number;
  weightedBeta: number;
  onClose: () => void;
}

export function SharePersonaModal({
  open,
  personaTitle,
  personaTag,
  personaInsight,
  aiChainPct,
  aboveWhalePct,
  weightedBeta,
  onClose,
}: SharePersonaModalProps) {
  const [shared, setShared] = useState(false);
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
      <div className="w-full max-w-[390px] overflow-hidden rounded-3xl border border-indigo-400/40 bg-gradient-to-br from-[#131b35] via-[#0d1426] to-[#1a1228] p-5 shadow-2xl">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-bold text-emerald-300">
            <Lock className="h-3 w-3" />
            已隱藏資產金額與張數 · 匿名安全分享
          </span>
          <button onClick={onClose} className="rounded-full p-1 text-slate-400 hover:text-white cursor-pointer">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 rounded-2xl border border-amber-400/35 bg-slate-950/75 p-4 text-center">
          <div className="text-[11px] font-semibold tracking-wider text-amber-300">
            籌碼 K 線 × AI 承諾層體質認證
          </div>
          <h3 className="mt-1.5 text-2xl font-black text-white">「{personaTitle}」</h3>
          <div className="mt-1 inline-block rounded-lg bg-amber-500/15 px-2.5 py-1 text-[11px] font-bold text-amber-200">
            {personaTag}
          </div>

          <div className="mt-4 grid grid-cols-3 gap-2 font-num">
            <div className="rounded-xl bg-slate-900 p-2">
              <div className="text-base font-extrabold text-rose-400">{aiChainPct}%</div>
              <div className="text-[10px] text-slate-400">AI 供應鏈連動</div>
            </div>
            <div className="rounded-xl bg-slate-900 p-2">
              <div className="text-base font-extrabold text-amber-300">{aboveWhalePct}%</div>
              <div className="text-[10px] text-slate-400">高於法人均價</div>
            </div>
            <div className="rounded-xl bg-slate-900 p-2">
              <div className="text-base font-extrabold text-sky-300">{weightedBeta}x</div>
              <div className="text-[10px] text-slate-400">組合 Beta</div>
            </div>
          </div>

          <p className="mt-3 text-left text-[11px] leading-relaxed text-slate-300">{personaInsight}</p>
        </div>

        <button
          onClick={() => setShared(true)}
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-500 to-amber-500 py-3 text-xs font-extrabold text-slate-950 shadow-lg hover:brightness-110 cursor-pointer"
        >
          {shared ? (
            <>
              <Check className="h-4 w-4" />
              已發佈匿名診斷卡至《股市爆料同學會》！
            </>
          ) : (
            <>
              <Share2 className="h-4 w-4" />
              一鍵匿名分享到《股市爆料同學會》
            </>
          )}
        </button>
      </div>
    </div>
  );
}
