import { useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

// Tanpa realtime: ribuan koneksi terbuka melebihi batas server. Dicek saat aplikasi dibuka lagi.
const KUNCI = "gakko:pengumuman-dilihat";

// Error JavaScript yang tidak tertangani dikirim ke tabel log_galat, maksimal 5 per sesi.
function useLaporGalat() {
  useEffect(() => {
    let sisa = 5;
    const kirim = (pesan: unknown) => {
      if (sisa-- <= 0) return;
      void (supabase.rpc as any)
        .call(supabase, "catat_galat", { _pesan: String(pesan), _jalur: location.pathname })
        .then(() => {}, () => {});
    };
    const galat = (e: ErrorEvent) => kirim(e.message);
    const janji = (e: PromiseRejectionEvent) => kirim(e.reason?.message ?? e.reason);
    window.addEventListener("error", galat);
    window.addEventListener("unhandledrejection", janji);
    return () => {
      window.removeEventListener("error", galat);
      window.removeEventListener("unhandledrejection", janji);
    };
  }, []);
}

export function PantauPengumuman() {
  const qc = useQueryClient();
  useLaporGalat();
  const { data } = useQuery({
    queryKey: ["pengumuman-terbaru"],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("pengumuman")
        .select("judul, dibuat_pada")
        .order("dibuat_pada", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (error) throw error;
      return data as { judul: string; dibuat_pada: string } | null;
    },
    staleTime: 60_000,
    refetchOnWindowFocus: true,
    retry: false,
  });

  useEffect(() => {
    if (!data) return;
    try {
      const lama = localStorage.getItem(KUNCI);
      if (lama === data.dibuat_pada) return;
      localStorage.setItem(KUNCI, data.dibuat_pada);
      if (!lama || data.dibuat_pada < lama) return;
    } catch {
      return;
    }
    void qc.invalidateQueries({ queryKey: ["pengumuman"] });
    toast.info(`Pengumuman baru: ${data.judul}`);
  }, [data, qc]);
  return null;
}