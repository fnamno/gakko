import { useEffect, useRef, type KeyboardEvent, type PointerEvent } from "react";
import { toast } from "sonner";

import { GambarLatar } from "@/components/GambarLatar";
import { Button } from "@/components/ui/button";
import { useLatar, type Sasaran } from "@/lib/latar";
import { kecilkan, simpanTampilan } from "@/lib/tampilan";

const batas = (n: number, min = 0, maks = 100) => Math.min(maks, Math.max(min, n));

function aturUlang(s: Sasaran) {
  simpanTampilan(`posisi-${s}`, null);
  simpanTampilan(`zoom-${s}`, null);
}

export function EditorLatar({ sasaran, judul }: { sasaran: Sasaran; judul: string }) {
  const latar = useLatar(sasaran, true);
  const { foto, x, y, zoom } = latar;
  const jari = useRef(new Map<number, { x: number; y: number }>());
  // Nilai terbaru disimpan di ref: gerakan jari lebih cepat daripada render.
  const kini = useRef({ x, y, zoom });
  if (jari.current.size === 0) kini.current = { x, y, zoom };

  async function pilih(input: HTMLInputElement) {
    const file = input.files?.[0];
    if (!file) return;
    try {
      simpanTampilan(`latar-${sasaran}`, await kecilkan(file));
      aturUlang(sasaran);
      toast.success("Latar diganti.");
    } catch {
      toast.error("Foto tidak bisa dipakai. Coba foto lain yang lebih kecil.");
    }
    input.value = "";
  }

  const jarak = () => {
    const [a, b] = [...jari.current.values()];
    return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
  };

  // Satu jari menggeser, dua jari memperbesar atau memperkecil.
  function gerak(e: PointerEvent<HTMLDivElement>) {
    const lama = jari.current.get(e.pointerId);
    if (!lama) return;
    const jarakLama = jarak();
    jari.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const n = kini.current;
    if (jari.current.size === 1) {
      const r = e.currentTarget.getBoundingClientRect();
      n.x = batas(n.x - ((e.clientX - lama.x) / r.width) * (100 / n.zoom));
      n.y = batas(n.y - ((e.clientY - lama.y) / r.height) * (100 / n.zoom));
      simpanTampilan(`posisi-${sasaran}`, `${n.x}% ${n.y}%`);
    } else if (jarakLama > 0) {
      n.zoom = batas(n.zoom * (jarak() / jarakLama), 1, 4);
      simpanTampilan(`zoom-${sasaran}`, String(n.zoom));
    }
  }

  const area = useRef<HTMLDivElement>(null);

  function perbesar(kali: number) {
    const n = kini.current;
    n.zoom = batas(n.zoom * kali, 1, 4);
    simpanTampilan(`zoom-${sasaran}`, String(n.zoom));
  }

  // Alternatif cubit untuk mouse. Listener manual karena onWheel React bersifat pasif.
  useEffect(() => {
    const el = area.current;
    if (!el) return;
    const roda = (e: WheelEvent) => {
      e.preventDefault();
      perbesar(e.deltaY < 0 ? 1.08 : 1 / 1.08);
    };
    el.addEventListener("wheel", roda, { passive: false });
    return () => el.removeEventListener("wheel", roda);
  }, [foto, sasaran]);

  // Alternatif keyboard: panah menggeser, + dan - memperbesar.
  function tombol(e: KeyboardEvent) {
    const arah: Record<string, [number, number]> = { ArrowLeft: [-3, 0], ArrowRight: [3, 0], ArrowUp: [0, -3], ArrowDown: [0, 3] };
    const geser = arah[e.key];
    if (geser) {
      const n = kini.current;
      n.x = batas(n.x + geser[0]);
      n.y = batas(n.y + geser[1]);
      simpanTampilan(`posisi-${sasaran}`, `${n.x}% ${n.y}%`);
    } else if (e.key === "+" || e.key === "=") perbesar(1.1);
    else if (e.key === "-") perbesar(1 / 1.1);
    else return;
    e.preventDefault();
  }

  const angkat = (e: PointerEvent<HTMLDivElement>) => void jari.current.delete(e.pointerId);

  return (
    <div className="space-y-3 rounded-3xl border bg-card p-4">
      <h2 className="font-bold">{judul}</h2>
      {foto && (
        <>
          <div
            ref={area}
            tabIndex={0}
            role="group"
            aria-label={`${judul}: atur posisi dan zoom`}
            onKeyDown={tombol}
            className={`relative w-full cursor-move touch-none select-none overflow-hidden ${sasaran === "kartu" ? "aspect-[2/1] rounded-2xl" : "aspect-[4/1] rounded-full"}`}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              jari.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
            }}
            onPointerMove={gerak}
            onPointerUp={angkat}
            onPointerCancel={angkat}
          >
            <GambarLatar {...latar} />
          </div>
          <p className="text-xs text-muted-foreground">Geser dengan satu jari, cubit dengan dua jari untuk zoom. Di komputer: roda mouse, tombol panah, + dan −.</p>
        </>
      )}
      <input type="file" accept="image/*" aria-label={judul} onChange={(e) => pilih(e.currentTarget)} className="w-full" />
      {foto && <Button variant="outline" onClick={() => { simpanTampilan(`latar-${sasaran}`, null); aturUlang(sasaran); }}>Pakai latar bawaan</Button>}
    </div>
  );
}
