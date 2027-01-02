import { useEffect, useRef, useState } from "react";
import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { queryOptions, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Camera, CheckCircle2, MapPin, RefreshCw } from "lucide-react";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import { punyaPeran } from "@/lib/sesi";
import { LABEL_STATUS, WARNA_STATUS } from "@/lib/absensi";
import { ambilLokasi, formatJam, kecilkanFoto } from "@/lib/lokasi";
import { cn } from "@/lib/utils";
import { formatSisa, useSisaWaktu } from "@/lib/hitung-mundur";
import { motion } from "framer-motion";
import { muncul, getar } from "@/lib/gerak";
import { OverlayBerhasil } from "@/components/Gerak";
import { PesanGalat } from "@/components/PesanGalat";
import { HeaderHalaman } from "@/components/HeaderHalaman";
import { Kosong } from "@/components/Kosong";
import { Button } from "@/components/ui/button";

const sesiTerbukaQuery = (userId: string) =>
  queryOptions({
    queryKey: ["murid", "sesi-mandiri", userId],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("sesi_mandiri_saya");
      if (error) throw error;
      return data;
    },
  });

export const Route = createFileRoute("/_authenticated/_app/absen-mandiri")({
  head: () => ({
    meta: [
      { title: "Absen Sekarang — GAKKO" },
      { name: "description", content: "Murid absen sendiri dengan foto selfie saat berada di dekat guru." },
      { property: "og:title", content: "Absen Sekarang — GAKKO" },
      { property: "og:description", content: "Murid absen sendiri dengan foto selfie saat berada di dekat guru." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  beforeLoad: async ({ context }) => {
    if (!(await punyaPeran(context.queryClient, context.user.id, "murid"))) throw redirect({ to: "/beranda" });
  },
  loader: ({ context }) => context.queryClient.ensureQueryData(sesiTerbukaQuery(context.user.id)),
  component: AbsenMandiriPage,
});

type SesiTerbuka = ReturnType<typeof useSesi>["data"][number];

function useSesi() {
  const { user } = Route.useRouteContext();
  return useSuspenseQuery({ ...sesiTerbukaQuery(user.id), refetchInterval: 30000 });
}

function AbsenMandiriPage() {
  const { data, dataUpdatedAt, refetch, isFetching } = useSesi();

  return (
    <main className="min-h-dvh bg-background">
      <HeaderHalaman judul="Absen sekarang" />
      <section className="mx-auto max-w-md space-y-4 px-4 py-5">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
          <p className="text-sm text-muted-foreground">Absen terbuka saat guru membukanya di kelas.</p>
          <Button variant="outline" size="icon" aria-label="Muat ulang" title="Muat ulang" onClick={() => refetch()} disabled={isFetching}>
            <RefreshCw className={cn(isFetching && "animate-spin")} />
          </Button>
        </div>
        {data.length === 0 ? (
          <Kosong
            judul="Belum ada absen yang dibuka"
            keterangan="Tunggu guru membuka absen mandiri, lalu tekan Muat ulang."
          />
        ) : (
          data.map((s) => (
            // Dihitung dari sisa detik server, agar jam HP yang meleset tidak berpengaruh.
            <KartuSesi key={s.sesi_id} sesi={s} akhir={dataUpdatedAt + s.sisa_detik * 1000} />
          ))
        )}
        <p className="text-center text-sm">
          <Link to="/riwayat" className="font-semibold text-primary underline-offset-4 hover:underline">
            Lihat riwayat kehadiran
          </Link>
        </p>
      </section>
    </main>
  );
}

function KartuSesi({ sesi, akhir }: { sesi: SesiTerbuka; akhir: number }) {
  const sisa = useSisaWaktu(akhir);
  const { user } = Route.useRouteContext();
  const queryClient = useQueryClient();
  const inputRef = useRef<HTMLInputElement>(null);
  const [foto, setFoto] = useState<File | null>(null);
  const [pratinjau, setPratinjau] = useState<string | null>(null);
  const [langkah, setLangkah] = useState<null | "lokasi" | "unggah" | "kirim">(null);
  const [galat, setGalat] = useState<string | null>(null);
  const [berhasil, setBerhasil] = useState(0);
  const [kode, setKode] = useState("");

  useEffect(() => {
    if (!foto) return setPratinjau(null);
    const url = URL.createObjectURL(foto);
    setPratinjau(url);
    return () => URL.revokeObjectURL(url);
  }, [foto]);

  async function kirim() {
    if (!foto) return;
    setGalat(null);
    try {
      setLangkah("lokasi");
      const titik = await ambilLokasi();
      setLangkah("unggah");
      const blob = await kecilkanFoto(foto);
      const path = `${user.id}/${sesi.sesi_id}-${Date.now()}.jpg`;
      const up = await supabase.storage.from("foto-absen").upload(path, blob, { contentType: "image/jpeg" });
      if (up.error) throw new Error("Foto gagal diunggah. Periksa koneksi internet lalu coba lagi.");
      setLangkah("kirim");
      const { data, error } = await (supabase.rpc as any).call(supabase, "absen_mandiri", {
        _sesi_id: sesi.sesi_id,
        _lat: titik.lat,
        _lng: titik.lng,
        _foto_path: path,
        _kode: kode,
      });
      if (error) throw new Error(error.message);
      if (data === -1) throw new Error("Kode absen salah. Lihat kode yang ditunjukkan guru.");
      if (data === -2) throw new Error("Kamu berada di luar radius absensi.");
      toast.success(`Absen berhasil — ${data} m dari guru.`);
      setBerhasil(Date.now());
      getar();
      setFoto(null);
      await queryClient.invalidateQueries({ queryKey: ["murid"] });
    } catch (e) {
      setGalat(e instanceof Error ? e.message : "Absen gagal. Coba lagi.");
    } finally {
      setLangkah(null);
    }
  }

  const sibuk = langkah !== null;

  return (
    <motion.article {...muncul()} className="space-y-5 rounded-2xl border bg-card p-5 shadow-card">
      <OverlayBerhasil pesan="Absen berhasil!" kunci={berhasil} />
      <div>
        <h2 className="text-lg font-bold leading-tight">{sesi.pelajaran}</h2>
        <p className="mt-0.5 flex items-center gap-1 text-sm text-muted-foreground">
          <MapPin className="size-3.5" /> Dibuka {formatJam(sesi.dibuka_pada)} · maks. {sesi.radius_m} m dari guru
        </p>
        <p className="mt-1 text-sm font-semibold tabular-nums">{sisa > 0 ? `Sisa waktu ${formatSisa(sisa)}` : "Waktu habis"}</p>
      </div>

      {sesi.status ? (
        <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3 rounded-2xl bg-hadir-soft px-4 py-4 text-hadir-soft-foreground">
          <CheckCircle2 className="size-5 text-primary" />
          <span className="min-w-0 text-sm font-semibold">
            {sesi.cara === "mandiri" ? "Kamu sudah absen" : "Kehadiranmu sudah dicatat guru"}
          </span>
          <span className={cn("col-start-2 w-fit rounded-full border px-3 py-1 text-xs font-semibold", WARNA_STATUS[sesi.status])}>
            {LABEL_STATUS[sesi.status]}
          </span>
        </div>
      ) : (
        <>
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            capture="user"
            className="hidden"
            aria-label="Ambil foto selfie"
            onChange={(e) => {
              setGalat(null);
              setFoto(e.target.files?.[0] ?? null);
              e.target.value = "";
            }}
          />
          {pratinjau ? (
            <div className="space-y-2">
              <img src={pratinjau} alt="Pratinjau foto selfie" className="aspect-square w-full rounded-xl object-cover" />
              <Button variant="ghost" className="w-full" onClick={() => inputRef.current?.click()} disabled={sibuk}>
                <Camera /> Ambil ulang foto
              </Button>
            </div>
          ) : (
            <Button
              type="button"
              onClick={() => inputRef.current?.click()}
              variant="ghost" className="h-auto aspect-[4/3] w-full flex-col gap-3 rounded-2xl border-2 border-dashed border-primary/25 bg-primary-soft/50 text-primary hover:bg-primary-soft"
            >
              <Camera className="size-8" />
              <span className="font-semibold">Ambil foto selfie</span>
            </Button>
          )}
          <input
            value={kode}
            onChange={(e) => setKode(e.target.value.replace(/\D/g, "").slice(0, 4))}
            inputMode="numeric"
            autoComplete="off"
            placeholder="Kode 4 digit dari guru"
            aria-label="Kode absen"
            className="h-12 w-full rounded-xl border border-input bg-background text-center text-xl font-bold tracking-widest placeholder:text-sm placeholder:font-normal placeholder:tracking-normal"
          />
          {galat && (
            <PesanGalat>{galat}</PesanGalat>
          )}
          <Button size="lg" className="h-12 w-full" onClick={kirim} disabled={!foto || sibuk || sisa === 0 || kode.length !== 4}>
            {langkah === "lokasi"
              ? "Memeriksa lokasi…"
              : langkah === "unggah"
                ? "Mengunggah foto…"
                : langkah === "kirim"
                  ? "Mencatat kehadiran…"
                  : "Kirim absen"}
          </Button>
          <p className="text-center text-xs text-muted-foreground">Izinkan akses lokasi saat diminta.</p>
        </>
      )}
    </motion.article>
  );
}