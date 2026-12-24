import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";
import { DAFTAR_STATUS, LABEL_STATUS, ringkasStatus } from "@/lib/absensi";

import { Angka, AngkaTugas, statistikQuery } from "@/components/StatistikTugas";

export const Route = createFileRoute("/_authenticated/_app/anak")({ component: Anak });

function Anak() {
  const { user } = Route.useRouteContext();
  const q = useQuery({
    queryKey: ["anak", user.id],
    queryFn: async () => {
      const { data, error } = await supabase.from("orang_tua_murid").select("murid_id, murid(profiles!murid_profile_id_fkey(nama_lengkap))").eq("orang_tua_id", user.id);
      if (error) throw error;
      const absen = await supabase.from("catatan_absensi").select("murid_id, status");
      if (absen.error) throw absen.error;
      return data.map((a) => ({
        id: a.murid_id,
        nama: (a.murid as unknown as { profiles: { nama_lengkap: string } | null } | null)?.profiles?.nama_lengkap ?? "Anak",
        ringkas: ringkasStatus(absen.data.filter((c) => c.murid_id === a.murid_id).map((c) => c.status)),
      }));
    },
  });
  const tugas = useQuery(statistikQuery(user.id));
  return (
    <main className="mx-auto max-w-2xl space-y-4 p-4 pb-28">
      <h1 className="text-2xl font-bold">Anak saya</h1>
      {q.isPending && <p>Memuat…</p>}
      {q.isError && <p>Data gagal dimuat.</p>}
      {q.data?.length === 0 && <p>Belum ada anak yang terhubung. Hubungi admin.</p>}
      {q.data?.map((a) => (
        <section key={a.id} className="space-y-3 rounded-3xl border bg-card p-4 shadow-card">
          <div className="flex items-center gap-3">
            <span className="grid size-14 shrink-0 place-items-center rounded-full bg-primary text-2xl font-bold text-primary-foreground">{a.nama.charAt(0)}</span>
            <h2 className="text-lg font-extrabold">{a.nama}</h2>
          </div>
          <h3 className="font-bold">Kehadiran</h3>
          <Angka isi={DAFTAR_STATUS.map((s) => [LABEL_STATUS[s], a.ringkas[s]])} />
          <h3 className="font-bold">Tugas</h3>
          {tugas.isError ? <p>Statistik tugas gagal dimuat.</p> : <AngkaTugas s={tugas.data?.find((t) => t.murid_id === a.id)} />}
        </section>
      ))}
    </main>
  );
}
