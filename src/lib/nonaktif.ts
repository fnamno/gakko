import type { QueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

/** Apakah akun diarsipkan. Galat tidak mengunci pengguna: data tetap dijaga RLS. */
export function akunNonaktif(qc: QueryClient, userId: string) {
  return qc
    .fetchQuery({
      queryKey: ["nonaktif", userId],
      staleTime: 60_000,
      retry: false,
      queryFn: async () => {
        const { data, error } = await supabase.from("profiles").select("nonaktif").eq("id", userId).single();
        if (error) throw error;
        return data.nonaktif;
      },
    })
    .catch(() => false);
}
