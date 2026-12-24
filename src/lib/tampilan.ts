import { useSyncExternalStore } from "react";

export type Kunci = "tema" | "latar-kartu" | "posisi-kartu" | "warna";
const pendengar = new Set<() => void>();
const baca = (k: Kunci) => {
  try { return localStorage.getItem(`gakko:${k}`); } catch { return null; }
};

function pasang() {
  const el = document.documentElement;
  el.classList.toggle("dark", baca("tema") === "gelap");
  const warna = baca("warna");
  const gelap = el.classList.contains("dark");
  const nilai = warna && {
    "--primary": `oklch(${gelap ? "0.7 0.15" : "0.5 0.18"} ${warna})`,
    "--ring": `oklch(${gelap ? "0.7 0.15" : "0.5 0.18"} ${warna})`,
    "--primary-soft": `oklch(${gelap ? "0.3 0.06" : "0.955 0.03"} ${warna})`,
  };
  for (const n of ["--primary", "--ring", "--primary-soft"] as const) {
    if (nilai) el.style.setProperty(n, nilai[n]);
    else el.style.removeProperty(n);
  }
}

export function simpanTampilan(k: Kunci, v: string | null) {
  if (v === null) localStorage.removeItem(`gakko:${k}`);
  else localStorage.setItem(`gakko:${k}`, v);
  pasang();
  pendengar.forEach((f) => f());
}

export const useTampilan = (k: Kunci) =>
  useSyncExternalStore(
    (f) => { pendengar.add(f); return () => void pendengar.delete(f); },
    () => baca(k),
    () => null,
  );

/** Kecilkan foto agar muat di penyimpanan perangkat. */
export async function kecilkan(file: File) {
  const img = await createImageBitmap(file);
  const s = Math.min(1, 1280 / Math.max(img.width, img.height));
  const c = document.createElement("canvas");
  c.width = img.width * s;
  c.height = img.height * s;
  c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL("image/jpeg", 0.75);
}

if (typeof document !== "undefined") pasang();
