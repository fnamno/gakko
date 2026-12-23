// Aturan identitas akun GAKKO. Murid & guru masuk dengan nomor induk; sistem login
// memerlukan email, jadi nomor induk dipetakan ke alamat sintetis yang tetap.
export const DOMAIN_SINTETIS = "gakko.local";

export function normalisasiNomorInduk(input: string): string {
  return input.trim().toLowerCase().replace(/[^a-z0-9._-]/g, "");
}

/** Mengubah isian "nomor induk" (atau email, bila memakai @) menjadi email untuk login. */
export function keEmailLogin(input: string): string {
  const v = input.trim().toLowerCase();
  if (v.includes("@")) return v;
  return `${normalisasiNomorInduk(v)}@${DOMAIN_SINTETIS}`;
}

export type Peran = "admin" | "guru" | "murid" | "orang_tua" | "kepala_sekolah" | "kesiswaan";

export const LABEL_PERAN: Record<Peran, string> = {
  admin: "Admin",
  guru: "Guru",
  murid: "Murid",
  orang_tua: "Orang Tua",
  kepala_sekolah: "Kepala Sekolah",
  kesiswaan: "Waka Kesiswaan",
};

const URUTAN: Peran[] = ["admin", "guru", "murid", "orang_tua", "kepala_sekolah", "kesiswaan"];

/** Peran utama yang menentukan tampilan bila satu akun punya lebih dari satu peran. */
export function peranUtama(peran: Peran[]): Peran | null {
  return URUTAN.find((p) => peran.includes(p)) ?? null;
}

export const SANDI_LEMAH =
  "Kata sandi ini terlalu umum dan mudah ditebak. Pilih kata sandi lain.";
