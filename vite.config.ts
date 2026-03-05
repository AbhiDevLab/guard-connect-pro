import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";
import { VitePWA } from "vite-plugin-pwa";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: 8080,
  },
  plugins: [
    react(),
    mode === "development" && componentTagger(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["favicon.png", "apple-touch-icon.png", "logo.png"],
      manifest: {
        name: "GetAGuards - Security On Demand",
        short_name: "GetAGuards",
        description: "Book professional security guards instantly. Track them live and stay protected 24/7.",
        theme_color: "#1a3d4d",
        background_color: "#0a1a24",
        display: "standalone",
        orientation: "portrait",
        scope: "/",
        start_url: "/",
        icons: [
          {
            src: "/pwa-192x192.png",
            sizes: "192x192",
            type: "image/png",
            purpose: "any"
          },
          {
            src: "/pwa-512x512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "any"
          },
          {
            src: "/pwa-maskable-192x192.png",
            sizes: "192x192",
            type: "image/png",
            purpose: "maskable"
          },
          {
            src: "/pwa-maskable-512x512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "maskable"
          }
        ]
      },
      workbox: {
        // Only cache static assets — JS/CSS are fingerprinted and never stale
        globPatterns: ["**/*.{ico,png,svg,woff2,webp}"],
        // Pre-cache the HTML entry point explicitly
        additionalManifestEntries: [
          { url: "/", revision: "v3-2026-03-05-refresh" }
        ],
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
        // Force new SW to activate & claim clients immediately
        skipWaiting: true,
        clientsClaim: true,
        // Never intercept OAuth or Supabase auth redirects
        navigateFallbackDenylist: [/^\/~oauth/, /^\/auth\/v1/],
        runtimeCaching: [
          {
            // Google Fonts CSS — long-lived, safe to cache
            urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
            handler: "CacheFirst",
            options: {
              cacheName: "google-fonts-cache",
              expiration: {
                maxEntries: 10,
                maxAgeSeconds: 60 * 60 * 24 * 365
              },
              cacheableResponse: { statuses: [0, 200] }
            }
          },
          {
            // JS / CSS bundles — NetworkFirst so new deploys are picked up
            // immediately without the old stale-cache problem
            urlPattern: /\.(?:js|css)$/i,
            handler: "NetworkFirst",
            options: {
              cacheName: "js-css-cache",
              networkTimeoutSeconds: 5,
              expiration: {
                maxEntries: 80,
                maxAgeSeconds: 60 * 60 * 24 // max 1 day fallback
              },
              cacheableResponse: { statuses: [0, 200] }
            }
          },
          {
            // Images & other static assets — StaleWhileRevalidate
            urlPattern: /\.(?:png|jpg|jpeg|svg|webp|gif|ico)$/i,
            handler: "StaleWhileRevalidate",
            options: {
              cacheName: "image-cache",
              expiration: {
                maxEntries: 60,
                maxAgeSeconds: 60 * 60 * 24 * 30 // 30 days
              },
              cacheableResponse: { statuses: [0, 200] }
            }
          }
        ]
      }
    })
  ].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
}));
