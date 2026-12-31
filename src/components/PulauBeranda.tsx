import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";

import { DynamicIsland, LogoPulau, KURVA_PULAU } from "@/components/DynamicIsland";

// Urutan: logo GAKKO, "Dibuat oleh" tMagics, lalu diam di logo.
const ADEGAN = [
  { isi: "logo", width: 176, height: 56, lama: 2000 },
  { isi: "tmagics", width: 290, height: 64, lama: 3200 },
  { isi: "logo", width: 176, height: 56, lama: 0 },
] as const;

export function PulauBeranda() {
  const [langkah, setLangkah] = useState(0);
  const diam = useReducedMotion();
  const adegan = ADEGAN[langkah] ?? ADEGAN[0];

  useEffect(() => {
    if (diam || !adegan.lama) return;
    const t = setTimeout(() => setLangkah((n) => n + 1), adegan.lama);
    return () => clearTimeout(t);
  }, [langkah, adegan.lama, diam]);

  return (
    <div className="flex h-14 items-start justify-center">
      {/* Ketuk untuk memutar ulang. */}
      <DynamicIsland ukuran={{ width: adegan.width, height: adegan.height }} onClick={() => setLangkah(0)}>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={langkah}
            className="relative flex w-full items-center justify-center"
            initial={{ opacity: 0, scale: 0.6 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8, transition: { duration: 0.12, ease: "easeIn" } }}
            transition={KURVA_PULAU}
          >
            {adegan.isi === "logo" && <LogoPulau />}
            {adegan.isi === "tmagics" && (
              <span className="flex items-center gap-3">
                <span className="text-sm font-semibold text-white/85">Dibuat oleh</span>
                <img src="/tim/tmagics-transparan-gelap.webp" alt="tMagics" className="h-9 w-auto" />
              </span>
            )}
          </motion.div>
        </AnimatePresence>
      </DynamicIsland>
    </div>
  );
}
