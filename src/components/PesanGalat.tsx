import { motion } from "framer-motion";
import { AlertCircle } from "lucide-react";

/** Pesan galat yang jelas, dengan goyangan kecil saat muncul. */
export function PesanGalat({ children }: { children: React.ReactNode }) {
  return (
    <motion.p
      role="alert"
      initial={{ opacity: 0, x: 0 }}
      animate={{ opacity: 1, x: [0, -5, 5, -3, 3, 0] }}
      transition={{ duration: 0.4 }}
      className="flex items-start gap-2 rounded-2xl bg-alpa-soft px-3.5 py-3 text-[0.95rem] font-semibold text-alpa-soft-foreground"
    >
      <AlertCircle className="mt-0.5 size-5 shrink-0" />
      <span className="min-w-0">{children}</span>
    </motion.p>
  );
}
