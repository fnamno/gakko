import { useEffect, useState } from "react";
import { AnimatePresence, animate, motion, useMotionValue, useReducedMotion, useTransform } from "framer-motion";

import { EASE_LEMBUT } from "@/lib/gerak";
import { cn } from "@/lib/utils";

/** Angka yang naik cepat dari 0 (count-up). */
export function AngkaNaik({ nilai, className }: { nilai: number; className?: string }) {
  const kurangiGerak = useReducedMotion();
  const mv = useMotionValue(kurangiGerak ? nilai : 0);
  const bulat = useTransform(mv, (v) => Math.round(v).toLocaleString("id-ID"));
  useEffect(() => {
    if (kurangiGerak) {
      mv.set(nilai);
      return;
    }
    const kontrol = animate(mv, nilai, { duration: 0.8, ease: EASE_LEMBUT });
    return () => kontrol.stop();
  }, [nilai, kurangiGerak, mv]);
  return <motion.span className={cn("tabular-nums", className)}>{bulat}</motion.span>;
}

/** Lingkaran centang yang memantul. */
export function CentangBerhasil({ className }: { className?: string }) {
  return (
    <motion.span
      initial={{ scale: 0.3, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ type: "spring", stiffness: 420, damping: 14 }}
      className={cn("grid size-16 place-items-center rounded-full bg-hadir text-hadir-foreground shadow-card", className)}
    >
      <svg viewBox="0 0 24 24" className="size-[55%]" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <motion.path
          d="M5 12.5l4.5 4.5L19 7.5"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.35, delay: 0.12, ease: "easeOut" }}
        />
      </svg>
    </motion.span>
  );
}

/** Lapisan singkat di tengah layar setelah absensi berhasil. */
export function OverlayBerhasil({ pesan, kunci }: { pesan: string; kunci: number }) {
  const [tampil, setTampil] = useState(false);
  useEffect(() => {
    if (!kunci) return;
    setTampil(true);
    const t = setTimeout(() => setTampil(false), 1300);
    return () => clearTimeout(t);
  }, [kunci]);
  return (
    <AnimatePresence>
      {tampil && (
        <motion.div
          key={kunci}
          role="status"
          aria-live="polite"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="pointer-events-none fixed inset-0 z-[60] grid place-items-center bg-background/60 px-6"
        >
          <motion.div
            initial={{ y: 12, scale: 0.96 }}
            animate={{ y: 0, scale: 1 }}
            exit={{ y: 6, opacity: 0 }}
            transition={{ duration: 0.25, ease: EASE_LEMBUT }}
            className="flex flex-col items-center gap-3 rounded-3xl border bg-card px-8 py-6 shadow-float"
          >
            <CentangBerhasil className="size-20" />
            <p className="text-center text-lg font-extrabold">{pesan}</p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

