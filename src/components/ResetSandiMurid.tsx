import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { resetSandi } from "@/lib/admin.functions";
import { sandiAcak } from "@/lib/sandi-acak";

export function ResetSandiMurid({
  murid,
  tutup,
}: {
  murid: { profil_id: string; nama: string } | null;
  tutup: () => void;
}) {
  const reset = useServerFn(resetSandi);
  // Sandi hanya hidup di state ini; hilang begitu dialog ditutup.
  const [sandi, setSandi] = useState("");
  const [sibuk, setSibuk] = useState(false);

  function selesai() {
    if (sibuk) return;
    setSandi("");
    tutup();
  }

  async function jalankan() {
    const baru = sandiAcak();
    setSibuk(true);
    try {
      const h = await reset({
        data: { user_id: murid!.profil_id, sandi: baru },
      });
      if (!h.ok) return void toast.error(h.pesan);
      setSandi(baru);
    } catch {
      toast.error("Kata sandi gagal direset.");
    } finally {
      setSibuk(false);
    }
  }

  return (
    <Dialog open={!!murid} onOpenChange={(o) => !o && selesai()}>
      <DialogContent onInteractOutside={(e) => e.preventDefault()}>
        <DialogHeader>
          <DialogTitle>Reset sandi {murid?.nama}</DialogTitle>
          <DialogDescription>
            {sandi
              ? "Berikan sandi ini kepada murid. Hanya tampil sekali."
              : "Sandi lama tidak bisa dipakai lagi setelah direset."}
          </DialogDescription>
        </DialogHeader>
        {sandi ? (
          <>
            <p className="select-all break-all rounded-xl border bg-muted p-4 text-center font-mono text-2xl font-bold">
              {sandi}
            </p>
            <p className="text-sm text-muted-foreground">
              Murid akan diminta membuat sandi baru saat masuk.
            </p>
            <Button type="button" onClick={selesai}>
              Sudah dicatat, tutup
            </Button>
          </>
        ) : (
          <Button
            type="button"
            variant="destructive"
            disabled={sibuk}
            onClick={jalankan}
          >
            {sibuk ? "Mereset…" : "Buat sandi baru"}
          </Button>
        )}
      </DialogContent>
    </Dialog>
  );
}
