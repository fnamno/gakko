import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PRASETEL, rentangPrasetel, type Rentang } from "@/lib/rentang";

export function PilihRentang({
  rentang,
  atur,
}: {
  rentang: Rentang;
  atur: (r: Rentang) => void;
}) {
  const { awal, akhir } = rentang;
  return (
    <>
      <div
        className="grid grid-cols-3 gap-2"
        role="group"
        aria-label="Rentang cepat"
      >
        {PRASETEL.map((p) => {
          const r = rentangPrasetel(p);
          const aktif = r.awal === awal && r.akhir === akhir;
          return (
            <Button
              key={p}
              type="button"
              size="sm"
              variant={aktif ? "default" : "outline"}
              aria-pressed={aktif}
              onClick={() => atur(r)}
            >
              {p}
            </Button>
          );
        })}
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div className="min-w-0 space-y-1">
          <Label htmlFor="rekap-awal">Dari</Label>
          <Input
            id="rekap-awal"
            type="date"
            className="px-2 text-sm"
            value={awal}
            onChange={(e) =>
              e.target.value && atur({ awal: e.target.value, akhir })
            }
          />
        </div>
        <div className="min-w-0 space-y-1">
          <Label htmlFor="rekap-akhir">Sampai</Label>
          <Input
            id="rekap-akhir"
            type="date"
            className="px-2 text-sm"
            value={akhir}
            onChange={(e) =>
              e.target.value && atur({ awal, akhir: e.target.value })
            }
          />
        </div>
      </div>
    </>
  );
}
