import { useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { HeaderHalaman } from "@/components/HeaderHalaman";
import { DaftarMemuat } from "@/components/HalamanMemuat";
import { HapusDialog } from "@/components/HapusDialog";
import { TombolTambah } from "@/components/JudulHalaman";
import { Kosong } from "@/components/Kosong";
import { PesanGalat } from "@/components/PesanGalat";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { pesanDb } from "@/lib/admin-data";
import { muncul } from "@/lib/gerak";
import { jurusanAktifQuery, jurusanQuery, POLA_SINGKATAN, type Jurusan } from "@/lib/jurusan";

export const Route = createFileRoute("/_authenticated/_app/admin/jurusan")({
  head: () => ({ meta: [{ title: "Kelola Jurusan — GAKKO" }] }),
  component: JurusanPage,
});

function JurusanPage() {
  const qc = useQueryClient();
  const daftar = useQuery(jurusanQuery);
  const aktif = useQuery(jurusanAktifQuery);
  const [form, setForm] = useState<Jurusan | "baru" | null>(null);
  const [hapus, setHapus] = useState<Jurusan | null>(null);
  const [sibuk, setSibuk] = useState(false);

  async function ubahAktif(nilai: boolean) {
    setSibuk(true);
    const { error } = await supabase.from("pengaturan_sekolah").update({ jurusan_aktif: nilai }).eq("id", true);
    setSibuk(false);
    if (error) return void toast.error("Pengaturan gagal disimpan.");
    toast.success(nilai ? "Jurusan diaktifkan." : "Jurusan dinonaktifkan.");
    await qc.invalidateQueries({ queryKey: ["admin", "jurusan-aktif"] });
  }

  async function hapusJurusan() {
    if (!hapus) return;
    const { error } = await supabase.from("jurusan").delete().eq("id", hapus.id);
    setHapus(null);
    if (error) {
      toast.error(error.code === "23503" ? "Masih ada kelas di jurusan ini. Pindahkan atau hapus kelasnya dulu." : "Jurusan gagal dihapus.");
      return;
    }
    toast.success(`Jurusan ${hapus.singkatan} dihapus.`);
    await qc.invalidateQueries({ queryKey: ["admin"] });
  }

  return (
    <>
      <HeaderHalaman judul="Jurusan" />
      <section className="mx-auto max-w-3xl space-y-4 px-4 py-6 sm:px-6">
        {daftar.isError || aktif.isError ? (
          <PesanGalat>Data jurusan gagal dimuat.</PesanGalat>
        ) : daftar.isPending || aktif.isPending ? (
          <DaftarMemuat />
        ) : (
          <>
            <div className="flex items-center justify-between gap-3 rounded-2xl border bg-card p-4 shadow-card">
              <div className="min-w-0">
                <p className="font-bold">Gunakan jurusan (SMA/SMK)</p>
                <p className="text-sm text-muted-foreground">
                  {aktif.data ? "Aktif: saat membuat kelas ada pilihan jurusan." : "Nonaktif: kelas dibuat tanpa jurusan."}
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={aktif.data}
                aria-label="Gunakan jurusan"
                disabled={sibuk}
                onClick={() => ubahAktif(!aktif.data)}
                className={`relative h-8 w-14 shrink-0 rounded-full transition-colors disabled:opacity-60 ${aktif.data ? "bg-primary" : "bg-muted-foreground/40"}`}
              >
                <span className={`absolute left-1 top-1 size-6 rounded-full bg-white shadow transition-transform ${aktif.data ? "translate-x-6" : ""}`} />
              </button>
            </div>
            <div className="flex justify-end empty:hidden">
              <TombolTambah label="Tambah jurusan" onClick={() => setForm("baru")} />
            </div>
            {daftar.data.length === 0 ? (
              <Kosong judul="Belum ada jurusan" keterangan="Contoh: Teknik Jaringan Komputer dan Telekomunikasi (TJKT)." />
            ) : (
              <ul className="space-y-3">
                {daftar.data.map((j, i) => (
                  <motion.li {...muncul(i)} key={j.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-2xl border bg-card p-4 shadow-card">
                    <div className="min-w-0">
                      <p className="text-lg font-bold">{j.singkatan}</p>
                      <p className="break-words text-sm text-muted-foreground">{j.nama}</p>
                    </div>
                    <div className="flex shrink-0 gap-1">
                      <Button variant="ghost" size="icon" aria-label={`Ubah ${j.singkatan}`} onClick={() => setForm(j)}>
                        <Pencil />
                      </Button>
                      <Button variant="ghost" size="icon" aria-label={`Hapus ${j.singkatan}`} onClick={() => setHapus(j)}>
                        <Trash2 />
                      </Button>
                    </div>
                  </motion.li>
                ))}
              </ul>
            )}
          </>
        )}

        <Dialog open={form !== null} onOpenChange={(o) => !o && setForm(null)}>
          <DialogContent>
            {form !== null && <JurusanForm awal={form === "baru" ? null : form} selesai={() => setForm(null)} />}
          </DialogContent>
        </Dialog>
        <HapusDialog
          buka={!!hapus}
          judul={`Hapus jurusan ${hapus?.singkatan ?? ""}?`}
          keterangan="Jurusan yang masih punya kelas tidak bisa dihapus."
          onBatal={() => setHapus(null)}
          onHapus={hapusJurusan}
        />
      </section>
    </>
  );
}

function JurusanForm({ awal, selesai }: { awal: Jurusan | null; selesai: () => void }) {
  const qc = useQueryClient();
  const [nama, setNama] = useState(awal?.nama ?? "");
  const [singkatan, setSingkatan] = useState(awal?.singkatan ?? "");
  const [galat, setGalat] = useState<string | null>(null);
  const [memuat, setMemuat] = useState(false);

  async function kirim(e: FormEvent) {
    e.preventDefault();
    const isi = { nama: nama.trim(), singkatan: singkatan.trim().toUpperCase() };
    if (isi.nama.length < 2) return setGalat("Nama jurusan minimal 2 huruf.");
    if (!POLA_SINGKATAN.test(isi.singkatan)) return setGalat("Singkatan 1–12 huruf atau angka, tanpa spasi. Contoh: TJKT.");
    setGalat(null);
    setMemuat(true);
    const { error } = awal ? await supabase.from("jurusan").update(isi).eq("id", awal.id) : await supabase.from("jurusan").insert(isi);
    setMemuat(false);
    if (error) return setGalat(pesanDb(error, "Nama atau singkatan jurusan itu sudah ada."));
    toast.success(awal ? "Jurusan diperbarui." : `Jurusan ${isi.singkatan} dibuat.`);
    await qc.invalidateQueries({ queryKey: ["admin"] });
    selesai();
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle>{awal ? "Ubah jurusan" : "Tambah jurusan"}</DialogTitle>
      </DialogHeader>
      <form onSubmit={kirim} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="jurusan-nama">Nama jurusan</Label>
          <Input id="jurusan-nama" placeholder="Teknik Jaringan Komputer dan Telekomunikasi" value={nama} onChange={(e) => setNama(e.target.value)} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="jurusan-singkatan">Singkatan Jurusan</Label>
          <Input id="jurusan-singkatan" placeholder="TJKT" maxLength={12} autoCapitalize="characters" value={singkatan} onChange={(e) => setSingkatan(e.target.value.toUpperCase())} />
          {awal && <p className="text-xs text-muted-foreground">Nama kelas yang sudah ada tidak ikut berubah.</p>}
        </div>
        {galat && <PesanGalat>{galat}</PesanGalat>}
        <Button type="submit" size="lg" className="h-11 w-full" disabled={memuat}>
          {memuat ? "Menyimpan…" : "Simpan"}
        </Button>
      </form>
    </>
  );
}
