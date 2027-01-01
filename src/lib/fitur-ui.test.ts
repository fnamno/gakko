import { expect, it } from "vitest";
import { indeksDariX } from "./geser-nav";
import { contohImpor, KOLOM, validasiImpor } from "./impor-csv";
import { kelompokkanMapel } from "./mgmp";
import { sapaan } from "./sapaan";

it("sapaan kartu sambutan mengikuti jam lokal", () => {
  expect([0, 3, 4, 10, 11, 14, 15, 17, 18, 23].map(sapaan)).toEqual([
    "Selamat malam",
    "Selamat malam",
    "Selamat pagi",
    "Selamat pagi",
    "Selamat siang",
    "Selamat siang",
    "Selamat sore",
    "Selamat sore",
    "Selamat malam",
    "Selamat malam",
  ]);
});

it("geser nav: posisi jari dipetakan ke menu dan dibatasi di tepi", () => {
  expect(
    [-50, 0, 99, 100, 599, 900].map((x) => indeksDariX(x, 0, 600, 6)),
  ).toEqual([0, 0, 0, 1, 5, 5]);
});

it("MGMP: nama disatukan tanpa membedakan huruf, guru dan kelas dihitung unik", () => {
  const p = (nama: string, kelas_id: string, guru_id: string | null) => ({
    nama,
    kelas_id,
    guru_id,
  });
  const r = kelompokkanMapel([
    p("Matematika", "a", "g1"),
    p("IPA", "a", null),
    p(" matematika ", "b", "g1"),
  ]);
  expect(r.map((g) => [g.nama, g.jumlahKelas, g.jumlahGuru])).toEqual([
    ["IPA", 1, 0],
    ["Matematika", 2, 1],
  ]);
});

it("contoh impor memuat semua peran dan lolos validasi", () => {
  const teks = [KOLOM, ...contohImpor()].map((b) => b.join(",")).join("\n");
  const r = validasiImpor(teks, [], { buatKelas: true });
  expect(r.gagal).toEqual([]);
  expect(new Set(r.valid.map((v) => v.data.peran))).toEqual(
    new Set(["murid", "orang_tua", "guru", "kepala_sekolah", "kesiswaan"]),
  );
});
