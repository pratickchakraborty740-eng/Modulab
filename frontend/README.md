# ModuLab frontend

React 18 + TypeScript + Vite + Tailwind + React Router 6. See the root [README](../README.md) for full setup.

```bash
npm install
npm run dev          # http://localhost:5173  (proxies /api to the backend on :8000)
npm test             # Vitest
npm run typecheck
npm run build && npm run preview
```

```text
src/
  App.tsx                 route table (lazy-loaded pages)
  auth/                   AuthContext, route guards, client-side validation
  theme/                  ThemeProvider (light / dark / system)
  layouts/                Navbar, Footer, App / Auth / Dashboard / ModulationLab layouts
  pages/                  every routed page
  services/http.ts        API client: in-memory access token, silent refresh, CSRF header
  services/api.ts         typed endpoints
  simulation/ simulations/ adaptive/ ml/   the simulation, passband, adaptive and ML engines (no React)
  experiments/ quiz/      experiment definitions and the 80 quiz questions
  test/                   integration tests with a fake API server
```
