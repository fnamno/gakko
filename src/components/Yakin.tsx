import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export type Pertanyaan = { keterangan: string; lanjut: () => void } | null;

export function Yakin({
  tanya,
  tutup,
}: {
  tanya: Pertanyaan;
  tutup: () => void;
}) {
  return (
    <Dialog open={!!tanya} onOpenChange={(o) => !o && tutup()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Anda yakin?</DialogTitle>
          <DialogDescription>{tanya?.keterangan}</DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-2 gap-2">
          <Button
            type="button"
            variant="outline"
            className="h-12"
            onClick={tutup}
          >
            Batal
          </Button>
          <Button
            type="button"
            className="h-12"
            onClick={() => {
              tanya?.lanjut();
              tutup();
            }}
          >
            Ya, lanjutkan
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
