// Jalankan lewat src/test/db/jalankan.sh; dilewati pada `vitest run` biasa.
import { createHmac } from "node:crypto";
import { PostgrestClient } from "@supabase/postgrest-js";
import { describe, expect, test } from "vitest";

const URL_UJI = process.env["UJI_POSTGREST_URL"] ?? "";
const b64 = (o: object) => Buffer.from(JSON.stringify(o)).toString("base64url");
const uid = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, "0")}`;
const KELAS = "11111111-1111-1111-1111-111111111111";
const PEL = "22222222-2222-2222-2222-222222222222";
// PostgreSQL 18 memakai 23001 untuk ON DELETE RESTRICT, versi lama 23503.
const DITAHAN = ["23001", "23503"];

function sebagai(n: number) {
  const isi = `${b64({ alg: "HS256" })}.${b64({ role: "authenticated", sub: uid(n) })}`;
  const ttd = createHmac("sha256", "rahasia-uji-rahasia-uji-rahasia-uji").update(isi).digest("base64url");
  return new PostgrestClient(URL_UJI, { headers: { Authorization: `Bearer ${isi}.${ttd}` } });
}

describe.skipIf(!URL_UJI)("arsip akun dan perlindungan absensi", () => {
  test("admin dan guru tidak bisa menghapus catatan atau sesi, tetapi bisa mengoreksi", async () => {
    for (const n of [1, 3]) {
      const c = sebagai(n);
      expect((await c.from("catatan_absensi").delete().eq("status", "alpa")).error?.code).toBe("42501");
      expect((await c.from("sesi_absensi").delete().eq("pelajaran_id", PEL)).error?.code).toBe("42501");
    }
    const r = await sebagai(3).from("catatan_absensi").update({ status: "izin" }).eq("status", "alpa").select("id");
    expect(r.error).toBeNull();
    expect(r.data!.length).toBeGreaterThan(0);
  });

  test("kelas dan pelajaran yang punya sesi tidak bisa dihapus; yang kosong bisa", async () => {
    const c = sebagai(1);
    expect(DITAHAN).toContain((await c.from("pelajaran").delete().eq("id", PEL)).error?.code);
    expect(DITAHAN).toContain((await c.from("kelas").delete().eq("id", KELAS)).error?.code);
    const k = await c.from("kelas").insert({ nama: "Kosong", tahun_ajaran: "2026/2027" }).select("id").single();
    expect(k.error).toBeNull();
    const hapus = await c.from("kelas").delete().eq("id", (k.data as { id: string }).id);
    expect(hapus.error).toBeNull();
  });

  test("akun nonaktif hanya bisa membaca profilnya; aktif lagi memulihkan akses", async () => {
    const admin = sebagai(1);
    const atur = (n: number, nonaktif: boolean) => admin.from("profiles").update({ nonaktif }).eq("id", uid(n));
    for (const n of [3, 1000001]) {
      expect((await atur(n, true)).error).toBeNull();
      const c = sebagai(n);
      expect((await c.from("pelajaran").select("id")).data).toEqual([]);
      expect((await c.from("catatan_absensi").select("id").limit(1)).data).toEqual([]);
      expect((await c.from("profiles").select("nonaktif")).data).toEqual([{ nonaktif: true }]);
      expect((await c.rpc("has_role", { _user_id: uid(n), _role: n === 3 ? "guru" : "murid" })).data).toBe(false);
    }
    expect((await sebagai(3).from("sesi_absensi").insert({ pelajaran_id: PEL, tanggal: "2031-01-01" })).error?.code).toBe("42501");
    await atur(3, false);
    expect((await sebagai(3).from("pelajaran").select("id")).data).toHaveLength(1);
  });
});
