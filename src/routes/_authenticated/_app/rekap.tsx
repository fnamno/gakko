import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { HeaderHalaman } from "@/components/HeaderHalaman";
import { DAFTAR_STATUS, LABEL_STATUS, ringkasStatus, tanggalHariIni, type StatusHadir } from "@/lib/absensi";

export const Route = createFileRoute("/_authenticated/_app/rekap")({ component: Rekap });
type Baris = { status: StatusHadir; murid: { profiles: { nama_lengkap: string; nomor_induk: string } | null; kelas: { nama: string } | null } | null; sesi: { tanggal: string; pelajaran: { nama: string } | null } };
const kotak = "min-h-12 w-full rounded-xl border bg-card px-3";

function pekan(t: string) {
  const d = new Date(`${t}T00:00`);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  const awal = tanggalHariIni(d);
  d.setDate(d.getDate() + 6);
  return [awal, tanggalHariIni(d)] as const;
}
// Awalan ' mencegah isi sel dijalankan sebagai rumus
const sel = (v: string | number) => `"${String(v).replace(/^[=+\-@]/, "'$&").replace(/"/g, '""')}"`;
function unduh(nama: string, baris: (string | number)[][]) {
  const url = URL.createObjectURL(new Blob(["\ufeff" + baris.map((b) => b.map(sel).join(",")).join("\r\n")], { type: "text/csv" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: nama });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function Rekap() {
  const [tanggal, setTanggal] = useState(tanggalHariIni);
  const [kelas, setKelas] = useState("");
  const [awal, akhir] = pekan(tanggal);
  const q = useQuery({
    queryKey: ["rekap", awal],
    queryFn: async () => {
      const semua: Baris[] = [];
      for (let i = 0; ; i += 1000) {
        const { data, error } = await supabase.from("catatan_absensi")
          .select("status, murid(profiles!murid_profile_id_fkey(nama_lengkap, nomor_induk), kelas(nama)), sesi:sesi_absensi!inner(tanggal, pelajaran(nama))")
          .gte("sesi.tanggal", awal).lte("sesi.tanggal", akhir).order("id").range(i, i + 999);
        if (error) throw error;
        semua.push(...(data as unknown as Baris[]));
        if (data.length < 1000) return semua;
      }
    },
  });
  const daftarKelas = [...new Set(q.data?.map((b) => b.murid?.kelas?.nama ?? "-"))].sort();
  const data = (q.data ?? []).filter((b) => !kelas || b.murid?.kelas?.nama === kelas);
  const per = new Map<string, { nama: string; induk: string; kelas: string; status: StatusHadir[] }>();
  for (const b of data) {
    const induk = b.murid?.profiles?.nomor_induk ?? "-";
    const m = per.get(induk) ?? { nama: b.murid?.profiles?.nama_lengkap ?? "-", induk, kelas: b.murid?.kelas?.nama ?? "-", status: [] };
    m.status.push(b.status);
    per.set(induk, m);
  }
  const murid = [...per.values()].sort((a, b) => a.kelas.localeCompare(b.kelas) || a.nama.localeCompare(b.nama));
  const judul = DAFTAR_STATUS.map((s) => LABEL_STATUS[s]);

  return (
    <main>
      <HeaderHalaman judul="Rekap absensi" />
      <div className="mx-auto max-w-2xl space-y-3 p-4 pb-28">
        <input type="date" aria-label="Pilih pekan" className={kotak} value={tanggal} onChange={(e) => e.target.value && setTanggal(e.target.value)} />
        <select aria-label="Kelas" className={kotak} value={kelas} onChange={(e) => setKelas(e.target.value)}>
          <option value="">Semua kelas</option>
          {daftarKelas.map((k) => <option key={k}>{k}</option>)}
        </select>
        <p className="text-sm text-muted-foreground">Pekan {awal} sampai {akhir}. Angka dihitung per jam pelajaran.</p>
        <div className="grid grid-cols-2 gap-2">
          <button disabled={!murid.length} className="min-h-12 rounded-xl bg-primary font-semibold text-primary-foreground disabled:opacity-50"
            onClick={() => unduh(`rekap-${awal}.csv`, [["Kelas", "No. induk", "Nama", ...judul], ...murid.map((m) => { const r = ringkasStatus(m.status); return [m.kelas, m.induk, m.nama, ...DAFTAR_STATUS.map((s) => r[s])]; })])}>Unduh rekap</button>
          <button disabled={!data.length} className="min-h-12 rounded-xl border font-semibold disabled:opacity-50"
            onClick={() => unduh(`absensi-${awal}.csv`, [["Tanggal", "Pelajaran", "Kelas", "No. induk", "Nama", "Status"], ...data.map((b) => [b.sesi.tanggal, b.sesi.pelajaran?.nama ?? "-", b.murid?.kelas?.nama ?? "-", b.murid?.profiles?.nomor_induk ?? "", b.murid?.profiles?.nama_lengkap ?? "", LABEL_STATUS[b.status]])])}>Unduh rincian</button>
        </div>
        {q.isPending && <p>Memuat…</p>}
        {q.isError && <p>Rekap gagal dimuat.</p>}
        {q.data && !murid.length && <p>Belum ada absensi di pekan ini.</p>}
        {murid.map((m) => { const r = ringkasStatus(m.status); return (
          <div key={m.induk} className="rounded-2xl border bg-card p-3">
            <p className="font-semibold">{m.nama} <span className="text-sm text-muted-foreground">{m.kelas}</span></p>
            <p className="text-sm">{DAFTAR_STATUS.map((s) => `${LABEL_STATUS[s]} ${r[s]}`).join(", ")}</p>
          </div>); })}
      </div>
    </main>
  );
}
