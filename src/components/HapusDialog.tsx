import { useState } from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function HapusDialog({
  buka,
  judul,
  keterangan,
  onBatal,
  onHapus,
  labelAksi = "Hapus",
  konfirmasi,
}: {
  buka: boolean;
  judul: string;
  keterangan: string;
  onBatal: () => void;
  onHapus: () => void;
  labelAksi?: string;
  /** Bila diisi, teks ini harus diketik ulang sebelum tombol hapus aktif. */
  konfirmasi?: string;
}) {
  const [ketik, setKetik] = useState("");
  const batal = () => {
    setKetik("");
    onBatal();
  };
  return (
    <AlertDialog open={buka} onOpenChange={(b) => !b && batal()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{judul}</AlertDialogTitle>
          <AlertDialogDescription>{keterangan}</AlertDialogDescription>
        </AlertDialogHeader>
        {konfirmasi !== undefined && (
          <div className="space-y-2">
            <Label htmlFor="hapus-konfirmasi">Ketik “{konfirmasi}” untuk memastikan</Label>
            <Input id="hapus-konfirmasi" autoComplete="off" value={ketik} onChange={(e) => setKetik(e.target.value)} className="h-11" />
          </div>
        )}
        <AlertDialogFooter>
          <AlertDialogCancel>Batal</AlertDialogCancel>
          <AlertDialogAction
            className={buttonVariants({ variant: "destructive" })}
            disabled={konfirmasi !== undefined && ketik.trim() !== konfirmasi.trim()}
            onClick={() => {
              setKetik("");
              onHapus();
            }}
          >
            {labelAksi}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
