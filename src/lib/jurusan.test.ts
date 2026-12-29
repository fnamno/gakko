import { expect, it } from "vitest";
import { contohImpor, KOLOM, validasiImpor } from "./impor-csv";
import { namaKelasJurusan } from "./jurusan";

it("nama kelas jurusan memakai nomor terkecil yang belum dipakai", () => {
  expect(namaKelasJurusan("X", "TJKT", [])).toBe("X TJKT 1");
  expect(namaKelasJurusan("X", "TJKT", ["x tjkt 1", "XI TJKT 2"])).toBe(
    "X TJKT 2",
  );
  expect(namaKelasJurusan("X", "TJKT", ["X TJKT 2"])).toBe("X TJKT 1");
});

const opsi = {
  buatKelas: true,
  jurusan: {
    aktif: true,
    daftar: [{ id: "j1", nama: "Teknik Jaringan", singkatan: "TJKT" }],
  },
};
const teks = (...b: string[]) =>
  ["nama_lengkap,nomor_induk,peran,kelas,jurusan", ...b].join("\n");

it("impor: jurusan dipasang ke kelas baru dan contoh lolos validasi", () => {
  const r = validasiImpor(
    teks("Sari,101,murid,X TJKT 1|2026/2027,tjkt"),
    [],
    opsi,
  );
  expect(r.kelasBaru).toEqual([
    expect.objectContaining({ nama: "X TJKT 1", jurusan_id: "j1" }),
  ]);
  const contoh = validasiImpor(
    [KOLOM, ...contohImpor("TJKT")].map((b) => b.join(",")).join("\n"),
    [],
    opsi,
  );
  expect(contoh.gagal).toEqual([]);
  expect(contoh.kelasBaru.map((k) => k.nama)).toEqual(["X TJKT 1", "X TJKT 2"]);
});

it("impor: menolak jurusan yang nonaktif, tidak ada, atau tidak cocok dengan kelas", () => {
  const baris = "Sari,101,murid,X TJKT 1|2026/2027,TJKT";
  expect(
    validasiImpor(teks(baris), [], { buatKelas: true }).gagal[0]!.alasan,
  ).toContain("nonaktif");
  expect(
    validasiImpor(teks(baris.replace(/TJKT$/, "AKL")), [], opsi).gagal[0]!
      .alasan,
  ).toContain("belum ada");
  const kelas = [
    {
      id: "4f2b1c3e-8a6d-4e1f-9b2a-1c3d5e7f9a0b",
      nama: "X TJKT 1",
      tahun_ajaran: "2026/2027",
      jurusan_id: null,
    },
  ];
  expect(validasiImpor(teks(baris), kelas, opsi).gagal[0]!.alasan).toContain(
    "bukan bagian",
  );
});
