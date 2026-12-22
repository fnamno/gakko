import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { BookOpen, Camera, ChevronRight, ClipboardCheck, History, LogOut, School, Users } from "lucide-react";

import { akunSayaQuery } from "@/lib/akun-saya";
import { motion } from "framer-motion";
import { muncul } from "@/lib/gerak";
import { LABEL_PERAN, type Peran } from "@/lib/akun";
import { useKeluar } from "@/hooks/use-keluar";
import { Logo } from "@/components/Logo";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated/_app/beranda")({
  head: () => ({
    meta: [
      { title: "Beranda — GAKKO" },
      { name: "description", content: "Beranda akun GAKKO Anda." },
      { property: "og:title", content: "Beranda — GAKKO" },
      { property: "og:description", content: "Beranda akun GAKKO Anda." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(akunSayaQuery(context.user.id)),
  component: Beranda,
});

const KETERANGAN: Record<Peran, string> = {
  admin: "Anda mengelola akun, kelas, dan pelajaran sekolah.",
  guru: "Catat absensi kelas Anda, atau buka absen mandiri agar murid absen sendiri.",
  murid: "Absen sendiri saat guru membuka absen, dan lihat catatan kehadiran Anda.",
  orang_tua: "Pantau anak Anda dan baca pengumuman sekolah.",
};

const MENU_ADMIN = [
  { to: "/admin/akun", label: "Kelola akun guru & murid", Ikon: Users },
  { to: "/admin/kelas", label: "Kelola kelas", Ikon: School },
  { to: "/admin/pelajaran", label: "Kelola pelajaran", Ikon: BookOpen },
] as const;

const MENU_LAIN = {
  orang_tua: [
    { to: "/anak", label: "Perkembangan anak", Ikon: Users },
    { to: "/pengumuman", label: "Pengumuman acara", Ikon: BookOpen },
  ],
  guru: [{ to: "/absensi", label: "Isi absensi", Ikon: ClipboardCheck }],
  murid: [
    { to: "/absen-mandiri", label: "Absen sekarang", Ikon: Camera },
    { to: "/riwayat", label: "Riwayat kehadiran", Ikon: History },
  ],
} as const;

function Beranda() {
  const { user } = Route.useRouteContext();
  const { data } = useSuspenseQuery(akunSayaQuery(user.id));
  const keluar = useKeluar();

  const menu = data.peran === "admin" ? MENU_ADMIN : data.peran ? MENU_LAIN[data.peran] : [];
  return (
    <main>
      <header className="border-b bg-card px-4 py-4 pt-safe sm:px-6">
        <div className="mx-auto grid max-w-3xl grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
          <Logo />
          <Button variant="ghost" size="sm" onClick={keluar} className="md:hidden"><LogOut /> Keluar</Button>
          <span className="hidden text-sm font-semibold text-muted-foreground md:block">Sekolah saya</span>
        </div>
      </header>
      <section className="mx-auto max-w-3xl px-4 py-7 sm:px-6">
        <motion.div {...muncul()} className="relative overflow-hidden border-b border-primary/15 pb-7">
          <p className="mb-2 text-base font-medium text-muted-foreground">Halo, selamat datang 👋</p>
          <h1 className="break-words text-3xl font-extrabold sm:text-4xl">{data.profil?.nama_lengkap ?? "Pengguna"}</h1>
          <div className="mt-4 flex flex-wrap items-center gap-3 text-sm">
            {data.peran && <span className="rounded-full bg-accent px-3 py-1 font-bold text-accent-foreground">{LABEL_PERAN[data.peran]}</span>}
            {data.profil && <span className="text-muted-foreground">No. induk {data.profil.nomor_induk}</span>}
          </div>
        </motion.div>
        <h2 className="mb-4 mt-7 text-lg font-extrabold">{data.peran === "admin" ? "Kelola sekolah" : data.peran === "orang_tua" ? "Anak saya" : "Menu saya"}</h2>
        <nav className="grid gap-3 sm:grid-cols-2" aria-label="Pilihan beranda">
          {menu.map(({ to, label, Ikon }, i) => (
            <motion.div key={to} {...muncul(i + 1)}>
              <Link to={to} className="group grid min-h-28 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-4 rounded-2xl border bg-card p-5 shadow-card transition-[transform,box-shadow] hover:shadow-float active:scale-[0.98]">
                <span className={i % 2 === 0 ? "grid size-12 shrink-0 place-items-center rounded-2xl bg-primary-soft text-primary" : "grid size-12 shrink-0 place-items-center rounded-2xl bg-accent text-teal"}><Ikon className="size-6" /></span>
                <span className="min-w-0 break-words font-bold">{label}</span>
                <ChevronRight className="size-5 shrink-0 text-muted-foreground" />
              </Link>
            </motion.div>
          ))}
        </nav>
        {menu.length === 0 && <p className="text-muted-foreground">{data.peran ? KETERANGAN[data.peran] : "Akun Anda belum memiliki peran. Hubungi admin sekolah."}</p>}
      </section>
    </main>
  );
}
