import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import { akunSayaQuery } from "@/lib/akun-saya";
import { Kosong } from "@/components/Kosong";
import { PesanGalat } from "@/components/PesanGalat";
import { DaftarMemuat } from "@/components/HalamanMemuat";
import { HeaderHalaman } from "@/components/HeaderHalaman";
import { HapusDialog } from "@/components/HapusDialog";

import { PilihFile, Pratinjau } from "@/components/Berkas";
import { unggah } from "@/lib/lampiran";
export const Route = createFileRoute("/_authenticated/_app/pengumuman")({ component: Pengumuman });

const kotak = "min-h-12 w-full rounded-xl border border-input bg-card px-4 py-2.5 shadow-soft focus-visible:border-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/15";
// Tipe lokal sampai types.ts Supabase dibuat ulang.
type Baris = { id: string; judul: string; isi: string; tanggal: string; wajib: boolean; jam: string | null; jam_selesai: string | null; lampiran_path?: string | null; dibuat_pada: string | null };

function sisaHari(tanggal: string) {
  const n = Math.round((new Date(`${tanggal}T00:00`).getTime() - new Date().setHours(0, 0, 0, 0)) / 86_400_000);
  return n === 0 ? "Hari ini" : n === 1 ? "Besok" : n > 1 ? `${n} hari lagi` : "Sudah lewat";
}

function Pengumuman() {
  const { user } = Route.useRouteContext();
  const peran = useQuery(akunSayaQuery(user.id)).data?.peran;
  const kelola = peran === "admin" || peran === "guru";
  const qc = useQueryClient();
  const [hapus, setHapus] = useState<string | null>(null);
  const q = useQuery({
    queryKey: ["pengumuman"],
    refetchInterval: 30_000,
    queryFn: async () => {
      const { data, error } = await supabase.from("pengumuman").select("*").order("tanggal", { ascending: false });
      if (error) throw error;
      return data as unknown as Baris[];
    },
  });
  async function simpan(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    let foto: string | null;
    try {
      foto = await unggah(user.id, f.get("file"));
    } catch (err) {
      return void toast.error((err as Error).message);
    }
    const { error } = await supabase.from("pengumuman").insert({
      ...(foto && { lampiran_path: foto }),
      judul: String(f.get("judul")).trim(),
      isi: String(f.get("isi")).trim(),
      tanggal: String(f.get("tanggal")),
      wajib: f.get("wajib") === "on",
      jam: f.get("jam") || null,
      jam_selesai: f.get("jam_selesai") || null,
    } as never);
    if (error) return void toast.error("Pengumuman gagal disimpan.");
    form.reset();
    await qc.invalidateQueries({ queryKey: ["pengumuman"] });
  }
  async function buang() {
    const id = hapus!;
    setHapus(null);
    const { data, error } = await supabase.from("pengumuman").delete().eq("id", id).select("id");
    if (error || !data.length) return void toast.error("Pengumuman gagal dihapus.");
    await qc.invalidateQueries({ queryKey: ["pengumuman"] });
  }
  return (
    <main>
      <HeaderHalaman judul="Pengumuman" />
      <div className="mx-auto max-w-2xl space-y-4 p-4">
        {kelola && (
          <form onSubmit={simpan} className="space-y-2 rounded-3xl border bg-card p-4 shadow-card">
            <input name="judul" required placeholder="Nama acara" aria-label="Nama acara" className={kotak} />
            <textarea name="isi" placeholder="Tempat dan keterangan" aria-label="Keterangan" className={kotak} />
            <label className="block text-sm">Tanggal<input name="tanggal" type="date" required className={kotak} /></label>
            <div className="grid grid-cols-2 gap-2">
              <label className="text-sm">Jam mulai<input name="jam" type="time" className={kotak} /></label>
              <label className="text-sm">Jam selesai<input name="jam_selesai" type="time" className={kotak} /></label>
            </div>
            <label className="flex items-center gap-2"><input name="wajib" type="checkbox" /> Orang tua wajib hadir</label>
            <div className="text-sm">Foto (opsional, misalnya lokasi)<PilihFile name="file" label="Foto pengumuman" accept="image/*" className={kotak} /></div>
            <button className="min-h-12 w-full rounded-xl bg-gradient-primary font-semibold text-primary-foreground shadow-glow transition-transform active:scale-[0.97]">Umumkan</button>
          </form>
        )}
        {q.isError && <PesanGalat>Pengumuman gagal dimuat.</PesanGalat>}
        {q.isPending && <DaftarMemuat baris={3} />}
        {q.data?.length === 0 && <Kosong judul="Belum ada pengumuman" keterangan="Acara sekolah akan tampil di sini." />}
        <AnimatePresence initial={false}>
          {q.data?.map((p) => (
            <motion.article layout key={p.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95 }} className="rounded-3xl border bg-card p-4 shadow-card">
              <p className="text-sm font-semibold text-primary">{p.wajib ? "Wajib hadir" : "Boleh hadir"}, {sisaHari(p.tanggal).toLowerCase()}</p>
              <h2 className="font-bold">{p.judul}</h2>
              <p className="text-sm">
                {new Date(`${p.tanggal}T00:00`).toLocaleDateString("id-ID", { dateStyle: "full" })}
                {p.jam && `, pukul ${p.jam.slice(0, 5)}`}{p.jam_selesai && `–${p.jam_selesai.slice(0, 5)}`}
              </p>
              <p className="whitespace-pre-wrap">{p.isi}</p>
              <Pratinjau path={p.lampiran_path} unduh={false} />
              {p.dibuat_pada && <p className="mt-2 text-xs text-muted-foreground">Diumumkan {new Date(p.dibuat_pada).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" })}</p>}
              {kelola && <button type="button" onClick={() => setHapus(p.id)} className="mt-2 flex min-h-11 items-center gap-2 font-semibold text-destructive"><Trash2 className="size-4" /> Hapus</button>}
            </motion.article>
          ))}
        </AnimatePresence>
      </div>
      <HapusDialog buka={!!hapus} judul="Hapus pengumuman?" keterangan="Pengumuman yang dihapus tidak bisa dikembalikan." onBatal={() => setHapus(null)} onHapus={buang} />
    </main>
  );
}
