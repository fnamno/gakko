import { SkemaAkunBaru, pesanGalat } from "./admin-skema";
import { normalisasiNomorInduk } from "./akun";

export const KOLOM = [
  "nama_lengkap",
  "nomor_induk",
  "peran",
  "kelas",
  "jurusan",
  "nomor_induk_anak",
] as const;

/** Contoh semua peran yang bisa diimpor. Anak harus merujuk murid di berkas yang sama. */
export function contohImpor(singkatan?: string) {
  const s = singkatan ?? "";
  const k = (n: string, polos: string) => `${s ? `X ${s} ${n}` : polos}|2026/2027`;
  return [
    ["Sari Dewi", "2027001", "murid", k("1", "7A"), s, ""],
    ["Andi Pratama", "2027002", "murid", k("1", "7A"), s, ""],
    ["Rina Amelia", "2027003", "murid", k("2", "8B"), s, ""],
    ["Budi Santoso", "GR001", "guru", "", "", ""],
    ["Siti Aminah", "GR002", "guru", "", "", ""],
    ["Agus Setiawan", "GR003", "guru", "", "", ""],
    ["Ratna Kusuma", "ORT001", "orang_tua", "", "", "2027001"],
    ["Joko Susilo", "ORT002", "orang_tua", "", "", "2027003"],
    ["Hendra Wijaya", "KS001", "kepala_sekolah", "", "", ""],
    ["Dina Lestari", "KSW001", "kesiswaan", "", "", ""],
    ["Fajar Nugroho", "KSW002", "kesiswaan", "", "", ""],
  ];
}

export type OpsiJurusan = { aktif: boolean; daftar: { id: string; nama: string; singkatan: string }[] };

export type DataImpor = {
  nama_lengkap: string;
  nomor_induk: string;
  peran: "guru" | "murid" | "orang_tua" | "kepala_sekolah" | "kesiswaan";
  kelas_id: string | null;
  nomor_induk_anak?: string;
};
export type BarisValid = { baris: number; data: DataImpor; kelasBaru?: string };
export type KelasBaru = { kunci: string; nama: string; tahun_ajaran: string; jurusan_id?: string };
// Pengisi sementara agar lolos skema; diganti id asli oleh pasangKelas sebelum dikirim.
const ID_SEMENTARA = "00000000-0000-4000-8000-000000000000";
export type BarisGagal = {
  baris: number;
  nomor_induk: string;
  nama_lengkap: string;
  alasan: string;
};

/** Parser CSV kecil: tanda kutip, CRLF, BOM, pemisah koma atau titik koma (Excel Indonesia). */
export function parseCsv(teks: string): string[][] {
  const isi = teks.replace(/^\uFEFF/, "");
  const kepala = isi.split(/\r?\n/, 1)[0] ?? "";
  const pemisah =
    kepala.split(";").length > kepala.split(",").length ? ";" : ",";
  const hasil: string[][] = [];
  let baris: string[] = [];
  let sel = "";
  let kutip = false;
  for (let i = 0; i < isi.length; i++) {
    const c = isi[i];
    if (kutip) {
      if (c !== '"') sel += c;
      else if (isi[i + 1] === '"') sel += isi[++i];
      else kutip = false;
    } else if (c === '"' && sel === "") kutip = true;
    else if (c === pemisah) {
      baris.push(sel);
      sel = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && isi[i + 1] === "\n") i++;
      hasil.push([...baris, sel]);
      baris = [];
      sel = "";
    } else sel += c;
  }
  if (kutip) throw new Error("Ada tanda kutip yang tidak ditutup.");
  if (sel !== "" || baris.length) hasil.push([...baris, sel]);
  return hasil;
}

