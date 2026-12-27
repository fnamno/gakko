import { tanggalHariIni } from "./absensi";

export type Rentang = { awal: string; akhir: string };
export const PRASETEL = ["Hari ini", "Pekan ini", "Bulan ini"] as const;

/** Rentang siap pakai; pekan dimulai hari Senin. */
export function rentangPrasetel(
  nama: (typeof PRASETEL)[number],
  kini = new Date(),
): Rentang {
  const y = kini.getFullYear();
  const m = kini.getMonth();
  if (nama === "Bulan ini") {
    return {
      awal: tanggalHariIni(new Date(y, m, 1)),
      akhir: tanggalHariIni(new Date(y, m + 1, 0)),
    };
  }
  if (nama === "Hari ini")
    return { awal: tanggalHariIni(kini), akhir: tanggalHariIni(kini) };
  const senin = new Date(y, m, kini.getDate() - ((kini.getDay() + 6) % 7));
  const minggu = new Date(
    senin.getFullYear(),
    senin.getMonth(),
    senin.getDate() + 6,
  );
  return { awal: tanggalHariIni(senin), akhir: tanggalHariIni(minggu) };
}
