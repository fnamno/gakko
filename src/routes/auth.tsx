import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import { keEmailLogin } from "@/lib/akun";
import { buatAdminPertama } from "@/lib/admin-pertama.functions";
import { Logo } from "@/components/Logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { motion } from "framer-motion";
import { ArrowRight, Eye, EyeOff, LoaderCircle, School } from "lucide-react";
import { PesanGalat } from "@/components/PesanGalat";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Masuk — GAKKO" },
      { name: "description", content: "Masuk ke GAKKO dengan nomor induk dan kata sandi Anda." },
      { property: "og:title", content: "Masuk — GAKKO" },
      { property: "og:description", content: "Masuk ke GAKKO dengan nomor induk dan kata sandi Anda." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<"masuk" | "admin">("masuk");

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) navigate({ to: "/beranda", replace: true });
    });
  }, [navigate]);

  const adminQuery = useQuery({
    queryKey: ["admin-sudah-ada"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("admin_sudah_ada");
      if (error) throw error;
      return data;
    },
  });
  const belumAdaAdmin = adminQuery.data === false;

  return (
    <main className="flex min-h-dvh flex-col bg-background">
      <header className="auth-band relative overflow-hidden px-6 pb-10 pt-10 text-brand-deep-foreground sm:pb-12">
        <div aria-hidden="true" className="motif-seigaiha pointer-events-none absolute inset-0 opacity-15" />
        <div className="auth-form relative mx-auto">
          <Logo terang />
          <div className="mt-9 flex items-center gap-2 text-sm font-semibold text-brand-deep-foreground/80"><School className="size-4" /> Absensi digital sekolah</div>
          <h1 className="mt-3 text-3xl font-extrabold leading-tight">{mode === "masuk" ? "Selamat datang 👋" : "Siapkan admin sekolah"}</h1>
          <p className="mt-3 text-base text-brand-deep-foreground/80">{mode === "masuk" ? "Masuk dengan nomor induk dan kata sandi dari sekolah." : "Akun ini dibuat sekali saja untuk mengelola GAKKO."}</p>
        </div>
      </header>
      <motion.section initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }} className="auth-form mx-auto w-full px-6 py-8 sm:py-10">
        <h2 className="mb-6 text-xl font-extrabold">{mode === "masuk" ? "Masuk ke akun Anda" : "Akun admin pertama"}</h2>
        {mode === "masuk" ? <FormMasuk onBerhasil={() => navigate({ to: "/beranda", replace: true })} /> : <FormAdminPertama onSelesai={() => setMode("masuk")} />}
        {belumAdaAdmin && <div className="mt-5 text-center">
          <Button type="button" variant="link" className="h-auto min-h-11 whitespace-normal text-sm" onClick={() => setMode(mode === "masuk" ? "admin" : "masuk")}>
            {mode === "masuk" ? "Belum ada admin? Buat akun admin pertama" : "Kembali ke layar masuk"}
          </Button>
        </div>}
        <div className="mt-8 flex justify-center border-t pt-6">
          <img src="/tim/tmagics-transparan.webp" alt="tMagics" className="h-10 w-auto dark:hidden" />
          {/* Tulisan asli berwarna gelap, jadi tema gelap memakai versi bertulisan putih. */}
          <img src="/tim/tmagics-transparan-gelap.webp" alt="tMagics" className="hidden h-10 w-auto dark:block" />
        </div>
      </motion.section>
    </main>
  );
}

