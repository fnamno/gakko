import { useQuery } from "@tanstack/react-query";

import { PesanGalat } from "@/components/PesanGalat";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { LABEL_STATUS } from "@/lib/absensi";

const waktu = (iso: string) =>
  new Date(iso).toLocaleString("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
  });

export function RiwayatAbsensi({
  sesiId,
  murid,
  tutup,
}: {
  sesiId: string | null;
  murid: { murid_id: string; nama: string } | null;
  tutup: () => void;
}) {
  const q = useQuery({
    queryKey: ["guru", "riwayat-ubah", sesiId, murid?.murid_id],
    enabled: !!sesiId && !!murid,
    staleTime: 0,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("riwayat_absensi", {
        _sesi_id: sesiId!,
        _murid_id: murid!.murid_id,
      });
      if (error) throw error;
      return data;
    },
  });

  return (
    <Dialog open={!!murid} onOpenChange={(o) => !o && tutup()}>
      <DialogContent className="max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{murid?.nama}</DialogTitle>
          <DialogDescription>
            Riwayat perubahan status pada pelajaran dan tanggal ini.
          </DialogDescription>
        </DialogHeader>
        {q.isError ? (
          <PesanGalat>Riwayat gagal dimuat.</PesanGalat>
        ) : sesiId && q.isPending ? (
          <p className="text-sm">Memuat…</p>
        ) : !q.data?.length ? (
          <p className="text-sm text-muted-foreground">Belum pernah diubah.</p>
        ) : (
          <ul className="divide-y rounded-xl border">
            {q.data.map((r) => (
              <li key={r.id} className="p-3">
                <p className="font-semibold">
                  {LABEL_STATUS[r.status_lama]} → {LABEL_STATUS[r.status_baru]}
                </p>
                <p className="text-sm text-muted-foreground">
                  {r.nama_pengubah ?? "Sistem atau akun terhapus"} ·{" "}
                  {waktu(r.dibuat_pada)}
                </p>
              </li>
            ))}
          </ul>
        )}
      </DialogContent>
    </Dialog>
  );
}
