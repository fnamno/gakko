import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

/**
 * Hanya di server, dengan klien service_role. Admin boleh mereset siapa saja. Wali kelas hanya murid
 * di kelasnya, dan hanya akun yang perannya murid saja (agar tidak bisa mengambil alih akun berperan lain).
 */
export async function bolehResetSandi(
  admin: SupabaseClient<Database>,
  pemanggil: string,
  pemanggilAdmin: boolean,
  target: string,
): Promise<boolean> {
  if (pemanggilAdmin) return true;
  const murid = await admin
    .from("murid")
    .select("kelas!inner(wali_kelas_id)")
    .eq("profile_id", target)
    .eq("kelas.wali_kelas_id", pemanggil);
  if (murid.error || !murid.data.length) return false;
  const peran = await admin
    .from("user_roles")
    .select("role")
    .eq("user_id", target);
  return !peran.error && peran.data.every((p) => p.role === "murid");
}
