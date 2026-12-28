import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

/** Id kelas yang diwalikan pengguna; kosong bila bukan wali kelas. */
export const kelasWaliQuery = (userId: string) =>
  queryOptions({
    queryKey: ["wali", userId],
    staleTime: 5 * 60_000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("kelas")
        .select("id")
        .eq("wali_kelas_id", userId);
      if (error) throw error;
      return data.map((k) => k.id);
    },
  });
