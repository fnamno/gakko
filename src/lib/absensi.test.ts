import { describe, expect, it } from "vitest";
import { DAFTAR_STATUS, ringkasStatus, tanggalHariIni } from "./absensi";

describe("absensi", () => {
  it("menghitung tiap status, termasuk terlambat dan pulang awal", () => {
    const r = ringkasStatus(["hadir", "hadir", "alpa", "sakit", "terlambat", "pulang_awal"]);
    expect(r).toEqual({ hadir: 2, terlambat: 1, pulang_awal: 1, izin: 0, sakit: 1, alpa: 1 });
  });

  it("tanpa catatan semua status bernilai 0, dan semua status terdaftar", () => {
    const r = ringkasStatus([]);
    expect(Object.keys(r).sort()).toEqual([...DAFTAR_STATUS].sort());
    expect(Object.values(r).every((n) => n === 0)).toBe(true);
  });

  it("tanggal hari ini memakai waktu perangkat, bukan UTC", () => {
    expect(tanggalHariIni(new Date(2026, 0, 5, 23, 30))).toBe("2026-01-05");
  });
});
