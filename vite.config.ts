import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icons/dayflow.svg'],
      manifest: {
        name: 'DAYFLOW',
        short_name: 'DAY',
        description: 'Your personal workspace and photography business, together.',
        theme_color: '#101827',
        background_color: '#0b1220',
        display: 'standalone',
        start_url: './',
        scope: './',
        icons: [{ src: 'icons/dayflow.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any maskable' }]
      },
      workbox: { navigateFallback: 'index.html', globPatterns: ['**/*.{js,css,html,svg,woff2}'] }
    })
  ],
  build: { outDir: 'dist', sourcemap: true }
});