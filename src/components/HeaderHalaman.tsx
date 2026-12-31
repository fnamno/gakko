import { motion } from "framer-motion";

import { DynamicIsland, LogoPulau, KURVA_PULAU } from "@/components/DynamicIsland";

/** Banner: kapsul turun, logo masuk, lalu melebar halus menampilkan nama menu. */
export function HeaderHalaman({ judul }: { judul: string }) {
  return (
    <header className="page-header bar-atas px-4">
      <DynamicIsland className="w-fit">
        <motion.span
          className="flex shrink-0"
          initial={{ rotate: -120, scale: 0.6 }}
          animate={{ rotate: 0, scale: 1 }}
          transition={{ ...KURVA_PULAU, delay: 0.08 }}
        >
          <motion.span
            className="flex"
            animate={{ scale: [1, 1.08, 1] }}
            transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
          >
            <LogoPulau />
          </motion.span>
        </motion.span>
        <motion.div
          className="min-w-0 overflow-hidden"
          initial={{ width: 0, opacity: 0 }}
          animate={{ width: "auto", opacity: 1 }}
          transition={{ ...KURVA_PULAU, delay: 0.22 }}
        >
          {/* Tanpa truncate: teks tersingkap utuh, tidak pernah jadi "…". */}
          <h1 className="whitespace-nowrap pl-3 pr-4 text-lg font-bold">{judul}</h1>
        </motion.div>
      </DynamicIsland>
    </header>
  );
}
