import type { Database } from "@/integrations/supabase/types";

export type StatusHadir = Database["public"]["Enums"]["status_hadir"];

export const DAFTAR_STATUS: StatusHadir[] = ["hadir", "terlambat", "pulang_awal", "izin", "sakit", "alpa"];

export const LABEL_STATUS: Record<StatusHadir, string> = {
  hadir: "Hadir",
  terlambat: "Terlambat",
  pulang_awal: "Pulang awal",
  izin: "Izin",
  sakit: "Sakit",
  alpa: "Alpa",
};

/** Kelas warna (token tema) untuk tiap status. */
export const WARNA_STATUS: Record<StatusHadir, string> = {
  hadir: "bg-hadir text-hadir-foreground border-hadir",
  terlambat: "bg-terlambat text-terlambat-foreground border-terlambat",
  pulang_awal: "bg-pulang-awal text-pulang-awal-foreground border-pulang-awal",
  izin: "bg-izin text-izin-foreground border-izin",
  sakit: "bg-sakit text-sakit-foreground border-sakit",
  alpa: "bg-alpa text-alpa-foreground border-alpa",
};

/** Versi lembut (latar muda) untuk lencana dan kartu ringkasan. */
export const WARNA_STATUS_LEMBUT: Record<StatusHadir, string> = {
  hadir: "bg-hadir-soft text-hadir-soft-foreground",
  terlambat: "bg-terlambat-soft text-terlambat-soft-foreground",
  pulang_awal: "bg-pulang-awal-soft text-pulang-awal-soft-foreground",
  izin: "bg-izin-soft text-izin-soft-foreground",
  sakit: "bg-sakit-soft text-sakit-soft-foreground",
  alpa: "bg-alpa-soft text-alpa-soft-foreground",
};

/** Menghitung jumlah tiap status; status yang tidak muncul bernilai 0. */
export function ringkasStatus(daftar: StatusHadir[]): Record<StatusHadir, number> {
  const hasil: Record<StatusHadir, number> = { hadir: 0, terlambat: 0, pulang_awal: 0, izin: 0, sakit: 0, alpa: 0 };
  for (const s of daftar) hasil[s] += 1;
  return hasil;
}

/** Tanggal hari ini (waktu perangkat) dalam format YYYY-MM-DD. */
export function tanggalHariIni(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function formatTanggal(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y ?? 1970, (m ?? 1) - 1, d ?? 1).toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

/**
 * Memilah murid saat guru menyimpan:
 * - timpa: diubah guru, menimpa catatan yang ada.
 * - isi: belum punya catatan saat halaman dimuat; hanya disisipkan, tidak pernah menimpa.
 * Baris tersimpan yang tidak diubah tidak dikirim sama sekali.
 */
export function pilahSimpan(muridIds: string[], diubah: Set<string>, tersimpan: Record<string, unknown>) {
  return {
    timpa: muridIds.filter((id) => diubah.has(id)),
    isi: muridIds.filter((id) => !diubah.has(id) && !(id in tersimpan)),
  };
}
