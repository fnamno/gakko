import { useEffect, useState } from "react";
import { useTampilan } from "@/lib/tampilan";

export function KartuSambutan({ nama, peran, induk }: { nama: string; peran?: string | undefined; induk?: string | undefined }) {
  const latar = useTampilan("latar-kartu");
  const posisi = useTampilan("posisi-kartu") ?? "50% 50%";
  const [kini, setKini] = useState<Date | null>(null);
  useEffect(() => {
    setKini(new Date());
    const t = setInterval(() => setKini(new Date()), 1000);
    return () => clearInterval(t);
  }, []);
  return (
    <div
      className="relative flex aspect-[2/1] min-h-52 w-full flex-col justify-between overflow-hidden rounded-[2rem] bg-hero bg-cover bg-center p-6 text-white shadow-card"
      style={latar ? { backgroundImage: `url("${latar}")`, backgroundPosition: posisi } : undefined}
    >
      <div className="absolute inset-0 bg-gradient-to-br from-black/60 via-black/20 to-black/50" aria-hidden="true" />
      <div className="relative">
        <p className="text-sm font-medium">Halo, selamat datang</p>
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
