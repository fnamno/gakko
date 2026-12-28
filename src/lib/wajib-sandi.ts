import type { QueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

/** Apakah pengguna masih wajib ganti sandi. Galat (mis. migrasi belum jalan) tidak mengunci pengguna. */
export function wajibGantiSandi(qc: QueryClient, userId: string) {
  return qc
    .fetchQuery({
      queryKey: ["wajib-sandi", userId],
      staleTime: 60_000,
      retry: false,
      queryFn: async () => {
        const { data, error } = await supabase
          .from("profiles")
          .select("harus_ganti_sandi")
          .eq("id", userId)
          .single();
        if (error) throw error;
        return data.harus_ganti_sandi;
      },
    })
    .catch(() => false);
}
