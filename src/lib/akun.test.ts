import { describe, expect, it } from "vitest";
import { keEmailLogin, normalisasiNomorInduk, peranUtama } from "./akun";

describe("identitas akun", () => {
  it("nomor induk dipetakan ke email sintetis yang sama tanpa peduli spasi/huruf besar", () => {
    expect(keEmailLogin(" 2024-001 ")).toBe("2024-001@gakko.local");
    expect(keEmailLogin("NIP19800101")).toBe("nip19800101@gakko.local");
  });

  it("isian dengan @ dipakai sebagai email apa adanya", () => {
    expect(keEmailLogin("Guru@Sekolah.sch.id")).toBe("guru@sekolah.sch.id");
  });

  it("karakter tak aman dibuang dari nomor induk", () => {
    expect(normalisasiNomorInduk("12 34/56")).toBe("123456");
  });

  it("admin diutamakan di atas guru, guru di atas murid", () => {
    expect(peranUtama(["murid", "admin"])).toBe("admin");
    expect(peranUtama(["murid", "guru"])).toBe("guru");
    expect(peranUtama([])).toBeNull();
  });
});
