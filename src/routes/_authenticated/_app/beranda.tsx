import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { BookOpen, Camera, ChevronRight, ClipboardCheck, History, School, Users, KeyRound, GraduationCap } from "lucide-react";

import { akunSayaQuery } from "@/lib/akun-saya";
import { motion } from "framer-motion";
import { muncul } from "@/lib/gerak";
import { LABEL_PERAN, type Peran } from "@/lib/akun";
import { kelasWaliQuery } from "@/lib/wali";
import { TombolPasang } from "@/components/TombolPasang";
import { KartuSambutan } from "@/components/KartuSambutan";
import { PulauBeranda } from "@/components/PulauBeranda";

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

const REKAP = { to: "/rekap", label: "Rekap absensi", Ikon: History } as const;

const KETERANGAN: Record<Peran, string> = {
  kepala_sekolah: "Pantau kehadiran seluruh siswa.",
  kesiswaan: "Pantau kehadiran seluruh siswa.",
  admin: "Anda mengelola akun, kelas, dan pelajaran sekolah.",
  guru: "Catat absensi kelas Anda, atau buka absen mandiri agar murid absen sendiri.",
  murid: "Absen sendiri saat guru membuka absen, dan lihat catatan kehadiran Anda.",
  orang_tua: "Pantau anak Anda dan baca pengumuman sekolah.",
};

const MENU_ADMIN = [
  REKAP,
  { to: "/admin/akun", label: "Kelola akun guru & murid", Ikon: Users },
  { to: "/admin/kelas", label: "Kelola kelas", Ikon: School },
  { to: "/admin/pelajaran", label: "Kelola pelajaran", Ikon: BookOpen },
  { to: "/admin/jurusan", label: "Kelola jurusan", Ikon: GraduationCap },
] as const;

const MENU_LAIN = {
  kepala_sekolah: [REKAP],
  kesiswaan: [REKAP],
  orang_tua: [
    { to: "/anak", label: "Perkembangan anak", Ikon: Users },
    { to: "/pengumuman", label: "Pengumuman acara", Ikon: BookOpen },
  ],
  guru: [{ to: "/absensi", label: "Isi absensi", Ikon: ClipboardCheck }, REKAP, { to: "/izin", label: "Wali kelas: cek izin siswa", Ikon: School }, { to: "/reset-sandi", label: "Wali kelas: reset sandi", Ikon: KeyRound }],
  murid: [
    { to: "/absen-mandiri", label: "Absen sekarang", Ikon: Camera },
    { to: "/riwayat", label: "Riwayat kehadiran", Ikon: History },
    { to: "/izin", label: "Surat izin / sakit", Ikon: BookOpen },
  ],
} as const;

function Beranda() {
  const { user } = Route.useRouteContext();
  const { data } = useSuspenseQuery(akunSayaQuery(user.id));

  const wali = !!useQuery({ ...kelasWaliQuery(user.id), enabled: data.peran === "guru" }).data?.length;
  // Menu wali kelas hanya untuk guru yang menjadi wali.
  const menu = (data.peran === "admin" ? MENU_ADMIN : data.peran ? MENU_LAIN[data.peran] : []).filter(
    (m) => wali || data.peran !== "guru" || (m.to !== "/izin" && m.to !== "/reset-sandi"),
  );
  return (
    <main>
      <header className="bar-atas px-4">
        <PulauBeranda />
      </header>
      <section className="mx-auto max-w-3xl px-4 py-7 sm:px-6">
        <motion.div {...muncul()}>
          <KartuSambutan nama={data.profil?.nama_lengkap ?? "Pengguna"} peran={data.peran ? LABEL_PERAN[data.peran] : undefined} induk={data.profil ? String(data.profil.nomor_induk) : undefined} />
        </motion.div>
        {data.peran === "admin" || data.peran === "orang_tua" ? (
          <h2 className="mb-4 mt-7 text-lg font-extrabold">{data.peran === "admin" ? "Kelola sekolah" : "Anak saya"}</h2>
        ) : (
          <div className="mt-6" />
        )}
        <div className="mb-4 empty:hidden">
          <TombolPasang />
        </div>
        {/* Daftar berkelompok ala Pengaturan iOS. */}
        <nav className="divide-y overflow-hidden rounded-3xl bg-card shadow-soft empty:hidden" aria-label="Pilihan beranda">
          {menu.map(({ to, label, Ikon }, i) => (
            <motion.div key={to} {...muncul(i + 1)}>
              <Link to={to} className="grid min-h-16 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-4 px-4 py-3 active:bg-muted">
                <span className={i % 2 === 0 ? "grid size-10 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground" : "grid size-10 shrink-0 place-items-center rounded-xl bg-teal text-teal-foreground"}><Ikon className="size-5" /></span>
                <span className="min-w-0 break-words font-semibold">{label}</span>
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
