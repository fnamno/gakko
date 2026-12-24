import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { ambilSemua } from "@/lib/ambil-semua";
import { HeaderHalaman } from "@/components/HeaderHalaman";
import { DAFTAR_STATUS, LABEL_STATUS, tanggalHariIni, type StatusHadir } from "@/lib/absensi";

export const Route = createFileRoute("/_authenticated/_app/rekap")({ component: Rekap });
type Baris = { status: StatusHadir; murid: { profiles: { nama_lengkap: string; nomor_induk: string } | null; kelas: { nama: string } | null } | null; sesi: { tanggal: string; pelajaran: { nama: string } | null } };
type RekapMurid = { murid_id: string; nama: string; nomor_induk: string; kelas_id: string | null; kelas: string } & Record<StatusHadir, number>;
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

export const rekapQuery = (awal: string, akhir: string, kelas?: string) => ({
  queryKey: ["rekap", awal, kelas ?? ""],
  queryFn: async () => {
    const { data, error } = await supabase.rpc("rekap_pekan", { _awal: awal, _akhir: akhir, ...(kelas && { _kelas: kelas }) });
    if (error) throw error;
    return (data as unknown as RekapMurid[]).sort((a, b) => a.kelas.localeCompare(b.kelas) || a.nama.localeCompare(b.nama));
  },
});

/** Rincian per jam pelajaran; diambil hanya saat diunduh. */
export function ambilRincian(awal: string, akhir: string, kelas?: string) {
  return ambilSemua((dari, sampai) => {
    let q = supabase.from("catatan_absensi")
      .select("status, murid!inner(kelas_id, profiles!murid_profile_id_fkey(nama_lengkap, nomor_induk), kelas(nama)), sesi:sesi_absensi!inner(tanggal, pelajaran(nama))")
      .gte("sesi.tanggal", awal).lte("sesi.tanggal", akhir);
    if (kelas) q = q.eq("murid.kelas_id", kelas);
    return q.order("id").range(dari, sampai);
  });
}

function Rekap() {
  const [tanggal, setTanggal] = useState(tanggalHariIni);
  const [kelas, setKelas] = useState<{ id: string; nama: string }>();
  const [mengunduh, setMengunduh] = useState(false);
  const [awal, akhir] = pekan(tanggal);
  // Tanpa filter untuk daftar pilihan kelas; kuncinya sama dengan q saat "Semua kelas".
  const semua = useQuery(rekapQuery(awal, akhir));
  const q = useQuery(rekapQuery(awal, akhir, kelas?.id));
  const daftarKelas = new Map(semua.data?.flatMap((m) => (m.kelas_id ? [[m.kelas_id, m.kelas] as const] : [])));
  if (kelas) daftarKelas.set(kelas.id, kelas.nama);
  const murid = q.data ?? [];

  async function unduhRincian() {
    setMengunduh(true);
    try {
      const rincian = (await ambilRincian(awal, akhir, kelas?.id)) as unknown as Baris[];
      unduh(`absensi-${awal}.csv`, [["Tanggal", "Pelajaran", "Kelas", "No. induk", "Nama", "Status"], ...rincian.map((b) => [b.sesi.tanggal, b.sesi.pelajaran?.nama ?? "-", b.murid?.kelas?.nama ?? "-", b.murid?.profiles?.nomor_induk ?? "", b.murid?.profiles?.nama_lengkap ?? "", LABEL_STATUS[b.status]])]);
    } catch {
      toast.error("Rincian gagal diunduh. Coba lagi.");
    } finally {
      setMengunduh(false);
    }
  }
  const judul = DAFTAR_STATUS.map((s) => LABEL_STATUS[s]);

  return (
    <main>
      <HeaderHalaman judul="Rekap absensi" />
      <div className="mx-auto max-w-2xl space-y-3 p-4 pb-28">
        <input type="date" aria-label="Pilih pekan" className={kotak} value={tanggal} onChange={(e) => e.target.value && setTanggal(e.target.value)} />
        <select aria-label="Kelas" className={kotak} value={kelas?.id ?? ""} onChange={(e) => { const id = e.target.value; setKelas(id ? { id, nama: daftarKelas.get(id) ?? "-" } : undefined); }}>
          <option value="">Semua kelas</option>
          {[...daftarKelas].sort((a, b) => a[1].localeCompare(b[1])).map(([id, nama]) => <option key={id} value={id}>{nama}</option>)}
        </select>
        <p className="text-sm text-muted-foreground">Pekan {awal} sampai {akhir}. Angka dihitung per jam pelajaran.</p>
        <div className="grid grid-cols-2 gap-2">
          <button disabled={!murid.length} className="min-h-12 rounded-xl bg-primary font-semibold text-primary-foreground disabled:opacity-50"
            onClick={() => unduh(`rekap-${awal}.csv`, [["Kelas", "No. induk", "Nama", ...judul], ...murid.map((m) => [m.kelas, m.nomor_induk, m.nama, ...DAFTAR_STATUS.map((s) => m[s])])])}>Unduh rekap</button>
          <button disabled={!murid.length || mengunduh} className="min-h-12 rounded-xl border font-semibold disabled:opacity-50"
            onClick={unduhRincian}>{mengunduh ? "Menyiapkan…" : "Unduh rincian"}</button>
        </div>
        {q.isPending && <p>Memuat…</p>}
        {q.isError && <p>Rekap gagal dimuat.</p>}
        {q.data && !murid.length && <p>Belum ada absensi di pekan ini.</p>}
        {murid.map((m) => (
          <div key={m.murid_id} className="rounded-2xl border bg-card p-3">
            <p className="font-semibold">{m.nama} <span className="text-sm text-muted-foreground">{m.kelas}</span></p>
            <p className="text-sm">{DAFTAR_STATUS.map((s) => `${LABEL_STATUS[s]} ${m[s]}`).join(", ")}</p>
          </div>))}
      </div>
    </main>
  );
}
