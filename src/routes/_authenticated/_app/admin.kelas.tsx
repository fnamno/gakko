import { useTerakhir } from "@/hooks/use-terakhir";
import { useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import { daftarGuruQuery, daftarKelasQuery, pesanDb, pesanHapus, type Kelas } from "@/lib/admin-data";
import { jurusanAktifQuery, jurusanQuery, namaKelasJurusan, TINGKAT } from "@/lib/jurusan";
import { HeaderHalaman } from "@/components/HeaderHalaman";
import { TombolTambah } from "@/components/JudulHalaman";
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

export const Route = createFileRoute("/_authenticated/_app/admin/kelas")({
  head: () => ({
    meta: [
      { title: "Kelola Kelas — GAKKO" },
      { name: "description", content: "Admin membuat dan mengatur kelas beserta wali kelasnya." },
      { property: "og:title", content: "Kelola Kelas — GAKKO" },
      { property: "og:description", content: "Admin membuat dan mengatur kelas beserta wali kelasnya." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(daftarKelasQuery),
      context.queryClient.ensureQueryData(daftarGuruQuery),
    ]),
  component: KelasPage,
});

function tahunAjaranSekarang() {
  const d = new Date();
  const y = d.getMonth() >= 6 ? d.getFullYear() : d.getFullYear() - 1;
  return `${y}/${y + 1}`;
}

function KelasPage() {
  const { data: kelas } = useSuspenseQuery(daftarKelasQuery);
  const { data: guru } = useSuspenseQuery(daftarGuruQuery);
  const queryClient = useQueryClient();
  const [form, setForm] = useState<Kelas | "baru" | null>(null);
  const isiForm = useTerakhir(form);
  const [hapus, setHapus] = useState<Kelas | null>(null);

  async function hapusKelas() {
    if (!hapus) return;
    const { error } = await supabase.from("kelas").delete().eq("id", hapus.id);
    setHapus(null);
    if (error) {
      toast.error(pesanHapus(error, "Kelas"));
      return;
    }
    toast.success(`Kelas ${hapus.nama} dihapus.`);
    await queryClient.invalidateQueries({ queryKey: ["admin"] });
  }

  return (
    <>
      <HeaderHalaman judul="Kelas" />
      <section className="mx-auto max-w-3xl space-y-4 px-4 py-6 sm:px-6">
      <div className="flex justify-end empty:hidden"><TombolTambah label="Tambah kelas" onClick={() => setForm("baru")} /></div>

      {kelas.length === 0 ? (
        <Kosong judul="Belum ada kelas" keterangan="Buat kelas dulu, lalu masukkan murid ke kelasnya." />
      ) : (
        <ul className="space-y-3">
          {kelas.map((k) => (
            <motion.li {...muncul()} key={k.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-2xl border bg-card p-4 shadow-card">
              <div className="min-w-0">
                <p className="text-lg font-bold">
                  {k.nama} <span className="text-sm font-medium text-muted-foreground">· {k.tahun_ajaran}</span>
                </p>
                <p className="text-sm text-muted-foreground">
                  {k.jumlah_murid} murid · Wali: {k.wali_nama ?? "belum ada"}
                </p>
              </div>
              <div className="flex shrink-0 gap-1">
                <Button variant="ghost" size="icon" aria-label={`Ubah ${k.nama}`} onClick={() => setForm(k)}>
                  <Pencil />
                </Button>
                <Button variant="ghost" size="icon" aria-label={`Hapus ${k.nama}`} onClick={() => setHapus(k)}>
                  <Trash2 />
                </Button>
              </div>
            </motion.li>
          ))}
        </ul>
      )}

      <Dialog open={form !== null} onOpenChange={(b) => !b && setForm(null)}>
        <DialogContent>
          {isiForm !== null && (
            <KelasForm
              key={isiForm === "baru" ? "baru" : isiForm.id}
              awal={isiForm === "baru" ? null : isiForm}
              guru={guru}
              kelas={kelas}
              selesai={() => setForm(null)}
            />
          )}
        </DialogContent>
      </Dialog>

      <HapusDialog
        buka={!!hapus}
        judul={`Hapus kelas ${hapus?.nama ?? ""}?`}
        keterangan="Hanya bisa bila belum ada sesi absensi. Pelajarannya ikut terhapus; murid tetap ada, tetapi tanpa kelas."
        onBatal={() => setHapus(null)}
        onHapus={hapusKelas}
      />
      </section>
    </>
  );
}

function KelasForm({
  awal,
  guru,
  kelas,
  selesai,
}: {
  awal: Kelas | null;
  kelas: Kelas[];
  guru: { id: string; nama_lengkap: string }[];
  selesai: () => void;
}) {
  const queryClient = useQueryClient();
  const [nama, setNama] = useState(awal?.nama ?? "");
  const [tahun, setTahun] = useState(awal?.tahun_ajaran ?? tahunAjaranSekarang());
  const [wali, setWali] = useState(awal?.wali_kelas_id ?? "");
  const [memuat, setMemuat] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);
  const pakaiJurusan = useQuery(jurusanAktifQuery).data === true;
  const daftarJurusan = useQuery({ ...jurusanQuery, enabled: pakaiJurusan }).data ?? [];
  const [jurusanId, setJurusanId] = useState(awal?.jurusan_id ?? "");
  const tingkatAwal = TINGKAT.find((t) => awal?.nama.startsWith(`${t} `));
  const [tingkat, setTingkat] = useState<string>(tingkatAwal ?? "X");
  const jurusan = pakaiJurusan ? daftarJurusan.find((j) => j.id === jurusanId) : undefined;
  // Saat diubah tanpa mengganti jurusan, tingkat, atau tahun, nama lama dipertahankan.
  const tetap = !!awal && awal.jurusan_id === jurusanId && tingkatAwal === tingkat && awal.tahun_ajaran === tahun.trim();
  const namaOtomatis = jurusan
    ? tetap
      ? awal.nama
      : namaKelasJurusan(tingkat, jurusan.singkatan, kelas.filter((k) => k.tahun_ajaran === tahun.trim() && k.id !== awal?.id).map((k) => k.nama))
    : null;

  async function kirim(e: FormEvent) {
    e.preventDefault();
    const namaPakai = namaOtomatis ?? nama.trim();
    if (!namaPakai) return setGalat("Nama kelas wajib diisi.");
    if (!/^\d{4}\/\d{4}$/.test(tahun.trim())) return setGalat("Tahun ajaran ditulis seperti 2026/2027.");
    setGalat(null);
    setMemuat(true);
    // Saat jurusan nonaktif, kolom jurusan tidak disentuh.
    const isi = { nama: namaPakai, tahun_ajaran: tahun.trim(), wali_kelas_id: wali || null, ...(pakaiJurusan && { jurusan_id: jurusan?.id ?? null }) };
    const { error } = awal
      ? await supabase.from("kelas").update(isi).eq("id", awal.id)
      : await supabase.from("kelas").insert(isi);
    setMemuat(false);
    if (error) return setGalat(pesanDb(error, "Kelas dengan nama dan tahun ajaran itu sudah ada."));
    toast.success(awal ? "Kelas diperbarui." : `Kelas ${isi.nama} dibuat.`);
    await queryClient.invalidateQueries({ queryKey: ["admin"] });
    selesai();
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle>{awal ? "Ubah kelas" : "Tambah kelas"}</DialogTitle>
      </DialogHeader>
      <form onSubmit={kirim} className="space-y-4">
        {pakaiJurusan && (
          <div className="space-y-2">
            <Label htmlFor="kelas-jurusan">Jurusan</Label>
            <NativeSelect id="kelas-jurusan" value={jurusanId} onChange={(e) => setJurusanId(e.target.value)}>
              <option value="">Tanpa jurusan</option>
              {daftarJurusan.map((j) => (
                <option key={j.id} value={j.id}>
                  {j.singkatan} — {j.nama}
                </option>
              ))}
            </NativeSelect>
            {daftarJurusan.length === 0 && <p className="text-xs text-muted-foreground">Belum ada jurusan. Tambahkan di menu Jurusan.</p>}
          </div>
        )}
        {jurusan ? (
          <>
            <div className="space-y-2">
              <Label htmlFor="kelas-tingkat">Tingkat</Label>
              <NativeSelect id="kelas-tingkat" value={tingkat} onChange={(e) => setTingkat(e.target.value)}>
                {TINGKAT.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </NativeSelect>
            </div>
            <p className="rounded-xl bg-primary-soft px-4 py-3 text-sm font-semibold text-primary">
              Nama kelas: <span className="text-lg font-extrabold">{namaOtomatis}</span>
            </p>
          </>
        ) : (
        <div className="space-y-2">
          <Label htmlFor="kelas-nama">Nama kelas</Label>
          <Input id="kelas-nama" placeholder="Contoh: 7A" value={nama} onChange={(e) => setNama(e.target.value)} className="h-11" />
        </div>
        )}
        <div className="space-y-2">
          <Label htmlFor="kelas-tahun">Tahun ajaran</Label>
          <Input id="kelas-tahun" placeholder="2026/2027" value={tahun} onChange={(e) => setTahun(e.target.value)} className="h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="kelas-wali">Wali kelas (opsional)</Label>
          <NativeSelect id="kelas-wali" value={wali} onChange={(e) => setWali(e.target.value)}>
            <option value="">Belum ada</option>
            {guru.map((g) => (
              <option key={g.id} value={g.id}>
                {g.nama_lengkap}
              </option>
            ))}
          </NativeSelect>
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
