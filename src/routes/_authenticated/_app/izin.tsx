import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { FormEvent } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Kosong } from "@/components/Kosong";
import { PesanGalat } from "@/components/PesanGalat";
import { DaftarMemuat } from "@/components/HalamanMemuat";
import { NativeSelect } from "@/components/ui/native-select";
import { Input } from "@/components/ui/input";
import { TabWali } from "@/components/TabWali";
import { HeaderHalaman } from "@/components/HeaderHalaman";
import { akunSayaQuery } from "@/lib/akun-saya";
import { tanggalHariIni } from "@/lib/absensi";
import { buka, unggah } from "@/lib/lampiran";

import { PilihFile } from "@/components/Berkas";
export const Route = createFileRoute("/_authenticated/_app/izin")({ component: Izin });
const kotak = "min-h-12 w-full rounded-xl border border-input bg-card px-4 py-2.5 shadow-soft focus-visible:border-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/15";
type Murid = { id: string; profiles: { nama_lengkap: string } };
type Surat = { id: string; jenis: string; mulai: string; selesai: string; alasan: string; status: string; lampiran_path: string | null; murid: Murid };

function Izin() {
  const { user } = Route.useRouteContext();
  const peran = useQuery(akunSayaQuery(user.id)).data?.peran;
  const wali = peran === "guru";
  const qc = useQueryClient();
  const q = useQuery({
    queryKey: ["izin", user.id, peran],
    enabled: !!peran,
    queryFn: async () => {
      let m = supabase.from("murid").select("id, profiles!murid_profile_id_fkey(nama_lengkap), kelas!inner(wali_kelas_id)");
      m = wali ? m.eq("kelas.wali_kelas_id", user.id) : m.eq("profile_id", user.id);
      const [murid, surat] = await Promise.all([
        wali ? m : supabase.from("murid").select("id").eq("profile_id", user.id),
        supabase.from("pengajuan_izin").select("*, murid(id, profiles!murid_profile_id_fkey(nama_lengkap))").order("dibuat_pada", { ascending: false }),
      ]);
      if (murid.error || surat.error) throw murid.error ?? surat.error;
      return { murid: murid.data as unknown as Murid[], surat: surat.data as unknown as Surat[] };
    },
  });
  const segarkan = () => qc.invalidateQueries({ queryKey: ["izin"] });

  async function kirim(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    try {
      const { error } = await supabase.from("pengajuan_izin").insert({
        murid_id: (wali ? f.get("murid") : q.data?.murid[0]?.id) as string,
        jenis: f.get("jenis") as "izin" | "sakit", mulai: f.get("mulai") as string, selesai: f.get("selesai") as string, alasan: f.get("alasan") as string,
        lampiran_path: await unggah(user.id, f.get("file")),
        status: wali ? "disetujui" : "menunggu",
      });
      if (error) throw new Error("Gagal dikirim. Periksa tanggalnya (maksimal 31 hari).");
      form.reset();
      toast.success(wali ? "Tercatat dan terlihat oleh guru." : "Terkirim ke wali kelas.");
      await segarkan();
    } catch (err) {
      toast.error((err as Error).message);
    }
  }
  async function putuskan(id: string, setuju: boolean) {
    const { error } = await supabase.rpc("putuskan_izin", { _id: id, _setuju: setuju });
    if (error) return void toast.error("Keputusan gagal disimpan.");
    await segarkan();
  }

  return (
    <main>
      <HeaderHalaman judul={wali ? "Wali kelas: izin dan sakit" : "Surat izin dan sakit"} />
      <div className="mx-auto max-w-2xl space-y-3 p-4 pb-28">
        {wali && !!q.data?.murid.length && <TabWali />}
        {q.isError && <PesanGalat>Data gagal dimuat.</PesanGalat>}
        {q.isPending && <DaftarMemuat baris={2} />}
        {wali && q.data?.murid.length === 0 ? <Kosong judul="Bukan wali kelas" keterangan="Anda belum menjadi wali kelas." /> : (
          <form onSubmit={kirim} className="space-y-2 rounded-3xl border bg-card p-4 shadow-card">
            {wali && <NativeSelect name="murid" required aria-label="Murid">{q.data?.murid.map((m) => <option key={m.id} value={m.id}>{m.profiles.nama_lengkap}</option>)}</NativeSelect>}
            <NativeSelect name="jenis" aria-label="Jenis"><option value="izin">Izin</option><option value="sakit">Sakit</option></NativeSelect>
            <label className="block text-sm">Mulai<Input name="mulai" type="date" required defaultValue={tanggalHariIni()} /></label>
            <label className="block text-sm">Sampai<Input name="selesai" type="date" required defaultValue={tanggalHariIni()} /></label>
            <textarea name="alasan" required placeholder="Alasan" aria-label="Alasan" className={kotak} />
            <div className="text-sm">Foto surat (opsional)<PilihFile name="file" label="Foto surat" accept="image/*,.pdf" className={kotak} /></div>
            <button className="min-h-12 w-full rounded-xl bg-gradient-primary font-semibold text-primary-foreground shadow-glow transition-transform active:scale-[0.97]">{wali ? "Catat izin" : "Ajukan"}</button>
          </form>
        )}
        {q.data?.surat.length === 0 && <Kosong judul="Belum ada surat" keterangan="Surat izin dan sakit akan tampil di sini." />}
        {q.data?.surat.map((s) => (
          <article key={s.id} className="space-y-1 rounded-3xl border bg-card p-4 shadow-card">
            <p className="font-bold">{s.murid?.profiles.nama_lengkap}: {s.jenis}, {s.status}</p>
            <p className="text-sm text-muted-foreground">{s.mulai} sampai {s.selesai}</p>
            <p>{s.alasan}</p>
            {s.lampiran_path && <button type="button" className="text-primary underline" onClick={() => buka(s.lampiran_path!)}>Lihat surat</button>}
            {wali && s.status === "menunggu" && (
              <div className="grid grid-cols-2 gap-2">
                <button className="min-h-11 rounded-xl bg-primary text-primary-foreground" onClick={() => putuskan(s.id, true)}>Setujui</button>
                <button className="min-h-11 rounded-xl border" onClick={() => putuskan(s.id, false)}>Tolak</button>
              </div>
            )}
          </article>
        ))}
      </div>
    </main>
  );
}
