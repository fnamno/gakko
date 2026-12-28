import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent, type ReactNode } from "react";
import { toast } from "sonner";
import { Kosong } from "@/components/Kosong";
import { PesanGalat } from "@/components/PesanGalat";
import { DaftarMemuat } from "@/components/HalamanMemuat";
import { NativeSelect } from "@/components/ui/native-select";
import { Input } from "@/components/ui/input";
import { HeaderHalaman } from "@/components/HeaderHalaman";
import { HapusDialog } from "@/components/HapusDialog";

import { supabase } from "@/integrations/supabase/client";
import { akunSayaQuery } from "@/lib/akun-saya";
import { unggah } from "@/lib/lampiran";
import { ambilSemua } from "@/lib/ambil-semua";

import { PilihFile, Pratinjau } from "@/components/Berkas";
import { StatistikTugas } from "@/components/StatistikTugas";

export const Route = createFileRoute("/_authenticated/_app/tugas")({ component: Tugas });

const kotak = "min-h-12 w-full rounded-xl border border-input bg-card px-4 py-2.5 shadow-soft focus-visible:border-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/15";
const tombol = "min-h-12 w-full rounded-xl bg-gradient-primary font-semibold text-primary-foreground shadow-glow transition-transform active:scale-[0.97] disabled:opacity-50";
const waktu = (s: string) => new Date(s).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" });

function Isian({ judul, bantuan, children }: { judul: string; bantuan: string; children: ReactNode }) {
  return (
    <div className="block space-y-1">
      <span className="font-semibold">{judul}</span>
      <span className="block text-sm text-muted-foreground">{bantuan}</span>
      {children}
    </div>
  );
}


