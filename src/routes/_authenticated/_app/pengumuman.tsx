import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { FormEvent } from "react";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import { akunSayaQuery } from "@/lib/akun-saya";

export const Route = createFileRoute("/_authenticated/_app/pengumuman")({ component: Pengumuman });

const kotak = "min-h-12 w-full rounded-xl border bg-card px-3 py-2";

function Pengumuman() {
  const { user } = Route.useRouteContext();
  const peran = useQuery(akunSayaQuery(user.id)).data?.peran;
  const qc = useQueryClient();
  const q = useQuery({
    queryKey: ["pengumuman"],
    queryFn: async () => {
      const { data, error } = await supabase.from("pengumuman").select("*").order("tanggal", { ascending: false });
      if (error) throw error;
      return data;
    },
  });
  async function simpan(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    const { error } = await supabase.from("pengumuman").insert({
      judul: String(f.get("judul")).trim(),
      isi: String(f.get("isi")).trim(),
      tanggal: String(f.get("tanggal")),
      wajib: f.get("wajib") === "on",
    });
    if (error) return void toast.error("Pengumuman gagal disimpan.");
    form.reset();
    await qc.invalidateQueries({ queryKey: ["pengumuman"] });
  }
  return (
    <main className="mx-auto max-w-2xl space-y-4 p-4 pb-28">
      <h1 className="text-2xl font-bold">Pengumuman orang tua</h1>
      {(peran === "admin" || peran === "guru") && (
        <form onSubmit={simpan} className="space-y-2 rounded-2xl border bg-card p-4">
          <input name="judul" required placeholder="Nama acara" aria-label="Nama acara" className={kotak} />
          <textarea name="isi" placeholder="Jam, tempat, dan keterangan" aria-label="Keterangan" className={kotak} />
          <input name="tanggal" type="date" required aria-label="Tanggal acara" className={kotak} />
          <label className="flex items-center gap-2"><input name="wajib" type="checkbox" /> Orang tua wajib hadir</label>
          <button className="min-h-12 w-full rounded-xl bg-primary font-semibold text-primary-foreground">Umumkan</button>
        </form>
      )}
      {q.isError && <p>Pengumuman gagal dimuat.</p>}
      {q.data?.length === 0 && <p>Belum ada pengumuman.</p>}
      {q.data?.map((p) => (
        <article key={p.id} className="rounded-2xl border bg-card p-4">
          <p className="text-sm font-semibold text-primary">{p.wajib ? "Wajib hadir" : "Boleh hadir"} · {p.tanggal}</p>
          <h2 className="font-bold">{p.judul}</h2>
          <p className="whitespace-pre-wrap">{p.isi}</p>
        </article>
      ))}
    </main>
  );
}
