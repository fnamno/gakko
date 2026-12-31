import { useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { PilihFile } from "@/components/Berkas";
import { PesanGalat } from "@/components/PesanGalat";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { supabase } from "@/integrations/supabase/client";
import { tanggalHariIni } from "@/lib/absensi";
import { buka, unggah } from "@/lib/lampiran";

const kotak = "min-h-12 w-full rounded-xl border border-input bg-card px-4 py-2.5 shadow-soft focus-visible:border-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/15";

/** Orang tua mengajukan surat izin/sakit untuk satu anak dan melihat statusnya. */
export function IzinAnak({ userId, muridId }: { userId: string; muridId: string }) {
  const qc = useQueryClient();
  const [mengirim, setMengirim] = useState(false);
  const q = useQuery({
    queryKey: ["izin", "anak", muridId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("pengajuan_izin")
        .select("*")
        .eq("murid_id", muridId)
        .order("dibuat_pada", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  async function kirim(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    setMengirim(true);
    try {
      const { error } = await supabase.from("pengajuan_izin").insert({
        murid_id: muridId,
        jenis: f.get("jenis") as "izin" | "sakit",
        mulai: f.get("mulai") as string,
        selesai: f.get("selesai") as string,
        alasan: f.get("alasan") as string,
        lampiran_path: await unggah(userId, f.get("file")),
        status: "menunggu",
      });
      if (error) throw new Error("Gagal dikirim. Periksa tanggalnya (maksimal 31 hari).");
      form.reset();
      toast.success("Terkirim ke wali kelas.");
      await qc.invalidateQueries({ queryKey: ["izin"] });
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setMengirim(false);
    }
  }

  return (
    <div className="space-y-2">
      <details className="rounded-2xl border p-3">
        <summary className="font-semibold">Ajukan izin atau sakit</summary>
        <form onSubmit={kirim} className="mt-3 space-y-2">
          <NativeSelect name="jenis" aria-label="Jenis"><option value="izin">Izin</option><option value="sakit">Sakit</option></NativeSelect>
          <label className="block text-sm">Mulai<Input name="mulai" type="date" required defaultValue={tanggalHariIni()} /></label>
          <label className="block text-sm">Sampai<Input name="selesai" type="date" required defaultValue={tanggalHariIni()} /></label>
          <textarea name="alasan" required placeholder="Alasan" aria-label="Alasan" className={kotak} />
          <div className="text-sm">Foto surat (opsional)<PilihFile name="file" label="Foto surat" accept="image/*,.pdf" className={kotak} /></div>
          <button disabled={mengirim} className="min-h-12 w-full rounded-xl bg-gradient-primary font-semibold text-primary-foreground shadow-glow disabled:opacity-50">
            {mengirim ? "Mengirim…" : "Ajukan"}
          </button>
        </form>
      </details>
      {q.isError && <PesanGalat>Daftar surat gagal dimuat.</PesanGalat>}
      {q.data?.length === 0 && <p className="text-sm text-muted-foreground">Belum ada surat.</p>}
      {q.data?.map((s) => (
        <article key={s.id} className="space-y-1 rounded-2xl border p-3">
          <p className="font-semibold">{s.jenis === "sakit" ? "Sakit" : "Izin"}, {s.status}</p>
          <p className="text-sm text-muted-foreground">{s.mulai} sampai {s.selesai}</p>
          <p className="break-words">{s.alasan}</p>
          {s.lampiran_path && <button type="button" className="text-primary underline" onClick={() => buka(s.lampiran_path!)}>Lihat surat</button>}
        </article>
      ))}
    </div>
  );
}
