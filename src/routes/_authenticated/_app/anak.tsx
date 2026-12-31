import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";
import { DAFTAR_STATUS, LABEL_STATUS } from "@/lib/absensi";

import { DaftarMemuat } from "@/components/HalamanMemuat";
import { HeaderHalaman } from "@/components/HeaderHalaman";
import { IzinAnak } from "@/components/IzinAnak";
import { Kosong } from "@/components/Kosong";
import { PesanGalat } from "@/components/PesanGalat";
import { RiwayatAnak } from "@/components/RiwayatAnak";
import { ringkasanAbsensi } from "@/lib/ringkasan";
import { Angka, AngkaTugas, statistikQuery } from "@/components/StatistikTugas";

export const Route = createFileRoute("/_authenticated/_app/anak")({ component: Anak });

function Anak() {
  const { user } = Route.useRouteContext();
  const q = useQuery({
    queryKey: ["anak", user.id],
    queryFn: async () => {
      const { data, error } = await supabase.from("orang_tua_murid").select("murid_id, murid(profiles!murid_profile_id_fkey(nama_lengkap))").eq("orang_tua_id", user.id);
      if (error) throw error;
      const ringkas = await ringkasanAbsensi(data.map((a) => a.murid_id));
      return data.map((a) => ({
        id: a.murid_id,
        nama: (a.murid as unknown as { profiles: { nama_lengkap: string } | null } | null)?.profiles?.nama_lengkap ?? "Anak",
        ringkas: ringkas(a.murid_id),
      }));
    },
  });
  const tugas = useQuery(statistikQuery(user.id));
  return (
    <main>
      <HeaderHalaman judul="Anak saya" />
      <div className="mx-auto max-w-2xl space-y-4 px-4 py-5">
      {q.isPending && <DaftarMemuat baris={2} />}
      {q.isError && <PesanGalat>Data gagal dimuat.</PesanGalat>}
      {q.data?.length === 0 && <Kosong judul="Belum ada anak" keterangan="Belum ada anak yang terhubung. Hubungi admin." />}
      {q.data?.map((a) => (
        <section key={a.id} className="space-y-3 rounded-3xl border bg-card p-4 shadow-card">
          <div className="flex items-center gap-3">
            <span className="grid size-14 shrink-0 place-items-center rounded-full bg-primary text-2xl font-bold text-primary-foreground">{a.nama.charAt(0)}</span>
            <h2 className="text-lg font-extrabold">{a.nama}</h2>
          </div>
          <h3 className="font-bold">Kehadiran</h3>
          <Angka isi={DAFTAR_STATUS.map((s) => [LABEL_STATUS[s], a.ringkas[s]])} />
          <details className="rounded-2xl border p-3">
            <summary className="min-h-8 cursor-pointer content-center font-bold">Riwayat kehadiran</summary>
            <div className="mt-3">
              <RiwayatAnak muridId={a.id} />
            </div>
          </details>
          <details className="rounded-2xl border p-3">
            <summary className="min-h-8 cursor-pointer content-center font-bold">Surat izin dan sakit</summary>
            <div className="mt-3">
              <IzinAnak userId={user.id} muridId={a.id} />
            </div>
          </details>
          <h3 className="font-bold">Tugas</h3>
          {tugas.isError ? <PesanGalat>Statistik tugas gagal dimuat.</PesanGalat> : <AngkaTugas s={tugas.data?.find((t) => t.murid_id === a.id)} />}
        </section>
      ))}
      </div>
    </main>
  );
}
