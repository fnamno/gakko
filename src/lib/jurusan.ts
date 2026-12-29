import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export type Jurusan = { id: string; nama: string; singkatan: string };
export const TINGKAT = ["X", "XI", "XII"] as const;
export const POLA_SINGKATAN = /^[A-Z0-9-]{1,12}$/;

export const jurusanQuery = queryOptions({
  queryKey: ["admin", "jurusan"],
  queryFn: async (): Promise<Jurusan[]> => {
    const { data, error } = await supabase
      .from("jurusan")
      .select("id, nama, singkatan")
      .order("nama");
    if (error) throw error;
    return data;
  },
});

export const jurusanAktifQuery = queryOptions({
  queryKey: ["admin", "jurusan-aktif"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("pengaturan_sekolah")
      .select("jurusan_aktif")
      .single();
    if (error) throw error;
    return data.jurusan_aktif;
  },
});

/** "X TJKT 1", "X TJKT 2", …: memakai nomor terkecil yang belum dipakai pada tahun ajaran itu. */
export function namaKelasJurusan(
  tingkat: string,
  singkatan: string,
  namaTerpakai: string[],
) {
  const dipakai = new Set(
    namaTerpakai.map((n) => n.trim().replace(/\s+/g, " ").toLowerCase()),
  );
  for (let n = 1; ; n++) {
    const nama = `${tingkat} ${singkatan} ${n}`;
    if (!dipakai.has(nama.toLowerCase())) return nama;
  }
}
