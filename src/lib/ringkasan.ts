import { supabase } from "@/integrations/supabase/client";
import { DAFTAR_STATUS, ringkasStatus, type StatusHadir } from "./absensi";

/** Total per status dihitung di database; murid tanpa catatan bernilai 0. */
export async function ringkasanAbsensi(muridIds: string[]) {
  const { data, error } = await supabase.rpc("ringkasan_absensi", {
    _murid_ids: muridIds,
  });
  if (error) throw error;
  const baris = data as ({ murid_id: string } & Record<StatusHadir, number>)[];
  return (id: string): Record<StatusHadir, number> => {
    const b = baris.find((x) => x.murid_id === id);
    // Mengikuti DAFTAR_STATUS agar status baru tidak hilang diam-diam dari total.
    const hasil = ringkasStatus([]);
    if (b) for (const s of DAFTAR_STATUS) hasil[s] = b[s];
    return hasil;
  };
}
