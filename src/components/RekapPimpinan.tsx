import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { Download } from "lucide-react";

import { DaftarMemuat } from "@/components/HalamanMemuat";
import { Kosong } from "@/components/Kosong";
import { PesanGalat } from "@/components/PesanGalat";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  DAFTAR_STATUS,
  LABEL_STATUS,
  WARNA_STATUS_LEMBUT,
  formatTanggal,
  tanggalHariIni,
} from "@/lib/absensi";
import { unduhCsv } from "@/lib/csv";
import { muncul } from "@/lib/gerak";
import {
  LABEL_ISI,
  csvKelas,
  csvKepatuhan,
  keadaanIsi,
  kepatuhanQuery,
  rekapKelasQuery,
  urutkanKepatuhan,
} from "@/lib/rekap-pimpinan";
import type { Rentang } from "@/lib/rentang";
import { cn } from "@/lib/utils";

export function PerKelas({ rentang: { awal, akhir } }: { rentang: Rentang }) {
  const sah = awal <= akhir;
  const q = useQuery({ ...rekapKelasQuery(awal, akhir), enabled: sah });
  if (!sah)
    return (
      <PesanGalat>
        Tanggal “Dari” harus sebelum atau sama dengan “Sampai”.
      </PesanGalat>
    );
  if (q.isError) return <PesanGalat>Rekap per kelas gagal dimuat.</PesanGalat>;
  if (q.isPending) return <DaftarMemuat />;
  if (!q.data.length)
    return (
      <Kosong
        judul="Belum ada kelas"
        keterangan="Kelas yang dibuat admin akan tampil di sini."
      />
    );

  return (
    <>
      <Button
        type="button"
        className="h-12 w-full"
        onClick={() =>
          unduhCsv(`rekap-per-kelas-${awal}_sd_${akhir}.csv`, csvKelas(q.data))
        }
      >
        <Download /> Unduh CSV per kelas
      </Button>
      <p className="text-sm text-muted-foreground">
        {formatTanggal(awal)} sampai {formatTanggal(akhir)}. Angka dihitung per
        jam pelajaran.
      </p>
      <ul className="space-y-3">
        {q.data.map((k, i) => (
          <motion.li
            {...muncul(Math.min(i, 8))}
            key={k.kelas_id}
            className="space-y-2 rounded-2xl border bg-card p-4 shadow-soft"
          >
            <p className="font-bold">
              {k.kelas}{" "}
              <span className="text-sm font-medium text-muted-foreground">
                · {k.tahun_ajaran} · {k.jumlah_murid} murid
              </span>
            </p>
            <div className="flex flex-wrap gap-1.5">
              {DAFTAR_STATUS.map((s) => (
                <span
                  key={s}
                  className={cn(
                    "rounded-full px-2.5 py-1 text-xs font-semibold",
                    k[s]
                      ? WARNA_STATUS_LEMBUT[s]
                      : "bg-muted text-muted-foreground",
                  )}
                >
                  {LABEL_STATUS[s]} {k[s]}
                </span>
              ))}
            </div>
          </motion.li>
        ))}
      </ul>
    </>
  );
}

export function KepatuhanGuru() {
  const [tanggal, setTanggal] = useState(() => tanggalHariIni());
  const q = useQuery(kepatuhanQuery(tanggal));
  const data = urutkanKepatuhan(q.data ?? []);
  const belum = data.filter((k) => keadaanIsi(k) === "belum").length;
  const sebagian = data.filter((k) => keadaanIsi(k) === "sebagian").length;

  return (
    <>
      <div className="space-y-1 rounded-3xl border bg-card p-4 shadow-card">
        <Label htmlFor="kepatuhan-tanggal">Tanggal</Label>
        <Input
          id="kepatuhan-tanggal"
          type="date"
          value={tanggal}
          max={tanggalHariIni()}
          onChange={(e) => e.target.value && setTanggal(e.target.value)}
        />
      </div>
      {q.isError ? (
        <PesanGalat>Kepatuhan guru gagal dimuat.</PesanGalat>
      ) : q.isPending ? (
        <DaftarMemuat />
      ) : data.length === 0 ? (
        <Kosong
          judul="Belum ada pelajaran"
          keterangan="Pelajaran yang dibuat admin akan tampil di sini."
        />
      ) : (
        <>
          <p className="font-semibold">
            {belum} pelajaran belum diisi
            {sebagian ? `, ${sebagian} belum lengkap` : ""} dari {data.length}
          </p>
          <p className="text-sm text-muted-foreground">
            Semua pelajaran ditampilkan, termasuk yang tidak terjadwal pada hari
            itu.
          </p>
          <Button
            type="button"
            className="h-12 w-full"
            onClick={() =>
              unduhCsv(
                `kepatuhan-guru-${tanggal}.csv`,
                csvKepatuhan(tanggal, data),
              )
            }
          >
            <Download /> Unduh CSV kepatuhan
          </Button>
          <ul className="space-y-3">
            {data.map((k, i) => {
              const keadaan = keadaanIsi(k);
              return (
                <motion.li
                  {...muncul(Math.min(i, 8))}
                  key={k.pelajaran_id}
                  className={cn(
                    "space-y-1 rounded-2xl border p-4 shadow-soft",
                    keadaan === "belum"
                      ? "border-destructive bg-alpa-soft"
                      : keadaan === "sebagian"
                        ? "border-terlambat bg-terlambat-soft"
                        : "bg-card",
                  )}
                >
                  <p className="font-bold">{k.guru ?? "Belum ada guru"}</p>
                  <p className="text-sm">
                    {k.pelajaran} · {k.kelas} · {k.tahun_ajaran}
                  </p>
                  <p className="text-sm font-semibold">
                    {LABEL_ISI[keadaan]} · {k.jumlah_tercatat} dari{" "}
                    {k.jumlah_murid} murid tercatat
                    {k.ada_sesi ? "" : " · sesi belum dibuat"}
                  </p>
                </motion.li>
              );
            })}
          </ul>
        </>
      )}
    </>
  );
}
