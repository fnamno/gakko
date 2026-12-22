import { describe, expect, it } from "vitest";
import { SkemaAkunBaru, SkemaResetSandi } from "./admin-skema";

const dasar = { nama_lengkap: "Sari Dewi", nomor_induk: "2024001", sandi: "rahasia123" };
const KELAS = "4f2b1c3e-8a6d-4e1f-9b2a-1c3d5e7f9a0b";

describe("akun baru", () => {
  it("murid tanpa kelas ditolak", () => {
    expect(SkemaAkunBaru.safeParse({ ...dasar, peran: "murid", kelas_id: null }).success).toBe(false);
  });
  it("murid dengan kelas diterima", () => {
    expect(SkemaAkunBaru.safeParse({ ...dasar, peran: "murid", kelas_id: KELAS }).success).toBe(true);
  });
  it("guru boleh tanpa kelas", () => {
    expect(SkemaAkunBaru.safeParse({ ...dasar, peran: "guru", kelas_id: null }).success).toBe(true);
  });
  it("admin tidak bisa dibuat lewat formulir ini", () => {
    expect(SkemaAkunBaru.safeParse({ ...dasar, peran: "admin", kelas_id: null }).success).toBe(false);
  });
  it("kata sandi di bawah 8 karakter ditolak", () => {
    expect(SkemaAkunBaru.safeParse({ ...dasar, sandi: "1234567", peran: "guru", kelas_id: null }).success).toBe(false);
  });
});

describe("reset sandi", () => {
  it("sandi baru minimal 8 karakter", () => {
    expect(SkemaResetSandi.safeParse({ user_id: KELAS, sandi: "pendek" }).success).toBe(false);
    expect(SkemaResetSandi.safeParse({ user_id: KELAS, sandi: "cukupPanjang" }).success).toBe(true);
  });
});
