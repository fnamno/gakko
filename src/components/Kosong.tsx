import type { LucideIcon } from "lucide-react";
import { motion } from "framer-motion";
import { Inbox } from "lucide-react";

import { muncul } from "@/lib/gerak";

export function Kosong({
  judul,
  keterangan,
  Ikon = Inbox,
  children,
}: {
  judul: string;
  keterangan: string;
  Ikon?: LucideIcon;
  children?: React.ReactNode;
}) {
  return (
    <motion.div {...muncul(1)} className="flex flex-col items-center rounded-3xl border border-dashed bg-card px-6 py-10 text-center">
      <span className="relative mb-4 grid size-16 place-items-center rounded-3xl bg-primary-soft text-primary">
        <Ikon className="size-7" />
        <span aria-hidden="true" className="absolute -right-1 -top-1 size-4 rounded-full bg-accent ring-4 ring-card" />
      </span>
      <p className="text-lg font-bold">{judul}</p>
      <p className="mt-1 max-w-xs text-[0.95rem] text-muted-foreground">{keterangan}</p>
      {children && <div className="mt-5">{children}</div>}
    </motion.div>
  );
}
