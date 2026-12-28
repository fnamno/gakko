import { useTerakhir } from "@/hooks/use-terakhir";
import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { keepPreviousData, useQuery, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Plus, Search } from "lucide-react";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import { AKUN_PER_HALAMAN, daftarAkunQuery, daftarKelasQuery, type Akun, type Kelas } from "@/lib/admin-data";
import { anakOrangTua, aturAnak, buatAkun, hapusAkun, resetSandi, ubahAkun } from "@/lib/admin.functions";
import { SkemaAkunBaru, SkemaResetSandi, pesanGalat } from "@/lib/admin-skema";
import { LABEL_PERAN } from "@/lib/akun";
import { HeaderHalaman } from "@/components/HeaderHalaman";
import { TombolTambah } from "@/components/JudulHalaman";
import { ImporAkunDialog } from "@/components/ImporAkunDialog";
import { DaftarMemuat } from "@/components/HalamanMemuat";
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
      context.queryClient.ensureQueryData(daftarAkunQuery("", null, 0)),
      context.queryClient.ensureQueryData(daftarKelasQuery),
    ]),
  component: AkunPage,
});

type Filter = "semua" | "guru" | "murid" | "orang_tua" | "admin";
const FILTER: { v: Filter; label: string }[] = [
  { v: "semua", label: "Semua" },
  { v: "guru", label: "Guru" },
  { v: "murid", label: "Murid" },
  { v: "orang_tua", label: "Orang Tua" },
  { v: "admin", label: "Admin" },
];

