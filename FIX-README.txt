HomeGrid Netlify Demo Deployment Notes
====================================
1. Root Cause Resolved:
   - Restored missing src/data/ modules (localDemoDataProvider.ts, localDemoStorage.ts, localRoutes.ts, localStore.ts, localRouter.ts, localAuth.ts, localAssist.ts, index.ts).
   - Fixed .gitignore rule to `/data/` (anchored to repo root) so `src/data/` is tracked in Git.
   - Aligned `esbuild` devDependency with `vite` 8 so `npm ci` and `npm install` succeed cleanly on Netlify.

2. Netlify Configuration (`netlify.toml`):
   - Build command: `npm run build`
   - Publish directory: `dist`
   - Environment: `NODE_VERSION = "22"`, `VITE_HOMEGRID_DEMO_MODE = "true"`
   - SPA redirect: `/* -> /index.html (200)`

3. Demo Mode Disclaimer:
   - Browser storage (`localStorage`), simulated authentication, dual-OTP codes (`4821` / `7396`), payment simulation, and offline HomeGrid Assist catalog matching are for demonstration/exhibition only and do not represent production security.
   - Do not enter real CNIC numbers, personal addresses, or financial credentials.
