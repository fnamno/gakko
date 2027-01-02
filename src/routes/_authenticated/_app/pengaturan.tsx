import { createFileRoute } from "@tanstack/react-router";
import { LogOut, Moon, Sun } from "lucide-react";
import { HeaderHalaman } from "@/components/HeaderHalaman";
import { TimKami } from "@/components/TimKami";
import { PengaturanSekolah } from "@/components/PengaturanSekolah";
import { TombolPasang } from "@/components/TombolPasang";
import { Perizinan } from "@/components/Perizinan";
import { Button } from "@/components/ui/button";
import { useKeluar } from "@/hooks/use-keluar";
import { EditorLatar } from "@/components/EditorLatar";
import { Switch } from "@/components/ui/switch";
import { simpanTampilan, useTampilan } from "@/lib/tampilan";

export const Route = createFileRoute("/_authenticated/_app/pengaturan")({ component: Pengaturan });

function Pengaturan() {
  const tema = useTampilan("tema") ?? "terang";
  const keluar = useKeluar();
  const sama = useTampilan("samakan-latar") !== "tidak";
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
        <EditorLatar sasaran="kartu" judul="Latar kartu sambutan" />
        <label className="flex items-center justify-between gap-3 rounded-3xl border bg-card p-4 font-bold">
          Samakan latar kapsul dengan kartu
          <Switch checked={sama} onCheckedChange={(v) => simpanTampilan("samakan-latar", v ? null : "tidak")} />
        </label>
        {!sama && <EditorLatar sasaran="pulau" judul="Latar kapsul" />}
        <TombolPasang lengkap />
        <Perizinan />
        <PengaturanSekolah />
        <TimKami />
        <Button variant="ghost" onClick={keluar} className="h-14 w-full rounded-2xl bg-card text-base font-semibold text-destructive hover:text-destructive md:hidden">
          <LogOut /> Keluar
        </Button>
      </section>
    </main>
  );
}