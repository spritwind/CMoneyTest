# CMoneyTest

Full-stack starter template (React 19 + Vite + Tailwind CSS v4 + Express) configured for instant GitHub push → Railway auto-deploy.

## Local Development

```bash
npm install
npm run dev
```

- Frontend (Vite HMR): `http://localhost:5173` (proxies `/api/*` to `http://localhost:3001`)
- Backend (Express): `http://localhost:3001`

## Production / Railway Auto-Deploy

Every `git push origin main` triggers an automatic Railway build (`npm run build`) and start (`npm start`), serving both `/api/*` and the built `dist/` SPA from a single service and URL.
