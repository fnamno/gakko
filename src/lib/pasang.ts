import { useSyncExternalStore } from "react";

type AcaraPasang = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};
export type StatusPasang = "terpasang" | "bisa-pasang" | "ios" | "manual";

export function adalahIos(agen: string, titikSentuh: number) {
  // iPadOS 13+ mengaku sebagai Mac, dibedakan dari layar sentuhnya.
  return (
    /iphone|ipad|ipod/i.test(agen) ||
    (/macintosh/i.test(agen) && titikSentuh > 1)
  );
}

let acara: AcaraPasang | null = null;
let terpasang = false;
const pendengar = new Set<() => void>();
const kabari = () => pendengar.forEach((f) => f());

if (typeof window !== "undefined") {
  // Didengar sejak modul dimuat: browser bisa mengirimnya sebelum halaman selesai dirender.
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    acara = e as AcaraPasang;
    kabari();
  });
  window.addEventListener("appinstalled", () => {
    acara = null;
    terpasang = true;
    kabari();
  });
}

function status(): StatusPasang {
  const berdiri =
    window.matchMedia?.("(display-mode: standalone)").matches ||
    (navigator as { standalone?: boolean }).standalone === true;
  if (terpasang || berdiri) return "terpasang";
  if (acara) return "bisa-pasang";
  return adalahIos(navigator.userAgent, navigator.maxTouchPoints)
    ? "ios"
    : "manual";
}

export function useStatusPasang() {
  return useSyncExternalStore(
    (f) => {
      pendengar.add(f);
      return () => void pendengar.delete(f);
    },
    status,
    () => "terpasang" as const, // di server tidak menampilkan apa pun
  );
}

export async function pasangAplikasi() {
  const a = acara;
  if (!a) return;
  acara = null; // satu acara hanya bisa dipakai sekali
  await a.prompt();
  await a.userChoice;
  kabari();
}

/** Hanya pada hasil build; mode dev tidak punya sw.js. */
export function daftarkanServiceWorker() {
  if (!import.meta.env.PROD || !("serviceWorker" in navigator)) return;
  void navigator.serviceWorker
    .register("/sw.js")
    .catch((e) => console.warn("Service worker gagal didaftarkan", e));
}
