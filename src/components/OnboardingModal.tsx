import { useEffect, useState } from 'react';
import {
  Camera,
  Check,
  CheckCircle2,
  Copy,
  EyeOff,
  FileLock2,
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
  onCompleteImport: (mode: 'screenshot' | 'email' | 'sample') => void;
  onClose: () => void;
}

export default function OnboardingModal({
  open,
  privacyMode,
  onTogglePrivacy,
  onCompleteImport,
  onClose,
}: OnboardingModalProps) {
  const [step, setStep] = useState<'menu' | 'scanning' | 'done' | 'email' | 'email_syncing' | 'email_done'>('menu');
  const [scanStage, setScanStage] = useState(0);
  const [copiedAddr, setCopiedAddr] = useState(false);
  const [copiedFilter, setCopiedFilter] = useState(false);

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
    const t3 = setTimeout(() => setStep('done'), 1600);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [step]);

  useEffect(() => {
    if (step !== 'email_syncing') return;
    const t = setTimeout(() => setStep('email_done'), 1150);
    return () => clearTimeout(t);
  }, [step]);

  if (!open) return null;

  const filterRule = 'from:(yuanta.com OR fubon.com OR cathaysec.com) subject:(成交回報 OR 對帳單)';

  const handleCopyEmail = () => {
    navigator.clipboard?.writeText('sync-a8f2@cmoney.tw').catch(() => {});
    setCopiedAddr(true);
    setTimeout(() => setCopiedAddr(false), 2000);
  };

  const handleCopyFilter = () => {
    navigator.clipboard?.writeText(filterRule).catch(() => {});
    setCopiedFilter(true);
    setTimeout(() => setCopiedFilter(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 backdrop-blur-sm sm:items-center sm:p-4">
      <div className="max-h-[92vh] w-full max-w-[430px] overflow-y-auto rounded-t-3xl border border-white/15 bg-[#0c1324] p-5 shadow-2xl sm:rounded-3xl">
        <div className="flex items-start justify-between">
          <div>
            <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/40 bg-amber-500/15 px-2.5 py-0.5 text-[10px] font-bold text-amber-300">
              <Sparkles className="h-3 w-3" />
              零隱私壓力匯入 · 免綁券商帳密與憑證
            </span>
            <h3 className="mt-1.5 text-lg font-extrabold text-white">
              讓 AI 看懂你的真實持股部位
            </h3>
            <p className="mt-0.5 text-xs text-slate-400">
              不讀整個信箱、不存身分證、免填成本也能先看聰明錢流向與風險。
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
            {/* 第一名：Gmail 對帳單自動轉寄規則（設定一次，終身 0 操作全自動） */}
            <button
              onClick={() => setStep('email')}
              className="group w-full rounded-2xl border border-amber-400/55 bg-gradient-to-r from-amber-500/18 via-[#121c36] to-[#0f1629] p-3.5 text-left transition hover:border-amber-300 cursor-pointer"
            >
              <div className="flex items-start gap-3">
                <div className="rounded-xl bg-amber-500/20 p-2.5 text-amber-300">
                  <Mail className="h-5 w-5" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-sm font-extrabold text-white">
                      Gmail 對帳單自動轉寄
                    </span>
                    <span className="shrink-0 rounded-md bg-gradient-to-r from-amber-400 to-orange-500 px-1.5 py-0.5 text-[9.5px] font-black text-slate-950">
                      #1 終身0操作
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] leading-relaxed text-slate-300">
                    <strong>不授權讀取整個 Gmail！</strong>30 秒設一條篩選規則，只自動轉寄券商成交回報，盤後自動更新張數、均價與手續費。
                  </p>
                </div>
              </div>
            </button>

            {/* 第二名：3 秒截圖端側馬賽克（冷啟動破冰） */}
            <button
              onClick={() => setStep('scanning')}
              className="w-full rounded-2xl border border-sky-500/35 bg-slate-900/75 p-3.5 text-left transition hover:border-sky-400 cursor-pointer"
            >
              <div className="flex items-start gap-3">
                <div className="rounded-xl bg-sky-500/15 p-2.5 text-sky-300">
                  <Camera className="h-5 w-5" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-white">
                      AI 截圖／集保 e 手掌握匯入
                    </span>
                    <span className="rounded bg-sky-500/20 px-1.5 py-0.5 text-[9.5px] font-bold text-sky-300">
                      3 秒冷啟動
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] leading-relaxed text-slate-400">
                    手機端側自動遮蔽姓名與帳號（原圖不上傳），辨識跨券商持股，<strong>免填成本也能先看風險</strong>。
                  </p>
                </div>
              </div>
            </button>

            {/* 入口 3：一鍵範例 */}
            <button
              onClick={() => onCompleteImport('sample')}
              className="flex w-full items-center justify-center gap-2 rounded-2xl border border-white/10 bg-white/[0.05] py-3 text-xs font-bold text-slate-200 transition hover:bg-white/[0.09] cursor-pointer"
            >
              <Zap className="h-4 w-4 text-amber-400" />
              一鍵體驗真實上班族 6 檔跨券商範例庫存
            </button>
          </div>
        )}

        {/* Gmail 自動轉寄規則（30 秒引導 + 加密 PDF 本機解密資安亮點 + 模擬自動同步） */}
        {step === 'email' && (
          <div className="mt-4 space-y-3 rounded-2xl border border-amber-400/35 bg-slate-950/85 p-4 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-extrabold text-amber-300">
                ⚡ 30 秒設定一次，從此買賣 0 手動輸入
              </span>
              <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-[9.5px] font-bold text-emerald-300">
                免 OAuth 讀全信箱
              </span>
            </div>

            <p className="text-[11px] leading-relaxed text-slate-300">
              不需授權讀取你的整個 Gmail！只要新增一條篩選器，將券商盤後寄出的「成交回報／對帳單」自動轉寄至你的專屬收件址：
            </p>

            {/* Step 1: 專屬收件址 */}
            <div className="space-y-1">
              <div className="text-[10.5px] font-bold text-slate-400">① 複製專屬收件址</div>
              <div className="flex items-center justify-between rounded-xl border border-white/12 bg-slate-900 px-3 py-2 font-mono text-[11px] text-amber-300">
                <span>sync-a8f2@cmoney.tw</span>
                <button
                  onClick={handleCopyEmail}
                  className="flex items-center gap-1 rounded-lg bg-slate-800 px-2 py-1 text-[10.5px] text-slate-200 hover:bg-slate-700 cursor-pointer"
                >
                  {copiedAddr ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                  {copiedAddr ? '已複製' : '複製'}
                </button>
              </div>
            </div>

            {/* Step 2: 預填好的 Gmail 篩選條件 */}
            <div className="space-y-1">
              <div className="text-[10.5px] font-bold text-slate-400">② 貼上 Gmail 篩選條件（只轉寄成交信）</div>
              <div className="flex items-center justify-between gap-2 rounded-xl border border-white/12 bg-slate-900 px-3 py-2">
                <span className="truncate font-mono text-[10px] text-sky-300">{filterRule}</span>
                <button
                  onClick={handleCopyFilter}
                  className="flex shrink-0 items-center gap-1 rounded-lg bg-slate-800 px-2 py-1 text-[10.5px] text-slate-200 hover:bg-slate-700 cursor-pointer"
                >
                  {copiedFilter ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                  {copiedFilter ? '已複製' : '複製'}
                </button>
              </div>
            </div>

            {/* 加分資安護欄：加密 PDF 本地端側解密，雲端絕不存身分證 */}
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-950/25 p-3 text-[11px] leading-relaxed">
              <div className="flex items-center gap-1.5 font-extrabold text-emerald-300">
                <FileLock2 className="h-4 w-4 shrink-0" />
                資安零妥協：加密對帳單「本機解密」機制
              </div>
              <ul className="mt-1.5 space-y-1 text-[10.5px] text-slate-300">
                <li>
                  • <strong>無密碼成交回報信正文</strong>：盤後自動解析代號、張數、均價與手續費。
                </li>
                <li>
                  • <strong>含身分證密碼之對帳單 PDF</strong>：於<strong>手機端側本地解密</strong>後只上傳純交易明細，<strong>雲端絕不明文保存身分證字號</strong>！
                </li>
              </ul>
            </div>

            <div className="flex gap-2 pt-1">
              <button
                onClick={() => setStep('menu')}
                className="rounded-xl border border-white/12 px-3.5 py-2.5 text-xs font-bold text-slate-300 hover:bg-white/5 cursor-pointer"
              >
                返回
              </button>
              <button
                onClick={() => setStep('email_syncing')}
                className="flex-1 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 py-2.5 text-xs font-extrabold text-slate-950 shadow-lg shadow-amber-500/20 hover:brightness-110 cursor-pointer"
              >
                模擬測試：接收今日券商對帳單 →
              </button>
            </div>
          </div>
        )}

        {step === 'email_syncing' && (
          <div className="mt-4 space-y-3 rounded-2xl border border-amber-400/35 bg-slate-950/90 p-4 text-xs">
            <div className="flex items-center gap-2 font-bold text-amber-300">
              <Mail className="h-4 w-4 animate-pulse" />
              正在接收並解析轉寄之券商成交回報信…
            </div>
            <div className="space-y-1.5 text-[11px] text-slate-300">
              <div className="flex items-center gap-2 text-emerald-300">
                <ShieldCheck className="h-4 w-4" />
                驗證僅含成交回報（未存取任何私人郵件）
              </div>
              <div className="flex items-center gap-2 text-sky-300">
                <FileLock2 className="h-4 w-4" />
                PDF 附件於手機本機安全解密（雲端零留存身分證字號）
              </div>
            </div>
          </div>
        )}

        {step === 'email_done' && (
          <div className="mt-4 space-y-3 rounded-2xl border border-emerald-500/40 bg-emerald-950/25 p-4">
            <div className="flex items-center gap-2 text-sm font-extrabold text-emerald-300">
              <CheckCircle2 className="h-5 w-5" />
              自動轉寄同步成功！日後買賣 0 手動操作
            </div>
            <p className="text-[11px] leading-relaxed text-slate-200">
              已自動擷取元大／富邦／國泰共 6 檔持股之<strong>最新張數、成交均價與手續費</strong>；未來只要盤後收到券商回報信，庫存與五層成本座標都會全自動更新！
            </p>
            <button
              onClick={() => onCompleteImport('email')}
              className="w-full rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 py-3 text-sm font-extrabold text-slate-950 shadow-lg hover:brightness-110 cursor-pointer"
            >
              進入 AI 聰明錢護盤雷達 →
            </button>
          </div>
        )}

        {step === 'scanning' && (
          <div className="mt-4 rounded-2xl border border-amber-500/30 bg-slate-950/90 p-4">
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
                端側自動遮蔽姓名與券商帳號（原圖不上傳雲端）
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
              💡 <strong>2317 鴻海</strong> 截圖未含成本沒關係！進主頁後可用滑桿、選日期或一句語音 1 秒補齊。
            </p>
            <button
              onClick={() => onCompleteImport('screenshot')}
              className="w-full rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 py-3 text-sm font-extrabold text-slate-950 shadow-lg shadow-amber-500/20 hover:brightness-110 cursor-pointer"
            >
              立即開啟我的聰明錢護盤雷達 →
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
