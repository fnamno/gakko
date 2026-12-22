import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { peranUtama, type Peran } from "./akun";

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
};

export const daftarAkunQuery = queryOptions({
  queryKey: ["admin", "akun"],
  queryFn: async (): Promise<Akun[]> => {
    const [prof, roles] = await Promise.all([
      supabase
        .from("profiles")
        .select("id, nama_lengkap, nomor_induk, murid!murid_profile_id_fkey(id, kelas_id, kelas(nama))")
        .order("nama_lengkap"),
      supabase.from("user_roles").select("user_id, role"),
    ]);
    if (prof.error) throw prof.error;
    if (roles.error) throw roles.error;
    const peranPer = new Map<string, Peran[]>();
    for (const r of roles.data) {
      peranPer.set(r.user_id, [...(peranPer.get(r.user_id) ?? []), r.role as Peran]);
    }
    return prof.data.map((p) => {
      const m = satu(p.murid);
      return {
        id: p.id,
        nama_lengkap: p.nama_lengkap,
        nomor_induk: p.nomor_induk,
        peran: peranUtama(peranPer.get(p.id) ?? []),
        murid_id: m?.id ?? null,
        kelas_id: m?.kelas_id ?? null,
        kelas_nama: satu(m?.kelas)?.nama ?? null,
      };
    });
  },
});

export type Kelas = {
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
    const { data, error } = await supabase
      .from("kelas")
      .select(
        "id, nama, tahun_ajaran, wali_kelas_id, wali:profiles!kelas_wali_kelas_id_fkey(nama_lengkap), murid(count)",
      )
      .order("tahun_ajaran", { ascending: false })
      .order("nama");
    if (error) throw error;
    return data.map((k) => ({
      id: k.id,
      nama: k.nama,
      tahun_ajaran: k.tahun_ajaran,
      wali_kelas_id: k.wali_kelas_id,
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
    const { data, error } = await supabase
      .from("pelajaran")
      .select("id, nama, kelas_id, guru_id, kelas(nama, tahun_ajaran), guru:profiles!pelajaran_guru_id_fkey(nama_lengkap)")
      .order("nama");
    if (error) throw error;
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
