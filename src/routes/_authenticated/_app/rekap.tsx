import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { ambilSemua } from "@/lib/ambil-semua";
import { HeaderHalaman } from "@/components/HeaderHalaman";
import { DAFTAR_STATUS, LABEL_STATUS, WARNA_STATUS_LEMBUT, formatTanggal, type StatusHadir } from "@/lib/absensi";
import { unduhCsv } from "@/lib/csv";
import { rentangPrasetel, type Rentang } from "@/lib/rentang";
import { PilihRentang } from "@/components/PilihRentang";
import { KepatuhanGuru, PerKelas } from "@/components/RekapPimpinan";
import { muncul } from "@/lib/gerak";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import { Download, FileSpreadsheet } from "lucide-react";
import { AngkaNaik } from "@/components/Gerak";
import { DaftarMemuat } from "@/components/HalamanMemuat";
import { Kosong } from "@/components/Kosong";
import { PesanGalat } from "@/components/PesanGalat";
import { Button } from "@/components/ui/button";
import { NativeSelect } from "@/components/ui/native-select";

export const Route = createFileRoute("/_authenticated/_app/rekap")({ component: Rekap });
type Baris = { status: StatusHadir; murid: { profiles: { nama_lengkap: string; nomor_induk: string } | null; kelas: { nama: string } | null } | null; sesi: { tanggal: string; pelajaran: { nama: string } | null } };
type RekapMurid = { murid_id: string; nama: string; nomor_induk: string; kelas_id: string | null; kelas: string } & Record<StatusHadir, number>;
const PER_MUAT = 50;
const TAB_REKAP = [["murid", "Per murid"], ["kelas", "Per kelas"], ["guru", "Kepatuhan guru"]] as const;

