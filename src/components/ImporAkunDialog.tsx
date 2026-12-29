import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import type { Kelas } from "@/lib/admin-data";
import { supabase } from "@/integrations/supabase/client";
import { imporAkun } from "@/lib/admin.functions";
import { unduhCsv } from "@/lib/csv";
import {
  contohImpor,
  KOLOM,
  pasangKelas,
  validasiImpor,
  type KelasBaru,
} from "@/lib/impor-csv";
import { jurusanAktifQuery, jurusanQuery } from "@/lib/jurusan";
import { jalankanImpor, type HasilBaris } from "@/lib/jalankan-impor";

const PENJELASAN = [
  ["nama_lengkap", "Wajib. 2 sampai 100 huruf."],
  [
    "nomor_induk",
    "Wajib. 3 sampai 30 karakter, dipakai untuk masuk. Hanya huruf, angka, titik, garis bawah, dan strip.",
  ],
  [
    "peran",
    "Wajib. Salah satu: murid, guru, orang_tua, kepala_sekolah, kesiswaan.",
  ],
  [
    "kelas",
    "Wajib untuk murid, ditulis nama|tahun_ajaran, contoh 7A|2026/2027. Kosongkan untuk peran lain.",
  ],
  [
    "jurusan",
    "Opsional, hanya untuk murid bila fitur jurusan aktif: tulis singkatannya, contoh TJKT, dengan kelas seperti X TJKT 1|2026/2027. Kosongkan bila tidak pakai jurusan.",
  ],
  [
    "nomor_induk_anak",
    "Wajib untuk orang_tua: nomor induk muridnya (satu anak; anak lain ditambahkan dari detail akun). Kosongkan untuk peran lain.",
  ],
] as const;

type Pratinjau = ReturnType<typeof validasiImpor>;

async function buatKelasBaru({ nama, tahun_ajaran, jurusan_id }: KelasBaru) {
  const baru = await supabase
    .from("kelas")
    .insert({ nama, tahun_ajaran, ...(jurusan_id && { jurusan_id }) })
    .select("id")
    .single();
  if (!baru.error) return baru.data.id;
  // Sudah dibuat pihak lain di sela pratinjau dan pengiriman.
  if (baru.error.code !== "23505") throw baru.error;
  const ada = await supabase
    .from("kelas")
    .select("id")
    .eq("nama", nama)
    .eq("tahun_ajaran", tahun_ajaran)
    .single();
  if (ada.error) throw ada.error;
  return ada.data.id;
}
const LABEL = { dibuat: "Dibuat", ada: "Dilewati, sudah ada", gagal: "Gagal" };

