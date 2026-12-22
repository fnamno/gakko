import { useMemo, useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Plus, Search } from "lucide-react";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import { daftarAkunQuery, daftarKelasQuery, type Akun, type Kelas } from "@/lib/admin-data";
import { buatAkun, resetSandi } from "@/lib/admin.functions";
import { SkemaAkunBaru, SkemaResetSandi, pesanGalat } from "@/lib/admin-skema";
import { LABEL_PERAN } from "@/lib/akun";
import { JudulHalaman, TombolTambah } from "@/components/JudulHalaman";
import { PesanGalat } from "@/components/PesanGalat";
import { motion } from "framer-motion";
import { muncul } from "@/lib/gerak";
import { Kosong } from "@/components/Kosong";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export const Route = createFileRoute("/_authenticated/_app/admin/akun")({
  head: () => ({
    meta: [
      { title: "Kelola Akun — GAKKO" },
      { name: "description", content: "Admin membuat akun guru dan murid serta mereset kata sandi." },
      { property: "og:title", content: "Kelola Akun — GAKKO" },
      { property: "og:description", content: "Admin membuat akun guru dan murid serta mereset kata sandi." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(daftarAkunQuery),
      context.queryClient.ensureQueryData(daftarKelasQuery),
    ]),
  component: AkunPage,
});

type Filter = "semua" | "guru" | "murid" | "admin";
const FILTER: { v: Filter; label: string }[] = [
  { v: "semua", label: "Semua" },
  { v: "guru", label: "Guru" },
  { v: "murid", label: "Murid" },
  { v: "admin", label: "Admin" },
];

function AkunPage() {
  const { data: akun } = useSuspenseQuery(daftarAkunQuery);
  const { data: kelas } = useSuspenseQuery(daftarKelasQuery);
  const [filter, setFilter] = useState<Filter>("semua");
  const [cari, setCari] = useState("");
  const [tambahBuka, setTambahBuka] = useState(false);
  const [dipilih, setDipilih] = useState<Akun | null>(null);

  const tampil = useMemo(() => {
    const q = cari.trim().toLowerCase();
    return akun.filter(
      (a) =>
        (filter === "semua" || a.peran === filter) &&
        (!q || a.nama_lengkap.toLowerCase().includes(q) || a.nomor_induk.includes(q)),
    );
  }, [akun, filter, cari]);

  return (
    <div className="space-y-4">
      <JudulHalaman judul="Akun" keterangan="Guru, murid, dan admin sekolah" aksi={<TombolTambah label="Tambah akun" onClick={() => setTambahBuka(true)} />} />
      <div className="md:hidden"><TombolTambah label="Tambah akun" onClick={() => setTambahBuka(true)} /></div>

      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder="Cari nama atau nomor induk"
          value={cari}
          onChange={(e) => setCari(e.target.value)}
          className="h-11 pl-9"
          aria-label="Cari akun"
        />
      </div>

      <div className="flex gap-2 " role="tablist">
        {FILTER.map((f) => (
          <Button
            key={f.v}
            type="button"
            role="tab"
            aria-selected={filter === f.v}
            onClick={() => setFilter(f.v)}
            className={`min-h-11 flex-1 rounded-xl border px-2 py-2 text-sm font-semibold transition-colors ${
              filter === f.v
                ? "border-primary bg-primary text-primary-foreground"
                : "bg-card text-muted-foreground"
            }`}
          >
            {f.label}
          </Button>
        ))}
      </div>

      {tampil.length === 0 ? (
        <Kosong judul="Belum ada akun" keterangan="Tekan “Tambah akun” untuk membuat akun guru atau murid." />
      ) : (
        <ul className="divide-y overflow-hidden rounded-2xl border bg-card shadow-card">
          {tampil.map((a) => (
            <motion.li {...muncul()} key={a.id}>
              <Button
                type="button"
                onClick={() => setDipilih(a)}
                variant="ghost" className="h-auto min-h-20 w-full justify-between whitespace-normal rounded-none px-4 py-4 text-left"
              >
                <div className="min-w-0">
                  <p className="break-words font-semibold">{a.nama_lengkap}</p>
                  <p className="text-sm text-muted-foreground">
                    {a.nomor_induk}
                    {a.peran === "murid" && ` · ${a.kelas_nama ?? "Tanpa kelas"}`}
                  </p>
                </div>
                {a.peran && (
                  <span className="shrink-0 rounded-full bg-secondary px-2.5 py-0.5 text-xs font-semibold text-secondary-foreground">
                    {LABEL_PERAN[a.peran]}
                  </span>
                )}
              </Button>
            </motion.li>
          ))}
        </ul>
      )}

      <TambahAkunDialog buka={tambahBuka} setBuka={setTambahBuka} kelas={kelas} />
      <DetailAkunDialog akun={dipilih} tutup={() => setDipilih(null)} kelas={kelas} />
    </div>
  );
}

function TambahAkunDialog({
  buka,
  setBuka,
  kelas,
}: {
  buka: boolean;
  setBuka: (b: boolean) => void;
  kelas: Kelas[];
}) {
  const queryClient = useQueryClient();
  const buat = useServerFn(buatAkun);
  const [peran, setPeran] = useState<"guru" | "murid" | "orang_tua">("murid");
  const [anak, setAnak] = useState("");
  const [nama, setNama] = useState("");
  const [nomor, setNomor] = useState("");
  const [sandi, setSandi] = useState("");
  const [kelasId, setKelasId] = useState("");
  const [memuat, setMemuat] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);

  function bersihkan() {
    setNama("");
    setNomor("");
    setSandi("");
    setGalat(null);
  }

  async function kirim(e: FormEvent) {
    e.preventDefault();
    const isian = {
      nama_lengkap: nama,
      nomor_induk: nomor,
      sandi,
      peran,
      nomor_induk_anak: peran === "orang_tua" ? anak : undefined,
      kelas_id: peran === "murid" && kelasId ? kelasId : null,
    };
    const cek = SkemaAkunBaru.safeParse(isian);
    if (!cek.success) {
      setGalat(pesanGalat(cek.error));
      return;
    }
    setGalat(null);
    setMemuat(true);
    try {
      const hasil = await buat({ data: isian });
      if (!hasil.ok) {
        setGalat(hasil.pesan);
        return;
      }
      toast.success(`Akun ${LABEL_PERAN[peran].toLowerCase()} ${nama} dibuat.`);
      await queryClient.invalidateQueries({ queryKey: ["admin"] });
      bersihkan();
      setBuka(false);
    } catch {
      setGalat("Akun tidak dapat dibuat. Coba lagi.");
    } finally {
      setMemuat(false);
    }
  }

  return (
    <Dialog open={buka} onOpenChange={setBuka}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Tambah akun</DialogTitle>
          <DialogDescription>Berikan nomor induk dan kata sandi awal kepada pemilik akun.</DialogDescription>
        </DialogHeader>
        <form onSubmit={kirim} className="space-y-4">
          <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Peran">
            {(["murid", "guru", "orang_tua"] as const).map((p) => (
              <Button
                key={p}
                type="button"
                role="radio"
                aria-checked={peran === p}
                onClick={() => setPeran(p)}
                className={`min-h-12 rounded-xl border px-3 py-2.5 text-sm font-semibold transition-colors ${
                  peran === p ? "border-primary bg-secondary text-secondary-foreground" : "text-muted-foreground"
                }`}
              >
                {LABEL_PERAN[p]}
              </Button>
            ))}
          </div>
          <div className="space-y-2">
            <Label htmlFor="akun-nama">Nama lengkap</Label>
            <Input id="akun-nama" value={nama} onChange={(e) => setNama(e.target.value)} className="h-11" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="akun-nomor">Nomor induk</Label>
            <Input id="akun-nomor" value={nomor} onChange={(e) => setNomor(e.target.value)} className="h-11" />
          </div>
          {peran === "orang_tua" && (
            <input className="min-h-12 w-full rounded-xl border bg-card px-3" aria-label="Nomor induk anak" placeholder="Nomor induk anak" value={anak} onChange={(e) => setAnak(e.target.value)} />
          )}
          {peran === "murid" && (
            <div className="space-y-2">
              <Label htmlFor="akun-kelas">Kelas</Label>
              {kelas.length === 0 ? (
                <p className="text-sm text-muted-foreground">Belum ada kelas. Buat kelas dulu di menu Kelas.</p>
              ) : (
                <NativeSelect id="akun-kelas" value={kelasId} onChange={(e) => setKelasId(e.target.value)}>
                  <option value="">Pilih kelas</option>
                  {kelas.map((k) => (
                    <option key={k.id} value={k.id}>
                      {k.nama} · {k.tahun_ajaran}
                    </option>
                  ))}
                </NativeSelect>
              )}
            </div>
          )}
          <div className="space-y-2">
            <Label htmlFor="akun-sandi">Kata sandi awal</Label>
            <Input
              id="akun-sandi"
              type="text"
              autoComplete="off"
              value={sandi}
              onChange={(e) => setSandi(e.target.value)}
              className="h-11"
            />
            <p className="text-xs text-muted-foreground">Minimal 8 karakter.</p>
          </div>
          {galat && (
            <PesanGalat>{galat}</PesanGalat>
          )}
          <Button type="submit" size="lg" className="h-11 w-full" disabled={memuat}>
            {memuat ? "Menyimpan…" : "Buat akun"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function DetailAkunDialog({
  akun,
  tutup,
  kelas,
}: {
  akun: Akun | null;
  tutup: () => void;
  kelas: Kelas[];
}) {
  return (
    <Dialog open={!!akun} onOpenChange={(b) => !b && tutup()}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        {akun && <DetailIsi key={akun.id} akun={akun} kelas={kelas} tutup={tutup} />}
      </DialogContent>
    </Dialog>
  );
}

function DetailIsi({ akun, kelas, tutup }: { akun: Akun; kelas: Kelas[]; tutup: () => void }) {
  const queryClient = useQueryClient();
  const reset = useServerFn(resetSandi);
  const [kelasId, setKelasId] = useState(akun.kelas_id ?? "");
  const [sandi, setSandi] = useState("");
  const [memuat, setMemuat] = useState<"kelas" | "sandi" | null>(null);
  const [galat, setGalat] = useState<string | null>(null);

  async function simpanKelas() {
    if (!akun.murid_id || !kelasId) return;
    setMemuat("kelas");
    const { error } = await supabase.from("murid").update({ kelas_id: kelasId }).eq("id", akun.murid_id);
    setMemuat(null);
    if (error) {
      toast.error("Kelas gagal diganti.");
      return;
    }
    toast.success("Kelas murid diperbarui.");
    await queryClient.invalidateQueries({ queryKey: ["admin"] });
    tutup();
  }

  async function gantiSandi(e: FormEvent) {
    e.preventDefault();
    const cek = SkemaResetSandi.safeParse({ user_id: akun.id, sandi });
    if (!cek.success) {
      setGalat(pesanGalat(cek.error));
      return;
    }
    setGalat(null);
    setMemuat("sandi");
    try {
      const hasil = await reset({ data: { user_id: akun.id, sandi } });
      if (!hasil.ok) {
        setGalat(hasil.pesan);
        return;
      }
      toast.success(`Kata sandi ${akun.nama_lengkap} sudah diganti.`);
      tutup();
    } catch {
      setGalat("Kata sandi gagal diganti. Coba lagi.");
    } finally {
      setMemuat(null);
    }
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle>{akun.nama_lengkap}</DialogTitle>
        <DialogDescription>
          {akun.peran ? LABEL_PERAN[akun.peran] : "Tanpa peran"} · No. induk {akun.nomor_induk}
        </DialogDescription>
      </DialogHeader>

      {akun.peran === "murid" && akun.murid_id && (
        <section className="space-y-3 border-t pt-5">
          <Label htmlFor="detail-kelas">Kelas</Label>
          <NativeSelect id="detail-kelas" value={kelasId} onChange={(e) => setKelasId(e.target.value)}>
            <option value="">Pilih kelas</option>
            {kelas.map((k) => (
              <option key={k.id} value={k.id}>
                {k.nama} · {k.tahun_ajaran}
              </option>
            ))}
          </NativeSelect>
          <Button
            variant="secondary"
            className="w-full"
            onClick={simpanKelas}
            disabled={!kelasId || kelasId === akun.kelas_id || memuat !== null}
          >
            {memuat === "kelas" ? "Menyimpan…" : "Simpan kelas"}
          </Button>
        </section>
      )}

      <form onSubmit={gantiSandi} className="space-y-3 border-t pt-5">
        <Label htmlFor="detail-sandi">Reset kata sandi</Label>
        <Input
          id="detail-sandi"
          type="text"
          autoComplete="off"
          placeholder="Kata sandi baru (min. 8 karakter)"
          value={sandi}
          onChange={(e) => setSandi(e.target.value)}
          className="h-11"
        />
        {galat && (
          <PesanGalat>{galat}</PesanGalat>
        )}
        <Button type="submit" className="w-full" disabled={memuat !== null}>
          {memuat === "sandi" ? "Mengganti…" : "Ganti kata sandi"}
        </Button>
      </form>
    </>
  );
}
