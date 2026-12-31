import { createFileRoute, redirect } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";

import { Logo } from "@/components/Logo";
import { Button } from "@/components/ui/button";
import { useKeluar } from "@/hooks/use-keluar";
import { penggunaMasuk } from "@/lib/sesi";

export const Route = createFileRoute("/nonaktif")({
  ssr: false,
  head: () => ({ meta: [{ title: "Akun nonaktif — GAKKO" }] }),
  beforeLoad: async ({ context }) => {
    const user = await penggunaMasuk(context.queryClient);
    if (!user) throw redirect({ to: "/auth" });
    return { user };
  },
  component: NonaktifPage,
});

function NonaktifPage() {
  const { user } = Route.useRouteContext();
  const navigate = Route.useNavigate();
  const qc = useQueryClient();
  const keluar = useKeluar();

  async function cekLagi() {
    qc.removeQueries({ queryKey: ["nonaktif", user.id] });
    // Bila masih nonaktif, penjaga rute mengembalikan ke halaman ini.
    await navigate({ to: "/beranda" });
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center gap-5 px-4 py-8">
      <Logo />
      <div>
        <h1 className="text-2xl font-extrabold">Akun nonaktif</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Akun ini diarsipkan oleh sekolah. Hubungi admin bila menurutmu ini keliru.
        </p>
      </div>
      <Button className="h-12 w-full" onClick={keluar}>
        Keluar
      </Button>
      <Button variant="ghost" className="w-full" onClick={cekLagi}>
        Cek lagi
      </Button>
    </main>
  );
}
