import { useEffect, useRef, useState, type PointerEvent } from "react";
import { Link, useNavigate, useRouter } from "@tanstack/react-router";
import { motion, useMotionValue, useSpring, useTransform, useVelocity } from "framer-motion";
import type { LucideIcon } from "lucide-react";

import { indeksDariX } from "@/lib/geser-nav";
import { getar, SPRING_NAV } from "@/lib/gerak";

type Menu = { to: string; label: string; icon: LucideIcon };
const AMBANG_GESER = 10;
const PEGAS_LENSA = { stiffness: 700, damping: 42, mass: 0.6 };

/** Navigasi bawah: tekan untuk pindah, atau geser dengan lensa berlabel lalu lepas. */
export function NavBawah({ menu, aktif, titikTugas }: { menu: Menu[]; aktif: number; titikTugas: boolean }) {
  const navigate = useNavigate();
  const router = useRouter();
  const awal = useRef<number | null>(null);
  const tergeser = useRef(false);
  const bar = useRef<HTMLElement>(null);
  const kaca = useRef<HTMLDivElement>(null);
  const jariX = useRef(0);
  const [sorot, setSorot] = useState<number | null>(null);
  // Sorotan bertahan di tujuan selama halamannya belum terbuka, agar tidak melompat balik.
  const [tujuan, setTujuan] = useState<number | null>(null);
  const tampil = tujuan ?? aktif;
  const geser = sorot !== null;
  // Delapan menu (admin) perlu ruang lebih agar ikonnya tidak berdempetan.
  const padat = menu.length >= 8;

  // Hanya transform yang dianimasikan, jadi lensa tetap ringan di HP.
  const x = useMotionValue(0);
  const xHalus = useSpring(x, PEGAS_LENSA);
  const laju = useVelocity(xHalus);
  // Makin cepat digeser, lensa makin melar seperti cairan.
  const melarX = useTransform(laju, [-1800, 0, 1800], [1.22, 1, 1.22]);
  const melarY = useTransform(laju, [-1800, 0, 1800], [0.9, 1, 0.9]);

  useEffect(() => setTujuan(null), [aktif]);

  // Data halaman disiapkan sejak jari menyentuh, agar perpindahan terasa langsung.
  const siapkan = (i: number) => {
    const m = menu[i];
    if (m) void router.preloadRoute({ to: m.to }).catch(() => {});
  };

  function buka(i: number) {
    const m = menu[i];
    if (!m) return;
    setTujuan(i);
    void navigate({ to: m.to }).finally(() => setTujuan(null));
  }

  // Lensa mengikuti jari tanpa pernah terpotong tepi layar, selebar apa pun labelnya.
  function jepit() {
    const nav = bar.current?.getBoundingClientRect();
    if (!nav) return 0;
    // 1.22 = lebar maksimum saat lensa melar.
    const separuh = ((kaca.current?.offsetWidth ?? 88) / 2) * 1.22 + 4;
    return Math.min(window.innerWidth - separuh, Math.max(separuh, jariX.current)) - nav.left;
  }

  const letak = (e: PointerEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return indeksDariX(e.clientX, r.left, r.width, menu.length);
  };

  // Lebar lensa berubah saat label muncul, jadi posisinya dihitung ulang.
  useEffect(() => {
    if (sorot !== null) x.set(jepit());
  }, [sorot]);

  function gerak(e: PointerEvent<HTMLElement>) {
    if (awal.current === null) return;
    if (!tergeser.current && Math.abs(e.clientX - awal.current) < AMBANG_GESER) return;
    const i = letak(e);
    jariX.current = e.clientX;
    const posisi = jepit();
    if (!tergeser.current) {
      tergeser.current = true;
      e.currentTarget.setPointerCapture(e.pointerId);
      x.jump(posisi);
      xHalus.jump(posisi);
    }
    x.set(posisi);
    if (i !== sorot) {
      setSorot(i);
      siapkan(i);
      getar(8);
    }
  }

  function selesai() {
    awal.current = null;
    setSorot(null);
  }

  const lensa = sorot === null ? undefined : menu[sorot];

  return (
    <nav
      ref={bar}
      className={`kaca-bar fixed z-40 flex touch-none select-none items-center rounded-full md:hidden ${padat ? "inset-x-1.5 p-1.5" : "inset-x-3 gap-0.5 p-2"}`}
      style={{ bottom: "calc(1.5rem + env(safe-area-inset-bottom))", WebkitTouchCallout: "none" }}
      aria-label="Navigasi bawah"
      onContextMenu={(e) => e.preventDefault()}
      onPointerDown={(e) => {
        awal.current = e.clientX;
        tergeser.current = false;
        siapkan(letak(e));
      }}
      onPointerMove={gerak}
      onPointerUp={() => {
        if (tergeser.current && sorot !== null) buka(sorot);
        selesai();
      }}
      onPointerLeave={() => {
        if (!tergeser.current) selesai();
      }}
      onPointerCancel={selesai}
      onClickCapture={(e) => {
        // Klik susulan setelah menggeser tidak boleh membuka menu awal.
        if (tergeser.current) e.preventDefault();
        tergeser.current = false;
      }}
    >
      {menu.map(({ to, label, icon: Icon }, i) => {
        // Saat digeser semua menu sama lebar, agar ikonnya tidak berdesakan.
        const pilih = !geser && i === tampil;
        return (
          <motion.div layout="position" transition={SPRING_NAV} key={to} className={pilih ? "shrink-0" : "min-w-0 flex-1"}>
            <Link
              to={to}
              data-i={i}
              aria-label={label}
              draggable={false}
              onClick={() => {
                if (!tergeser.current) setTujuan(i);
              }}
              className={`relative flex h-14 items-center justify-center gap-2 rounded-full text-[0.9375rem] font-semibold focus-visible:outline-2 focus-visible:outline-ring ${pilih ? `${padat ? "px-3" : "px-5"} text-primary` : "text-muted-foreground"} ${sorot === i ? "opacity-0" : ""}`}
            >
              {pilih && (
                <motion.span layoutId="nav-pil" transition={SPRING_NAV} className="lensa absolute inset-0 rounded-full" aria-hidden="true" />
              )}
              <Icon className={`relative shrink-0 ${padat ? "size-6" : "size-7"}`} />
              {pilih && <span className="relative whitespace-nowrap">{label}</span>}
              {!pilih && to === "/tugas" && titikTugas && (
                <span className="absolute right-1 top-1 size-2.5 rounded-full bg-destructive" />
              )}
            </Link>
          </motion.div>
        );
      })}
      {lensa && (
        // Lensa sengaja lebih tinggi dari bar, sehingga menyembul keluar.
        <motion.div className="pointer-events-none absolute left-0 top-1/2 flex w-0 justify-center" style={{ x: xHalus }} aria-hidden="true">
          <motion.div className="absolute -translate-y-1/2" style={{ scaleX: melarX, scaleY: melarY }}>
            <motion.div
              initial={{ scale: 0.6, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={SPRING_NAV}
              ref={kaca}
              className="lensa-kaca flex h-[5.5rem] min-w-[5.5rem] items-center justify-center gap-2 whitespace-nowrap rounded-full px-6"
            >
              <lensa.icon className="size-10 shrink-0" />
              <span className="text-base font-bold">{lensa.label}</span>
            </motion.div>
          </motion.div>
        </motion.div>
      )}
    </nav>
  );
}
