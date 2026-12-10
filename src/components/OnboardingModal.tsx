import { useEffect, useState } from 'react';
import {
  Camera,
  Check,
  CheckCircle2,
  Copy,
  EyeOff,
  Mail,
  ShieldCheck,
  Sparkles,
  X,
  Zap,
} from 'lucide-react';

interface OnboardingModalProps {
  open: boolean;
  privacyMode: boolean;
  onTogglePrivacy: () => void;
  onCompleteImport: (mode: 'screenshot' | 'sample') => void;
  onClose: () => void;
}

export default function OnboardingModal({
  open,
  privacyMode,
  onTogglePrivacy,
  onCompleteImport,
  onClose,
}: OnboardingModalProps) {
  const [step, setStep] = useState<'menu' | 'scanning' | 'done' | 'email'>('menu');
  const [scanStage, setScanStage] = useState(0);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) {
      setStep('menu');
      setScanStage(0);
    }
  }, [open]);

  useEffect(() => {
    if (step !== 'scanning') return;
    const t1 = setTimeout(() => setScanStage(1), 450);
    const t2 = setTimeout(() => setScanStage(2), 1050);
    const t3 = setTimeout(() => setStep('done'), 1650);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [step]);

  if (!open) return null;

  const handleCopyEmail = () => {
    navigator.clipboard?.writeText('sync-a8f2@radar.cmoney.tw').catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 backdrop-blur-sm sm:items-center sm:p-4">
      <div className="w-full max-w-[430px] overflow-hidden rounded-t-3xl border border-slate-700/80 bg-[#0d1426] p-5 shadow-2xl sm:rounded-3xl">
        <div className="flex items-start justify-between">
          <div>
            <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/40 bg-amber-500/15 px-2.5 py-0.5 text-[10px] font-bold text-amber-300">
              <Sparkles className="h-3 w-3" />
              3 秒零壓匯入 · 免綁券商帳密
            </span>
            <h3 className="mt-1.5 text-lg font-extrabold text-white">
              讓 AI 看懂你的真實持股部位
            </h3>
            <p className="mt-0.5 text-xs text-slate-400">
              不需輸入交易密碼，免填成本也能先看聰明錢流向與隔日沖風險。
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-full p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
            aria-label="關閉"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* 隱私漸進揭露開關 */}
        <div className="mt-3.5 flex items-center justify-between rounded-xl border border-indigo-500/30 bg-indigo-950/30 px-3 py-2 text-xs">
          <div className="flex items-center gap-2 text-indigo-200">
            <EyeOff className="h-4 w-4 text-indigo-400" />
            <span>
              <strong>隱私漸進模式</strong>：隱藏總金額，僅看比例％
            </span>
          </div>
          <button
            onClick={onTogglePrivacy}
            className={`relative h-5 w-9 rounded-full transition cursor-pointer ${
              privacyMode ? 'bg-indigo-500' : 'bg-slate-700'
            }`}
            aria-label="切換隱私模式"
          >
            <span
              className={`absolute top-0.5 h-4 w-4 rounded-full bg-white transition ${
                privacyMode ? 'left-4.5' : 'left-0.5'
              }`}
            />
          </button>
        </div>

        {step === 'menu' && (
          <div className="mt-4 space-y-2.5">
            {/* 入口 1：截圖端側遮罩 */}
            <button
              onClick={() => setStep('scanning')}
              className="group w-full rounded-2xl border border-amber-500/50 bg-gradient-to-r from-amber-500/15 via-slate-900 to-slate-900 p-3.5 text-left transition hover:border-amber-400 cursor-pointer"
            >
              <div className="flex items-start gap-3">
                <div className="rounded-xl bg-amber-500/20 p-2.5 text-amber-300">
                  <Camera className="h-5 w-5" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-extrabold text-white">
                      AI 截圖／集保 e 手掌握匯入
                    </span>
                    <span className="rounded bg-amber-500 px-1.5 py-0.5 text-[10px] font-extrabold text-slate-950">
                      最推薦
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] leading-relaxed text-slate-300">
                    手機端側自動馬賽克遮蔽姓名與帳號（零隱私外洩），辨識跨券商持股，<strong>免填成本也能先看風險</strong>。
                  </p>
                </div>
              </div>
            </button>

            {/* 入口 2：轉寄電子對帳單 */}
            <button
              onClick={() => setStep('email')}
              className="w-full rounded-2xl border border-slate-800 bg-slate-900/70 p-3.5 text-left transition hover:border-sky-500/50 cursor-pointer"
            >
              <div className="flex items-start gap-3">
                <div className="rounded-xl bg-sky-500/15 p-2.5 text-sky-300">
                  <Mail className="h-5 w-5" />
                </div>
                <div className="flex-1">
                  <div className="text-sm font-bold text-white">
                    轉寄券商電子對帳單（持續自動同步）
                  </div>
                  <p className="mt-1 text-[11px] leading-relaxed text-slate-400">
                    10 秒設定 Gmail 自動轉寄成交回報；<strong>只讀成交明細、不碰登入密碼與憑證</strong>。
                  </p>
                </div>
              </div>
            </button>

            {/* 入口 3：一鍵範例 */}
            <button
              onClick={() => onCompleteImport('sample')}
              className="flex w-full items-center justify-center gap-2 rounded-2xl border border-slate-700 bg-slate-800/80 py-3 text-xs font-bold text-slate-200 transition hover:bg-slate-700 cursor-pointer"
            >
              <Zap className="h-4 w-4 text-amber-400" />
              一鍵體驗真實上班族 6 檔跨券商範例庫存
            </button>
          </div>
        )}

        {step === 'scanning' && (
          <div className="mt-4 rounded-2xl border border-amber-500/30 bg-slate-950/90 p-4">
            {/* 模擬手機端側馬賽克遮罩動畫 */}
            <div className="relative overflow-hidden rounded-xl border border-slate-800 bg-slate-900 p-3 text-xs">
              <div className="flex items-center justify-between text-[11px] text-slate-400">
                <span>集保 e 手掌握 · 庫存截圖</span>
                <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-bold text-emerald-300">
                  端側隱私遮罩中
                </span>
              </div>
              <div className="mt-2 space-y-1.5 font-num">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-slate-400">戶名／帳號</span>
                  <span className="rounded bg-slate-700 px-2 py-0.5 text-slate-700 select-none">
                    ███████████
                  </span>
                </div>
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-slate-300">偵測券商</span>
                  <span className="text-amber-300">元大 · 富邦 · 國泰（共 3 家）</span>
                </div>
              </div>
              <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full bg-gradient-to-r from-amber-400 to-rose-400 transition-all duration-500"
                  style={{ width: scanStage === 0 ? '32%' : scanStage === 1 ? '72%' : '100%' }}
                />
              </div>
            </div>

            <div className="mt-3 space-y-1.5 text-xs">
              <div className="flex items-center gap-2 text-emerald-300">
                <ShieldCheck className="h-4 w-4" />
                端側自動遮蔽姓名與券商帳號（零隱私外洩）
              </div>
              <div className={`flex items-center gap-2 ${scanStage >= 1 ? 'text-amber-200' : 'text-slate-500'}`}>
                <Sparkles className="h-4 w-4" />
                辨識跨券商 6 檔持股：緯創、廣達、台積電、鴻海、長榮、0056
              </div>
              <div className={`flex items-center gap-2 ${scanStage >= 2 ? 'text-sky-300' : 'text-slate-500'}`}>
                <CheckCircle2 className="h-4 w-4" />
                對齊今日三大法人、主/被動 ETF 與隔日沖分點流向…
              </div>
            </div>
          </div>
        )}

        {step === 'done' && (
          <div className="mt-4 space-y-3 rounded-2xl border border-emerald-500/35 bg-emerald-950/20 p-4">
            <div className="flex items-center gap-2 text-sm font-extrabold text-emerald-300">
              <CheckCircle2 className="h-5 w-5" />
              3 秒辨識完成！已匯入 6 檔跨券商持股
            </div>
            <div className="flex flex-wrap gap-1.5 text-[11px]">
              {['3231 緯創 (元大)', '2382 廣達 (富邦)', '2330 台積電 (元大)', '2317 鴻海 (國泰·免成本)', '2603 長榮 (富邦)', '0056 元大高股息 (國泰)'].map(
                (label) => (
                  <span
                    key={label}
                    className="rounded-lg border border-slate-700 bg-slate-900 px-2 py-1 text-slate-200"
                  >
                    {label}
                  </span>
                )
              )}
            </div>
            <p className="text-[11px] leading-relaxed text-amber-200/90">
              💡 <strong>2317 鴻海</strong> 截圖未含成本沒關係！進主頁後可先看法人與隔日沖成本座標，想看站位時再 1 秒補齊。
            </p>
            <button
              onClick={() => onCompleteImport('screenshot')}
              className="w-full rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 py-3 text-sm font-extrabold text-slate-950 shadow-lg shadow-amber-500/20 hover:brightness-110 cursor-pointer"
            >
              立即開啟我的聰明錢護盤雷達 →
            </button>
          </div>
        )}

        {step === 'email' && (
          <div className="mt-4 space-y-3 rounded-2xl border border-sky-500/30 bg-slate-950/80 p-4 text-xs">
            <div className="font-bold text-sky-300">10 秒設定電子對帳單自動同步</div>
            <p className="leading-relaxed text-slate-300">
              在 Gmail 針對券商每日「買賣成交回報信」設定自動轉寄至你的專屬加密信箱，系統只解析<strong>代號、張數、成交均價</strong>，不碰任何券商帳密或下單憑證：
            </p>
            <div className="flex items-center justify-between rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 font-mono text-[11px] text-amber-300">
              <span>sync-a8f2@radar.cmoney.tw</span>
              <button
                onClick={handleCopyEmail}
                className="flex items-center gap-1 rounded-lg bg-slate-800 px-2 py-1 text-slate-200 hover:bg-slate-700 cursor-pointer"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? '已複製' : '複製'}
              </button>
            </div>
            <div className="rounded-lg bg-slate-900/90 p-2.5 text-[10.5px] text-slate-400">
              🚀 <strong>Phase 3 Roadmap 預告</strong>：未來將與合作券商串接 OAuth <strong>「唯讀（無下單權限）」</strong>庫存同步 API，無須上傳高風險 .pfx 下單憑證。
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setStep('menu')}
                className="flex-1 rounded-xl border border-slate-700 py-2.5 font-bold text-slate-300 cursor-pointer"
              >
                返回
              </button>
              <button
                onClick={() => onCompleteImport('sample')}
                className="flex-1 rounded-xl bg-sky-500 py-2.5 font-extrabold text-slate-950 cursor-pointer"
              >
                先看範例庫存 →
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
