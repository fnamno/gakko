import { createFileRoute, redirect } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";
import { punyaPeran } from "@/lib/sesi";
import { DAFTAR_STATUS, LABEL_STATUS, formatTanggal, type StatusHadir } from "@/lib/absensi";
import { ambilSemua } from "@/lib/ambil-semua";
import { ringkasanAbsensi } from "@/lib/ringkasan";
import { motion } from "framer-motion";
import { muncul } from "@/lib/gerak";
import { AngkaNaik } from "@/components/Gerak";
import { LencanaStatus } from "@/components/Status";
import { WARNA_STATUS_LEMBUT } from "@/lib/absensi";
import { cn } from "@/lib/utils";
import { HeaderHalaman } from "@/components/HeaderHalaman";
import { Kosong } from "@/components/Kosong";

function satu<T>(x: T | T[] | null | undefined): T | null {
  if (Array.isArray(x)) return x[0] ?? null;
  return x ?? null;
}

type Catatan = { id: string; status: StatusHadir; tanggal: string; pelajaran: string };

const riwayatSayaQuery = (userId: string) =>
  queryOptions({
    queryKey: ["murid", "riwayat", userId],
    queryFn: async (): Promise<{ catatan: Catatan[]; ringkas: Record<StatusHadir, number> }> => {
      const murid = await supabase.rpc("murid_id_saya", { _user_id: userId });
      if (murid.error) throw murid.error;
      const [data, ringkas] = await Promise.all([
        ambilSemua((dari, sampai) =>
          supabase
            .from("catatan_absensi")
            .select("id, status, sesi:sesi_absensi(tanggal, pelajaran(nama))")
            .eq("murid_id", murid.data)
            .order("id")
            .range(dari, sampai),
        ),
        ringkasanAbsensi([murid.data]),
      ]);
      const catatan = data
        .map((c) => {
          const s = satu(c.sesi);
          return { id: c.id, status: c.status, tanggal: s?.tanggal ?? "", pelajaran: satu(s?.pelajaran)?.nama ?? "-" };
        })
        .sort((a, b) => b.tanggal.localeCompare(a.tanggal) || a.pelajaran.localeCompare(b.pelajaran, "id"));
      return { catatan, ringkas: ringkas(murid.data) };
    },
  });

export const Route = createFileRoute("/_authenticated/_app/riwayat")({
  head: () => ({
    meta: [
      { title: "Riwayat Kehadiran — GAKKO" },
      { name: "description", content: "Murid melihat catatan kehadirannya sendiri per pelajaran." },
      { property: "og:title", content: "Riwayat Kehadiran — GAKKO" },
      { property: "og:description", content: "Murid melihat catatan kehadirannya sendiri per pelajaran." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  beforeLoad: async ({ context }) => {
    if (!(await punyaPeran(context.queryClient, context.user.id, "murid"))) throw redirect({ to: "/beranda" });
  },
  loader: ({ context }) => context.queryClient.ensureQueryData(riwayatSayaQuery(context.user.id)),
  component: RiwayatPage,
});

function RiwayatPage() {
  const { user } = Route.useRouteContext();
  const {
    data: { catatan: data, ringkas },
  } = useSuspenseQuery(riwayatSayaQuery(user.id));

  const perTanggal: { tanggal: string; isi: Catatan[] }[] = [];
  for (const c of data) {
    const akhir = perTanggal[perTanggal.length - 1];
    if (akhir && akhir.tanggal === c.tanggal) akhir.isi.push(c);
    else perTanggal.push({ tanggal: c.tanggal, isi: [c] });
  }

  return (
    <main className="min-h-dvh bg-background">
      <HeaderHalaman judul="Riwayat kehadiran" />
      <section className="mx-auto max-w-md space-y-4 px-4 py-5">
        <div className="grid grid-cols-4 gap-2">
          {DAFTAR_STATUS.map((s) => (
            <div key={s} className={cn("rounded-2xl px-2 py-4 text-center", WARNA_STATUS_LEMBUT[s])}>
              <p className="text-2xl font-extrabold"><AngkaNaik nilai={ringkas[s]} /></p>
              <p className="text-xs font-semibold">{LABEL_STATUS[s]}</p>
            </div>
          ))}
        </div>

        {data.length === 0 ? (
          <Kosong judul="Belum ada catatan" keterangan="Kehadiran Anda akan muncul di sini setelah guru mengisi absensi." />
        ) : (
          perTanggal.map((g) => (
            <div key={g.tanggal} className="space-y-2">
              <h2 className="px-1 text-sm font-semibold text-muted-foreground">{formatTanggal(g.tanggal)}</h2>
              <ul className="divide-y overflow-hidden rounded-2xl border bg-card shadow-card">
                {g.isi.map((c) => (
                  <motion.li {...muncul()} key={c.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-4">
                    <span className="min-w-0 break-words font-semibold">{c.pelajaran}</span>
                    <LencanaStatus status={c.status} />
                  </motion.li>
                ))}
              </ul>
            </div>
          ))
        )}
      </section>
    </main>
  );
}
