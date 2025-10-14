# Vacafy Web

Vite + React 18 web app for Vacafy. Includes basic pages for Home, Auth, Trips, Booking (flights), Hotels, and AI Assist.

## Develop

- Install deps once:
  - npm install
- Start dev server:
  - npm run dev
- Open: http://localhost:3001

## Build

- Production build: npm run build
- Preview built app: npm run preview

## API base configuration

The app uses a runtime-configurable API base URL so you can point to different backends without rebuilding.

Options (in priority order):
1) Create `public/vacafy-web.config.js` with:
```
window.__VACAFY_API_BASE__ = 'http://127.0.0.1:8000';
```
2) Or set in dev tools console:
```
localStorage.setItem('VACAFY_API_BASE', 'https://api.example.com');
```

If neither is set, the app defaults to `http://localhost:8000`.

## Notes

- Tailwind CDN is used for utility classes. Animations and small theme helpers live in `src/lib/animations.css`.
- Theme toggle writes `data-theme` on `<html>` and persists to `localStorage`.
- Booking and Hotels pages include client-side helpers and filters. Payment is in demo mode unless backend checkout is configured.
