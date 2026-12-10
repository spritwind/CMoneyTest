import express from 'express';
import cors from 'cors';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const distDir = path.resolve(__dirname, '../dist');

const app = express();
const PORT = Number(process.env.PORT) || 3001;

app.use(cors());
app.use(express.json({ limit: '10mb' }));

// In-memory lightweight state for live demo telemetry (Guardrail CSAT + sync events)
const telemetryState = {
  helpfulCount: 142,
  vagueCount: 11,
  checkInEvents: 0,
  paywallViews: 0,
  proTrials: 0,
  recentLogs: [],
};

// Healthcheck endpoint for Railway & status verification (DO NOT REMOVE)
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'CMoneyTest',
    timestamp: new Date().toISOString(),
    node: process.version,
    env: process.env.RAILWAY_ENVIRONMENT_NAME || process.env.NODE_ENV || 'development',
  });
});

// Deployment info route
app.get('/api/info', (_req, res) => {
  res.json({
    message: 'CMoney AI 聰明錢護盤雷達 API ready',
    commit: process.env.RAILWAY_GIT_COMMIT_SHA?.slice(0, 7) || 'local',
    branch: process.env.RAILWAY_GIT_BRANCH || 'local',
  });
});

// Guardrail CSAT & product analytics telemetry endpoint
app.get('/api/telemetry', (_req, res) => {
  const total = telemetryState.helpfulCount + telemetryState.vagueCount;
  res.json({
    ...telemetryState,
    csatRate: total > 0 ? Math.round((telemetryState.helpfulCount / total) * 100) : 0,
  });
});

app.post('/api/telemetry', (req, res) => {
  const { type, stockCode, detail } = req.body || {};
  if (type === 'helpful') telemetryState.helpfulCount += 1;
  if (type === 'vague') telemetryState.vagueCount += 1;
  if (type === 'checkin') telemetryState.checkInEvents += 1;
  if (type === 'paywall_view') telemetryState.paywallViews += 1;
  if (type === 'pro_trial') telemetryState.proTrials += 1;

  telemetryState.recentLogs.unshift({
    type: type || 'event',
    stockCode: stockCode || null,
    detail: detail || '',
    at: new Date().toISOString(),
  });
  if (telemetryState.recentLogs.length > 20) {
    telemetryState.recentLogs.pop();
  }

  const total = telemetryState.helpfulCount + telemetryState.vagueCount;
  res.json({
    ok: true,
    helpfulCount: telemetryState.helpfulCount,
    vagueCount: telemetryState.vagueCount,
    csatRate: total > 0 ? Math.round((telemetryState.helpfulCount / total) * 100) : 0,
    checkInEvents: telemetryState.checkInEvents,
  });
});

// Serve static frontend in production (after `npm run build`)
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.use((req, res, next) => {
    if (req.path.startsWith('/api')) {
      return next();
    }
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

// 404 handler for unknown API routes
app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'API endpoint not found' });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`[server] listening on http://0.0.0.0:${PORT}`);
});
