# Vacafy Web — Vercel Deployment

This app is built with Vite + React and can be deployed to Vercel as static files, with API requests proxied to your FastAPI backend via a Vercel Edge Function.

## Prereqs
- A running FastAPI backend reachable from the internet (e.g., railway, render, fly.io, or your own server)
- Its base URL, e.g. `https://vacafy-backend.example.com`

## Configure
1. In Vercel Project Settings → Environment Variables, add:
   - `BACKEND_URL` = `https://vacafy-backend.example.com`
2. Optional: if you host front+backend under the same domain and don’t need the proxy, you can set `VITE_API_BASE` to an alternate URL. By default, the app will use `window.location.origin` in production and call `/api/...`, which is routed by Vercel to the Edge proxy.

## Build & Deploy
The Vercel project should be rooted at `vacafy-web/`.

- Build command: `npm run build`
- Output directory: `dist`

This repo includes `vercel.json` that:
- Serves `dist/` as static files
- Routes `/api/*` to the Edge function at `api/proxy.ts`
- Falls back all other paths to SPA `dist/index.html`

## Local test
- Dev: `npm run dev` (Vite proxy sends `/api` to `http://127.0.0.1:8000`)
- Prod preview: `npm run build` then `npx serve dist` (API calls will target `/api`+ → won’t work locally without Vercel; set `VITE_API_BASE` in a `.env` for local preview if needed)

## Notes
- CORS: Because frontend → Edge → backend is server-side, you generally won’t need CORS on the backend for the browser. Keep it allowed for native/mobile as needed.
- Auth headers: The proxy forwards all headers including Authorization.
- Timeouts: For long-running endpoints, consider increasing Vercel function timeouts or using a dedicated API host.