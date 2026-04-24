import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),

    VitePWA({
      /* =====================================================
         PWA AUTO UPDATE
      ===================================================== */
      registerType: "autoUpdate",

      /* =====================================================
         DEV MODE
         Keep disabled in local development
      ===================================================== */
      devOptions: {
        enabled: false,
      },

      /* =====================================================
         STATIC ASSETS
      ===================================================== */
      includeAssets: [
        "favicon.ico",
        "robots.txt",
        "pwa-192x192.png",
        "pwa-512x512.png",
      ],

      /* =====================================================
         WEB APP MANIFEST
      ===================================================== */
      manifest: {
        name: "FlowTrack",
        short_name: "FlowTrack",
        description:
          "Complete PMS for project tracking, sprints, tasks & teams",

        theme_color: "#3B82F6",
        background_color: "#F8FAFC",

        display: "standalone",
        orientation: "portrait",
        start_url: "/",
        scope: "/",

        icons: [
          {
            src: "/pwa-192x192.png",
            sizes: "192x192",
            type: "image/png",
          },
          {
            src: "/pwa-512x512.png",
            sizes: "512x512",
            type: "image/png",
          },
          {
            src: "/pwa-512x512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "maskable",
          },
        ],
      },

      /* =====================================================
         WORKBOX CONFIG
         IMPORTANT:
         Prevent service worker from hijacking /api/*
         Fixes Microsoft Login / Azure Auth issue
      ===================================================== */
      workbox: {
        /* Never return index.html for API routes */
        navigateFallbackDenylist: [/^\/api\//],

        /* Files to precache */
        globPatterns: ["**/*.{js,css,html,png,svg,ico,woff2}"],

        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,

        runtimeCaching: [
          /* ===============================================
             IMAGE CACHE
          =============================================== */
          {
            urlPattern: ({ request }) => request.destination === "image",

            handler: "CacheFirst",

            options: {
              cacheName: "image-cache",

              expiration: {
                maxEntries: 100,
                maxAgeSeconds: 30 * 24 * 60 * 60, // 30 days
              },
            },
          },

          /* ===============================================
             API GET CACHE
             /api/* only GET requests
          =============================================== */
          {
            urlPattern: ({ url, request }) =>
              url.pathname.startsWith("/api/") && request.method === "GET",

            handler: "NetworkFirst",

            options: {
              cacheName: "api-cache",

              networkTimeoutSeconds: 10,

              expiration: {
                maxEntries: 50,
                maxAgeSeconds: 24 * 60 * 60, // 1 day
              },

              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          },
        ],
      },
    }),
  ],
});
