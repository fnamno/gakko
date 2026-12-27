// Jalankan lewat src/test/db/jalankan.sh; dilewati pada `vitest run` biasa.
import { createHmac } from "node:crypto";
import { PostgrestClient } from "@supabase/postgrest-js";
import { describe, expect, test, vi } from "vitest";

const h = vi.hoisted(() => ({ c: null as any, permintaan: 0 }));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: (t: string) => h.c.from(t),
    rpc: (...a: any[]) => h.c.rpc(...a),
  },
}));
import { daftarAkunQuery, daftarGuruQuery } from "@/lib/admin-data";
import { ringkasanAbsensi } from "@/lib/ringkasan";

const URL_UJI = process.env["UJI_POSTGREST_URL"] ?? "";
const id = (n: number) =>
  `00000000-0000-0000-0000-${String(n).padStart(12, "0")}`;
const b64 = (o: object) => Buffer.from(JSON.stringify(o)).toString("base64url");

function sebagai(n: number | null) {
  const headers: Record<string, string> = {};
  if (n !== null) {
    const isi = `${b64({ alg: "HS256" })}.${b64({ role: "authenticated", sub: id(n) })}`;
    const ttd = createHmac("sha256", "rahasia-uji-rahasia-uji-rahasia-uji")
      .update(isi)
      .digest("base64url");
    headers["Authorization"] = `Bearer ${isi}.${ttd}`;
  }
  h.c = new PostgrestClient(URL_UJI, {
    headers,
    fetch: (...a: Parameters<typeof fetch>) => {
      h.permintaan++;
      return fetch(...a);
    },
  });
}
const akun = (cari: string, peran: any, halaman: number) =>
  (daftarAkunQuery(cari, peran, halaman).queryFn as any)() as Promise<{
    akun: any[];
    total: number;
  }>;
async function muridId(profil: number): Promise<string> {
  sebagai(1);
  return (await h.c.from("murid").select("id").eq("profile_id", id(profil)))
    .data[0].id;
}
const jumlah = async () =>
  (await h.c.rpc("jumlah_pengumpulan")).data as {
    tugas_id: string;
    jumlah: number;
  }[];
const total = (x: { jumlah: number }[]) => x.reduce((a, b) => a + b.jumlah, 0);
const KOSONG = { hadir: 0, terlambat: 0, pulang_awal: 0, izin: 0, sakit: 0, alpa: 0 };
const PENUH = { hadir: 1100, terlambat: 60, pulang_awal: 40, izin: 150, sakit: 100, alpa: 50 };

describe.skipIf(!URL_UJI)("pagination dan RPC", () => {
  test("halaman pertama, terakhir, dan di luar jangkauan", async () => {
    sebagai(1);
    const awal = await akun("", null, 0);
    expect([awal.akun.length, awal.total]).toEqual([50, 2105]);
    expect((await akun("", null, 42)).akun).toHaveLength(5);
    expect(await akun("", null, 43)).toEqual({ akun: [], total: 2105 });
    expect(await akun("", null, 999)).toEqual({ akun: [], total: 2105 });
  });

  test("semua halaman tanpa duplikat atau terlewat, termasuk nama kembar", async () => {
    sebagai(1);
    const ids: string[] = [];
    for (let p = 0; p < 43; p++)
      ids.push(...(await akun("", null, p)).akun.map((a) => a.id));
    expect(ids).toHaveLength(2105);
    expect(new Set(ids).size).toBe(2105);
  });

  test("pencarian, termasuk tanpa hasil dan karakter khusus", async () => {
    sebagai(1);
    expect((await akun("1002100", null, 0)).total).toBe(1);
    expect((await akun("mUrId kEmBaR", null, 0)).total).toBe(300);
    for (const kata of ["tidak-ada", "%", "_", "\\", "a,b)("]) {
      expect(await akun(kata, null, 0)).toEqual({ akun: [], total: 0 });
    }
    expect(await akun("tidak-ada", "murid", 3)).toEqual({ akun: [], total: 0 });
  });

  test("tab peran difilter di server", async () => {
    sebagai(1);
    for (const [peran, n] of [
      ["admin", 1],
      ["guru", 2],
      ["murid", 2100],
      ["orang_tua", 1],
    ] as const) {
      const r = await akun("", peran, 0);
      expect(r.total).toBe(n);
      expect(r.akun.every((a) => a.peran === peran)).toBe(true);
    }
    expect(await (daftarGuruQuery.queryFn as any)()).toHaveLength(2);
  });

  test("filter kelas pada akun murid dilakukan di server", async () => {
    sebagai(1);
    const cari = (kelasId: string, halaman = 0) => (daftarAkunQuery("", "murid", halaman, kelasId).queryFn as any)();
    expect((await cari("11111111-1111-1111-1111-111111111111")).total).toBe(2100);
    expect(await cari("99999999-9999-9999-9999-999999999999")).toEqual({ akun: [], total: 0 });
    expect(await cari("11111111-1111-1111-1111-111111111111", 99)).toEqual({ akun: [], total: 2100 });
  });

  test("anon tidak boleh memanggil RPC", async () => {
    sebagai(null);
    for (const [nama, arg] of [
      ["cari_akun", {}],
      ["ringkasan_absensi", { _murid_ids: [] }],
      ["jumlah_pengumpulan", {}],
    ] as const) {
      expect((await h.c.rpc(nama, arg)).error?.code).toBe("42501");
    }
  });

  test("murid A tidak boleh membaca ringkasan murid B", async () => {
    const a = await muridId(1000001);
    const b = await muridId(1000002);
    sebagai(1000001);
    const r = await ringkasanAbsensi([a, b]);
    expect(r(a)).toEqual(PENUH);
    expect(r(b)).toEqual(KOSONG);
    expect(
      (await h.c.rpc("ringkasan_absensi", { _murid_ids: [b] })).data,
    ).toEqual([]);
  });

  test("ringkasan: orang tua, guru pengampu, pimpinan boleh; guru lain tidak", async () => {
    const a = await muridId(1000001);
    for (const n of [2, 3, 5]) {
      sebagai(n);
      expect((await ringkasanAbsensi([a]))(a)).toEqual(PENUH);
    }
    sebagai(4);
    expect((await ringkasanAbsensi([a]))(a)).toEqual(KOSONG);
  });

  test("murid hanya melihat akunnya sendiri", async () => {
    sebagai(1000003);
    expect((await akun("", null, 0)).total).toBe(1);
  });

  test("jumlah_pengumpulan: satu permintaan, utuh, dan mengikuti RLS", async () => {
    sebagai(3);
    h.permintaan = 0;
    const guru = await jumlah();
    expect(h.permintaan).toBe(1);
    expect(guru).toHaveLength(1102);
    expect(total(guru)).toBe(3400);
    sebagai(1000001);
    expect(total(await jumlah())).toBe(2);
    sebagai(4);
    expect(await jumlah()).toEqual([]);
  });
});
