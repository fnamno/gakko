import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { peranUtama, type Peran } from "@/lib/akun";

export const akunSayaQuery = (userId: string) =>
  queryOptions({
    queryKey: ["akun-saya", userId],
    queryFn: async () => {
      const [profil, peran] = await Promise.all([
        supabase.from("profiles").select("nama_lengkap, nomor_induk").eq("id", userId).maybeSingle(),
        supabase.from("user_roles").select("role").eq("user_id", userId),
      ]);
      if (profil.error) throw profil.error;
      if (peran.error) throw peran.error;
      return {
        profil: profil.data,
        peran: peranUtama((peran.data ?? []).map((r) => r.role as Peran)),
      };
    },
  });
