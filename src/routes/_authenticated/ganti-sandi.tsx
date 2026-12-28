import { useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { Logo } from "@/components/Logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useKeluar } from "@/hooks/use-keluar";
import { supabase } from "@/integrations/supabase/client";
import { SANDI_LEMAH } from "@/lib/akun";

export const Route = createFileRoute("/_authenticated/ganti-sandi")({
  head: () => ({ meta: [{ title: "Ganti kata sandi — GAKKO" }] }),
  component: GantiSandiPage,
});

function GantiSandiPage() {
  const { user } = Route.useRouteContext();
  const navigate = Route.useNavigate();
  const qc = useQueryClient();
  const keluar = useKeluar();
  const [sandi, setSandi] = useState("");
  const [ulang, setUlang] = useState("");
  const [sibuk, setSibuk] = useState(false);

  async function kirim(e: FormEvent) {
    e.preventDefault();
    if (sandi.length < 8)
      return void toast.error("Kata sandi minimal 8 karakter.");
    if (sandi !== ulang)
      return void toast.error("Ulangan kata sandi tidak sama.");
    setSibuk(true);
    try {
      const { error } = await supabase.auth.updateUser({ password: sandi });
      if (error?.code === "weak_password") return void toast.error(SANDI_LEMAH);
      // "same_password" tetap diteruskan: bisa jadi sandi sudah terganti pada percobaan sebelumnya.
      if (error && error.code !== "same_password")
        return void toast.error("Kata sandi gagal diganti. Coba lagi.");
      const selesai = await supabase.rpc("selesai_ganti_sandi");
      if (selesai.error)
        return void toast.error(
          "Sandi tersimpan, tetapi belum dikonfirmasi. Tekan Simpan lagi.",
        );
      if (!selesai.data)
        return void toast.error(
          "Gunakan kata sandi yang berbeda dari sandi awal.",
        );
      qc.removeQueries({ queryKey: ["wajib-sandi", user.id] });
      toast.success("Kata sandi berhasil diganti.");
      await navigate({ to: "/beranda", replace: true });
    } finally {
      setSibuk(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center gap-5 px-4 py-8">
      <Logo />
      <div>
        <h1 className="text-2xl font-extrabold">Buat kata sandi baru</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Sandi awal dibuat oleh sekolah. Ganti dengan sandi milikmu sebelum
          melanjutkan.
        </p>
      </div>
      <form onSubmit={kirim} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="sandi-baru">Kata sandi baru</Label>
          <Input
            id="sandi-baru"
            type="password"
            autoComplete="new-password"
            value={sandi}
            onChange={(e) => setSandi(e.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="sandi-ulang">Ulangi kata sandi baru</Label>
          <Input
            id="sandi-ulang"
            type="password"
            autoComplete="new-password"
            value={ulang}
            onChange={(e) => setUlang(e.target.value)}
          />
        </div>
        <Button type="submit" className="h-12 w-full" disabled={sibuk}>
          {sibuk ? "Menyimpan…" : "Simpan"}
        </Button>
        <Button
          type="button"
          variant="ghost"
          className="w-full"
          onClick={keluar}
        >
          Keluar
        </Button>
      </form>
    </main>
  );
}
