import { motion } from "framer-motion";
import { Plus } from "lucide-react";

import { EASE_LEMBUT } from "@/lib/gerak";
import { Button } from "@/components/ui/button";

export function JudulHalaman({
  judul,
  keterangan,
  aksi,
}: {
  judul: string;
  keterangan?: string;
  aksi?: React.ReactNode;
}) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-3">
      <div className="min-w-0">
        <h1 className="text-[1.75rem] font-extrabold leading-tight sm:text-3xl">{judul}</h1>
        {keterangan && <p className="mt-1 text-[0.95rem] text-muted-foreground">{keterangan}</p>}
      </div>
      {aksi && <div className="hidden shrink-0 md:block">{aksi}</div>}
    </div>
  );
}

/** Tombol tambah: melayang di atas navigasi bawah pada HP, biasa di desktop. */
export function TombolTambah({ label, onClick, disabled = false }: { label: string; onClick: () => void; disabled?: boolean }) {
  return (
    <>
      <Button onClick={onClick} disabled={disabled} className="hidden md:inline-flex">
        <Plus /> {label}
      </Button>
      <motion.div
        initial={{ scale: 0.6, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.3, delay: 0.15, ease: EASE_LEMBUT }}
        className="fixed right-4 z-30 md:hidden"
        style={{ bottom: "calc(7.25rem + env(safe-area-inset-bottom))" }}
      >
        <Button onClick={onClick} disabled={disabled} size="lg" className="h-14 rounded-2xl px-5 shadow-float">
          <Plus /> {label}
        </Button>
      </motion.div>
    </>
  );
}