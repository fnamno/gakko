import { useEffect, useRef, useState, type PointerEvent } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { motion } from "framer-motion";
import type { LucideIcon } from "lucide-react";

import { indeksDariX } from "@/lib/geser-nav";
import { getar, SPRING_NAV } from "@/lib/gerak";

type Menu = { to: string; label: string; icon: LucideIcon };
const AMBANG_GESER = 10;
// Geseran beruntun hanya membuka tujuan terakhir.
const JEDA_BUKA_MS = 250;

/** Navigasi bawah: bisa ditekan, atau digeser lalu dilepas pada menu tujuan. */
export function NavBawah({
  menu,
  aktif,
  titikTugas,
}: {
  menu: Menu[];
  aktif: number;
  titikTugas: boolean;
}) {
  const navigate = useNavigate();
  const awal = useRef<number | null>(null);
  const tergeser = useRef(false);
  const [sorot, setSorot] = useState<number | null>(null);
  // Sorotan bertahan di tujuan selama halamannya belum terbuka, agar tidak melompat balik.
  const [tujuan, setTujuan] = useState<number | null>(null);
  const tunda = useRef<ReturnType<typeof setTimeout>>(undefined);
  const urutan = useRef(0);
  const tampil = sorot ?? tujuan ?? aktif;
  // Label baru muncul setelah geseran berhenti dan halaman terbuka, agar menu tidak bergoyang.
  const bergerak = sorot !== null || tujuan !== null;

  useEffect(() => () => clearTimeout(tunda.current), []);

  function batalkan() {
    clearTimeout(tunda.current);
    urutan.current++;
  }

  function jadwalkan(i: number) {
    const m = menu[i];
    if (!m) return;
    batalkan();
    setTujuan(i);
    const ke = urutan.current;
    tunda.current = setTimeout(() => {
      void navigate({ to: m.to }).finally(() => {
        if (ke === urutan.current) setTujuan(null);
      });
    }, JEDA_BUKA_MS);
  }

  const indeks = (e: PointerEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return indeksDariX(e.clientX, r.left, r.width, menu.length);
  };

  function gerak(e: PointerEvent<HTMLElement>) {
    if (awal.current === null) return;
    if (!tergeser.current && Math.abs(e.clientX - awal.current) < AMBANG_GESER)
      return;
    if (!tergeser.current) {
      tergeser.current = true;
      batalkan();
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    const i = indeks(e);
    if (i !== sorot) {
      setSorot(i);
      getar(8);
    }
  }

  function lepas(e: PointerEvent<HTMLElement>) {
    if (awal.current !== null && tergeser.current) {
      jadwalkan(indeks(e));
    }
    awal.current = null;
    setSorot(null);
  }

  return (
    <nav
      className="fixed inset-x-3 z-40 flex touch-none select-none items-center gap-0.5 rounded-full border bg-card/95 p-1.5 shadow-float backdrop-blur-xl md:hidden"
      style={{ bottom: "calc(0.75rem + env(safe-area-inset-bottom))" }}
      aria-label="Navigasi bawah"
      onPointerDown={(e) => {
        awal.current = e.clientX;
        tergeser.current = false;
      }}
      onPointerMove={gerak}
      onPointerUp={lepas}
      onPointerCancel={() => {
        awal.current = null;
        setSorot(null);
        // Geseran dibatalkan sistem: tujuan yang tertunda tetap dibuka.
        if (tergeser.current && tujuan !== null) jadwalkan(tujuan);
      }}
      onClickCapture={(e) => {
        // Klik susulan setelah menggeser tidak boleh membuka menu awal.
        if (tergeser.current) e.preventDefault();
        tergeser.current = false;
      }}
    >
      {menu.map(({ to, label, icon: Icon }, i) => {
        const pilih = i === tampil;
        return (
          <motion.div
            layout
            transition={SPRING_NAV}
            key={to}
            className={pilih && !bergerak ? "shrink-0" : "min-w-0 flex-1"}
          >
            <Link
              to={to}
              aria-label={label}
              draggable={false}
              onClick={() => {
                if (tergeser.current) return;
                batalkan();
                setTujuan(null);
              }}
              className={`relative flex h-12 items-center justify-center gap-2 rounded-full text-sm font-semibold active:scale-95 ${pilih ? (bergerak ? "text-primary" : "px-4 text-primary") : "text-muted-foreground"}`}
            >
              {pilih && (
                <motion.span
                  layoutId="nav-pil"
                  transition={SPRING_NAV}
                  className="absolute inset-0 rounded-full bg-primary-soft"
                  aria-hidden="true"
                />
              )}
              <Icon className="relative size-6 shrink-0" />
              {pilih && !bergerak && (
                <motion.span
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="relative whitespace-nowrap"
                >
                  {label}
                </motion.span>
              )}
              {!pilih && to === "/tugas" && titikTugas && (
                <span className="absolute right-1 top-1 size-2.5 rounded-full bg-destructive" />
              )}
            </Link>
          </motion.div>
        );
      })}
    </nav>
  );
}