function Tugas() {
  const { user } = Route.useRouteContext();
  const peran = useQuery(akunSayaQuery(user.id)).data?.peran;
  const guru = peran === "guru";
  const qc = useQueryClient();
  const [sibuk, setSibuk] = useState(false);
  const [hapus, setHapus] = useState<string | null>(null);
  async function buang() {
    const id = hapus!;
    setHapus(null);
    const { data, error } = await supabase.from("tugas").delete().eq("id", id).select("id");
    if (error || !data.length) return void toast.error("Tugas gagal dihapus.");
    await qc.invalidateQueries({ queryKey: ["tugas"] });
  }
  const tugas = useQuery({
    queryKey: ["tugas", user.id],
    enabled: guru || peran === "murid",
    refetchInterval: 60_000,
    queryFn: async () => {
      const [t, k, j] = await Promise.all([
        supabase.from("tugas").select("id, pelajaran_id, judul, deskripsi, tenggat, terbit_pada, lampiran_path, pelajaran(nama)").order("tenggat"),
        ambilSemua((dari, sampai) =>
          supabase
            .from("pengumpulan")
            .select("tugas_id, pesan, lampiran_path, dikirim_pada, murid(profiles!murid_profile_id_fkey(nama_lengkap))")
            .order("id")
            .range(dari, sampai),
        ),
        supabase.rpc("jumlah_pengumpulan"),
      ]);
      if (t.error || j.error) throw t.error ?? j.error;
      const jumlah = new Map((j.data as { tugas_id: string; jumlah: number }[]).map((x) => [x.tugas_id, x.jumlah]));
      return t.data.map((x) => ({ ...x, jumlah: jumlah.get(x.id) ?? 0, kumpul: k.filter((y) => y.tugas_id === x.id) }));
    },
  });
  const pelajaran = useQuery({
    queryKey: ["tugas", "pelajaran", user.id],
    enabled: guru,
    queryFn: async () => {
      const { data, error } = await supabase.from("pelajaran").select("id, nama, kelas(nama)").eq("guru_id", user.id);
      if (error) throw error;
      return data;
    },
  });

  const [pilih, setPilih] = useState("");
  const label = useQuery({
    queryKey: ["tugas", "label", user.id],
    enabled: guru || peran === "murid",
    queryFn: async () => {
      const { data, error } = await supabase.rpc("label_pelajaran");
      if (error) throw error;
      return data as { id: string; nama: string; guru: string | null }[];
    },
  });
  const namaLabel = (id: string) => {
    const l = label.data?.find((x) => x.id === id);
    return l && `${l.nama} · ${l.guru ?? "Tanpa guru"}`;
  };

  async function kirim(e: FormEvent<HTMLFormElement>, simpan: (f: FormData, path: string | null) => Promise<void>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    setSibuk(true);
    try {
      await simpan(f, await unggah(user.id, f.get("file")));
      form.reset();
      toast.success("Berhasil dikirim.");
      await qc.invalidateQueries({ queryKey: ["tugas"] });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal mengirim.");
    } finally {
      setSibuk(false);
    }
  }

  const beri = (e: FormEvent<HTMLFormElement>) =>
    kirim(e, async (f, path) => {
      const jadwal = String(f.get("terbit") ?? "");
      const { error } = await supabase.from("tugas").insert({
        pelajaran_id: String(f.get("pelajaran_id")),
        judul: String(f.get("judul")).trim(),
        deskripsi: String(f.get("deskripsi")).trim(),
        tenggat: String(f.get("tenggat")),
        lampiran_path: path,
        ...(jadwal && { terbit_pada: new Date(jadwal).toISOString() }),
      });
      if (error) throw new Error("Tugas gagal disimpan.");
    });

  const kumpulkan = (e: FormEvent<HTMLFormElement>, tugasId: string) =>
    kirim(e, async (f, path) => {
      const pesan = String(f.get("pesan")).trim();
      if (!pesan && !path) throw new Error("Tulis pesan atau pilih file.");
      const murid = await supabase.rpc("murid_id_saya", { _user_id: user.id });
      if (murid.error) throw new Error("Data murid tidak ditemukan.");
      const { error } = await supabase.from("pengumpulan").insert({ tugas_id: tugasId, murid_id: murid.data, pesan, lampiran_path: path });
      if (error) throw new Error("Tugas gagal dikumpulkan.");
    });

  return (
    <main>
      <HeaderHalaman judul="Tugas" />
      <div className="mx-auto max-w-2xl space-y-4 p-4">
      {guru && (
        <form onSubmit={beri} className="space-y-4 rounded-3xl border bg-card p-4 shadow-card">
          <h2 className="font-bold">Buat tugas baru</h2>
          <Isian judul="1. Kelas dan pelajaran" bantuan="Hanya murid di kelas ini yang menerima tugas.">
            <NativeSelect name="pelajaran_id" required aria-label="Kelas dan pelajaran">
              {pelajaran.data?.map((p) => <option key={p.id} value={p.id}>{p.nama} · {p.kelas?.nama}</option>)}
            </NativeSelect>
          </Isian>
          <Isian judul="2. Judul" bantuan="Singkat dan jelas, misalnya: Latihan pecahan halaman 20.">
            <input name="judul" required className={kotak} />
          </Isian>
          <Isian judul="3. Petunjuk" bantuan="Apa yang dikerjakan, dan bentuk jawabannya (tulisan, foto, atau file).">
            <textarea name="deskripsi" rows={4} className={kotak} />
          </Isian>
          <Isian judul="4. Lampiran (opsional)" bantuan="Soal atau materi berupa foto atau file, maksimal 5 MB.">
            <PilihFile name="file" className={kotak} />
          </Isian>
          <Isian judul="5. Jadwal kirim (opsional)" bantuan="Kosongkan untuk kirim sekarang. Isi tanggal dan jam agar murid baru melihatnya saat itu.">
            <Input name="terbit" type="datetime-local" />
          </Isian>
          <Isian judul="6. Batas pengumpulan" bantuan="Tanggal terakhir murid diharapkan mengumpulkan.">
            <Input name="tenggat" type="date" required />
          </Isian>
          <button disabled={sibuk} className={tombol}>Simpan tugas</button>
        </form>
      )}
      {(guru || peran === "murid") && <StatistikTugas userId={user.id} guru={guru} />}
      <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Cari per pelajaran">
        {[{ id: "" }, ...(label.data ?? [])].map((l) => (
          <button key={l.id} type="button" aria-pressed={pilih === l.id} onClick={() => setPilih(l.id)} className="min-h-11 shrink-0 rounded-full border bg-card px-4 text-sm font-semibold aria-pressed:bg-primary aria-pressed:text-primary-foreground">
            {l.id ? namaLabel(l.id) : "Semua"}
          </button>
        ))}
      </div>
      {tugas.isError && <PesanGalat>Tugas gagal dimuat.</PesanGalat>}
      {tugas.isLoading && <DaftarMemuat baris={3} />}
      {tugas.data?.length === 0 && <Kosong judul="Belum ada tugas" keterangan="Tugas baru akan tampil di sini." />}
      {tugas.data?.filter((t) => !pilih || t.pelajaran_id === pilih).map((t) => (
        <article key={t.id} className="space-y-2 rounded-3xl border bg-card p-4 shadow-card">
          <h2 className="font-bold">{t.judul}</h2>
          <p className="text-sm text-muted-foreground">{namaLabel(t.pelajaran_id) ?? t.pelajaran?.nama} · batas {t.tenggat}</p>
          {guru && new Date(t.terbit_pada) > new Date() && <p className="text-sm font-semibold text-primary">Terjadwal: {waktu(t.terbit_pada)}</p>}
          <p className="whitespace-pre-wrap">{t.deskripsi}</p>
          <Pratinjau path={t.lampiran_path} />
          {guru && <p className="font-semibold">Sudah mengumpulkan: {t.jumlah}</p>}
          {t.kumpul.map((k, i) => (
            <div key={i} className="rounded-xl bg-muted p-3">
              <p className="text-sm font-semibold">{guru ? k.murid?.profiles?.nama_lengkap : "Jawaban terkirim"} · {waktu(k.dikirim_pada)}</p>
              <p className="whitespace-pre-wrap">{k.pesan}</p>
              <Pratinjau path={k.lampiran_path} />
            </div>
          ))}
          {peran === "murid" && t.kumpul.length === 0 && (
            <form onSubmit={(e) => kumpulkan(e, t.id)} className="space-y-2">
              <textarea name="pesan" aria-label="Pesan jawaban" placeholder="Tulis jawaban atau pesan untuk guru" className={kotak} />
              <PilihFile name="file" label="File jawaban" className={kotak} />
              <button disabled={sibuk} className={tombol}>Kumpulkan</button>
            </form>
          )}
          {guru && <button type="button" className="min-h-11 font-semibold text-destructive" onClick={() => setHapus(t.id)}>Hapus tugas</button>}
        </article>
      ))}
      </div>
      <HapusDialog buka={!!hapus} judul="Hapus tugas?" keterangan="Jawaban murid untuk tugas ini ikut terhapus." onBatal={() => setHapus(null)} onHapus={buang} />
    </main>
  );
}
