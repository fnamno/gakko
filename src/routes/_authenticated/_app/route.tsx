import { createFileRoute, Link, Outlet, useLocation } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { BookOpen, Camera, ClipboardCheck, History, Home, LogOut, School, Users } from "lucide-react";

import { akunSayaQuery } from "@/lib/akun-saya";
import { LABEL_PERAN } from "@/lib/akun";
import { Logo } from "@/components/Logo";
import { HalamanMemuat } from "@/components/HalamanMemuat";
import { Button } from "@/components/ui/button";
import { useKeluar } from "@/hooks/use-keluar";

export const Route = createFileRoute("/_authenticated/_app")({
  loader: ({ context }) => context.queryClient.ensureQueryData(akunSayaQuery(context.user.id)),
  pendingComponent: HalamanMemuat,
  component: AppLayout,
});

const BERANDA = { to: "/beranda", label: "Beranda", icon: Home } as const;
const MENU = {
  admin: [BERANDA, { to: "/admin/akun", label: "Akun", icon: Users }, { to: "/admin/kelas", label: "Kelas", icon: School }, { to: "/admin/pelajaran", label: "Pelajaran", icon: BookOpen }],
  guru: [BERANDA, { to: "/absensi", label: "Absensi", icon: ClipboardCheck }],
  murid: [BERANDA, { to: "/absen-mandiri", label: "Absen", icon: Camera }, { to: "/riwayat", label: "Riwayat", icon: History }],
  orang_tua: [BERANDA],
} as const;

function AppLayout() {
  const { user } = Route.useRouteContext();
  const { data } = useSuspenseQuery(akunSayaQuery(user.id));
  const keluar = useKeluar();
  const pathname = useLocation({ select: (location) => location.pathname });
  const menu = data.peran ? MENU[data.peran] : [BERANDA];

  return (
    <div className="app-shell min-h-dvh bg-background">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-60 flex-col border-r bg-sidebar p-6 md:flex">
        <Link to="/beranda" aria-label="GAKKO Beranda"><Logo /></Link>
        <p className="mt-10 px-3 text-xs font-bold uppercase text-muted-foreground">Sekolah saya</p>
        <nav className="mt-3 space-y-2" aria-label="Menu utama">
          {menu.map(({ to, label, icon: Icon }) => (
            <Link key={to} to={to} className="flex min-h-12 items-center gap-3 rounded-2xl px-4 font-semibold transition-colors" activeProps={{ className: "bg-primary-soft text-primary" }} inactiveProps={{ className: "text-muted-foreground hover:bg-muted" }}>
              <Icon className="size-5 shrink-0" />{label}
            </Link>
          ))}
        </nav>
        <div className="mt-auto border-t pt-5">
          <p className="break-words font-bold">{data.profil?.nama_lengkap ?? "Pengguna"}</p>
          <p className="mt-1 text-sm text-muted-foreground">{data.peran ? LABEL_PERAN[data.peran] : "Akun sekolah"}</p>
          <Button variant="ghost" className="mt-3 w-full justify-start px-0" onClick={keluar}><LogOut /> Keluar</Button>
        </div>
      </aside>
      <div className="app-content md:ml-60">
        <motion.div key={pathname} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}>
          <Outlet />
        </motion.div>
      </div>
      <nav className="mobile-nav fixed inset-x-0 bottom-0 z-40 grid border-t bg-card/95 px-2 backdrop-blur-xl md:hidden" style={{ gridTemplateColumns: `repeat(${menu.length}, minmax(0, 1fr))` }} aria-label="Navigasi bawah">
        {menu.map(({ to, label, icon: Icon }) => (
          <Link key={to} to={to} className="flex min-w-0 flex-col items-center justify-center gap-1 px-1 py-2 text-xs font-semibold" activeProps={{ className: "text-primary" }} inactiveProps={{ className: "text-muted-foreground" }}>
            <span className={pathname === to ? "rounded-xl bg-primary-soft px-5 py-1" : "rounded-xl px-5 py-1"}><Icon className="size-5" /></span>
            <span>{label}</span>
          </Link>
        ))}
      </nav>
    </div>
  );
}