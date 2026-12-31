import { useState } from "react";
import { Users } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

const DISCORD = "https://discord.gg/QtTuZyf3k";
const ANGGOTA = [
  { foto: "/tim/namnooo.webp", nama: "namnooo", peran: ["Developer", "CEO tMagics"] },
  { foto: "/tim/imsmouth.webp", nama: "ImSmouth", peran: ["Developer", "Helps some issues and codes"] },
  { foto: "/tim/tim-tmagics.webp", nama: "tMagics Team", peran: ["Tester", "some helps for the app"] },
];

export function TimKami() {
  const [buka, setBuka] = useState(false);
  return (
    <Dialog open={buka} onOpenChange={setBuka}>
      <DialogTrigger asChild>
        <Button type="button" variant="outline" className="h-14 w-full rounded-2xl">
          <Users /> Meet the Team
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[85vh] overflow-y-auto text-center">
        <DialogHeader className="sr-only">
          <DialogTitle>Meet the Team</DialogTitle>
          <DialogDescription>Pembuat aplikasi GAKKO.</DialogDescription>
        </DialogHeader>

        <div className="flex flex-col items-center gap-3 pt-2">
          <img src="/icon-192.png" alt="GAKKO" width={80} height={80} className="size-20" />
          {/* Latar putih tetap: tulisan logonya gelap, tidak terbaca di tema gelap. */}
          <img src="/tim/tmagics.webp" alt="tMagics" className="w-44 rounded-2xl bg-white p-2" />
        </div>

        <ul className="space-y-3">
          {ANGGOTA.map((a) => (
            <li key={a.nama} className="flex items-center gap-4 rounded-2xl border bg-card p-3 text-left shadow-soft">
              <img src={a.foto} alt="" width={64} height={64} className="size-16 shrink-0 rounded-full border object-cover" />
              <div className="min-w-0">
                <p className="break-words font-extrabold">{a.nama}</p>
                <ul className="text-sm text-muted-foreground">
                  {a.peran.map((p) => (
                    <li key={p}>• {p}</li>
                  ))}
                </ul>
              </div>
            </li>
          ))}
        </ul>

        <div className="flex flex-col items-center gap-2">
          <p className="font-semibold">Join with our community:</p>
          <a
            href={DISCORD}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Discord tMagics"
            className="grid size-14 place-items-center rounded-2xl bg-[#5865F2] shadow-soft transition-transform active:scale-95"
          >
            <img src="/tim/discord.svg" alt="" width={32} height={32} />
          </a>
        </div>

        <p className="text-sm text-muted-foreground">Terima Kasih telah menggunakan Aplikasi buatan kami.❤️</p>
      </DialogContent>
    </Dialog>
  );
}
