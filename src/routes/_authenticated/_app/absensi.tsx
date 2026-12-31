import { useEffect, useRef, useState } from "react";
import { createFileRoute, redirect } from "@tanstack/react-router";
import { queryOptions, useQuery, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { Camera, Check, ChevronDown, KeyRound, MapPin, Save, Undo2 } from "lucide-react";

import { supabase } from "@/integrations/supabase/client";
import { punyaPeran } from "@/lib/sesi";
import {
  DAFTAR_STATUS,
  LABEL_STATUS,
  WARNA_STATUS,
  WARNA_STATUS_LEMBUT,
  pilahSimpan,
  ringkasStatus,
  tanggalHariIni,
  type StatusHadir,
} from "@/lib/absensi";
import { PILIHAN_RADIUS, RADIUS_BAWAAN, ambilLokasi, formatJam } from "@/lib/lokasi";
import { cn } from "@/lib/utils";
import { formatSisa, useSisaWaktu } from "@/lib/hitung-mundur";
import { motion } from "framer-motion";
import { muncul, getar } from "@/lib/gerak";
import { OverlayBerhasil } from "@/components/Gerak";
import { DaftarMemuat } from "@/components/HalamanMemuat";
import { PesanGalat } from "@/components/PesanGalat";
import { HeaderHalaman } from "@/components/HeaderHalaman";
import { ResetSandiMurid } from "@/components/ResetSandiMurid";
import { kelasWaliQuery } from "@/lib/wali";
import { Yakin, type Pertanyaan } from "@/components/Yakin";
import { RiwayatAbsensi } from "@/components/RiwayatAbsensi";
import { Kosong } from "@/components/Kosong";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

function satu<T>(x: T | T[] | null | undefined): T | null {
  if (Array.isArray(x)) return x[0] ?? null;
  return x ?? null;
}

const pelajaranSayaQuery = (userId: string) =>
  queryOptions({
    queryKey: ["guru", "pelajaran", userId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("pelajaran")
        .select("id, nama, kelas_id, kelas(nama, tahun_ajaran)")
        .eq("guru_id", userId)
        .order("nama");
      if (error) throw error;
      return data.map((p) => {
        const k = satu(p.kelas);
        return { id: p.id, nama: p.nama, kelas_id: p.kelas_id, kelas: k ? `${k.nama} · ${k.tahun_ajaran}` : "-" };
      });
    },
  });

type BarisMurid = { murid_id: string; profil_id: string; nama: string; nomor_induk: string };
type CatatanTersimpan = {
  status: StatusHadir;
  cara: string;
  foto_path: string | null;
  jarak_m: number | null;
  waktu_absen: string | null;
};
type InfoMandiri = { aktif: boolean; radius_m: number; dibuka_pada: string; berakhir_pada: string };

const PILIHAN_DURASI = [5, 15, 30, 60];
const DURASI_BAWAAN = 15;

const lembarQuery = (pelajaranId: string, kelasId: string, tanggal: string) =>
  queryOptions({
    queryKey: ["guru", "lembar", pelajaranId, tanggal],
    queryFn: async () => {
      const [murid, sesi, izin] = await Promise.all([
        supabase.from("murid").select("id, profile_id, profil:profiles!murid_profile_id_fkey(nama_lengkap, nomor_induk, nonaktif)").eq("kelas_id", kelasId),
        supabase
          .from("sesi_absensi")
          .select(
            "id, sesi_mandiri(aktif, radius_m, dibuka_pada, berakhir_pada), catatan_absensi(murid_id, status, cara, foto_path, jarak_m, waktu_absen), riwayat_perubahan_absensi(murid_id)",
          )
          .eq("pelajaran_id", pelajaranId)
          .eq("tanggal", tanggal)
          .maybeSingle(),
        (supabase.rpc as any).call(supabase, "izin_kelas", { _kelas: kelasId, _tanggal: tanggal }),
      ]);
      if (murid.error) throw murid.error;
      if (sesi.error) throw sesi.error;
      const daftar: BarisMurid[] = murid.data
        .filter((m) => !satu(m.profil)?.nonaktif || sesi.data?.catatan_absensi.some((c) => c.murid_id === m.id))
        .map((m) => {
          const p = satu(m.profil);
          return { murid_id: m.id, profil_id: m.profile_id, nama: p?.nama_lengkap ?? "-", nomor_induk: p?.nomor_induk ?? "" };
        })
        .sort((a, b) => a.nama.localeCompare(b.nama, "id"));
      const tersimpan: Record<string, CatatanTersimpan> = {};
      for (const c of sesi.data?.catatan_absensi ?? []) tersimpan[c.murid_id] = c;
      const sm = satu(sesi.data?.sesi_mandiri);
      const mandiri: InfoMandiri | null = sm
        ? // Hanya tampilan; batas waktu ditegakkan server.
          { ...sm, aktif: sm.aktif && Date.now() < new Date(sm.berakhir_pada).getTime() }
        : null;
      const izinnya: Record<string, StatusHadir> = {};
      for (const i of (izin.data ?? []) as { murid_id: string; jenis: StatusHadir }[]) izinnya[i.murid_id] = i.jenis;
      const dikoreksi = new Set((sesi.data?.riwayat_perubahan_absensi ?? []).map((r) => r.murid_id));
      return { dikoreksi, izin: izinnya, murid: daftar, sesiId: sesi.data?.id ?? null, tersimpan, mandiri };
    },
  });

export const Route = createFileRoute("/_authenticated/_app/absensi")({
  head: () => ({
    meta: [
      { title: "Isi Absensi — GAKKO" },
      { name: "description", content: "Guru mencatat kehadiran murid per pelajaran dan tanggal." },
      { property: "og:title", content: "Isi Absensi — GAKKO" },
      { property: "og:description", content: "Guru mencatat kehadiran murid per pelajaran dan tanggal." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  beforeLoad: async ({ context }) => {
    if (!(await punyaPeran(context.queryClient, context.user.id, "guru"))) throw redirect({ to: "/beranda" });
  },
  loader: ({ context }) => context.queryClient.ensureQueryData(pelajaranSayaQuery(context.user.id)),
  component: AbsensiPage,
});

function AbsensiPage() {
  const { user } = Route.useRouteContext();
  const { data: pelajaran } = useSuspenseQuery(pelajaranSayaQuery(user.id));
  const [pelajaranId, setPelajaranId] = useState(pelajaran[0]?.id ?? "");
  const [tanggal, setTanggal] = useState(tanggalHariIni);
  const dipilih = pelajaran.find((p) => p.id === pelajaranId);

  return (
    <main className="min-h-dvh bg-background">
      <HeaderHalaman judul="Isi absensi" />
      <section className="mx-auto max-w-md space-y-4 px-4 py-5">
        {pelajaran.length === 0 ? (
          <Kosong
            judul="Belum ada pelajaran"
            keterangan="Anda belum ditugaskan mengajar pelajaran apa pun. Hubungi admin sekolah."
          />
        ) : (
          <>
            <div className="grid grid-cols-[minmax(0,1fr)] gap-3 rounded-2xl border bg-card p-5 shadow-card">
              <div className="space-y-2">
                <Label htmlFor="pelajaran">Pelajaran</Label>
                <NativeSelect id="pelajaran" value={pelajaranId} onChange={(e) => setPelajaranId(e.target.value)}>
                  {pelajaran.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.nama} — {p.kelas}
                    </option>
                  ))}
                </NativeSelect>
              </div>
              <div className="space-y-2">
                <Label htmlFor="tanggal">Tanggal</Label>
                <Input
                  id="tanggal"
                  type="date"
                  value={tanggal}
                  max={tanggalHariIni()}
                  onChange={(e) => e.target.value && setTanggal(e.target.value)}
                  className="h-11"
                />
              </div>
            </div>
            {dipilih && (
              <Lembar key={`${dipilih.id}-${tanggal}`} pelajaranId={dipilih.id} kelasId={dipilih.kelas_id} tanggal={tanggal} />
            )}
          </>
        )}
      </section>
    </main>
  );
}

function Lembar({ pelajaranId, kelasId, tanggal }: { pelajaranId: string; kelasId: string; tanggal: string }) {
  const { user } = Route.useRouteContext();
  const queryClient = useQueryClient();
  const [lihat, setLihat] = useState<BarisMurid | null>(null);
  const [pilih, setPilih] = useState<BarisMurid | null>(null);
  const [resetUntuk, setResetUntuk] = useState<BarisMurid | null>(null);
  const waliKelas = !!useQuery(kelasWaliQuery(user.id)).data?.includes(kelasId);
  const q = useQuery({
    ...lembarQuery(pelajaranId, kelasId, tanggal),
    // Saat absen mandiri dibuka, daftar diperbarui otomatis agar murid yang baru absen langsung terlihat.
    refetchInterval: (query) => (query.state.data?.mandiri?.aktif ? 15000 : false),
  });
  const [status, setStatus] = useState<Record<string, StatusHadir>>({});
  const diubah = useRef(new Set<string>());
  const [menyimpan, setMenyimpan] = useState(false);
  const [tanya, setTanya] = useState<Pertanyaan>(null);
  const [berhasil, setBerhasil] = useState(0);

  useEffect(() => {
    if (!q.data) return;
    const { murid, tersimpan, mandiri, izin } = q.data;
    // Murid yang belum absen sendiri dianggap alpa bila absen mandiri pernah dibuka.
    const bawaan: StatusHadir = mandiri ? "alpa" : "hadir";
    setStatus((prev) => {
      const baru: Record<string, StatusHadir> = {};
      for (const m of murid) {
        const lama = prev[m.murid_id];
        baru[m.murid_id] =
          diubah.current.has(m.murid_id) && lama ? lama : (tersimpan[m.murid_id]?.status ?? izin[m.murid_id] ?? bawaan);
      }
      return baru;
    });
  }, [q.data]);

  if (q.isPending) return <DaftarMemuat />;
  if (q.isError) return <PesanGalat>Daftar murid gagal dimuat.</PesanGalat>;
  const { murid, sesiId, tersimpan, mandiri } = q.data;
  if (murid.length === 0) {
    return <Kosong judul="Kelas ini belum punya murid" keterangan="Minta admin menambahkan murid ke kelas ini." />;
  }

  const sudahTersimpan = sesiId !== null && Object.keys(tersimpan).length > 0;
  const ringkas = ringkasStatus(Object.values(status));
  const jumlahMandiri = Object.values(tersimpan).filter((c) => c.cara === "mandiri").length;
  const muatUlang = () => queryClient.invalidateQueries({ queryKey: ["guru", "lembar", pelajaranId, tanggal] });

  async function pastikanSesi(): Promise<string> {
    if (sesiId) return sesiId;
    const { data, error } = await supabase
      .from("sesi_absensi")
      .insert({ pelajaran_id: pelajaranId, tanggal, dibuat_oleh: user.id })
      .select("id")
      .single();
    if (!error) return data.id;
    if (error.code !== "23505") throw error;
    const ada = await supabase
      .from("sesi_absensi")
      .select("id")
      .eq("pelajaran_id", pelajaranId)
      .eq("tanggal", tanggal)
      .single();
    if (ada.error) throw ada.error;
    return ada.data.id;
  }

  function semuaHadir() {
    const { izin } = q.data!;
    const baru = { ...status };
    for (const m of murid) {
      // Murid dengan surat izin/sakit yang disetujui tidak ikut diubah.
      if (izin[m.murid_id]) continue;
      baru[m.murid_id] = "hadir";
      diubah.current.add(m.murid_id);
    }
    setStatus(baru);
  }

  function kembalikan() {
    const { izin } = q.data!;
    const bawaan: StatusHadir = mandiri ? "alpa" : "hadir";
    diubah.current.clear();
    setStatus(Object.fromEntries(murid.map((m) => [m.murid_id, tersimpan[m.murid_id]?.status ?? izin[m.murid_id] ?? bawaan])));
  }

  const adaPerubahan = murid.some((m) => {
    const lama = tersimpan[m.murid_id];
    return diubah.current.has(m.murid_id) && (!lama || status[m.murid_id] !== lama.status);
  });
  // Sesi sudah dibuat (mis. lewat absen mandiri) tetapi ada murid yang belum tercatat.
  const belumTercatat = sesiId ? murid.filter((m) => !tersimpan[m.murid_id]).length : 0;
  const tombolKembali = (
    <Button
      type="button"
      variant="ghost"
      className="h-11 w-full"
      disabled={menyimpan}
      onClick={() => setTanya({ keterangan: "Perubahan yang belum disimpan akan dibuang.", lanjut: kembalikan })}
    >
      <Undo2 /> Kembalikan seperti semula
    </Button>
  );

  async function simpan() {
    setMenyimpan(true);
    try {
      const id = await pastikanSesi();
      const sekarang = new Date().toISOString();
      // Saat sesi baru (sesiId null), semua murid masuk "isi" atau "timpa".
      const { timpa, isi } = pilahSimpan(murid.map((m) => m.murid_id), diubah.current, tersimpan);
      const kirim = async (ids: string[], ignoreDuplicates: boolean) => {
        if (!ids.length) return;
        const { error } = await supabase.from("catatan_absensi").upsert(
          ids.map((murid_id) => ({ sesi_id: id, murid_id, status: status[murid_id] ?? "hadir", updated_at: sekarang })),
          { onConflict: "sesi_id,murid_id", ignoreDuplicates },
        );
        if (error) throw error;
      };
      await kirim(timpa, false);
      await kirim(isi, true);
      diubah.current.clear();
      toast.success("Absensi tersimpan.");
      setBerhasil(Date.now());
      getar();
      await muatUlang();
    } catch (e) {
      console.error(e);
      toast.error("Absensi gagal disimpan. Coba lagi.");
    } finally {
      setMenyimpan(false);
    }
  }

  return (
    <div className="space-y-4 pb-4">
      <OverlayBerhasil pesan="Absensi tersimpan!" kunci={berhasil} />
      {tanggal === tanggalHariIni() && (
        <PanelMandiri
          mandiri={mandiri}
          jumlahMandiri={jumlahMandiri}
          totalMurid={murid.length}
          pastikanSesi={pastikanSesi}
          onBerubah={muatUlang}
        />
      )}

      <div className="flex items-center justify-between text-sm">
        <span className="font-semibold">{murid.length} murid</span>
        <span className={cn("rounded-full px-3 py-1 text-xs font-semibold", sudahTersimpan ? "bg-secondary text-secondary-foreground" : "bg-muted text-muted-foreground")}>
          {sudahTersimpan ? "Sudah diisi" : "Belum diisi"}
        </span>
      </div>

      <div className="space-y-1">
        <Button
          type="button"
          variant="outline"
          className="h-11 w-full"
          disabled={menyimpan}
          onClick={() => setTanya({ keterangan: "Semua murid ditandai hadir, kecuali yang punya surat izin atau sakit.", lanjut: semuaHadir })}
        >
          Tandai semua hadir
        </Button>
        {adaPerubahan && tombolKembali}
      </div>
      <Yakin tanya={tanya} tutup={() => setTanya(null)} />

      <Dialog open={!!pilih} onOpenChange={(o) => !o && setPilih(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Status {pilih?.nama}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-2" role="radiogroup" aria-label={`Status ${pilih?.nama ?? ""}`}>
            {DAFTAR_STATUS.map((s) => {
              const aktif = !!pilih && status[pilih.murid_id] === s;
              return (
                <Button
                  key={s}
                  type="button"
                  role="radio"
                  aria-checked={aktif}
                  onClick={() => {
                    if (!pilih) return;
                    const id = pilih.murid_id;
                    diubah.current.add(id);
                    setStatus((prev) => ({ ...prev, [id]: s }));
                    getar(8);
                    setPilih(null);
                  }}
                  className={cn("h-12 justify-between rounded-xl border px-4 text-base font-bold", aktif ? WARNA_STATUS[s] : WARNA_STATUS_LEMBUT[s])}
                >
                  {LABEL_STATUS[s]}
                  {aktif && <Check className="size-5" aria-hidden="true" />}
                </Button>
              );
            })}
          </div>
        </DialogContent>
      </Dialog>

      <ResetSandiMurid murid={resetUntuk} tutup={() => setResetUntuk(null)} />

      <RiwayatAbsensi sesiId={q.data.sesiId} murid={lihat} tutup={() => setLihat(null)} />

      <ul className="divide-y overflow-hidden rounded-2xl border bg-card shadow-card">
        {murid.map((m, i) => {
          const c = tersimpan[m.murid_id];
          const sendiri = c?.cara === "mandiri";
          return (
            <motion.li {...muncul(i)} key={m.murid_id} className="px-4 py-4">
              <div className="flex items-center gap-3">
                {sendiri && c.foto_path && <FotoMini path={c.foto_path} nama={m.nama} />}
                <div className="min-w-0 flex-1">
                  <button
                    type="button"
                    onClick={() => setLihat(m)}
                    className="text-left font-semibold leading-tight underline decoration-dotted underline-offset-4"
                    aria-label={`Riwayat perubahan ${m.nama}`}
                  >
                    {m.nama}
                  </button>
                  {waliKelas && (
                    <button
                      type="button"
                      onClick={() => setResetUntuk(m)}
                      aria-label={`Reset sandi ${m.nama}`}
                      className="ml-1 inline-grid size-9 place-items-center rounded-full align-middle text-muted-foreground active:scale-90"
                    >
                      <KeyRound className="size-4" aria-hidden="true" />
                    </button>
                  )}
                  {q.data.dikoreksi.has(m.murid_id) && (
                    <span className="ml-2 inline-block rounded-full bg-primary-soft px-2 py-0.5 align-middle text-[0.65rem] font-bold text-primary">
                      Dikoreksi
                    </span>
                  )}
                  <p className="text-xs text-muted-foreground">No. induk {m.nomor_induk}</p>
                  {q.data.izin[m.murid_id] && <p className="text-xs font-semibold text-primary">Surat {q.data.izin[m.murid_id]} disetujui wali kelas</p>}
                  {sendiri && (
                    <p className="mt-0.5 flex items-center gap-1 text-xs font-semibold text-primary">
                      <Camera className="size-3.5" />
                      Absen sendiri{c.waktu_absen ? ` · ${formatJam(c.waktu_absen)}` : ""}
                      {c.jarak_m !== null ? ` · ${c.jarak_m} m` : ""}
                    </p>
                  )}
                </div>
                <Button
                  type="button"
                  aria-haspopup="dialog"
                  aria-label={`Ubah status ${m.nama}, sekarang ${LABEL_STATUS[status[m.murid_id] ?? "hadir"]}`}
                  onClick={() => setPilih(m)}
                  className={cn("h-11 min-w-28 shrink-0 justify-between gap-1 rounded-xl border px-3 text-sm font-bold", WARNA_STATUS[status[m.murid_id] ?? "hadir"])}
                >
                  {LABEL_STATUS[status[m.murid_id] ?? "hadir"]}
                  <ChevronDown className="size-4" aria-hidden="true" />
                </Button>
              </div>
            </motion.li>
          );
        })}
      </ul>

      {(adaPerubahan || belumTercatat > 0) && (
        <div className="attendance-actions bg-card">
          <div className="space-y-2 px-4 py-3">
            <p className="text-center text-xs font-semibold text-muted-foreground">
              {DAFTAR_STATUS.map((st) => `${LABEL_STATUS[st]} ${ringkas[st]}`).join(" · ")}
              {belumTercatat > 0 && ` · ${belumTercatat} murid belum tercatat`}
            </p>
            <Button
              size="lg"
              className="h-12 w-full"
              disabled={menyimpan}
              onClick={() => setTanya({ keterangan: "Absensi akan disimpan.", lanjut: () => void simpan() })}
            >
              <Save /> {menyimpan ? "Menyimpan…" : sudahTersimpan ? "Simpan perubahan" : "Simpan absensi"}
            </Button>
            {adaPerubahan && tombolKembali}
          </div>
        </div>
      )}
    </div>
  );
}

function PanelMandiri({
  mandiri,
  jumlahMandiri,
  totalMurid,
  pastikanSesi,
  onBerubah,
}: {
  mandiri: InfoMandiri | null;
  jumlahMandiri: number;
  totalMurid: number;
  pastikanSesi: () => Promise<string>;
  onBerubah: () => Promise<unknown>;
}) {
  const { user } = Route.useRouteContext();
  const [radius, setRadius] = useState<number>(mandiri?.radius_m ?? RADIUS_BAWAAN);
  const [proses, setProses] = useState<null | "buka" | "tutup">(null);
  const [durasi, setDurasi] = useState(DURASI_BAWAAN);
  const sisa = useSisaWaktu(mandiri ? new Date(mandiri.berakhir_pada).getTime() : 0);

  async function buka() {
    setProses("buka");
    try {
      const titik = await ambilLokasi();
      const sesiId = await pastikanSesi();
      const dibuka = Date.now();
      const { error } = await supabase.from("sesi_mandiri").upsert(
        {
          sesi_id: sesiId,
          lokasi_lat: titik.lat,
          lokasi_lng: titik.lng,
          radius_m: radius,
          aktif: true,
          dibuka_pada: new Date(dibuka).toISOString(),
          berakhir_pada: new Date(dibuka + durasi * 60_000).toISOString(),
          dibuka_oleh: user.id,
        },
        { onConflict: "sesi_id" },
      );
      if (error) throw error;
      toast.success(`Absen mandiri dibuka ${durasi} menit (radius ${radius} m).`);
      if (titik.akurasi > radius) {
        toast.warning(`Lokasi Anda kurang akurat (±${Math.round(titik.akurasi)} m). Pertimbangkan radius lebih besar.`);
      }
      await onBerubah();
    } catch (e) {
      console.error(e);
      toast.error(e instanceof Error && !("code" in e) ? e.message : "Absen mandiri gagal dibuka. Coba lagi.");
    } finally {
      setProses(null);
    }
  }

  async function tutup() {
    setProses("tutup");
    try {
      const sesiId = await pastikanSesi();
      const { error } = await supabase.from("sesi_mandiri").update({ aktif: false }).eq("sesi_id", sesiId);
      if (error) throw error;
      toast.success("Absen mandiri ditutup. Jangan lupa simpan absensi.");
      await onBerubah();
    } catch (e) {
      console.error(e);
      toast.error("Absen mandiri gagal ditutup. Coba lagi.");
    } finally {
      setProses(null);
    }
  }

  if (mandiri?.aktif) {
    return (
      <div className="space-y-3 rounded-2xl border-2 border-primary bg-card p-4 shadow-card">
        <div className="flex items-start gap-3">
          <span className="relative mt-1 flex size-3">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary opacity-60" />
            <span className="relative inline-flex size-3 rounded-full bg-primary" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="font-bold">Absen mandiri dibuka</p>
            <p className="text-sm text-muted-foreground">
              Sejak {formatJam(mandiri.dibuka_pada)} · radius {mandiri.radius_m} m dari lokasi Anda
            </p>
            <p className="mt-1 text-sm font-semibold">
              {jumlahMandiri} dari {totalMurid} murid sudah absen sendiri
            </p>
            <p className="text-sm font-semibold tabular-nums">{sisa > 0 ? `Sisa waktu ${formatSisa(sisa)}` : "Waktu habis"}</p>
          </div>
        </div>
        <Button variant="outline" className="h-11 w-full" onClick={tutup} disabled={proses !== null}>
          {proses === "tutup" ? "Menutup…" : "Tutup absen mandiri"}
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-3 rounded-2xl border bg-card p-5 shadow-card">
      <div>
        <p className="flex items-center gap-2 font-bold">
          <MapPin className="size-4 text-primary" /> Absen mandiri murid
        </p>
        <p className="mt-1 text-sm text-muted-foreground">
          Murid absen sendiri dengan foto selfie dari HP-nya, asalkan berada dalam radius dari lokasi Anda sekarang.
        </p>
      </div>
      <div className="space-y-2">
        <Label>Radius</Label>
        <div className="grid grid-cols-4 gap-1.5" role="radiogroup" aria-label="Radius absen mandiri">
          {PILIHAN_RADIUS.map((r) => (
            <Button
              key={r}
              type="button"
              role="radio"
              aria-checked={radius === r}
              onClick={() => setRadius(r)}
              className={cn(
                "h-12 rounded-xl border px-1 text-sm font-bold transition-colors",
                radius === r
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-input bg-background text-muted-foreground hover:bg-muted",
              )}
            >
              {r} m
            </Button>
          ))}
        </div>
      </div>
      <div className="space-y-2">
        <Label>Durasi</Label>
        <div className="grid grid-cols-4 gap-1.5" role="radiogroup" aria-label="Durasi absen mandiri">
          {PILIHAN_DURASI.map((m) => (
            <Button
              key={m}
              type="button"
              role="radio"
              aria-checked={durasi === m}
              onClick={() => setDurasi(m)}
              className={cn(
                "h-12 rounded-xl border px-1 text-sm font-bold transition-colors",
                durasi === m
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-input bg-background text-muted-foreground hover:bg-muted",
              )}
            >
              {m} mnt
            </Button>
          ))}
        </div>
      </div>
      <Button className="h-11 w-full" onClick={buka} disabled={proses !== null}>
        {proses === "buka" ? "Mengambil lokasi…" : mandiri ? "Buka lagi absen mandiri" : "Buka absen mandiri"}
      </Button>
    </div>
  );
}

function FotoMini({ path, nama }: { path: string; nama: string }) {
  const [buka, setBuka] = useState(false);
  const q = useQuery({
    queryKey: ["foto-absen", path],
    queryFn: async () => {
      const { data, error } = await supabase.storage.from("foto-absen").createSignedUrl(path, 3600);
      if (error) throw error;
      return data.signedUrl;
    },
    staleTime: 50 * 60 * 1000,
  });
  return (
    <>
      <Button
        type="button"
        onClick={() => setBuka(true)}
        aria-label={`Lihat foto absen ${nama}`}
        variant="ghost" className="size-12 shrink-0 overflow-hidden rounded-xl border bg-muted p-0"
      >
        {q.data && <img src={q.data} alt="" className="size-full object-cover" />}
      </Button>
      <Dialog open={buka} onOpenChange={setBuka}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Foto absen {nama}</DialogTitle>
          </DialogHeader>
          {q.data ? (
            <img src={q.data} alt={`Foto absen ${nama}`} className="w-full rounded-xl" />
          ) : (
            <DaftarMemuat baris={1} />
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
