import type { ReactNode } from "react";

import { GambarLatar } from "@/components/GambarLatar";
import { useLatar } from "@/lib/latar";
import { cn } from "@/lib/utils";

// Kurva pilihan: cubic-bezier(0.624, 0.002, 0, 1), 1 detik.
export const KURVA_PULAU = { type: "tween", duration: 1, ease: [0.624, 0.002, 0, 1] } as const;

/** Kapsul bar atas. Bentuk dan ukurannya tetap; hanya isinya yang bergerak. */
export function Kapsul({ children, className, onClick }: { children: ReactNode; className?: string; onClick?: () => void }) {
  const latar = useLatar("pulau");
  return (
    <div
      onClick={onClick}
      className={cn("kaca-pulau relative mx-auto flex h-16 w-full max-w-80 items-center justify-center overflow-hidden rounded-full bg-hero px-2 text-white", className)}
    >
      <GambarLatar {...latar} />
      <span className="absolute inset-0 bg-gradient-to-br from-black/45 via-black/10 to-black/35" aria-hidden="true" />
      {/* Lapisan tambahan agar teks putih tetap terbaca di atas foto terang. */}
      {latar.foto && <span className="absolute inset-0 bg-black/40" aria-hidden="true" />}
      <div className="relative flex size-full min-w-0 items-center justify-center">{children}</div>
    </div>
  );
}

export function LogoKapsul() {
  return <span role="img" aria-label="GAKKO" className="logo-gaku grid size-12 shrink-0 place-items-center rounded-full bg-white/20 text-2xl font-bold ring-1 ring-white/40" />;
}