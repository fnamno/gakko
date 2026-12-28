import { tanggalHariIni } from "./absensi";

/** Sel kalender satu bulan, pekan mulai Senin; null = sel kosong di awal. */
export function kisiBulan(tahun: number, bulan: number): (string | null)[] {
  const kosong = (new Date(tahun, bulan, 1).getDay() + 6) % 7;
  const jumlah = new Date(tahun, bulan + 1, 0).getDate();
  return [
    ...Array<null>(kosong).fill(null),
    ...Array.from({ length: jumlah }, (_, i) => tanggalHariIni(new Date(tahun, bulan, i + 1))),
  ];
}
