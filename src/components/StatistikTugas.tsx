import { useQuery } from "@tanstack/react-query";
import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

export type Statistik = { murid_id: string; nama: string; total: number; selesai: number };
export const statistikQuery = (userId: string) => ({
  queryKey: ["tugas", "statistik", userId],
  queryFn: async () => {
    const { data, error } = await (supabase as unknown as SupabaseClient).rpc("statistik_tugas");
    if (error) throw error;
    return data as Statistik[];
  },
});

export function Angka({ isi }: { isi: [string, number][] }) {
  return (
    <div className="grid grid-cols-[repeat(auto-fit,minmax(4.5rem,1fr))] gap-2">
      {isi.map(([label, n]) => (
        <div key={label} className="rounded-2xl bg-primary-soft p-3 text-center">
          <p className="text-2xl font-extrabold text-primary">{n}</p>
          <p className="text-xs">{label}</p>
        </div>
      ))}
    </div>
  );
}

export const AngkaTugas = ({ s }: { s?: Statistik | undefined }) => (
  <Angka isi={[["Diberikan", s?.total ?? 0], ["Selesai", s?.selesai ?? 0], ["Belum", (s?.total ?? 0) - (s?.selesai ?? 0)]]} />
);

export function StatistikTugas({ userId, guru }: { userId: string; guru: boolean }) {
  const q = useQuery(statistikQuery(userId));
  if (q.isError) return <p>Statistik tugas gagal dimuat.</p>;
  if (!q.data?.length) return null;
  if (!guru) return <AngkaTugas s={q.data[0]} />;
  return (
    <details className="rounded-2xl border bg-card p-4">
      <summary className="font-bold">Statistik tugas per murid</summary>
      {q.data.map((s) => (
        <p key={s.murid_id} className="border-t py-2 text-sm"><b>{s.nama}</b>: {s.selesai} selesai, {s.total - s.selesai} belum, dari {s.total}</p>
      ))}
    </details>
  );
}
