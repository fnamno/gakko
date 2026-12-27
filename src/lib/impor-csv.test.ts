import { describe, expect, it, vi } from "vitest";
import {
  validasiImpor,
  parseCsv,
  pasangKelas,
  type BarisValid,
} from "./impor-csv";
import { jalankanImpor, type HasilBaris } from "./jalankan-impor";
import { sandiAcak } from "./sandi-acak";

const KELAS = [
  {
    id: "4f2b1c3e-8a6d-4e1f-9b2a-1c3d5e7f9a0b",
    nama: "7A",
    tahun_ajaran: "2026/2027",
  },
];
const KEPALA = "nama_lengkap,nomor_induk,peran,kelas,nomor_induk_anak";
const uji = (...baris: string[]) =>
  validasiImpor([KEPALA, ...baris].join("\n"), KELAS);

describe("parseCsv", () => {
  it("menangani kutip, koma, CRLF, BOM, dan titik koma", () => {
    expect(parseCsv('\uFEFFa,b\r\n"Dewi, Sari","x ""y"""\r\n')).toEqual([
      ["a", "b"],
      ["Dewi, Sari", 'x "y"'],
    ]);
    expect(parseCsv("a;b\n1,5;2")).toEqual([
      ["a", "b"],
      ["1,5", "2"],
    ]);
    expect(() => parseCsv('a\n"x')).toThrow("kutip");
  });
});

describe("validasiImpor", () => {
  it("menerima semua peran dan menormalkan nomor induk", () => {
    const r = uji(
      "Sari, 2027 001 ,murid, 7a | 2026/2027 ,",
      "Budi,G-01,Guru,,",
      "Ibu Ani,ORT1,orang tua,,2027 001",
    );
    expect(r.gagal).toEqual([]);
    expect(r.valid.map((v) => v.data.nomor_induk)).toEqual([
      "2027001",
      "g-01",
      "ort1",
    ]);
    expect(r.valid[0]!.data.kelas_id).toBe(KELAS[0]!.id);
    expect(r.valid[2]!.data.nomor_induk_anak).toBe("2027001");
    expect(r.valid[0]!.data).not.toHaveProperty("sandi");
  });

  it.each([
    ["S,123,guru,,", "Nama minimal"],
    ["Sari,!!,guru,,", "Nomor induk minimal"],
    ["Sari,123,admin,,", "Peran harus"],
    ["Sari,123,murid,,", "kelas"],
    ["Sari,123,murid,9Z|2026/2027,", "belum ada"],
    ["Ani,123,orang_tua,,", "nomor induk anak"],
    ["Budi,123,guru,,999", "hanya untuk orang_tua"],
  ])("menolak %s", (baris, alasan) => {
    const r = uji(baris);
    expect(r.valid).toEqual([]);
    expect(r.gagal[0]).toMatchObject({ baris: 2 });
    expect(r.gagal[0]!.alasan).toContain(alasan);
  });

  it("menolak nomor ganda, melewati baris kosong, dan mensyaratkan kolom", () => {
    const r = uji("Budi,123,guru,,", ",,,,", "Ani,1 2 3,guru,,");
    expect(r.valid).toHaveLength(1);
    expect(r.gagal).toEqual([
      expect.objectContaining({
        baris: 4,
        alasan: expect.stringContaining("ganda"),
      }),
    ]);
    expect(() => validasiImpor("nama_lengkap,peran\nA,guru", KELAS)).toThrow(
      "nomor_induk",
    );
  });
});

describe("jalankanImpor", () => {
  const baris = (
    n: number,
    peran: "guru" | "orang_tua" = "guru",
  ): BarisValid => ({
    baris: n,
    data: { nama_lengkap: `N${n}`, nomor_induk: `${n}`, peran, kelas_id: null },
  });
  const jalan = async (
    b: BarisValid[],
    kirim: Parameters<typeof jalankanImpor>[1],
  ) => {
    const hasil: HasilBaris[] = [];
    const jeda = vi.fn(async () => {});
    await jalankanImpor(b, kirim, { saatSelesai: (h) => hasil.push(h), jeda });
    return { hasil, jeda };
  };

  it("mengulang saat 429 lalu berhasil, dengan jeda yang membesar", async () => {
    const kirim = vi
      .fn()
      .mockResolvedValueOnce({ status: "batas" })
      .mockRejectedValueOnce(Object.assign(new Error("x"), { status: 429 }))
      .mockResolvedValue({ status: "dibuat", sandi: "s" });
    const { hasil, jeda } = await jalan([baris(1)], kirim);
    expect(kirim).toHaveBeenCalledTimes(3);
    expect(hasil[0]!.hasil.status).toBe("dibuat");
    expect(jeda.mock.calls.flat()).toEqual(
      expect.arrayContaining([250, 1000, 2000]),
    );
  });

  it("menyerah setelah 6 percobaan; galat lain tidak diulang", async () => {
    const sibuk = vi.fn().mockResolvedValue({ status: "batas" });
    expect((await jalan([baris(1)], sibuk)).hasil[0]!.hasil.status).toBe(
      "gagal",
    );
    expect(sibuk).toHaveBeenCalledTimes(6);
    const putus = vi.fn().mockRejectedValue(new Error("network"));
    await jalan([baris(1)], putus);
    expect(putus).toHaveBeenCalledTimes(1);
  });

  it("orang tua dikirim setelah semua akun lain selesai", async () => {
    const urutan: string[] = [];
    await jalan([baris(1, "orang_tua"), baris(2), baris(3)], async (d) => {
      await new Promise((r) => setTimeout(r, d.peran === "guru" ? 5 : 0));
      urutan.push(d.nomor_induk);
      return { status: "ada" };
    });
    expect(urutan.at(-1)).toBe("1");
  });
});

it("sandiAcak: 12 karakter aman dan tidak berulang", () => {
  const s = Array.from({ length: 500 }, () => sandiAcak());
  expect(s.every((x) => /^[a-km-np-zA-HJ-NP-Z2-9]{12}$/.test(x))).toBe(true);
  expect(new Set(s).size).toBe(500);
});

describe("tambahkan kelas yang belum ada", () => {
  const teks = [
    KEPALA,
    "Sari,101,murid,8B|2026/2027,",
    "Budi,102,murid,8b | 2026/2027,",
    "Ani,103,murid,7A|2026/2027,",
    "Edo,104,murid,9C,",
  ].join("\n");

  it("mendaftar kelas baru satu kali dan menolak format salah", () => {
    const r = validasiImpor(teks, KELAS, { buatKelas: true });
    expect(r.kelasBaru).toEqual([
      { kunci: "8b|2026/2027", nama: "8B", tahun_ajaran: "2026/2027" },
    ]);
    expect(r.valid).toHaveLength(3);
    expect(r.gagal).toEqual([
      expect.objectContaining({
        baris: 5,
        alasan: expect.stringContaining("7A|2026/2027"),
      }),
    ]);
  });

  it("memasang id kelas asli sebelum dikirim", async () => {
    const r = validasiImpor(teks, KELAS, { buatKelas: true });
    const buat = vi.fn().mockResolvedValue("id-8b");
    const baris = await pasangKelas(r.valid, r.kelasBaru, buat);
    expect(buat).toHaveBeenCalledTimes(1);
    expect(baris.map((b) => b.data.kelas_id)).toEqual([
      "id-8b",
      "id-8b",
      KELAS[0]!.id,
    ]);
  });
});
