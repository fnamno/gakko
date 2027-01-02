import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

/** Kode 4 digit yang ditunjukkan guru di kelas. */
export function KodeAbsen({ sesiId, dibuka }: { sesiId: string; dibuka: string }) {
  const q = useQuery({
    queryKey: ["kode-absen", sesiId, dibuka],
    queryFn: async () => {
      const { data, error } = await (supabase as any).from("sesi_mandiri_kode").select("kode").eq("sesi_id", sesiId).single();
      if (error) throw error;
      return data.kode as string;
    },
  });
  return (
    <div className="rounded-2xl border-2 border-primary bg-card p-4 text-center">
      <p className="text-sm text-muted-foreground">Kode absen, tunjukkan hanya di kelas</p>
      <p className="text-5xl font-extrabold tracking-[0.3em] tabular-nums">{q.data ?? "····"}</p>
    </div>
  );
}