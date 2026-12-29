# Tailor Desk

Offline-first tailoring shop management app — customers, measurements, orders and payments — built with React 19 + Vite, Dexie (IndexedDB) and a PWA service worker.

## Run locally

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # production build into dist/
npm run preview    # serve dist/ at http://localhost:4173
npm run lint
```

## Offline use (no internet needed)

The app is an installable PWA and works with zero network after the first load:

- **Fonts are self-hosted** (Inter variable font in `src/assets/fonts/`) — no Google Fonts / CDN requests.
- **Data lives in IndexedDB** (`TailorDeskDB`) — customers, measurements, orders, payments all persist locally.
- **App shell is precached** by the generated service worker (`vite-plugin-pwa` / Workbox) — JS, CSS, HTML, fonts and icons are cached on first visit.

To use it offline:

1. `npm run build`
2. `npm run preview` (or deploy `dist/` to any HTTPS host)
3. Open the URL once while online — the service worker installs and caches everything.
4. From then on the app opens even with no server / no wifi. In Chrome/Edge you can also click the install icon in the address bar to add it as a desktop app.

New builds are picked up automatically (`registerType: 'autoUpdate'`); the page refreshes once the updated cache is ready.

Note: service workers require `http://localhost` or HTTPS. Opening `dist/index.html` directly via `file://` will not work.

## Project notes

- Entry: `src/main.jsx` wraps `App` in `DatabaseErrorBoundary` and `DatabaseInitializer` (seeds 21 garments + measurement templates).
- Sidebar navigation lives in `src/App.jsx` (`navigation` array).
- PWA config: `vite.config.js`; icons in `public/` (`pwa-192x192.png`, `pwa-512x512.png`, `pwa-maskable-512x512.png`, `apple-touch-icon.png`).
