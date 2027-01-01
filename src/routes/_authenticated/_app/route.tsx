import { PantauPengumuman } from "@/components/PantauPengumuman";
import { useEffect, useRef, type CSSProperties } from "react";
import { createFileRoute, Link, Outlet, useLocation, useRouter, redirect } from "@tanstack/react-router";
import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { MotionConfig, motion } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { BookOpen, Camera, ClipboardCheck, History, Home, Megaphone, NotebookPen, LogOut, School, Settings, Users, MailCheck, GraduationCap } from "lucide-react";

import "@/lib/tampilan";
import "@/tema.css";
import { akunSayaQuery } from "@/lib/akun-saya";
import { LABEL_PERAN } from "@/lib/akun";
import { SPRING_NAV } from "@/lib/gerak";
import { Logo } from "@/components/Logo";
import { NavBawah } from "@/components/NavBawah";
import { HalamanMemuat } from "@/components/HalamanMemuat";
import { Button } from "@/components/ui/button";
import { useKeluar } from "@/hooks/use-keluar";
import { kelasWaliQuery } from "@/lib/wali";
import { wajibGantiSandi } from "@/lib/wajib-sandi";

export const Route = createFileRoute("/_authenticated/_app")({
  beforeLoad: async ({ context }) => {
    if (await wajibGantiSandi(context.queryClient, context.user.id)) throw redirect({ to: "/ganti-sandi", replace: true });
  },
  loader: ({ context }) => context.queryClient.ensureQueryData(akunSayaQuery(context.user.id)),
  pendingComponent: HalamanMemuat,
  component: AppLayout,
});

const BERANDA = { to: "/beranda", label: "Beranda", icon: Home } as const;
const TUGAS = { to: "/tugas", label: "Tugas", icon: NotebookPen } as const;
const INFO = { to: "/pengumuman", label: "Info", icon: Megaphone } as const;
const IZIN = { to: "/izin", label: "Wali", icon: MailCheck } as const;
const ATUR = { to: "/pengaturan", label: "Pengaturan", icon: Settings } as const;
const REKAP = { to: "/rekap", label: "Rekap", icon: History } as const;
const PIMPINAN = [BERANDA, REKAP, INFO, ATUR] as const;
const MENU = {
  kepala_sekolah: PIMPINAN,
  kesiswaan: PIMPINAN,
  admin: [BERANDA, REKAP, { to: "/admin/akun", label: "Akun", icon: Users }, { to: "/admin/kelas", label: "Kelas", icon: School }, { to: "/admin/pelajaran", label: "Pelajaran", icon: BookOpen }, { to: "/admin/jurusan", label: "Jurusan", icon: GraduationCap }, INFO, ATUR],
  guru: [BERANDA, { to: "/absensi", label: "Absensi", icon: ClipboardCheck }, REKAP, TUGAS, INFO, ATUR],
  murid: [BERANDA, { to: "/absen-mandiri", label: "Absen", icon: Camera }, { to: "/riwayat", label: "Riwayat", icon: History }, TUGAS, ATUR],
  orang_tua: [BERANDA, { to: "/anak", label: "Anak", icon: Users }, INFO, ATUR],
} as const;

