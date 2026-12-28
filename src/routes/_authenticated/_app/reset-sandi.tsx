import { useState } from "react";
import { createFileRoute, redirect } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";

import { HeaderHalaman } from "@/components/HeaderHalaman";
import { DaftarMemuat } from "@/components/HalamanMemuat";
import { Kosong } from "@/components/Kosong";
import { PesanGalat } from "@/components/PesanGalat";
import { ResetSandiMurid } from "@/components/ResetSandiMurid";
import { TabWali } from "@/components/TabWali";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { muridWaliQuery } from "@/lib/murid-wali";
import { kelasWaliQuery } from "@/lib/wali";

export const Route = createFileRoute("/_authenticated/_app/reset-sandi")({
  head: () => ({ meta: [{ title: "Reset sandi murid — GAKKO" }] }),
  beforeLoad: async ({ context }) => {
    const kelas = await context.queryClient
      .ensureQueryData(kelasWaliQuery(context.user.id))
      .catch(() => []);
    if (!kelas.length) throw redirect({ to: "/beranda" });
  },
  component: ResetSandiPage,
});

function ResetSandiPage() {
  const { user } = Route.useRouteContext();
  const q = useQuery(muridWaliQuery(user.id));
  const [cari, setCari] = useState("");
  const [pilih, setPilih] = useState<{
    profil_id: string;
    nama: string;
  } | null>(null);
  const kata = cari.trim().toLowerCase();
  const tampil = (q.data ?? []).filter(
    (m) => m.nama.toLowerCase().includes(kata) || m.nomor_induk.includes(kata),
  );

  return (
    <main>
      <HeaderHalaman judul="Wali kelas: reset sandi" />
      <div className="mx-auto max-w-2xl space-y-3 p-4 pb-28">
        <TabWali />
        <p className="text-sm text-muted-foreground">
          Hanya murid di kelas yang Anda walikan.
        </p>
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            aria-label="Cari murid"
            placeholder="Cari nama atau nomor induk"
            value={cari}
            onChange={(e) => setCari(e.target.value)}
            className="pl-10"
          />
        </div>
        {q.isError ? (
          <PesanGalat>Daftar murid gagal dimuat.</PesanGalat>
        ) : q.isPending ? (
          <DaftarMemuat />
        ) : tampil.length === 0 ? (
          <Kosong
            judul={kata ? "Tidak ada yang cocok" : "Belum ada murid"}
            keterangan={
              kata ? "Coba kata kunci lain." : "Kelas Anda belum punya murid."
            }
          />
        ) : (
          <ul className="divide-y overflow-hidden rounded-2xl border bg-card shadow-card">
            {tampil.map((m) => (
              <li
                key={m.profil_id}
                className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3"
              >
                <div className="min-w-0">
                  <p className="break-words font-semibold">{m.nama}</p>
                  <p className="text-sm text-muted-foreground">
                    {m.nomor_induk} · {m.kelas}
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  aria-label={`Reset sandi ${m.nama}`}
                  onClick={() => setPilih(m)}
                >
                  Reset
                </Button>
              </li>
            ))}
          </ul>
        )}
        <ResetSandiMurid murid={pilih} tutup={() => setPilih(null)} />
      </div>
    </main>
  );
}
