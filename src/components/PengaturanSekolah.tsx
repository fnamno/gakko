import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

/** Khusus admin: masa simpan foto absen dan error terbaru. */
export function PengaturanSekolah() {
  const db = supabase as any;
  const qc = useQueryClient();
  const [isian, setIsian] = useState<string | null>(null);
  const q = useQuery({
    queryKey: ["admin", "pengaturan-sekolah"],
    queryFn: async () => {
      const uid = (await supabase.auth.getSession()).data.session?.user.id;
      const admin = await db.rpc("has_role", { _user_id: uid, _role: "admin" });
      if (!admin.data) return null;
      const [atur, galat] = await Promise.all([
        db.from("pengaturan_sekolah").select("simpan_foto_hari").single(),
        db.from("log_galat").select("id, pesan, jalur, dibuat_pada").order("id", { ascending: false }).limit(10),
      ]);
      if (atur.error) throw atur.error;
      return {
        hari: atur.data.simpan_foto_hari as number,
        galat: (galat.data ?? []) as { id: number; pesan: string; jalur: string; dibuat_pada: string }[],
      };
    },
  });
  if (!q.data) return null;
  const nilai = isian ?? String(q.data.hari);
  const hari = Number(nilai);
  const sah = Number.isInteger(hari) && hari >= 1 && hari <= 365;

  async function simpan() {
    const { error } = await db.from("pengaturan_sekolah").update({ simpan_foto_hari: hari }).eq("id", true);
    if (error) return void toast.error("Gagal disimpan. Coba lagi.");
    setIsian(null);
    toast.success(`Foto absen disimpan ${hari} hari.`);
    await qc.invalidateQueries({ queryKey: ["admin", "pengaturan-sekolah"] });
  }

  return (
    <div className="space-y-3 rounded-3xl border bg-card p-4">
      <h2 className="font-bold">Foto absen disimpan berapa hari?</h2>
      <div className="flex gap-2">
        <Input type="number" min={1} max={365} value={nilai} onChange={(e) => setIsian(e.target.value)} aria-label="Jumlah hari" />
        <Button onClick={simpan} disabled={!sah || hari === q.data.hari}>Simpan</Button>
      </div>
      <p className="text-xs text-muted-foreground">1–365 hari. Foto yang lebih lama dihapus permanen; data kehadiran tetap ada.</p>
      <details>
        <summary className="cursor-pointer text-sm font-semibold">Error terbaru ({q.data.galat.length})</summary>
        <ul className="mt-2 space-y-1 text-xs text-muted-foreground">
          {q.data.galat.map((g) => (
            <li key={g.id} className="break-words">{new Date(g.dibuat_pada).toLocaleString("id-ID")} · {g.jalur} · {g.pesan}</li>
          ))}
        </ul>
      </details>
    </div>
  );
}