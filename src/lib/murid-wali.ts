import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { ambilSemua } from "./ambil-semua";

const satu = <T>(x: T | T[] | null): T | null =>
  Array.isArray(x) ? (x[0] ?? null) : x;

/** Murid di kelas yang diwalikan pengguna saja. Server resetSandi memeriksa hal yang sama lagi. */
export const muridWaliQuery = (userId: string) =>
  queryOptions({
    queryKey: ["wali", "murid", userId],
    queryFn: async () => {
      const data = await ambilSemua((dari, sampai) =>
        supabase
          .from("murid")
          .select(
            "id, profile_id, profil:profiles!murid_profile_id_fkey(nama_lengkap, nomor_induk), kelas!inner(nama, wali_kelas_id)",
          )
          .eq("kelas.wali_kelas_id", userId)
          .order("id")
          .range(dari, sampai),
      );
      return data
        .map((m) => ({
          profil_id: m.profile_id,
          nama: satu(m.profil)?.nama_lengkap ?? "-",
          nomor_induk: String(satu(m.profil)?.nomor_induk ?? ""),
          kelas: satu(m.kelas)?.nama ?? "-",
        }))
        .sort(
          (a, b) =>
            a.kelas.localeCompare(b.kelas, "id") ||
            a.nama.localeCompare(b.nama, "id"),
        );
    },
  });
