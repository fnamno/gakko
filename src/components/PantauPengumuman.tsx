import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

export function PantauPengumuman() {
  const qc = useQueryClient();
  useEffect(() => {
    const kanal = supabase
      .channel("pengumuman-baru")
      .on("postgres_changes", { event: "*", schema: "public", table: "pengumuman" }, (p) => {
        void qc.invalidateQueries({ queryKey: ["pengumuman"] });
        if (p.eventType !== "INSERT") return;
        const judul = String((p.new as { judul?: string }).judul ?? "");
        toast.info(`Pengumuman baru: ${judul}`);
        try {
          if (Notification.permission === "granted") new Notification("Pengumuman baru", { body: judul });
        } catch {
          // Android menolak new Notification(); toast di atas sudah tampil
        }
      })
      .subscribe();
    return () => void supabase.removeChannel(kanal);
  }, [qc]);
  return null;
}