function AppLayout() {
  const { user } = Route.useRouteContext();
  const { data } = useSuspenseQuery(akunSayaQuery(user.id));
  const keluar = useKeluar();
  const pathname = useLocation({ select: (location) => location.pathname });
  const baru = useQuery({
    queryKey: ["tugas", "baru", user.id],
    enabled: data.peran === "murid",
    refetchInterval: 60_000,
    queryFn: async () => {
      // Satu nilai agregat (mengikuti RLS): tugas terlihat yang belum punya jawaban murid ini.
      const { data: jumlah, error } = await supabase.rpc("jumlah_pengumpulan");
      if (error) throw error;
      return (jumlah as { jumlah: number }[]).filter((x) => x.jumlah === 0).length;
    },
  }).data;
  const wali = !!useQuery({ ...kelasWaliQuery(user.id), enabled: data.peran === "guru" }).data?.length;
  type ItemMenu = (typeof MENU)[keyof typeof MENU][number] | typeof IZIN | typeof BERANDA | typeof ATUR;
  const awal: readonly ItemMenu[] = data.peran ? MENU[data.peran] : [BERANDA, ATUR];
  // Wali kelas mendapat menu Izin tepat sebelum Info.
  const dasar: readonly ItemMenu[] = wali ? awal.flatMap<ItemMenu>((m) => (m.to === INFO.to ? [IZIN, m] : [m])) : awal;
  const menu = dasar.map((m) => (m.to === "/tugas" && baru ? { ...m, label: `Tugas (${baru})` } : m));
  const jalur = pathname === "/reset-sandi" ? IZIN.to : pathname;
  const aktifIndex = menu.findIndex((m) => jalur === m.to || jalur.startsWith(`${m.to}/`));
  const prevIndexRef = useRef(aktifIndex);
  const arah = aktifIndex === -1 || prevIndexRef.current === -1 || aktifIndex === prevIndexRef.current ? 0 : aktifIndex > prevIndexRef.current ? 1 : -1;
  prevIndexRef.current = aktifIndex;

  // Menu aktif yang berada di luar area gulir sidebar ikut ditampilkan (mis. setelah muat ulang).
  const navRef = useRef<HTMLElement>(null);
  useEffect(() => {
    navRef.current?.querySelector('[aria-current="page"]')?.scrollIntoView({ block: "nearest" });
  }, [jalur, menu.length]);

  // Siapkan kode dan data semua menu di latar agar perpindahan terasa langsung.
  const router = useRouter();
  const daftarTujuan = dasar.map((m) => m.to).join(" ");
  useEffect(() => {
    const t = setTimeout(() => {
      for (const to of daftarTujuan.split(" ")) void router.preloadRoute({ to }).catch(() => {});
    }, 800);
    return () => clearTimeout(t);
  }, [router, daftarTujuan]);

  return (
    <MotionConfig reducedMotion="user">
      <div className="app-shell min-h-dvh bg-background">
        <aside className="fixed inset-y-0 left-0 z-40 hidden w-60 flex-col overflow-y-auto overscroll-contain border-r bg-sidebar p-6 md:flex">
          <Link to="/beranda" aria-label="GAKKO Beranda" className="shrink-0"><Logo /></Link>
          <p className="mt-10 shrink-0 px-3 text-xs font-bold uppercase text-muted-foreground">Sekolah saya</p>
          {/* Hanya daftar menu yang digulir; logo dan tombol Keluar tetap terlihat. layoutScroll: pil aktif ikut menghitung posisi gulir. */}
          <motion.nav ref={navRef} layoutScroll className="-mx-2 mb-3 mt-1 min-h-28 flex-1 space-y-2 overflow-y-auto px-2 py-2 [scrollbar-width:thin]" aria-label="Menu utama">
            {menu.map(({ to, label, icon: Icon }) => {
              const aktif = jalur === to || jalur.startsWith(`${to}/`);
              return (
                <Link
                  key={to}
                  to={to}
                  aria-current={aktif ? "page" : undefined}
                  className={`relative flex min-h-12 items-center gap-3 rounded-2xl px-4 font-semibold transition-colors active:scale-[0.98] ${aktif ? "text-primary" : "text-muted-foreground hover:bg-muted"}`}
                >
                  {aktif && (
                    <motion.span
                      layoutId="sidebar-nav-pill"
                      transition={SPRING_NAV}
                      className="absolute inset-0 rounded-2xl bg-primary-soft"
                      aria-hidden="true"
                    />
                  )}
                  <Icon className="relative z-10 size-5 shrink-0" />
                  <span className="relative z-10">{label}</span>
                </Link>
              );
            })}
          </motion.nav>
          <div className="shrink-0 border-t pt-5">
            <p className="break-words font-bold">{data.profil?.nama_lengkap ?? "Pengguna"}</p>
            <p className="mt-1 text-sm text-muted-foreground">{data.peran ? LABEL_PERAN[data.peran] : "Akun sekolah"}</p>
            <Button variant="ghost" className="mt-3 w-full justify-start px-0" onClick={keluar}><LogOut /> Keluar</Button>
          </div>
        </aside>
        <div className="app-content overflow-x-clip md:ml-60">
          <div key={pathname} className="halaman-masuk" style={{ "--geser": `${arah * 14}px` } as CSSProperties}>
            <><PantauPengumuman /><Outlet /></>
          </div>
        </div>
        <NavBawah menu={menu} aktif={aktifIndex} titikTugas={!!baru} />
      </div>
    </MotionConfig>
  );
}