function InputSandi({ id, autoComplete, value, onChange }: { id: string; autoComplete: string; value: string; onChange: (nilai: string) => void }) {
  const [lihat, setLihat] = useState(false);
  return (
    <div className="relative">
      <Input
        id={id}
        type={lihat ? "text" : "password"}
        autoComplete={autoComplete}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required
        className="h-12 pr-12"
      />
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label={lihat ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
        aria-pressed={lihat}
        onClick={() => setLihat(!lihat)}
        className="absolute right-1 top-1/2 size-10 -translate-y-1/2 rounded-lg text-muted-foreground"
      >
        {lihat ? <EyeOff /> : <Eye />}
      </Button>
    </div>
  );
}

function FormMasuk({ onBerhasil }: { onBerhasil: () => void }) {
  const [nomor, setNomor] = useState("");
  const [sandi, setSandi] = useState("");
  const [memuat, setMemuat] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);

  async function kirim(e: FormEvent) {
    e.preventDefault();
    setGalat(null);
    setMemuat(true);
    const { error } = await supabase.auth.signInWithPassword({
      email: keEmailLogin(nomor),
      password: sandi,
    });
    setMemuat(false);
    if (error) {
      setGalat("Nomor induk atau kata sandi salah.");
      return;
    }
    onBerhasil();
  }

  return (
    <form onSubmit={kirim} className="space-y-5">
      <div className="space-y-2">
        <Label htmlFor="nomor">Nomor induk</Label>
        <Input
          id="nomor"
          inputMode="text"
          autoComplete="username"
          placeholder="Contoh: 2024001"
          value={nomor}
          onChange={(e) => setNomor(e.target.value)}
          required
          className="h-12"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="sandi">Kata sandi</Label>
        <InputSandi id="sandi" autoComplete="current-password" value={sandi} onChange={setSandi} />
      </div>
      {galat && (
        <PesanGalat>{galat}</PesanGalat>
      )}
      <Button type="submit" size="lg" className="h-12 w-full text-base" disabled={memuat}>
        {memuat ? <><LoaderCircle className="animate-spin" /> Memeriksa…</> : <>Masuk <ArrowRight /></>}
      </Button>
      <p className="text-center text-xs text-muted-foreground">
        Lupa kata sandi? Hubungi admin sekolah.
      </p>
    </form>
  );
}

function FormAdminPertama({ onSelesai }: { onSelesai: () => void }) {
  const queryClient = useQueryClient();
  const buat = useServerFn(buatAdminPertama);
  const [nama, setNama] = useState("");
  const [nomor, setNomor] = useState("");
  const [sandi, setSandi] = useState("");
  const [memuat, setMemuat] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);

  async function kirim(e: FormEvent) {
    e.preventDefault();
    setGalat(null);
    if (sandi.length < 8) {
      setGalat("Kata sandi minimal 8 karakter.");
      return;
    }
    setMemuat(true);
    try {
      const hasil = await buat({ data: { nama_lengkap: nama, nomor_induk: nomor, sandi } });
      if (!hasil.ok) {
        setGalat(hasil.pesan);
        return;
      }
      toast.success(`Admin dibuat. Masuk dengan nomor induk ${hasil.nomor_induk}.`);
      await queryClient.invalidateQueries({ queryKey: ["admin-sudah-ada"] });
      onSelesai();
    } catch {
      setGalat("Periksa isian: nama minimal 2 huruf, nomor induk minimal 3 karakter.");
    } finally {
      setMemuat(false);
    }
  }

  return (
    <form onSubmit={kirim} className="space-y-5">
      <div className="space-y-2">
        <Label htmlFor="nama">Nama lengkap</Label>
        <Input id="nama" value={nama} onChange={(e) => setNama(e.target.value)} required className="h-12" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="nomor-admin">Nomor induk</Label>
        <Input
          id="nomor-admin"
          autoComplete="username"
          value={nomor}
          onChange={(e) => setNomor(e.target.value)}
          required
          className="h-12"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="sandi-admin">Kata sandi</Label>
        <InputSandi id="sandi-admin" autoComplete="new-password" value={sandi} onChange={setSandi} />
        <p className="text-xs text-muted-foreground">Minimal 8 karakter.</p>
      </div>
      {galat && (
        <PesanGalat>{galat}</PesanGalat>
      )}
      <Button type="submit" size="lg" className="h-12 w-full text-base" disabled={memuat}>
        {memuat ? <><LoaderCircle className="animate-spin" /> Membuat akun…</> : "Buat akun admin"}
      </Button>
    </form>
  );
}
