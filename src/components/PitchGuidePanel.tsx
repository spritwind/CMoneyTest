import { useState } from 'react';
import { BookOpen, ChevronDown, ChevronUp, ShieldCheck } from 'lucide-react';

interface PitchGuidePanelProps {
  csatRate: number;
  helpfulCount: number;
  vagueCount: number;
}

const PITCH_ITEMS = [
  {
    q: '1. 一句話解法核心',
    a: '把庫存從「回顧過去虧損的記帳表」，重定義為「只針對你真實部位運作的 AI 聰明錢護盤雷達」——用 3 秒零隱私匯入換取「法人 × 主被動 ETF × 隔日沖」專屬光束圖與 4 大成本座標尺，再用盤後 1 秒確認卡打造越用越準的承諾層飛輪。',
  },
  {
    q: '2. 目標用戶不輸入真實持股的真正原因？',
    a: '鎖定「5–10 檔、跨 2–3 家券商、沒空盯盤的上班族散戶」。4 大阻力：① 虧損鴕鳥心態（不想看綠油油損益）；② 跨券商手動記帳摩擦極高；③ 價值不對稱（輸完只得到跟券商一樣的表格）；④ 隱私焦慮（怕綁帳密、不想曝光總身家）。',
  },
  {
    q: '3. 如何讓用戶願意嘗試第一次輸入？',
    a: '① 3 秒截圖端側馬賽克（免帳密）＋「隱藏總金額只看比例」降隱私門檻；② 免填成本就能先看聰明錢流向；③ 用 CMoney 獨家護城河「五層成本座標尺（波段高手 / 主被動 ETF / 外資分點 / 今日隔日沖 vs 我的成本）」當誘餌，並提供 3 種 1 秒零摩擦輸入（直覺拖滑桿、忘記價格直接選成交日期反推、一句語音更新），徹底消滅打字阻力。',
  },
  {
    q: '4. 輸入後能做到哪些通用看盤工具做不到的事？',
    a: '① 把 40 格全市場雜訊收斂成「誰在動我的 6 檔錢」雙維度光束蜂巢（法人/主被動 ETF ＋ 4 類分點狙擊陣營：隔日沖/波段高手/外資分點/散戶融資）；② 跨券商隱藏供應鏈曝險 X 光＋大盤壓力測試金額；③ 時事新聞轉譯為「對我這包部位的曝險與傳導路徑」；④ 針對真實權重的合規焦慮試算。',
  },
  {
    q: '5. 如何讓用戶持續更新，而不是輸入一次就消失？',
    a: '庫存死因不是「匯入」而是「不會更新」。靠雙軌閉環：① 被動轉寄電子對帳單；② 主動「盤後 1 秒確認卡」（僅在個股觸及成本或隔日沖異動時問「今天有動嗎？沒動/+1/-1」），點完當秒重算風險與隔日沖站位；Phase 3 再與合作券商談 OAuth 唯讀 API（絕不要求 .pfx 下單憑證）。',
  },
  {
    q: '6. 最關鍵假設 & 下一步驗證計畫？',
    a: '關鍵假設：匯入後 30 秒內給出「專屬持股的隔日沖/主動 ETF 成本座標與隱藏曝險」，能大幅提升首次匯入與 14 天回訪更新率。驗證：找 300–500 位《籌碼 K 線》自選股 ≥5 檔上班族做 A/B Test，看：① 首次 ≥3 檔匯入率（目標 >35%）；② D14 持續更新率（北極星 >25%）；③ 護欄指標 CSAT >75% 與 B 組結果導向付費牆轉換率。',
  },
  {
    q: '7. 如何用 AI 工具完成這個 Prototype？（含合規控管）',
    a: '以 Antigravity 主導全端架構與實作，協同 Claude Fable 5.2 做 CMoney VP 視角盲點審查（收斂出「1 秒確認卡」、聚焦蜂巢主視覺、嚴守金管會投顧合規紅線：成本標明推估口徑、分點須合法授權、絕不輸出買賣明牌），直接建置 React 19 + Express 5 全端並透過 GitHub 自動部署至 Railway 現場可測。',
  },
];

export default function PitchGuidePanel({ csatRate, helpfulCount, vagueCount }: PitchGuidePanelProps) {
  const [open, setOpen] = useState(false);

  return (
    <div className="rounded-2xl border border-indigo-500/35 bg-indigo-950/20 p-3.5">
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between text-left cursor-pointer"
      >
        <div className="flex items-center gap-2">
          <BookOpen className="h-4 w-4 text-indigo-400" />
          <div>
            <div className="text-xs font-extrabold text-indigo-200">
              Pitch 考官必答 7 題提詞 ＆ 券商 API 三階段策略
            </div>
            <div className="text-[10px] text-slate-400">
              即時後端 Guardrail CSAT：{csatRate}%（👍 {helpfulCount} / 👎 {vagueCount}）
            </div>
          </div>
        </div>
        {open ? (
          <ChevronUp className="h-4 w-4 text-indigo-300" />
        ) : (
          <ChevronDown className="h-4 w-4 text-indigo-300" />
        )}
      </button>

      {open && (
        <div className="mt-3 space-y-2.5 border-t border-indigo-500/20 pt-3 text-[11px] leading-relaxed">
          {PITCH_ITEMS.map((item) => (
            <div key={item.q} className="rounded-xl bg-slate-950/70 p-2.5">
              <div className="font-bold text-amber-300">{item.q}</div>
              <p className="mt-1 text-slate-300">{item.a}</p>
            </div>
          ))}

          <div className="rounded-xl border border-emerald-500/25 bg-emerald-950/20 p-2.5">
            <div className="flex items-center gap-1.5 font-bold text-emerald-300">
              <ShieldCheck className="h-3.5 w-3.5" />
              台灣券商 API 憑證串接：三階段 Roadmap 回應
            </div>
            <p className="mt-1 text-slate-300">
              • <strong>Phase 1（冷啟動）</strong>：截圖端側遮罩＋免填金額＋成本座標誘餌（避開 95% 用戶卡在 .pfx 憑證門檻）。<br />
              • <strong>Phase 2（零痛同步）</strong>：轉寄電子對帳單＋盤後 1 秒確認卡。<br />
              • <strong>Phase 3（商業飛輪）</strong>：以千萬會員流量與策略券商談 <strong>OAuth 唯讀庫存 API</strong>，結合開戶導流創造 B2B2C 收益。
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
