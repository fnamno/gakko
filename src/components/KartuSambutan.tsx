import { useEffect, useState } from "react";
import { GambarLatar } from "@/components/GambarLatar";
import { useLatar } from "@/lib/latar";
import { sapaan } from "@/lib/sapaan";

export function KartuSambutan({ nama, peran, induk }: { nama: string; peran?: string | undefined; induk?: string | undefined }) {
  const latar = useLatar("kartu");
  const [kini, setKini] = useState<Date | null>(null);
  useEffect(() => {
    setKini(new Date());
    const t = setInterval(() => setKini(new Date()), 1000);
    return () => clearInterval(t);
  }, []);
  return (
    <div className="relative flex aspect-[2/1] min-h-52 w-full flex-col justify-between overflow-hidden rounded-[2rem] bg-hero p-6 text-white shadow-card">
      <GambarLatar {...latar} />
      <div className="absolute inset-0 bg-gradient-to-br from-black/45 via-black/10 to-black/40" aria-hidden="true" />
      <div className="relative">
        <p className="text-sm font-medium">{kini ? sapaan(kini.getHours()) : "Selamat datang"}</p>
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="break-words text-3xl font-extrabold">{nama}</h1>
          {peran && <span className="rounded-lg bg-accent px-2 py-0.5 text-xs font-bold text-accent-foreground">{peran}</span>}
        </div>
        {induk && <p className="text-sm">No. induk {induk}</p>}
      </div>
      <p className="relative min-h-6 text-sm tabular-nums">
        {kini?.toLocaleString("id-ID", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", second: "2-digit" })}
      </p>
    </div>
  );
}