export const rekapQuery = (awal: string, akhir: string, kelas?: string) => ({
  queryKey: ["rekap", awal, akhir, kelas ?? ""],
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
  const [tab, setTab] = useState<(typeof TAB_REKAP)[number][0]>("murid");
  // Hanya untuk menampilkan tab; datanya sendiri dijaga di database.
  const pimpinan = useQuery({
    queryKey: ["pimpinan"],
    staleTime: 5 * 60_000,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("pimpinan");
      if (error) throw error;
      return !!data;
    },
  }).data;
  const [rentang, setRentang] = useState<Rentang>(() => rentangPrasetel("Pekan ini"));
  const [kelas, setKelas] = useState<{ id: string; nama: string }>();
  const [mengunduh, setMengunduh] = useState(false);
  const [batas, setBatas] = useState(PER_MUAT);
  const { awal, akhir } = rentang;
  const sah = awal <= akhir;
  // Tanpa filter untuk daftar pilihan kelas; kuncinya sama dengan q saat "Semua kelas".
  const semua = useQuery({ ...rekapQuery(awal, akhir), enabled: sah });
  const q = useQuery({ ...rekapQuery(awal, akhir, kelas?.id), enabled: sah });
  const daftarKelas = new Map(semua.data?.flatMap((m) => (m.kelas_id ? [[m.kelas_id, m.kelas] as const] : [])));
  if (kelas) daftarKelas.set(kelas.id, kelas.nama);
  const murid = sah ? (q.data ?? []) : [];
  const nama = `${awal}_sd_${akhir}`;

  function atur(baru: Rentang) {
    setRentang(baru);
    setBatas(PER_MUAT);
  }

  function unduhRekap() {
    unduhCsv(`rekap-${nama}.csv`, [
      ["Kelas", "No. induk", "Nama", ...DAFTAR_STATUS.map((s) => LABEL_STATUS[s])],
      ...murid.map((m) => [m.kelas, m.nomor_induk, m.nama, ...DAFTAR_STATUS.map((s) => m[s] ?? 0)]),
    ]);
  }

  async function unduhRincian() {
    setMengunduh(true);
    try {
      const rincian = (await ambilRincian(awal, akhir, kelas?.id)) as unknown as Baris[];
      unduhCsv(`absensi-${nama}.csv`, [
        ["Tanggal", "Pelajaran", "Kelas", "No. induk", "Nama", "Status"],
        ...rincian.map((b) => [
          b.sesi.tanggal,
          b.sesi.pelajaran?.nama ?? "-",
          b.murid?.kelas?.nama ?? "-",
          b.murid?.profiles?.nomor_induk ?? "",
          b.murid?.profiles?.nama_lengkap ?? "",
          LABEL_STATUS[b.status],
        ]),
      ]);
    } catch {
      toast.error("Rincian gagal diunduh. Coba lagi.");
    } finally {
      setMengunduh(false);
    }
  }

  return (
    <main>
      <HeaderHalaman judul="Rekap absensi" />
      <section className="mx-auto max-w-2xl space-y-4 px-4 py-5">
        {pimpinan && (
          <div className="grid grid-cols-3 gap-1 rounded-2xl bg-muted p-1" role="tablist">
            {TAB_REKAP.map(([v, label]) => (
              <button
                key={v}
                type="button"
                role="tab"
                aria-selected={tab === v}
                onClick={() => setTab(v)}
                className={cn("min-h-11 rounded-xl px-1 text-sm font-bold transition-colors", tab === v ? "bg-card text-primary shadow-soft" : "text-muted-foreground")}
              >
                {label}
              </button>
            ))}
          </div>
        )}

        {tab !== "guru" && (
        <motion.div {...muncul()} className="space-y-3 rounded-3xl border bg-card p-4 shadow-card">
          <PilihRentang rentang={rentang} atur={atur} />
          {tab === "murid" && (
          <NativeSelect
            aria-label="Kelas"
            value={kelas?.id ?? ""}
            onChange={(e) => {
              const id = e.target.value;
              setKelas(id ? { id, nama: daftarKelas.get(id) ?? "-" } : undefined);
              setBatas(PER_MUAT);
            }}
          >
            <option value="">Semua kelas</option>
            {[...daftarKelas]
              .sort((a, b) => a[1].localeCompare(b[1]))
              .map(([id, n]) => (
                <option key={id} value={id}>
                  {n}
                </option>
              ))}
          </NativeSelect>
          )}
        </motion.div>
        )}

        {tab === "kelas" ? (
          <PerKelas rentang={rentang} />
        ) : tab === "guru" ? (
          <KepatuhanGuru />
        ) : !sah ? (
          <PesanGalat>Tanggal “Dari” harus sebelum atau sama dengan “Sampai”.</PesanGalat>
        ) : q.isError ? (
          <PesanGalat>Rekap gagal dimuat.</PesanGalat>
        ) : q.isPending ? (
          <DaftarMemuat />
        ) : murid.length === 0 ? (
          <Kosong judul="Belum ada absensi" keterangan="Tidak ada catatan pada rentang dan kelas ini." />
        ) : (
          <>
            <motion.div {...muncul(1)} className="grid grid-cols-3 gap-2">
              {DAFTAR_STATUS.map((s) => (
                <div key={s} className={cn("rounded-2xl px-2 py-3 text-center", WARNA_STATUS_LEMBUT[s])}>
                  <p className="text-2xl font-extrabold">
                    <AngkaNaik nilai={murid.reduce((t, m) => t + (m[s] ?? 0), 0)} />
                  </p>
                  <p className="text-xs font-semibold">{LABEL_STATUS[s]}</p>
                </div>
              ))}
            </motion.div>
            <div className="grid grid-cols-2 gap-2">
              <Button type="button" className="h-12" onClick={unduhRekap}>
                <Download /> Unduh rekap
              </Button>
              <Button type="button" variant="outline" className="h-12" disabled={mengunduh} onClick={unduhRincian}>
                <FileSpreadsheet /> {mengunduh ? "Menyiapkan…" : "Unduh rincian"}
              </Button>
            </div>
            <p className="text-sm text-muted-foreground">
              {murid.length} murid · {formatTanggal(awal)} sampai {formatTanggal(akhir)}. Angka dihitung per jam pelajaran.
            </p>
            <ul className="space-y-3">
              {murid.slice(0, batas).map((m, i) => (
                <motion.li {...muncul(Math.min(i, 8))} key={m.murid_id} className="space-y-2 rounded-2xl border bg-card p-4 shadow-soft">
                  <p className="font-bold">
                    {m.nama} <span className="text-sm font-medium text-muted-foreground">· {m.kelas}</span>
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {DAFTAR_STATUS.map((s) => (
                      <span key={s} className={cn("rounded-full px-2.5 py-1 text-xs font-semibold", m[s] ? WARNA_STATUS_LEMBUT[s] : "bg-muted text-muted-foreground")}>
                        {LABEL_STATUS[s]} {m[s] ?? 0}
                      </span>
                    ))}
                  </div>
                </motion.li>
              ))}
            </ul>
            {batas < murid.length && (
              <Button type="button" variant="outline" className="w-full" onClick={() => setBatas(batas + PER_MUAT)}>
                Tampilkan lagi ({murid.length - batas})
              </Button>
            )}
          </>
        )}
      </section>
    </main>
  );
}
