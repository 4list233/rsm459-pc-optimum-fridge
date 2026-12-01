import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import basicSsl from '@vitejs/plugin-basic-ssl';

// PWA + offline-first config. "Precache the app shell + seed data": seed data is a plain
// TS module bundled into the main JS chunk (src/data/seed), so the default JS/CSS/HTML
// glob below already covers it — there is no separate seed-data asset to precache.
//
// `npm run dev:phone` sets HTTPS_DEV=true so the dev server serves over HTTPS — the QR
// camera scanner (F1) needs a secure context to call getUserMedia() on a phone that isn't
// localhost (README.md "On a phone, same Wi-Fi"). Plain `npm run dev` stays plain HTTP.
const httpsForPhoneTesting = process.env.HTTPS_DEV === 'true';

export default defineConfig({
  plugins: [
    react(),
    ...(httpsForPhoneTesting ? [basicSsl()] : []),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icons/*.svg'],
      manifest: {
        name: 'PC Optimum Fridge — Concept Prototype',
        short_name: 'PCO Fridge',
        description:
          'Team 6 (RSM459) concept prototype for a class pitch. Not an official Loblaw or PC Optimum product.',
        start_url: '/',
        display: 'standalone',
        // App-shell restyle: matches tokens.css's light PC Optimum-like theme
        // (--color-bg / --color-accent) instead of the old dark placeholder theme.
        background_color: '#fbf3ef',
        theme_color: '#1c2673',
        icons: [
          { src: 'icons/icon-192.svg', sizes: '192x192', type: 'image/svg+xml' },
          { src: 'icons/icon-512.svg', sizes: '512x512', type: 'image/svg+xml' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,webmanifest}'],
        // F10 / day-3 offline e2e check: without an explicit navigateFallback, Workbox's
        // generated SW only serves a precached URL for an *exact* request-URL match, so a
        // full reload of "/" while offline (not just an in-app client-side route change)
        // falls through to the network and fails even though every JS/CSS chunk and
        // index.html itself are precached. Routing every navigation request to the
        // precached index.html is correct for this app anyway (HashRouter — see App.tsx —
        // means every "page" the browser can navigate to is the same index.html with a
        // different #hash, which the SW never even sees).
        navigateFallback: '/index.html',
      },
    }),
  ],
  server: {
    // `npm run dev -- --host` so the app is reachable from a phone on the same Wi-Fi (README.md).
    host: true,
  },
  test: {
    // Two projects (Vitest 4's replacement for the removed `environmentMatchGlobs`) so
    // pure-logic tests (src/logic, src/lib, src/data/seed) keep running in plain 'node' per
    // the day-1 convention ("no React, no DOM" purity — see README.md "Scope notes"), while
    // component tests (*.test.tsx) get jsdom for real DOM/React Testing Library behaviour.
    projects: [
      {
        extends: true,
        test: {
          name: 'logic',
          environment: 'node',
          include: ['src/**/*.test.ts'],
        },
      },
      {
        extends: true,
        test: {
          name: 'components',
          environment: 'jsdom',
          include: ['src/**/*.test.tsx'],
          setupFiles: ['./src/test/setup.ts'],
        },
      },
    ],
  },
});
