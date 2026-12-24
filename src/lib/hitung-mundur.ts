import { useEffect, useState } from "react";

/** Sisa milidetik menuju `akhir`, diperbarui tiap detik. Hanya untuk tampilan. */
export function useSisaWaktu(akhir: number) {
  const [kini, setKini] = useState(Date.now);
  useEffect(() => {
    setKini(Date.now());
    const t = setInterval(() => setKini(Date.now()), 1000);
    return () => clearInterval(t);
  }, [akhir]);
  return Math.max(0, akhir - kini);
}

export function formatSisa(ms: number) {
  const d = Math.ceil(ms / 1000);
  const dua = (n: number) => String(n).padStart(2, "0");
  const jam = Math.floor(d / 3600);
  return `${jam ? `${jam}:` : ""}${dua(Math.floor((d % 3600) / 60))}:${dua(d % 60)}`;
}
