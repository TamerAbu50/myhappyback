import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// base: './' damit die App unter https://<name>.github.io/<repo>/ läuft.
export default defineConfig({
  base: './',
  plugins: [
    react(),
    VitePWA({
      registerType: 'prompt',
      injectRegister: false,
      includeAssets: ['icon.svg', 'apple-touch-icon.png'],
      // Ansagen und Schrift auch offline verfügbar
      workbox: { globPatterns: ['**/*.{js,css,html,svg,png,woff2,mp3}'] },
      manifest: {
        name: 'Schroth-Begleiter',
        short_name: 'Rücken',
        lang: 'de',
        start_url: './',
        scope: './',
        display: 'standalone',
        background_color: '#5644a6',
        theme_color: '#4b3c9c',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
})
