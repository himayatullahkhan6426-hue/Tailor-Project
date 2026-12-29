import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      // New versions take over automatically; app keeps working from cache offline.
      registerType: 'autoUpdate',
      injectRegister: 'auto',
      manifest: {
        name: 'Tailor Desk — Tailoring Shop Management',
        short_name: 'Tailor Desk',
        description:
          'Offline-first tailoring shop management: customers, measurements, orders and payments.',
        theme_color: '#7653d6',
        background_color: '#f7f7fb',
        display: 'standalone',
        orientation: 'any',
        start_url: '/',
        scope: '/',
        icons: [
          {
            src: 'pwa-192x192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: 'pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: 'pwa-maskable-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        // Precache the whole app shell (JS, CSS, HTML, fonts, icons) so it
        // boots with no network at all after the first visit.
        globPatterns: ['**/*.{js,css,html,svg,png,webp,ico,woff,woff2,json}'],
        navigateFallback: '/index.html',
        cleanupOutdatedCaches: true,
        clientsClaim: true,
        skipWaiting: true,
      },
      devOptions: {
        enabled: false,
      },
    }),
  ],
})
