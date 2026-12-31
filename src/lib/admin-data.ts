import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Peran } from "./akun";
import { ambilSemua } from "./ambil-semua";

function satu<T>(x: T | T[] | null | undefined): T | null {
  if (Array.isArray(x)) return x[0] ?? null;
  return x ?? null;
}

export type Akun = {
  id: string;
  nama_lengkap: string;
  nomor_induk: string;
  peran: Peran | null;
  murid_id: string | null;
  kelas_id: string | null;
  kelas_nama: string | null;
  nonaktif?: boolean;
};

export const AKUN_PER_HALAMAN = 50;

const rpcAkun = (cari: string, peran: Peran | null, opsi?: { count: "exact" }) =>
  supabase
    .rpc("cari_akun", { _cari: cari, ...(peran && { _peran: peran }) }, opsi)
    .order("nama_lengkap")
    .order("id");

export const daftarAkunQuery = (cari: string, peran: Peran | null, halaman: number, kelasId: string | null = null) =>
  queryOptions({
    queryKey: ["admin", "akun", cari, peran, halaman, kelasId],
    queryFn: async (): Promise<{ akun: Akun[]; total: number }> => {
      const dari = halaman * AKUN_PER_HALAMAN;
      const dasar = rpcAkun(cari, peran, { count: "exact" });
      const { data, error, count } = await (kelasId ? dasar.eq("kelas_id", kelasId) : dasar).range(
        dari,
        dari + AKUN_PER_HALAMAN - 1,
      );
      // Halaman di luar jangkauan (data berkurang): kembalikan kosong beserta total terbaru.
      if (error?.code === "PGRST103") {
        const semua = supabase.rpc(
          "cari_akun",
          { _cari: cari, ...(peran && { _peran: peran }) },
          { count: "exact", head: true },
        );
        const hitung = await (kelasId ? semua.eq("kelas_id", kelasId) : semua);
        if (hitung.error) throw hitung.error;
        return { akun: [], total: hitung.count ?? 0 };
      }
      if (error) throw error;
      const akun = data as Akun[];
      const arsip = await supabase.from("profiles").select("id").eq("nonaktif", true).in("id", akun.map((a) => a.id));
      if (arsip.error) throw arsip.error;
      const mati = new Set(arsip.data.map((p) => p.id));
      return { akun: akun.map((a) => ({ ...a, nonaktif: mati.has(a.id) })), total: count ?? 0 };
    },
  });

/** Semua guru, untuk pilihan wali kelas dan pengampu pelajaran. */
export const daftarGuruQuery = queryOptions({
  queryKey: ["admin", "guru"],
  queryFn: async () => (await ambilSemua((dari, sampai) => rpcAkun("", "guru").range(dari, sampai))) as Akun[],
});

export type Kelas = {
  jurusan_id: string | null;
  id: string;
  nama: string;
  tahun_ajaran: string;
  wali_kelas_id: string | null;
  wali_nama: string | null;
  jumlah_murid: number;
};

export const daftarKelasQuery = queryOptions({
  queryKey: ["admin", "kelas"],
  queryFn: async (): Promise<Kelas[]> => {
    const data = await ambilSemua((dari, sampai) =>
      supabase
        .from("kelas")
        .select(
          "id, nama, tahun_ajaran, wali_kelas_id, jurusan_id, wali:profiles!kelas_wali_kelas_id_fkey(nama_lengkap), murid(count)",
        )
        .order("tahun_ajaran", { ascending: false })
        .order("nama")
        .order("id")
        .range(dari, sampai),
    );
    return data.map((k) => ({
      id: k.id,
      nama: k.nama,
      tahun_ajaran: k.tahun_ajaran,
      wali_kelas_id: k.wali_kelas_id,
      jurusan_id: k.jurusan_id,
      wali_nama: satu(k.wali)?.nama_lengkap ?? null,
      jumlah_murid: satu(k.murid as unknown as { count: number }[])?.count ?? 0,
    }));
  },
});

export type Pelajaran = {
  id: string;
  nama: string;
  kelas_id: string;
  guru_id: string | null;
  kelas_nama: string;
  guru_nama: string | null;
};

export const daftarPelajaranQuery = queryOptions({
  queryKey: ["admin", "pelajaran"],
  queryFn: async (): Promise<Pelajaran[]> => {
    const data = await ambilSemua((dari, sampai) =>
      supabase
        .from("pelajaran")
        .select("id, nama, kelas_id, guru_id, kelas(nama, tahun_ajaran), guru:profiles!pelajaran_guru_id_fkey(nama_lengkap)")
        .order("nama")
        .order("id")
        .range(dari, sampai),
    );
    return data.map((p) => {
      const k = satu(p.kelas);
      return {
        id: p.id,
        nama: p.nama,
        kelas_id: p.kelas_id,
        guru_id: p.guru_id,
        kelas_nama: k ? `${k.nama} · ${k.tahun_ajaran}` : "-",
        guru_nama: satu(p.guru)?.nama_lengkap ?? null,
      };
    });
  },
});

/** Pesan ramah untuk galat database yang umum. */
export function pesanDb(error: { code?: string } | null, duplikat: string): string {
  if (error?.code === "23505") return duplikat;
  return "Gagal menyimpan. Coba lagi.";
}

/** 23503 / 23001: masih dirujuk sesi absensi. */
export function pesanHapus(error: { code?: string }, apa: string): string {
  if (error.code === "23503" || error.code === "23001")
    return `${apa} sudah punya sesi absensi, jadi tidak bisa dihapus agar riwayatnya tetap utuh.`;
  return `${apa} gagal dihapus.`;
}
