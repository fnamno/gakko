// Jalankan lewat src/test/db/jalankan.sh; dilewati pada `vitest run` biasa.
import { execFile } from "node:child_process";
import { createHmac } from "node:crypto";
import { promisify } from "node:util";
import { PostgrestClient } from "@supabase/postgrest-js";
import { describe, expect, test, vi } from "vitest";

const h = vi.hoisted(() => ({ c: null as unknown as PostgrestClient, permintaan: 0 }));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: (t: string) => h.c.from(t),
    rpc: (nama: string, arg: object) => h.c.rpc(nama, arg),
  },
}));
import { DAFTAR_STATUS, type StatusHadir } from "@/lib/absensi";
import { ambilRincian, rekapQuery } from "@/routes/_authenticated/_app/rekap";

const URL_UJI = process.env["UJI_POSTGREST_URL"] ?? "";
const KELAS_B = "55555555-5555-5555-5555-555555555555";
const b64 = (o: object) => Buffer.from(JSON.stringify(o)).toString("base64url");

function sebagai(n: number | null) {
  const headers: Record<string, string> = {};
  if (n !== null) {
    const sub = `00000000-0000-0000-0000-${String(n).padStart(12, "0")}`;
    const isi = `${b64({ alg: "HS256" })}.${b64({ role: "authenticated", sub })}`;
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
async function rekap(kelas?: string) {
  h.permintaan = 0;
  const mulai = Date.now();
  const data = await rekapQuery("2026-12-14", "2026-12-20", kelas).queryFn();
  console.log(`rekap: ${data.length} murid, ${Date.now() - mulai} ms`);
  expect(h.permintaan).toBe(1);
  return data;
}
const jam = (d: Awaited<ReturnType<typeof rekap>>) =>
  d.reduce((n, m) => n + DAFTAR_STATUS.reduce((t, s) => t + m[s], 0), 0);

describe.skipIf(!URL_UJI)("rekap_pekan", () => {
  test("admin dan kesiswaan: semua murid dalam satu permintaan", async () => {
    for (const n of [1, 5]) {
      sebagai(n);
      const d = await rekap();
      expect(d).toHaveLength(2100);
      expect(jam(d)).toBe(84000);
    }
  });

  test("angka per murid sama dengan hitungan dari rincian", async () => {
    sebagai(1);
    const d = await rekap(KELAS_B);
    const rinci = (await ambilRincian("2026-12-14", "2026-12-20", KELAS_B)) as unknown as {
      status: StatusHadir;
      murid: { profiles: { nomor_induk: string } };
    }[];
    expect(rinci).toHaveLength(jam(d));
    const hitung = new Map<string, number>();
    for (const r of rinci) {
      const k = `${r.murid.profiles.nomor_induk}:${r.status}`;
      hitung.set(k, (hitung.get(k) ?? 0) + 1);
    }
    for (const m of d) {
      for (const s of DAFTAR_STATUS) {
        expect(m[s]).toBe(hitung.get(`${m.nomor_induk}:${s}`) ?? 0);
      }
    }
  });

  test("filter kelas, pekan kosong, dan RLS", async () => {
    sebagai(1);
    expect((await rekap(KELAS_B)).every((m) => m.kelas === "7B")).toBe(true);
    expect(await rekapQuery("2020-01-06", "2020-01-12").queryFn()).toEqual([]);
    sebagai(3); // guru pengampu 7A saja
    expect((await rekap()).every((m) => m.kelas === "7A")).toBe(true);
    expect(await rekap(KELAS_B)).toEqual([]);
    sebagai(4); // wali 7B
    const wali = await rekap();
    expect(wali).toHaveLength(1000);
    expect(wali.every((m) => m.kelas === "7B")).toBe(true);
    sebagai(1000001); // murid: hanya dirinya
    expect(await rekap()).toHaveLength(1);
  });

  test("status baru ikut terhitung dan DAFTAR_STATUS sama dengan enum database", async () => {
    sebagai(1);
    const d = await rekap();
    for (const s of DAFTAR_STATUS) expect(d.reduce((n, m) => n + m[s], 0)).toBeGreaterThan(0);
    const { stdout } = await promisify(execFile)("psql", ["-d", "gakko_uji", "-tAc", "select unnest(enum_range(null::status_hadir))"]);
    expect(stdout.trim().split("\n").sort()).toEqual([...DAFTAR_STATUS].sort());
  });

  test("anon ditolak", async () => {
    sebagai(null);
    await expect(rekapQuery("2026-12-14", "2026-12-20").queryFn()).rejects.toMatchObject({
      code: "42501",
    });
  });
});
