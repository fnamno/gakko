import { createFileRoute, redirect } from "@tanstack/react-router";

// Halaman awal langsung mengarah ke layar masuk; yang sudah masuk diteruskan ke beranda dari sana.
export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "GAKKO — Absensi Digital Sekolah" },
      { name: "description", content: "Masuk ke GAKKO untuk mencatat dan melihat absensi sekolah." },
      { property: "og:title", content: "GAKKO — Absensi Digital Sekolah" },
      { property: "og:description", content: "Masuk ke GAKKO untuk mencatat dan melihat absensi sekolah." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  beforeLoad: () => {
    throw redirect({ to: "/auth" });
  },
});
