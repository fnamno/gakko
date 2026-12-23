import { useSyncExternalStore } from "react";

export type Kunci = "tema" | "latar-kartu" | "latar-halaman";
const pendengar = new Set<() => void>();
const baca = (k: Kunci) => {
  try { return localStorage.getItem(`gakko:${k}`); } catch { return null; }
};

function pasang() {
  const el = document.documentElement;
  el.classList.toggle("dark", baca("tema") === "gelap");
  const latar = baca("latar-halaman");
  el.classList.toggle("ada-latar", !!latar);
  el.style.setProperty("--latar", latar ? `url("${latar}")` : "none");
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
