import type { ReactNode } from "react";
import { motion, useReducedMotion } from "framer-motion";

import { GambarLatar } from "@/components/GambarLatar";
import { useLatar } from "@/lib/latar";
import { cn } from "@/lib/utils";

// Kurva pilihan: cubic-bezier(0.624, 0.002, 0, 1), 1 detik.
export const KURVA_PULAU = { type: "tween", duration: 1, ease: [0.624, 0.002, 0, 1] } as const;

/** Kapsul ala Dynamic Island. `ukuran` dianimasikan halus saat isinya berganti. */
export function DynamicIsland({ children, className, ukuran, onClick }: { children: ReactNode; className?: string; ukuran?: { width: number; height: number }; onClick?: () => void }) {
  const latar = useLatar("pulau");
  const tenang = useReducedMotion();
  return (
    <motion.div
      style={{ contain: "layout" }}
      initial={{ y: -18, scale: 0.9, opacity: 0, ...ukuran }}
      animate={{ y: 0, scale: 1, opacity: 1, ...ukuran }}
      transition={tenang ? { duration: 0 } : KURVA_PULAU}
      onClick={onClick}
      className={cn("kaca-pulau relative mx-auto flex max-w-full items-center justify-center overflow-hidden rounded-full bg-hero px-1.5 text-white", !ukuran && "h-14", className)}
    >
      <GambarLatar {...latar} />
      <span className="absolute inset-0 bg-gradient-to-br from-black/60 via-black/25 to-black/50" aria-hidden="true" />
      {/* Lapisan tambahan agar teks putih tetap terbaca di atas foto terang. */}
      {latar.foto && <span className="absolute inset-0 bg-black/40" aria-hidden="true" />}
      <div className="relative flex size-full min-w-0 items-center justify-center">{children}</div>
    </motion.div>
  );
}

export function LogoPulau() {
  return (
    <span role="img" aria-label="GAKKO" className="grid size-11 shrink-0 place-items-center rounded-full bg-white/20 text-2xl font-bold ring-1 ring-white/40">
      学
    </span>
  );
}
