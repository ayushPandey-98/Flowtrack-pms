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
      registerType: "autoUpdate",
      devOptions: {
        enabled: true,
      },
      includeAssets: [
        "favicon.ico",
        "robots.txt",
        "icons.svg",
        "pwa-192x192.png",
        "pwa-512x512.png",
      ],
      manifest: {
        name: "FlowTrack ",
        short_name: "FlowTrack",
        description:
          "Complete PMS for project tracking, sprints, tasks & teams",
        theme_color: "#3B82F6",
        background_color: "#F8FAFC",
        display: "standalone",
        display_override: ["window-controls-overlay", "standalone", "browser"],
        orientation: "any",
        lang: "en-US",
        icons: [
          {
            src: "icons.svg",
            sizes: "any",
            type: "image/svg+xml",
            purpose: "maskable any",
          },
          {
            src: "pwa-192x192.png",
            sizes: "192x192",
            type: "image/png",
          },
          {
            src: "pwa-512x512.png",
            sizes: "512x512",
            type: "image/png",
          },
          {
            src: "pwa-192x192.png",
            sizes: "192x192",
            type: "image/png",
            purpose: "maskable",
          },
          {
            src: "pwa-512x512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "maskable",
          },
        ],
        shortcuts: [
          {
            name: "Dashboard",
            short_name: "Dashboard",
            url: "/admin",
            icons: [{ src: "icons.svg", sizes: "96x96" }],
          },
          {
            name: "Projects",
            short_name: "Projects",
            url: "/projects",
            icons: [{ src: "icons.svg", sizes: "96x96" }],
          },
          {
            name: "Tasks",
            short_name: "Tasks",
            url: "/tasks",
            icons: [{ src: "icons.svg", sizes: "96x96" }],
          },
        ],
        categories: ["productivity", "business"],
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,png,svg,ico,woff2}"],
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
        runtimeCaching: [
          {
            // Cache API requests with NetworkFirst
            urlPattern: ({ request }) =>
              request.destination === "image" ||
              (request.url.pathname.startsWith("/api/") &&
                request.method === "GET"),
            handler: "NetworkFirst",
            options: {
              cacheName: "api-cache",
              expiration: {
                maxEntries: 50,
                maxAgeSeconds: 30 * 24 * 60 * 60, // 30 days
              },
            },
          },
        ],
      },
    }),
  ],
});
