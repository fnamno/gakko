import { Download, Share, SquarePlus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { pasangAplikasi, useStatusPasang } from "@/lib/pasang";

/** Ajakan memasang aplikasi. `lengkap` juga memberi petunjuk bila browser tidak menawarkan tombol. */
export function TombolPasang({ lengkap = false }: { lengkap?: boolean }) {
  const status = useStatusPasang();
  if (status === "terpasang" || (status === "manual" && !lengkap)) return null;

  return (
    <section
      className="space-y-2 rounded-3xl border bg-card p-4 shadow-card"
      aria-label="Pasang aplikasi"
    >
      <h2 className="font-bold">Pasang GAKKO di HP</h2>
      {status === "bisa-pasang" ? (
        <Button
          type="button"
          className="h-12 w-full"
          onClick={() => void pasangAplikasi()}
        >
          <Download /> Pasang aplikasi
        </Button>
      ) : status === "ios" ? (
        <ol className="space-y-2 text-sm">
          <li className="flex items-center gap-2">
            <Share className="size-5 shrink-0 text-primary" /> Di Safari, tekan
            tombol Bagikan.
          </li>
          <li className="flex items-center gap-2">
            <SquarePlus className="size-5 shrink-0 text-primary" /> Pilih
            “Tambahkan ke Layar Utama”, lalu “Tambah”.
          </li>
        </ol>
      ) : (
        <p className="text-sm text-muted-foreground">
          Buka menu browser (⋮), lalu pilih “Instal aplikasi” atau “Tambahkan ke
          layar utama”. Pilihan ini hanya muncul di alamat HTTPS atau localhost.
        </p>
      )}
    </section>
  );
}
