import { expect, it } from "vitest";
import { csvKepatuhan, keadaanIsi } from "@/lib/rekap-pimpinan";

it("keadaan pengisian dan baris CSV", () => {
  const isi = (jumlah_murid: number, jumlah_tercatat: number) =>
    keadaanIsi({ jumlah_murid, jumlah_tercatat });
  expect([isi(30, 0), isi(30, 12), isi(30, 30), isi(0, 0)]).toEqual([
    "belum",
    "sebagian",
    "lengkap",
    "kosong",
  ]);
  const [, baris] = csvKepatuhan("2027-01-04", [
    {
      pelajaran_id: "p",
      pelajaran: "IPA",
      guru: null,
      kelas: "7A",
      tahun_ajaran: "2026/2027",
      jumlah_murid: 2,
      jumlah_tercatat: 0,
      ada_sesi: false,
    },
  ]);
  expect(baris).toEqual([
    "2027-01-04",
    "Belum ada guru",
    "IPA",
    "7A",
    "2026/2027",
    2,
    0,
    "Tidak",
    "Belum diisi",
  ]);
});
