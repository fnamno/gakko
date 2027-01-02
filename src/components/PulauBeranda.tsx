import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";

import { Kapsul, LogoKapsul, KURVA_PULAU } from "@/components/DynamicIsland";

// Logo diam, lalu "Dibuat oleh" tMagics keluar, lalu masuk lagi.
const LAMA = [1500, 3500, 0] as const;

export function PulauBeranda() {
  const [langkah, setLangkah] = useState(0);
  const tenang = useReducedMotion();
  const teks = langkah === 1;

  useEffect(() => {
    const lama = LAMA[langkah];
    if (tenang || !lama) return;
    const t = setTimeout(() => setLangkah((n) => n + 1), lama);
    return () => clearTimeout(t);
  }, [langkah, tenang]);

  return (
    // Ketuk untuk memutar ulang.
    <Kapsul onClick={() => setLangkah(0)}>
      <motion.span className="flex shrink-0" initial={false} animate={{ rotate: langkah * 360 }} transition={KURVA_PULAU}>
        <LogoKapsul />
      </motion.span>
      <motion.div
        className="min-w-0 overflow-hidden"
        initial={false}
        animate={{ width: teks ? "auto" : 0, opacity: teks ? 1 : 0 }}
        transition={KURVA_PULAU}
        aria-hidden={!teks}
      >
        <span className="flex items-center gap-2 whitespace-nowrap pl-3 pr-4">
          <span className="text-sm font-semibold text-white/85">Dibuat oleh</span>
          <img src="/tim/tmagics-transparan-gelap.webp" alt="tMagics" className="h-8 w-auto" />
        </span>
      </motion.div>
    </Kapsul>
  );
}