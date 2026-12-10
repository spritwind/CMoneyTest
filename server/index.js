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

// Healthcheck endpoint for Railway & status verification
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'CMoneyTest',
    timestamp: new Date().toISOString(),
    node: process.version,
    env: process.env.RAILWAY_ENVIRONMENT_NAME || process.env.NODE_ENV || 'development',
  });
});

// Sample API route — replace or expand during vibe coding
app.get('/api/info', (_req, res) => {
  res.json({
    message: 'API is ready for vibe coding',
    commit: process.env.RAILWAY_GIT_COMMIT_SHA?.slice(0, 7) || 'local',
    branch: process.env.RAILWAY_GIT_BRANCH || 'local',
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
