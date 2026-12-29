import { defineConfig, type PluginOption } from "vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import tsConfigPaths from "vite-tsconfig-paths";
import path from "node:path";
import { VitePWA } from "vite-plugin-pwa";
import { MANIFEST, WORKBOX } from "./src/pwa-config";

// Build TanStack Start punya beberapa environment sehingga vite-plugin-pwa tidak membuat sw.js
// sendiri; generateSW dipanggil setelah semua environment selesai.
function pwa(): PluginOption[] {
  // Di Termux (Android) pemadat terser milik Workbox berhenti mendadak ("Unexpected early exit").
  // Mode development melewatinya; sw.js hanya sedikit lebih besar dan log Workbox tetap dimatikan.
  const diTermux = process.platform === "android" ? { mode: "development" as const, disableDevLogs: true } : {};
  // Pendaftaran service worker dilakukan sendiri (src/lib/pasang.ts) karena tidak ada index.html.
  const plugin = VitePWA({ outDir: "dist/client", injectRegister: false, registerType: "prompt", manifest: MANIFEST, workbox: { ...WORKBOX, ...diTermux } });
  return [
    plugin,
    {
      name: "gakko-buat-sw",
      apply: "build",
      buildApp: {
        order: "post",
        async handler() {
          await plugin.find((p) => p.name === "vite-plugin-pwa")?.api?.generateSW();
        },
      },
    },
  ];
}

export default defineConfig({
  // Dengarkan di semua antarmuka agar alamat Local dan Network sama-sama muncul.
  server: { host: true },
  plugins: [
    tsConfigPaths({
      projects: ["./tsconfig.json"],
    }),
    tailwindcss(),
    tanstackStart({
      server: { entry: "server" },
    }),
    viteReact(),
    ...pwa(),
  ],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
});
