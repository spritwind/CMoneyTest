import { useEffect, useState } from 'react';
import { Activity, CheckCircle2, GitBranch, RefreshCw, Server } from 'lucide-react';

interface HealthData {
  status: string;
  service: string;
  timestamp: string;
  node: string;
  env: string;
}

interface InfoData {
  message: string;
  commit: string;
  branch: string;
}

export default function App() {
  const [health, setHealth] = useState<HealthData | null>(null);
  const [info, setInfo] = useState<InfoData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadStatus = async () => {
    setLoading(true);
    setError(null);
    try {
      const [hRes, iRes] = await Promise.all([
        fetch('/api/health'),
        fetch('/api/info'),
      ]);
      if (!hRes.ok || !iRes.ok) {
        throw new Error('Backend API unavailable');
      }
      setHealth(await hRes.json());
      setInfo(await iRes.json());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStatus();
  }, []);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-6">
      <div className="w-full max-w-xl rounded-2xl border border-slate-800 bg-slate-900/80 p-8 shadow-2xl backdrop-blur">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
              <Activity className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-xl font-semibold tracking-tight text-white">
                CMoneyTest Starter
              </h1>
              <p className="text-sm text-slate-400">
                React + Vite + Tailwind + Express · Railway Auto-Deploy
              </p>
            </div>
          </div>

          <button
            onClick={loadStatus}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700 disabled:opacity-50 transition cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            刷新
          </button>
        </div>

        <div className="mt-6 space-y-3">
          {error ? (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-300">
              API 連線失敗：{error}
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/60 px-4 py-3">
                <span className="flex items-center gap-2 text-sm text-slate-400">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                  服務狀態
                </span>
                <span className="inline-flex items-center gap-2 text-sm font-medium text-emerald-400">
                  <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                  {health ? `${health.status.toUpperCase()} (${health.env})` : '檢查中...'}
                </span>
              </div>

              <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/60 px-4 py-3">
                <span className="flex items-center gap-2 text-sm text-slate-400">
                  <GitBranch className="h-4 w-4 text-sky-400" />
                  部署版本
                </span>
                <span className="font-mono text-sm text-slate-200">
                  {info ? `${info.branch} @ ${info.commit}` : '—'}
                </span>
              </div>

              <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/60 px-4 py-3">
                <span className="flex items-center gap-2 text-sm text-slate-400">
                  <Server className="h-4 w-4 text-violet-400" />
                  執行環境
                </span>
                <span className="font-mono text-sm text-slate-200">
                  {health ? `Node ${health.node}` : '—'}
                </span>
              </div>
            </>
          )}
        </div>

        <div className="mt-6 rounded-xl border border-slate-800/80 bg-slate-950/40 p-4 text-xs text-slate-400 leading-relaxed">
          <p className="font-medium text-slate-300 mb-1">開發與即時更新流程</p>
          <p>
            本機執行 <code className="text-emerald-300">npm run dev</code> 即時開發，修改後{' '}
            <code className="text-sky-300">git push</code> 至 <code className="text-slate-200">main</code>，Railway 即會自動建置並更新此公開網址。
          </p>
        </div>
      </div>
    </div>
  );
}
