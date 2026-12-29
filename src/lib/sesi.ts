import type { QueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Peran } from "@/lib/akun";

/**
 * Pengguna yang sudah diverifikasi, di-cache 1 menit agar pindah menu tidak menunggu jaringan.
 * getSession() lokal, jadi keluar atau ganti akun langsung terasa. Akses data tetap dijaga RLS.
 */
export async function penggunaMasuk(qc: QueryClient) {
  const { data } = await supabase.auth.getSession();
  if (!data.session) return null;
  // Saat offline verifikasi ke server mustahil; jangan lempar ke halaman masuk. Data tetap dijaga RLS.
  if (typeof navigator !== "undefined" && navigator.onLine === false) return data.session.user;
  return qc
    .fetchQuery({
      queryKey: ["sesi", data.session.user.id],
      staleTime: 60_000,
      retry: false,
      queryFn: async () => {
        const { data, error } = await supabase.auth.getUser();
        if (error || !data.user) throw error ?? new Error("Belum masuk.");
        return data.user;
      },
    })
    .catch(() => null);
}

/** Cek peran untuk penjaga halaman, di-cache 5 menit. Galat dianggap tidak punya peran dan tidak di-cache. */
export function punyaPeran(qc: QueryClient, userId: string, peran: Peran) {
  return qc
    .fetchQuery({
      queryKey: ["peran", userId, peran],
      staleTime: 5 * 60_000,
      retry: false,
      queryFn: async () => {
        const { data, error } = await supabase.rpc("has_role", {
          _user_id: userId,
          _role: peran,
        });
        if (error) throw error;
        return !!data;
      },
    })
    .catch(() => false);
}
