import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { DAFTAR_STATUS, LABEL_STATUS, type StatusHadir } from "./absensi";

export type RekapKelas = {
  kelas_id: string;
  kelas: string;
  tahun_ajaran: string;
  jumlah_murid: number;
} & Record<StatusHadir, number>;
export type Kepatuhan = {
  pelajaran_id: string;
  pelajaran: string;
  guru: string | null;
  kelas: string;
  tahun_ajaran: string;
  jumlah_murid: number;
  jumlah_tercatat: number;
  ada_sesi: boolean;
};

export const rekapKelasQuery = (awal: string, akhir: string) =>
  queryOptions({
    queryKey: ["rekap", "kelas", awal, akhir],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("rekap_kelas", {
        _awal: awal,
        _akhir: akhir,
      });
      if (error) throw error;
      return data as unknown as RekapKelas[];
    },
  });

export const kepatuhanQuery = (tanggal: string) =>
  queryOptions({
    queryKey: ["rekap", "kepatuhan", tanggal],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("kepatuhan_guru", {
        _tanggal: tanggal,
      });
      if (error) throw error;
      return data as unknown as Kepatuhan[];
    },
  });

export type KeadaanIsi = "belum" | "sebagian" | "lengkap" | "kosong";

/** "kosong" = kelas tanpa murid, tidak ada yang perlu diisi. */
export function keadaanIsi(
  k: Pick<Kepatuhan, "jumlah_murid" | "jumlah_tercatat">,
): KeadaanIsi {
  if (k.jumlah_murid === 0) return "kosong";
  if (k.jumlah_tercatat === 0) return "belum";
  return k.jumlah_tercatat < k.jumlah_murid ? "sebagian" : "lengkap";
}

export const LABEL_ISI: Record<KeadaanIsi, string> = {
  belum: "Belum diisi",
  sebagian: "Belum lengkap",
  lengkap: "Lengkap",
  kosong: "Belum ada murid",
};
const URUTAN: KeadaanIsi[] = ["belum", "sebagian", "lengkap", "kosong"];

/** Yang belum mengisi di atas. */
export const urutkanKepatuhan = (d: Kepatuhan[]) =>
  [...d].sort(
    (a, b) => URUTAN.indexOf(keadaanIsi(a)) - URUTAN.indexOf(keadaanIsi(b)),
  );

export const csvKelas = (d: RekapKelas[]) => [
  [
    "Kelas",
    "Tahun ajaran",
    "Jumlah murid",
    ...DAFTAR_STATUS.map((s) => LABEL_STATUS[s]),
  ],
  ...d.map((k) => [
    k.kelas,
    k.tahun_ajaran,
    k.jumlah_murid,
    ...DAFTAR_STATUS.map((s) => k[s]),
  ]),
];

export const csvKepatuhan = (tanggal: string, d: Kepatuhan[]) => [
  [
    "Tanggal",
    "Guru",
    "Pelajaran",
    "Kelas",
    "Tahun ajaran",
    "Jumlah murid",
    "Tercatat",
    "Sesi dibuat",
    "Keterangan",
  ],
  ...d.map((k) => [
    tanggal,
    k.guru ?? "Belum ada guru",
    k.pelajaran,
    k.kelas,
    k.tahun_ajaran,
    k.jumlah_murid,
    k.jumlah_tercatat,
    k.ada_sesi ? "Ya" : "Tidak",
    LABEL_ISI[keadaanIsi(k)],
  ]),
];
