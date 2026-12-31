import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";

import { HapusDialog } from "@/components/HapusDialog";
import { PesanGalat } from "@/components/PesanGalat";
import { Button } from "@/components/ui/button";
import type { Akun } from "@/lib/admin-data";
import { arsipAkun, hapusAkun, infoHapus } from "@/lib/admin.functions";

export function HapusAkun({ akun, tutup }: { akun: Akun; tutup: () => void }) {
  const qc = useQueryClient();
  const info = useServerFn(infoHapus);
  const arsip = useServerFn(arsipAkun);
  const hapus = useServerFn(hapusAkun);
  const [tanya, setTanya] = useState(false);
  const [sibuk, setSibuk] = useState(false);
  const q = useQuery({ queryKey: ["admin", "info-hapus", akun.id], queryFn: () => info({ data: { user_id: akun.id } }) });

  async function jalankan(aksi: () => Promise<{ ok: true } | { ok: false; pesan: string }>, berhasil: string) {
    setSibuk(true);
    try {
      const h = await aksi();
      if (!h.ok) return void toast.error(h.pesan);
      toast.success(berhasil);
      await qc.invalidateQueries({ queryKey: ["admin"] });
      tutup();
    } catch {
      toast.error("Tindakan gagal. Coba lagi.");
    } finally {
      setSibuk(false);
    }
  }

  if (q.isPending) return <p className="border-t pt-5 text-sm text-muted-foreground">Memeriksa akun…</p>;
  if (q.isError) return <PesanGalat>Status akun gagal dimuat.</PesanGalat>;
  const { nonaktif, punyaCatatan } = q.data;

  return (
    <section className="space-y-3 border-t pt-5">
      <p className="text-sm text-muted-foreground">
        {nonaktif
          ? "Akun ini diarsipkan: tidak bisa memakai aplikasi, tetapi datanya utuh."
          : "Arsip memblokir akses tanpa menghapus riwayat."}
      </p>
      <Button
        type="button"
        variant="outline"
        className="w-full"
        disabled={sibuk}
        onClick={() =>
          jalankan(
            () => arsip({ data: { user_id: akun.id, nonaktif: !nonaktif } }),
            nonaktif ? `${akun.nama_lengkap} diaktifkan lagi.` : `${akun.nama_lengkap} diarsipkan.`,
          )
        }
      >
        {nonaktif ? "Aktifkan lagi" : "Arsipkan akun"}
      </Button>
      {(nonaktif || !punyaCatatan) && (
        <Button type="button" variant="outline" className="w-full text-destructive" disabled={sibuk} onClick={() => setTanya(true)}>
          Hapus permanen
        </Button>
      )}
      <HapusDialog
        buka={tanya}
        judul={`Hapus permanen ${akun.nama_lengkap}?`}
        keterangan={
          punyaCatatan
            ? "Tidak bisa dikembalikan. Untuk murid, seluruh absensi dan jejak auditnya ikut hilang. Untuk guru, nama pencatat pada riwayat hilang."
            : "Akun ini belum punya catatan. Penghapusan tidak bisa dikembalikan."
        }
        labelAksi="Hapus permanen"
        konfirmasi={akun.nama_lengkap}
        onBatal={() => setTanya(false)}
        onHapus={() => {
          setTanya(false);
          void jalankan(() => hapus({ data: { user_id: akun.id } }), `Akun ${akun.nama_lengkap} dihapus.`);
        }}
      />
    </section>
  );
}
