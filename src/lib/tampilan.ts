import { useSyncExternalStore } from "react";

export type Kunci = "tema" | "samakan-latar" | `${"latar" | "posisi" | "zoom"}-${"kartu" | "pulau"}`;
const pendengar = new Set<() => void>();
const baca = (k: Kunci) => {
  try { return localStorage.getItem(`gakko:${k}`); } catch { return null; }
};

function pasang() {
  const el = document.documentElement;
  const gelap = baca("tema") === "gelap";
  el.classList.toggle("dark", gelap);
  // Warna bilah status aplikasi terpasang mengikuti latar halaman.
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", gelap ? "#000000" : "#f2f2f7");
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
