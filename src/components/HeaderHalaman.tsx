import { motion, useReducedMotion } from "framer-motion";

import { Kapsul, LogoKapsul, KURVA_PULAU } from "@/components/DynamicIsland";

/** Kapsul diam di tempat: logo bergeser, lalu nama menu keluar dari sampingnya. */
export function HeaderHalaman({ judul }: { judul: string }) {
  const tenang = useReducedMotion();
  return (
    <header className="page-header bar-atas px-4">
      <Kapsul>
        <motion.span
          className="flex shrink-0"
          initial={tenang ? false : { rotate: -180 }}
          animate={{ rotate: 0 }}
          transition={{ ...KURVA_PULAU, delay: 0.1 }}
        >
          <LogoKapsul />
        </motion.span>
        <motion.div
          className="min-w-0 overflow-hidden"
          initial={tenang ? false : { width: 0, opacity: 0 }}
          animate={{ width: "auto", opacity: 1 }}
          transition={{ ...KURVA_PULAU, delay: 0.1 }}
        >
          <h1 className="whitespace-nowrap pl-3 pr-4 text-base font-bold">{judul}</h1>
        </motion.div>
      </Kapsul>
    </header>
  );
}