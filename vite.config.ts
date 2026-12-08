import { fileURLToPath, URL } from "node:url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { lingui } from "@lingui/vite-plugin";
import { VitePWA } from "vite-plugin-pwa";

// BASE_PATH lets the same build be served from a sub-folder (GitHub Pages project sites).
const base = process.env.BASE_PATH ?? "/";

export default defineConfig({
  base,
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  plugins: [
    react(),
    lingui({ macroTransform: true }),
    tailwindcss(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["favicon.png", "apple-touch-icon.png"],
      manifest: {
        name: "MH4U Database",
        short_name: "MH4U DB",
        description: "Monster Hunter 4 Ultimate database (FR/EN), works offline.",
        theme_color: "#17171b",
        background_color: "#17171b",
        display: "standalone",
        start_url: base,
        scope: base,
        icons: [
          { src: "pwa-192.png", sizes: "192x192", type: "image/png" },
          { src: "pwa-512.png", sizes: "512x512", type: "image/png" },
          { src: "pwa-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
      },
      workbox: {
        // App shell + every data file is precached so the whole database works offline.
        globPatterns: ["**/*.{js,css,html,woff2}", "data/*.json"],
        maximumFileSizeToCacheInBytes: 4_000_000,
        navigateFallback: `${base}index.html`,
        runtimeCaching: [
          {
            // Icons are small and immutable: cache them as they are first displayed.
            urlPattern: ({ url }) => url.pathname.includes("/img/"),
            handler: "CacheFirst",
            options: {
              cacheName: "mh4u-images",
              expiration: { maxEntries: 2000 },
            },
          },
        ],
      },
    }),
  ],
});