export function ImporAkunDialog({
  buka,
  tutup,
  kelas,
}: {
  buka: boolean;
  tutup: () => void;
  kelas: Kelas[];
}) {
  const queryClient = useQueryClient();
  const jurusanAktif = useQuery({ ...jurusanAktifQuery, enabled: buka }).data === true;
  const daftarJurusan = useQuery({ ...jurusanQuery, enabled: buka && jurusanAktif }).data ?? [];
  const jurusan = { aktif: jurusanAktif, daftar: daftarJurusan };
  const impor = useServerFn(imporAkun);
  const [pratinjau, setPratinjau] = useState<Pratinjau | null>(null);
  // Sandi hanya hidup di state ini; hilang begitu dialog ditutup.
  const [hasil, setHasil] = useState<HasilBaris[]>([]);
  const [tahap, setTahap] = useState<"pilih" | "kirim" | "selesai">("pilih");
  const [diunduh, setDiunduh] = useState(false);
  const [yakinTutup, setYakinTutup] = useState(false);
  const henti = useRef(false);
  const [teks, setTeks] = useState("");
  const [buatKelas, setBuatKelas] = useState(false);

  const dibuat = hasil.flatMap((h) =>
    h.hasil.status === "dibuat" ? [{ ...h, sandi: h.hasil.sandi }] : [],
  );
  const sandiBelumDiunduh = dibuat.length > 0 && !diunduh;

  useEffect(() => {
    if (tahap !== "kirim" && !sandiBelumDiunduh) return;
    const cegah = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", cegah);
    return () => window.removeEventListener("beforeunload", cegah);
  }, [tahap, sandiBelumDiunduh]);

  function periksa(isi: string, buatKelas: boolean) {
    try {
      setPratinjau(validasiImpor(isi, kelas, { buatKelas, jurusan }));
    } catch (err) {
      setPratinjau(null);
      toast.error(
        err instanceof Error ? err.message : "Berkas tidak bisa dibaca.",
      );
    }
  }

  async function pilih(e: ChangeEvent<HTMLInputElement>) {
    const berkas = e.target.files?.[0];
    if (!berkas) return;
    const isi = await berkas.text();
    setTeks(isi);
    periksa(isi, buatKelas);
  }

  async function mulai() {
    henti.current = false;
    setHasil([]);
    setDiunduh(false);
    setTahap("kirim");
    let baris;
    try {
      baris = await pasangKelas(
        pratinjau!.valid,
        pratinjau!.kelasBaru,
        buatKelasBaru,
      );
    } catch (err) {
      console.error(err);
      toast.error("Kelas baru gagal dibuat. Belum ada akun yang dibuat.");
      setTahap("pilih");
      await queryClient.invalidateQueries({ queryKey: ["admin"] });
      return;
    }
    await jalankanImpor(baris, (data) => impor({ data }), {
      saatSelesai: (h) => setHasil((s) => [...s, h]),
      dihentikan: () => henti.current,
    });
    setTahap("selesai");
    await queryClient.invalidateQueries({ queryKey: ["admin"] });
  }

  function mintaTutup() {
    if (tahap === "kirim") return;
    if (sandiBelumDiunduh && !yakinTutup) return setYakinTutup(true);
    setPratinjau(null);
    setTeks("");
    setHasil([]);
    setTahap("pilih");
    setYakinTutup(false);
    tutup();
  }

  return (
    <Dialog open={buka} onOpenChange={(o) => !o && mintaTutup()}>
      <DialogContent
        className="max-h-[85vh] overflow-y-auto"
        onInteractOutside={(e) => e.preventDefault()}
      >
        <DialogHeader>
          <DialogTitle>Impor CSV</DialogTitle>
          <DialogDescription>
            Buat banyak akun sekaligus dari satu berkas CSV.
          </DialogDescription>
        </DialogHeader>

        {tahap === "pilih" && (
          <>
            <div className="space-y-3 text-sm">
              <ol className="list-decimal space-y-1 pl-5">
                <li>
                  Unduh contoh (11 akun: murid, guru, orang tua, kepala sekolah,
                  kesiswaan), lalu ganti dengan data asli di Excel atau Google
                  Sheets. Hapus baris contoh yang tidak dipakai. Akun admin
                  tidak bisa diimpor.
                </li>
                <li>
                  Simpan sebagai CSV. Jangan ubah nama kolom di baris pertama.
                </li>
                <li>
                  Pilih berkasnya dan periksa pratinjau. Akun baru dibuat
                  setelah tombol “Buat akun” ditekan.
                </li>
                <li>
                  Setelah selesai, unduh CSV sandi awal. Sandi hanya tampil
                  sekali.
                </li>
              </ol>
              <dl className="space-y-2 rounded-xl border p-3">
                {PENJELASAN.map(([kolom, isi]) => (
                  <div key={kolom}>
                    <dt className="font-mono font-semibold">{kolom}</dt>
                    <dd className="text-muted-foreground">{isi}</dd>
                  </div>
                ))}
              </dl>
              <p className="text-muted-foreground">
                Nomor induk yang sudah terdaftar dilewati, jadi berkas yang sama
                aman diimpor ulang. Agar angka nol di depan tidak hilang, atur
                kolom nomor induk sebagai teks.
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              onClick={() =>
                unduhCsv("contoh-impor-semua-peran.csv", [
                  [...KOLOM],
                  ...contohImpor(jurusan.aktif ? jurusan.daftar[0]?.singkatan : undefined),
                ])
              }
            >
              Unduh contoh
            </Button>
            <label className="flex items-start gap-3 text-sm">
              <Checkbox
                className="mt-0.5 size-5"
                checked={buatKelas}
                onCheckedChange={(v) => {
                  setBuatKelas(v === true);
                  if (teks) periksa(teks, v === true);
                }}
              />
              <span>
                <b>Tambahkan kelas yang belum ada</b>
                <br />
                Kelas baru dibuat tanpa wali kelas dan pelajaran; lengkapi nanti
                di menu Kelas dan Pelajaran.
              </span>
            </label>
            <Input
              type="file"
              accept=".csv,text/csv"
              aria-label="Berkas CSV"
              onChange={pilih}
            />
            {pratinjau && (
              <>
                <p className="font-semibold">
                  Pratinjau (belum ada yang dibuat): {pratinjau.valid.length}{" "}
                  valid, {pratinjau.gagal.length} gagal
                </p>
                {pratinjau.kelasBaru.length > 0 && (
                  <p className="text-sm">
                    Kelas yang akan dibuat:{" "}
                    {pratinjau.kelasBaru
                      .map((k) => `${k.nama} (${k.tahun_ajaran})`)
                      .join(", ")}
                  </p>
                )}
                <ul className="max-h-60 divide-y overflow-y-auto rounded-xl border text-sm">
                  {pratinjau.gagal.map((g) => (
                    <li key={g.baris} className="p-2 text-destructive">
                      Baris {g.baris} · {g.nama_lengkap || g.nomor_induk}:{" "}
                      {g.alasan}
                    </li>
                  ))}
                  {pratinjau.valid.map((v) => (
                    <li key={v.baris} className="p-2">
                      Baris {v.baris} · {v.data.nama_lengkap} ·{" "}
                      {v.data.nomor_induk} · {v.data.peran}
                    </li>
                  ))}
                </ul>
                <Button
                  type="button"
                  disabled={!pratinjau.valid.length}
                  onClick={mulai}
                >
                  Buat {pratinjau.valid.length} akun
                </Button>
              </>
            )}
          </>
        )}

        {tahap !== "pilih" && (
          <>
            <p className="font-semibold" aria-live="polite">
              {hasil.length} dari {pratinjau?.valid.length} diproses:{" "}
              {dibuat.length} dibuat,{" "}
              {hasil.filter((h) => h.hasil.status === "ada").length} dilewati,{" "}
              {hasil.filter((h) => h.hasil.status === "gagal").length} gagal
              {pratinjau?.gagal.length
                ? `, ${pratinjau.gagal.length} baris tidak valid tidak dikirim`
                : ""}
            </p>
            {tahap === "kirim" ? (
              <>
                <p className="text-sm text-muted-foreground">
                  Jangan tutup halaman atau matikan layar sampai selesai.
                </p>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => (henti.current = true)}
                >
                  Hentikan
                </Button>
              </>
            ) : (
              <>
                {dibuat.length > 0 && (
                  <>
                    <p className="text-sm text-destructive">
                      Sandi awal hanya tersedia sekali. Unduh sebelum menutup.
                    </p>
                    <Button
                      type="button"
                      onClick={() => {
                        unduhCsv("sandi-awal.csv", [
                          [
                            "nama_lengkap",
                            "nomor_induk",
                            "peran",
                            "sandi_awal",
                          ],
                          ...dibuat.map((d) => [
                            d.data.nama_lengkap,
                            d.data.nomor_induk,
                            d.data.peran,
                            d.sandi,
                          ]),
                        ]);
                        setDiunduh(true);
                      }}
                    >
                      Unduh CSV sandi awal
                    </Button>
                  </>
                )}
                <Button
                  type="button"
                  variant={yakinTutup ? "destructive" : "outline"}
                  onClick={mintaTutup}
                >
                  {yakinTutup ? "Tutup dan buang sandi" : "Tutup"}
                </Button>
              </>
            )}
            <ul className="max-h-60 divide-y overflow-y-auto rounded-xl border text-sm">
              {hasil.map((h) => (
                <li
                  key={h.baris}
                  className={
                    h.hasil.status === "gagal" ? "p-2 text-destructive" : "p-2"
                  }
                >
                  Baris {h.baris} · {h.data.nama_lengkap}:{" "}
                  {LABEL[h.hasil.status]}
                  {h.hasil.status === "gagal" && ` (${h.hasil.pesan})`}
                </li>
              ))}
              {pratinjau?.gagal.map((g) => (
                <li key={g.baris} className="p-2 text-destructive">
                  Baris {g.baris} · {g.nama_lengkap || g.nomor_induk}: Tidak
                  valid ({g.alasan})
                </li>
              ))}
            </ul>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
