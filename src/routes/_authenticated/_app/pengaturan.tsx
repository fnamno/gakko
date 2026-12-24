import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { Moon, Sun } from "lucide-react";
import { HeaderHalaman } from "@/components/HeaderHalaman";
import { Perizinan } from "@/components/Perizinan";
import { Button } from "@/components/ui/button";
import { kecilkan, simpanTampilan, useTampilan, type Kunci } from "@/lib/tampilan";

export const Route = createFileRoute("/_authenticated/_app/pengaturan")({ component: Pengaturan });

function PilihFoto({ kunci, judul }: { kunci: Kunci; judul: string }) {
  const nilai = useTampilan(kunci);
  async function pilih(input: HTMLInputElement) {
    const file = input.files?.[0];
    if (!file) return;
    try {
      simpanTampilan(kunci, await kecilkan(file));
      toast.success("Latar diganti.");
    } catch {
      toast.error("Foto tidak bisa dipakai. Coba foto lain yang lebih kecil.");
    }
    input.value = "";
  }
  return (
    <div className="space-y-3 rounded-3xl border bg-card p-4">
      <h2 className="font-bold">{judul}</h2>
      {nilai && <img src={nilai} alt="" className="h-32 w-full rounded-2xl object-cover" />}
      <input type="file" accept="image/*" aria-label={judul} onChange={(e) => pilih(e.currentTarget)} className="w-full" />
      {nilai && <Button variant="outline" onClick={() => simpanTampilan(kunci, null)}>Pakai latar bawaan</Button>}
    </div>
  );
}

const WARNA = [["Bawaan", null], ["Biru", "250"], ["Hijau", "150"], ["Toska", "195"], ["Ungu", "305"], ["Merah", "25"], ["Jingga", "55"], ["Merah muda", "350"]] as const;

function GeserGambar() {
  const latar = useTampilan("latar-kartu");
  const [x = 50, y = 50] = (useTampilan("posisi-kartu") ?? "50% 50%").split(" ").map(parseFloat);
  if (!latar) return null;
  const batas = (n: number) => Math.min(100, Math.max(0, Math.round(n)));
  const atur = (a: number, b: number) => simpanTampilan("posisi-kartu", `${batas(a)}% ${batas(b)}%`);
  return (
    <div className="space-y-2 rounded-3xl border bg-card p-4">
      <h2 className="font-bold">Geser posisi gambar</h2>
      <div
        className="aspect-[8/5] w-full cursor-move touch-none rounded-2xl bg-cover"
        style={{ backgroundImage: `url("${latar}")`, backgroundPosition: `${x}% ${y}%` }}
        onPointerDown={(e) => e.currentTarget.setPointerCapture(e.pointerId)}
        onPointerMove={(e) => {
          if (e.currentTarget.hasPointerCapture(e.pointerId)) atur(x - e.movementX / 2, y - e.movementY / 2);
        }}
      />
      <label className="block text-sm">Kiri-kanan<input type="range" className="w-full" value={x} onChange={(e) => atur(Number(e.target.value), y)} /></label>
      <label className="block text-sm">Atas-bawah<input type="range" className="w-full" value={y} onChange={(e) => atur(x, Number(e.target.value))} /></label>
    </div>
  );
}

function Pengaturan() {
  const warna = useTampilan("warna");
  const tema = useTampilan("tema") ?? "terang";
  return (
    <main>
      <HeaderHalaman judul="Pengaturan" />
      <section className="mx-auto max-w-2xl space-y-4 px-4">
        <div className="grid grid-cols-2 gap-3" role="group" aria-label="Tema">
          {([["terang", "Terang", Sun], ["gelap", "Gelap", Moon]] as const).map(([v, label, Ikon]) => (
            <Button key={v} variant={tema === v ? "default" : "outline"} aria-pressed={tema === v} className="h-14 rounded-2xl" onClick={() => simpanTampilan("tema", v)}>
              <Ikon /> {label}
            </Button>
          ))}
        </div>
        <PilihFoto kunci="latar-kartu" judul="Latar kartu sambutan" />
        <GeserGambar />
        <div className="space-y-3 rounded-3xl border bg-card p-4">
          <h2 className="font-bold">Warna utama</h2>
          <div className="flex flex-wrap gap-2">
            {WARNA.map(([nama, h]) => (
              <button key={nama} type="button" aria-label={nama} title={nama} aria-pressed={warna === h} onClick={() => simpanTampilan("warna", h)}
                className="size-12 rounded-full border-4 border-card aria-pressed:outline aria-pressed:outline-2 aria-pressed:outline-foreground"
                style={{ background: `oklch(0.55 0.18 ${h ?? 277})` }} />
            ))}
          </div>
        </div>
        <Perizinan />
      </section>
    </main>
  );
}
