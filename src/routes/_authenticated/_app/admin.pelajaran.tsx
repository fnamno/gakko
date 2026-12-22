import { useTerakhir } from "@/hooks/use-terakhir";
import { useMemo, useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import {
  daftarAkunQuery,
  daftarKelasQuery,
  daftarPelajaranQuery,
  pesanDb,
  type Kelas,
  type Pelajaran,
} from "@/lib/admin-data";
import { JudulHalaman, TombolTambah } from "@/components/JudulHalaman";
import { PesanGalat } from "@/components/PesanGalat";
import { motion } from "framer-motion";
import { muncul } from "@/lib/gerak";
import { Kosong } from "@/components/Kosong";
import { HapusDialog } from "@/components/HapusDialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export const Route = createFileRoute("/_authenticated/_app/admin/pelajaran")({
  head: () => ({
    meta: [
      { title: "Kelola Pelajaran — GAKKO" },
      { name: "description", content: "Admin mengatur pelajaran tiap kelas dan guru pengajarnya." },
      { property: "og:title", content: "Kelola Pelajaran — GAKKO" },
      { property: "og:description", content: "Admin mengatur pelajaran tiap kelas dan guru pengajarnya." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(daftarPelajaranQuery),
      context.queryClient.ensureQueryData(daftarKelasQuery),
      context.queryClient.ensureQueryData(daftarAkunQuery),
    ]),
  component: PelajaranPage,
});

function PelajaranPage() {
  const { data: pelajaran } = useSuspenseQuery(daftarPelajaranQuery);
  const { data: kelas } = useSuspenseQuery(daftarKelasQuery);
  const { data: akun } = useSuspenseQuery(daftarAkunQuery);
  const guru = akun.filter((a) => a.peran === "guru");
  const queryClient = useQueryClient();
  const [form, setForm] = useState<Pelajaran | "baru" | null>(null);
  const isiForm = useTerakhir(form);
  const [hapus, setHapus] = useState<Pelajaran | null>(null);

  const perKelas = useMemo(
    () =>
      kelas
        .map((k) => ({ kelas: k, daftar: pelajaran.filter((p) => p.kelas_id === k.id) }))
        .filter((g) => g.daftar.length > 0),
    [kelas, pelajaran],
  );

  async function hapusPelajaran() {
    if (!hapus) return;
    const { error } = await supabase.from("pelajaran").delete().eq("id", hapus.id);
    setHapus(null);
    if (error) {
      toast.error("Pelajaran gagal dihapus.");
      return;
    }
    toast.success(`Pelajaran ${hapus.nama} dihapus.`);
    await queryClient.invalidateQueries({ queryKey: ["admin"] });
  }

  return (
    <div className="space-y-4">
      <JudulHalaman judul="Pelajaran" keterangan="Pelajaran dan guru pengajar" aksi={<TombolTambah label="Tambah pelajaran" onClick={() => setForm("baru")} disabled={kelas.length === 0} />} />
      <div className="md:hidden"><TombolTambah label="Tambah pelajaran" onClick={() => setForm("baru")} disabled={kelas.length === 0} /></div>

      {kelas.length === 0 ? (
        <Kosong judul="Belum ada kelas" keterangan="Buat kelas dulu di menu Kelas sebelum menambah pelajaran." />
      ) : perKelas.length === 0 ? (
        <Kosong judul="Belum ada pelajaran" keterangan="Tambahkan pelajaran dan pilih guru pengajarnya." />
      ) : (
        perKelas.map(({ kelas: k, daftar }) => (
          <section key={k.id} className="space-y-2">
            <h2 className="px-1 text-sm font-bold uppercase tracking-wide text-muted-foreground">
              {k.nama} · {k.tahun_ajaran}
            </h2>
            <ul className="divide-y overflow-hidden rounded-2xl border bg-card shadow-card">
              {daftar.map((p) => (
                <motion.li {...muncul()} key={p.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3">
                  <div className="min-w-0">
                    <p className="break-words font-semibold">{p.nama}</p>
                    <p className="text-sm text-muted-foreground">Guru: {p.guru_nama ?? "belum ada"}</p>
                  </div>
                  <div className="flex shrink-0 gap-1">
                    <Button variant="ghost" size="icon" aria-label={`Ubah ${p.nama}`} onClick={() => setForm(p)}>
                      <Pencil />
                    </Button>
                    <Button variant="ghost" size="icon" aria-label={`Hapus ${p.nama}`} onClick={() => setHapus(p)}>
                      <Trash2 />
                    </Button>
                  </div>
                </motion.li>
              ))}
            </ul>
          </section>
        ))
      )}

      <Dialog open={form !== null} onOpenChange={(b) => !b && setForm(null)}>
        <DialogContent>
          {isiForm !== null && (
            <PelajaranForm
              key={isiForm === "baru" ? "baru" : isiForm.id}
              awal={isiForm === "baru" ? null : isiForm}
              kelas={kelas}
              guru={guru}
              selesai={() => setForm(null)}
            />
          )}
        </DialogContent>
      </Dialog>

      <HapusDialog
        buka={!!hapus}
        judul={`Hapus pelajaran ${hapus?.nama ?? ""}?`}
        keterangan="Seluruh sesi dan catatan absensi pelajaran ini ikut terhapus."
        onBatal={() => setHapus(null)}
        onHapus={hapusPelajaran}
      />
    </div>
  );
}

function PelajaranForm({
  awal,
  kelas,
  guru,
  selesai,
}: {
  awal: Pelajaran | null;
  kelas: Kelas[];
  guru: { id: string; nama_lengkap: string }[];
  selesai: () => void;
}) {
  const queryClient = useQueryClient();
  const [nama, setNama] = useState(awal?.nama ?? "");
  const [kelasId, setKelasId] = useState(awal?.kelas_id ?? "");
  const [guruId, setGuruId] = useState(awal?.guru_id ?? "");
  const [memuat, setMemuat] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);

  async function kirim(e: FormEvent) {
    e.preventDefault();
    if (!nama.trim()) return setGalat("Nama pelajaran wajib diisi.");
    if (!kelasId) return setGalat("Pilih kelasnya.");
    setGalat(null);
    setMemuat(true);
    const isi = { nama: nama.trim(), kelas_id: kelasId, guru_id: guruId || null };
    const { error } = awal
      ? await supabase.from("pelajaran").update(isi).eq("id", awal.id)
      : await supabase.from("pelajaran").insert(isi);
    setMemuat(false);
    if (error) return setGalat(pesanDb(error, "Pelajaran itu sudah ada di kelas tersebut."));
    toast.success(awal ? "Pelajaran diperbarui." : `Pelajaran ${isi.nama} dibuat.`);
    await queryClient.invalidateQueries({ queryKey: ["admin"] });
    selesai();
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle>{awal ? "Ubah pelajaran" : "Tambah pelajaran"}</DialogTitle>
      </DialogHeader>
      <form onSubmit={kirim} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="pel-nama">Nama pelajaran</Label>
          <Input id="pel-nama" placeholder="Contoh: Matematika" value={nama} onChange={(e) => setNama(e.target.value)} className="h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="pel-kelas">Kelas</Label>
          <NativeSelect id="pel-kelas" value={kelasId} onChange={(e) => setKelasId(e.target.value)}>
            <option value="">Pilih kelas</option>
            {kelas.map((k) => (
              <option key={k.id} value={k.id}>
                {k.nama} · {k.tahun_ajaran}
              </option>
            ))}
          </NativeSelect>
        </div>
        <div className="space-y-2">
          <Label htmlFor="pel-guru">Guru pengajar</Label>
          <NativeSelect id="pel-guru" value={guruId} onChange={(e) => setGuruId(e.target.value)}>
            <option value="">Belum ada</option>
            {guru.map((g) => (
              <option key={g.id} value={g.id}>
                {g.nama_lengkap}
              </option>
            ))}
          </NativeSelect>
          {guru.length === 0 && (
            <p className="text-xs text-muted-foreground">Belum ada akun guru. Buat di menu Akun.</p>
          )}
        </div>
        {galat && (
          <PesanGalat>{galat}</PesanGalat>
        )}
        <Button type="submit" size="lg" className="h-11 w-full" disabled={memuat}>
          {memuat ? "Menyimpan…" : "Simpan"}
        </Button>
      </form>
    </>
  );
}
