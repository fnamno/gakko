import type { VitePWAOptions } from "vite-plugin-pwa";

export const MANIFEST = {
  id: "/",
  name: "GAKKO",
  short_name: "GAKKO",
  description: "Absensi digital sekolah.",
  lang: "id",
  start_url: "/beranda",
  scope: "/",
  display: "standalone",
  // Sama dengan warna header tema terang; tema gelap diatur lewat meta theme-color.
  theme_color: "#ffffff",
  background_color: "#ffffff",
  icons: [
    {
      src: "/icon-192.png",
      sizes: "192x192",
      type: "image/png",
      purpose: "any",
    },
    {
      src: "/icon-512.png",
      sizes: "512x512",
      type: "image/png",
      purpose: "any",
    },
    {
      src: "/icon-maskable-512.png",
      sizes: "512x512",
      type: "image/png",
      purpose: "maskable",
    },
  ],
} satisfies VitePWAOptions["manifest"];

/**
 * Hanya app shell dan halaman yang di-cache. Respons Supabase (data pribadi, cepat basi)
 * sengaja tidak punya aturan cache, jadi selalu langsung ke jaringan.
 */
export const WORKBOX = {
  globPatterns: ["**/*.{js,css,html,png,ico,webmanifest,webp,svg}"],
  navigateFallback: null,
  cleanupOutdatedCaches: true,
  runtimeCaching: [
    {
      urlPattern: ({ request }: { request: Request }) =>
        request.mode === "navigate",
      handler: "NetworkFirst",
      options: {
        cacheName: "halaman",
        networkTimeoutSeconds: 3,
        expiration: { maxEntries: 30 },
        precacheFallback: { fallbackURL: "/offline.html" },
      },
    },
  ],
} satisfies VitePWAOptions["workbox"];
