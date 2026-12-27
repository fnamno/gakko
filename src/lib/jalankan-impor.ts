import type { BarisValid, DataImpor } from "./impor-csv";

export type BalasanImpor =
  | { status: "dibuat"; sandi: string }
  | { status: "ada" }
  | { status: "batas" }
  | { status: "gagal"; pesan: string };
export type HasilBaris = BarisValid & {
  hasil: Exclude<BalasanImpor, { status: "batas" }>;
};

const JEDA_MS = 250; // 4 akun per detik
const MAKS_BERSAMAAN = 8;
const MAKS_ULANG = 5;
const tidur = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const kena429 = (e: unknown) =>
  (e as { status?: number })?.status === 429 ||
  /\b429\b|too many requests/i.test(String(e));

export async function jalankanImpor(
  baris: BarisValid[],
  kirim: (data: DataImpor) => Promise<BalasanImpor>,
  opsi: {
    saatSelesai: (h: HasilBaris) => void;
    dihentikan?: () => boolean;
    jeda?: (ms: number) => Promise<void>;
  },
) {
  const jeda = opsi.jeda ?? tidur;

  async function satu(b: BarisValid) {
    for (let coba = 0; ; coba++) {
      let balasan: BalasanImpor;
      try {
        balasan = await kirim(b.data);
      } catch (e) {
        // Selain 429 tidak diulang: akun mungkin sudah terbuat dan sandinya tidak diterima.
        balasan = kena429(e)
          ? { status: "batas" }
          : {
              status: "gagal",
              pesan:
                "Koneksi terputus. Cek daftar akun; bila sudah ada, reset sandinya.",
            };
      }
      if (balasan.status !== "batas")
        return opsi.saatSelesai({ ...b, hasil: balasan });
      if (coba >= MAKS_ULANG) {
        return opsi.saatSelesai({
          ...b,
          hasil: {
            status: "gagal",
            pesan: "Server masih sibuk (429). Impor ulang berkas ini nanti.",
          },
        });
      }
      await jeda(1000 * 2 ** coba);
    }
  }

  // Orang tua belakangan, setelah semua anak di berkas yang sama selesai dibuat.
  for (const gelombang of [
    baris.filter((b) => b.data.peran !== "orang_tua"),
    baris.filter((b) => b.data.peran === "orang_tua"),
  ]) {
    const jalan = new Set<Promise<void>>();
    for (const b of gelombang) {
      if (opsi.dihentikan?.()) break;
      const p: Promise<void> = satu(b).finally(() => jalan.delete(p));
      jalan.add(p);
      await jeda(JEDA_MS);
      while (jalan.size >= MAKS_BERSAMAAN) await Promise.race(jalan);
    }
    await Promise.all(jalan);
  }
}
