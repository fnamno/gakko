import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { Moon, Sun } from "lucide-react";
import { HeaderHalaman } from "@/components/HeaderHalaman";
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

function Pengaturan() {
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
        <PilihFoto kunci="latar-halaman" judul="Latar halaman" />
      </section>
    </main>
  );
}
