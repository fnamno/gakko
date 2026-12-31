import { useState } from "react";
import { useQuery } from "@tanstack/react-query";

import { PesanGalat } from "@/components/PesanGalat";
import { LencanaStatus } from "@/components/Status";
import { supabase } from "@/integrations/supabase/client";
import { formatTanggal } from "@/lib/absensi";
import { ambilSemua } from "@/lib/ambil-semua";

const TANGGAL_PER_HALAMAN = 7;

/** Riwayat kehadiran satu anak, dikelompokkan per tanggal. */
export function RiwayatAnak({ muridId }: { muridId: string }) {
  const [batas, setBatas] = useState(TANGGAL_PER_HALAMAN);
  const q = useQuery({
    queryKey: ["anak", "riwayat", muridId],
    queryFn: () =>
      ambilSemua((dari, sampai) =>
        supabase.rpc("riwayat_anak", { _murid: muridId }).range(dari, sampai),
      ),
  });

  if (q.isError) return <PesanGalat>Riwayat kehadiran gagal dimuat.</PesanGalat>;
  if (q.isPending) return <p className="text-sm">Memuat…</p>;
  if (!q.data.length) return <p className="text-sm text-muted-foreground">Belum ada catatan.</p>;

  // Data sudah terurut dari database, jadi Map mempertahankan urutan tanggal terbaru.
  const perTanggal = new Map<string, typeof q.data>();
  for (const c of q.data) perTanggal.set(c.tanggal, [...(perTanggal.get(c.tanggal) ?? []), c]);

  return (
    <div className="space-y-2">
      {[...perTanggal].slice(0, batas).map(([tanggal, isi]) => (
        <div key={tanggal} className="space-y-1">
          <h4 className="text-sm font-semibold text-muted-foreground">{formatTanggal(tanggal)}</h4>
          <ul className="divide-y rounded-2xl border">
            {isi.map((c) => (
              <li key={c.id} className="flex items-center justify-between gap-3 px-4 py-3">
                <span className="min-w-0 break-words font-semibold">{c.pelajaran}</span>
                <LencanaStatus status={c.status} />
              </li>
            ))}
          </ul>
        </div>
      ))}
      {perTanggal.size > batas && (
        <button type="button" className="min-h-11 w-full rounded-xl border font-semibold" onClick={() => setBatas(batas + TANGGAL_PER_HALAMAN)}>
          Tampilkan lebih lama
        </button>
      )}
    </div>
  );
}
