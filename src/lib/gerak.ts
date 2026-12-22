import type { MotionProps } from "framer-motion";

/** Kurva gerak bersama untuk seluruh aplikasi. */
export const EASE_LEMBUT = [0.22, 1, 0.36, 1] as const;

/** Spring cepat dan halus untuk indikator navigasi (pill & garis aktif). */
export const SPRING_NAV = {
  type: "spring" as const,
  stiffness: 520,
  damping: 38,
  mass: 0.8,
};

/** Transisi halaman cepat tanpa blocking exit (GPU: transform + opacity). */
export const TRANSISI_HALAMAN = {
  duration: 0.16,
  ease: EASE_LEMBUT,
} as const;

/** Kartu/daftar muncul bergantian: fade + geser tipis, jeda dibatasi agar daftar panjang tetap cepat. */
export function muncul(i = 0): MotionProps {
  return {
    initial: { opacity: 0, y: 10 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.3, delay: Math.min(i, 8) * 0.045, ease: EASE_LEMBUT },
  };
}

/** Getaran halus bila perangkat mendukung. */
export function getar(pola: number | number[] = [18, 40, 18]) {
  if (typeof navigator !== "undefined" && "vibrate" in navigator) {
    try {
      navigator.vibrate(pola);
    } catch {
      /* diabaikan */
    }
  }
}
