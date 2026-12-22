import { describe, expect, it } from "vitest";
import { ringkasStatus, tanggalHariIni } from "./absensi";

describe("absensi", () => {
  it("menghitung jumlah hadir/izin/sakit/alpa", () => {
    expect(ringkasStatus(["hadir", "hadir", "alpa", "sakit"])).toEqual({ hadir: 2, izin: 0, sakit: 1, alpa: 1 });
  });

  it("tanpa catatan semua status bernilai 0", () => {
    expect(ringkasStatus([])).toEqual({ hadir: 0, izin: 0, sakit: 0, alpa: 0 });
  });

  it("tanggal hari ini memakai waktu perangkat, bukan UTC", () => {
    expect(tanggalHariIni(new Date(2026, 0, 5, 23, 30))).toBe("2026-01-05");
  });
});