export function validasiImpor(
  teks: string,
  kelas: { id: string; nama: string; tahun_ajaran: string; jurusan_id?: string | null }[],
  opsi: { buatKelas?: boolean; jurusan?: OpsiJurusan } = {},
) {
  const [kepala = [], ...isi] = parseCsv(teks);
  const judul = kepala.map((k) => k.trim().toLowerCase());
  const hilang = ["nama_lengkap", "nomor_induk", "peran"].filter(
    (k) => !judul.includes(k),
  );
  if (hilang.length)
    throw new Error(`Kolom wajib tidak ada: ${hilang.join(", ")}.`);

  const rapikan = (s: string) =>
    s
      .split("|")
      .map((x) => x.trim())
      .join("|")
      .toLowerCase();
  const idKelas = new Map(
    kelas.map((k) => [rapikan(`${k.nama}|${k.tahun_ajaran}`), k.id]),
  );
  const dipakai = new Set<string>();
  const kelasBaru = new Map<string, KelasBaru>();
  const valid: BarisValid[] = [];
  const gagal: BarisGagal[] = [];

  isi.forEach((sel, i): void => {
    if (sel.every((s) => !s.trim())) return;
    const ambil = (k: (typeof KOLOM)[number]) =>
      (sel[judul.indexOf(k)] ?? "").trim();
    const baris = i + 2;
    const nomor = normalisasiNomorInduk(ambil("nomor_induk"));
    const tolak = (alasan: string): void => {
      gagal.push({
        baris,
        nomor_induk: ambil("nomor_induk"),
        nama_lengkap: ambil("nama_lengkap"),
        alasan,
      });
    };

    const peran = ambil("peran").toLowerCase().replace(/\s+/g, "_");
    const namaKelas = ambil("kelas");
    const anak = normalisasiNomorInduk(ambil("nomor_induk_anak"));
    let kelasId =
      peran === "murid" && namaKelas
        ? idKelas.get(rapikan(namaKelas))
        : undefined;
    let baru: KelasBaru | undefined;
    const teksJurusan = ambil("jurusan");
    let jurusanId: string | undefined;
    if (teksJurusan) {
      if (peran !== "murid") return tolak("jurusan hanya untuk murid.");
      if (!opsi.jurusan?.aktif) return tolak("Fitur jurusan nonaktif. Aktifkan di menu Jurusan atau kosongkan kolomnya.");
      const cari = teksJurusan.toLowerCase();
      jurusanId = opsi.jurusan.daftar.find((j) => j.singkatan.toLowerCase() === cari || j.nama.toLowerCase() === cari)?.id;
      if (!jurusanId) return tolak(`Jurusan "${teksJurusan}" belum ada. Buat dulu di menu Jurusan.`);
      if (!namaKelas) return tolak("Kolom kelas wajib diisi bila jurusan diisi.");
      if (kelasId && kelas.find((k) => k.id === kelasId)?.jurusan_id !== jurusanId) {
        return tolak(`Kelas "${namaKelas}" bukan bagian dari jurusan ${teksJurusan}.`);
      }
    }
    if (peran === "murid" && namaKelas && !kelasId) {
      if (!opsi.buatKelas) {
        return tolak(
          `Kelas "${namaKelas}" belum ada. Centang "Tambahkan kelas yang belum ada" atau buat dulu di menu Kelas.`,
        );
      }
      const [nama = "", tahun_ajaran = "", ...lebih] = namaKelas
        .split("|")
        .map((x) => x.trim());
      if (!nama || !/^\d{4}\/\d{4}$/.test(tahun_ajaran) || lebih.length) {
        return tolak(
          `Kelas "${namaKelas}" harus ditulis seperti 7A|2026/2027.`,
        );
      }
      baru = { kunci: rapikan(namaKelas), nama, tahun_ajaran, ...(jurusanId && { jurusan_id: jurusanId }) };
      const lain = kelasBaru.get(baru.kunci);
      if (lain && lain.jurusan_id !== baru.jurusan_id) return tolak(`Kelas "${namaKelas}" diisi dengan jurusan yang berbeda di baris lain.`);
      kelasId = ID_SEMENTARA;
    }
    if (peran !== "orang_tua" && ambil("nomor_induk_anak"))
      return tolak("nomor_induk_anak hanya untuk orang_tua.");

    const cek = SkemaAkunBaru.safeParse({
      nama_lengkap: ambil("nama_lengkap"),
      nomor_induk: nomor,
      peran,
      kelas_id: kelasId ?? null,
      nomor_induk_anak: anak || undefined,
      sandi: "sandi-hanya-untuk-validasi",
    });
    if (!cek.success) {
      const salahPeran = cek.error.issues[0]?.path[0] === "peran";
      return tolak(
        salahPeran
          ? "Peran harus guru, murid, orang_tua, kepala_sekolah, atau kesiswaan."
          : pesanGalat(cek.error),
      );
    }
    if (dipakai.has(nomor))
      return tolak(`Nomor induk ${nomor} ganda di dalam berkas.`);
    dipakai.add(nomor);
    const { sandi: _, ...data } = cek.data;
    if (baru && !kelasBaru.has(baru.kunci)) kelasBaru.set(baru.kunci, baru);
    valid.push({
      baris,
      data: data as DataImpor,
      ...(baru && { kelasBaru: baru.kunci }),
    });
  });
  return { valid, gagal, kelasBaru: [...kelasBaru.values()] };
}

/** Membuat kelas yang belum ada, lalu mengisi id aslinya ke baris murid. */
export async function pasangKelas(
  valid: BarisValid[],
  kelasBaru: KelasBaru[],
  buat: (k: KelasBaru) => Promise<string>,
): Promise<BarisValid[]> {
  const id = new Map<string, string>();
  for (const k of kelasBaru) id.set(k.kunci, await buat(k));
  return valid.map((v) =>
    v.kelasBaru
      ? { ...v, data: { ...v.data, kelas_id: id.get(v.kelasBaru)! } }
      : v,
  );
}