function AkunPage() {
  const { data: kelas } = useSuspenseQuery(daftarKelasQuery);
  const [filter, setFilter] = useState<Filter>("semua");
  const [cari, setCari] = useState("");
  const [tambahBuka, setTambahBuka] = useState(false);
  const [imporBuka, setImporBuka] = useState(false);
  const [dipilih, setDipilih] = useState<Akun | null>(null);

  const [halaman, setHalaman] = useState(0);
  const [kata, setKata] = useState("");
  const [kelasPilih, setKelasPilih] = useState("");
  const kelasId = filter === "murid" && kelasPilih ? kelasPilih : null;

  // Tunda pencarian agar tidak meminta ke server di setiap ketikan.
  useEffect(() => {
    const t = setTimeout(() => {
      setKata(cari.trim());
      setHalaman(0);
    }, 300);
    return () => clearTimeout(t);
  }, [cari]);

  const q = useQuery({
    ...daftarAkunQuery(kata, filter === "semua" ? null : filter, halaman, kelasId),
    placeholderData: keepPreviousData,
  });
  const tampil = q.data?.akun ?? [];
  const total = q.data?.total ?? 0;
  const jumlahHalaman = Math.max(1, Math.ceil(total / AKUN_PER_HALAMAN));

  // Halaman bisa jadi di luar jangkauan setelah data berubah.
  useEffect(() => {
    if (q.data && !q.isPlaceholderData && halaman >= jumlahHalaman) setHalaman(jumlahHalaman - 1);
  }, [halaman, q.data, q.isPlaceholderData, jumlahHalaman]);

  return (
    <>
      <HeaderHalaman judul="Akun" />
      <section className="mx-auto max-w-3xl space-y-4 px-4 py-6 sm:px-6">
      <div className="flex justify-end empty:hidden"><TombolTambah label="Tambah akun" onClick={() => setTambahBuka(true)} /></div>

      <Button type="button" variant="outline" className="h-11 w-full" onClick={() => setImporBuka(true)}>
        Impor CSV
      </Button>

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

      <div className="flex gap-2 overflow-x-auto pb-2" role="tablist">
        {FILTER.map((f) => (
          <Button
            key={f.v}
            type="button"
            role="tab"
            aria-selected={filter === f.v}
            onClick={() => {
              setFilter(f.v);
              setHalaman(0);
            }}
            className={`min-h-11 shrink-0 whitespace-nowrap rounded-xl border px-5 py-2 text-sm font-semibold transition-colors ${
              filter === f.v
                ? "border-primary bg-primary text-primary-foreground"
                : "bg-card text-muted-foreground"
            }`}
          >
            {f.label}
          </Button>
        ))}
      </div>

      {filter === "murid" && (
        <motion.div {...muncul()}>
          <NativeSelect
            aria-label="Cari menurut kelas"
            value={kelasPilih}
            onChange={(e) => {
              setKelasPilih(e.target.value);
              setHalaman(0);
            }}
          >
            <option value="">Semua kelas</option>
            {kelas.map((k) => (
              <option key={k.id} value={k.id}>
                Kelas {k.nama} · {k.tahun_ajaran}
              </option>
            ))}
          </NativeSelect>
        </motion.div>
      )}

      {q.isError ? (
        <PesanGalat>Daftar akun gagal dimuat.</PesanGalat>
      ) : q.isPending ? (
        <DaftarMemuat />
      ) : tampil.length === 0 ? (
        <Kosong judul={kata || kelasId ? "Tidak ada yang cocok" : "Belum ada akun"} keterangan={kata || kelasId ? "Coba kata kunci atau kelas lain." : "Tekan “Tambah akun” untuk membuat akun guru atau murid."} />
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

      {total > 0 && (
        <nav className="flex items-center justify-between gap-2" aria-label="Halaman akun">
          <Button type="button" variant="secondary" disabled={halaman === 0 || q.isPlaceholderData} onClick={() => setHalaman(halaman - 1)}>
            Sebelumnya
          </Button>
          <p className="text-center text-sm text-muted-foreground">
            Halaman {halaman + 1} dari {jumlahHalaman} · {total} akun
          </p>
          <Button type="button" variant="secondary" disabled={halaman + 1 >= jumlahHalaman || q.isPlaceholderData} onClick={() => setHalaman(halaman + 1)}>
            Berikutnya
          </Button>
        </nav>
      )}

      <ImporAkunDialog buka={imporBuka} tutup={() => setImporBuka(false)} kelas={kelas} />
      <TambahAkunDialog buka={tambahBuka} setBuka={setTambahBuka} kelas={kelas} />
      <DetailAkunDialog akun={dipilih} tutup={() => setDipilih(null)} kelas={kelas} />
      </section>
    </>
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
  const [peran, setPeran] = useState<"guru" | "murid" | "orang_tua" | "kepala_sekolah" | "kesiswaan">("murid");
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
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Tambah akun</DialogTitle>
          <DialogDescription>Berikan nomor induk dan kata sandi awal kepada pemilik akun.</DialogDescription>
        </DialogHeader>
        <form onSubmit={kirim} className="space-y-4">
          <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Peran">
            {(["murid", "guru", "orang_tua", "kepala_sekolah", "kesiswaan"] as const).map((p) => (
              <Button
                key={p}
                type="button"
                variant="outline"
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
  const isi = useTerakhir(akun);
  return (
    <Dialog open={!!akun} onOpenChange={(b) => !b && tutup()}>
      <DialogContent className="max-h-[85vh] overflow-y-auto">
        {isi && <DetailIsi key={isi.id} akun={isi} kelas={kelas} tutup={tutup} />}
      </DialogContent>
    </Dialog>
  );
}

function DetailIsi({ akun, kelas, tutup }: { akun: Akun; kelas: Kelas[]; tutup: () => void }) {
  const queryClient = useQueryClient();
  const reset = useServerFn(resetSandi);
  const [kelasId, setKelasId] = useState(akun.kelas_id ?? "");
  const [sandi, setSandi] = useState("");
  const [tersimpan, setTersimpan] = useState("");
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
      setTersimpan(sandi);
      toast.success(`Kata sandi ${akun.nama_lengkap} sudah diganti.`);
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

      <UbahData akun={akun} tutup={tutup} />
      {akun.peran === "orang_tua" && <AnakOrangTua id={akun.id} />}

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
        {tersimpan && (
          <p className="rounded-xl bg-muted p-3 text-sm">Kata sandi baru: <b className="select-all break-all">{tersimpan}</b><br />Catat sekarang, setelah ditutup tidak bisa dilihat lagi.</p>
        )}
      </form>

      <HapusAkun akun={akun} tutup={tutup} />
    </>
  );
}

function HapusAkun({ akun, tutup }: { akun: Akun; tutup: () => void }) {
  const qc = useQueryClient();
  const hapus = useServerFn(hapusAkun);
  const [buka, setBuka] = useState(false);
  const [ketik, setKetik] = useState("");
  const [sibuk, setSibuk] = useState(false);

  async function jalankan() {
    setSibuk(true);
    try {
      const h = await hapus({ data: { user_id: akun.id } });
      if (!h.ok) return void toast.error(h.pesan);
      toast.success(`Akun ${akun.nama_lengkap} dihapus.`);
      await qc.invalidateQueries({ queryKey: ["admin"] });
      tutup();
    } catch {
      toast.error("Akun gagal dihapus.");
    } finally {
      setSibuk(false);
    }
  }

  return (
    <section className="space-y-3 border-t pt-5">
      {!buka ? (
        <Button type="button" variant="outline" className="w-full text-destructive" onClick={() => setBuka(true)}>
          Hapus akun
        </Button>
      ) : (
        <>
          <p className="text-sm text-destructive">
            Akun ini dihapus permanen dan tidak bisa dikembalikan.
            {akun.peran === "murid" && " Seluruh absensi, pengumpulan tugas, dan pengajuan izinnya ikut terhapus."}
            {akun.peran === "guru" && " Pelajaran yang diampunya menjadi tanpa guru."}
          </p>
          <Label htmlFor="hapus-konfirmasi">Ketik {akun.nomor_induk} untuk memastikan</Label>
          <Input id="hapus-konfirmasi" autoComplete="off" value={ketik} onChange={(e) => setKetik(e.target.value)} className="h-11" />
          <Button
            type="button"
            variant="destructive"
            className="w-full"
            disabled={ketik.trim() !== akun.nomor_induk || sibuk}
            onClick={jalankan}
          >
            {sibuk ? "Menghapus…" : "Hapus permanen"}
          </Button>
          <Button type="button" variant="ghost" className="w-full" onClick={() => (setBuka(false), setKetik(""))}>
            Batal
          </Button>
        </>
      )}
    </section>
  );
}

function UbahData({ akun, tutup }: { akun: Akun; tutup: () => void }) {
  const qc = useQueryClient();
  const ubah = useServerFn(ubahAkun);
  const [nama, setNama] = useState(akun.nama_lengkap);
  const [nomor, setNomor] = useState(akun.nomor_induk);
  const [sibuk, setSibuk] = useState(false);

  async function simpan(e: FormEvent) {
    e.preventDefault();
    setSibuk(true);
    try {
      const h = await ubah({ data: { user_id: akun.id, nama_lengkap: nama, nomor_induk: nomor } });
      if (!h.ok) return void toast.error(h.pesan);
      toast.success("Data akun diperbarui.");
      await qc.invalidateQueries({ queryKey: ["admin"] });
      tutup();
    } catch {
      toast.error("Data gagal diperbarui.");
    } finally {
      setSibuk(false);
    }
  }

  return (
    <form onSubmit={simpan} className="space-y-3 border-t pt-5">
      <Label htmlFor="ubah-nama">Nama lengkap</Label>
      <Input id="ubah-nama" value={nama} onChange={(e) => setNama(e.target.value)} className="h-11" />
      <Label htmlFor="ubah-nomor">Nomor induk (dipakai untuk masuk)</Label>
      <Input id="ubah-nomor" value={nomor} onChange={(e) => setNomor(e.target.value)} className="h-11" />
      <Button type="submit" variant="secondary" className="w-full" disabled={sibuk}>Simpan data</Button>
    </form>
  );
}

function AnakOrangTua({ id }: { id: string }) {
  const daftar = useServerFn(anakOrangTua);
  const atur = useServerFn(aturAnak);
  const [nomor, setNomor] = useState("");
  const q = useQuery({ queryKey: ["admin", "anak", id], queryFn: () => daftar({ data: { orang_tua_id: id } }) });

  async function jalankan(isian: { nomor_induk?: string; hapus_murid_id?: string }) {
    try {
      const h = await atur({ data: { orang_tua_id: id, ...isian } });
      if (!h.ok) return void toast.error(h.pesan);
      setNomor("");
      await q.refetch();
    } catch {
      toast.error("Data anak gagal diubah.");
    }
  }

  return (
    <section className="space-y-3 border-t pt-5">
      <p className="font-semibold">Anak (bisa lebih dari satu)</p>
      {q.data?.map((a) => (
        <div key={a.murid_id} className="flex items-center justify-between gap-2 rounded-xl bg-muted p-3">
          <span>{a.nama} · {a.nomor_induk}</span>
          <Button type="button" variant="ghost" size="sm" onClick={() => jalankan({ hapus_murid_id: a.murid_id })}>Lepas</Button>
        </div>
      ))}
      <Input placeholder="Nomor induk murid" aria-label="Nomor induk murid" value={nomor} onChange={(e) => setNomor(e.target.value)} className="h-11" />
      <Button type="button" variant="secondary" className="w-full" disabled={!nomor.trim()} onClick={() => jalankan({ nomor_induk: nomor })}>Tambah anak</Button>
      <p className="text-xs text-muted-foreground">Untuk mengganti anak: lepas yang lama, lalu tambahkan yang baru.</p>
    </section>
  );
}
