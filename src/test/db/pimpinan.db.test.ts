// Jalankan lewat src/test/db/jalankan.sh; dilewati pada `vitest run` biasa.
import { createHmac } from "node:crypto";
import { PostgrestClient } from "@supabase/postgrest-js";
import { describe, expect, test, vi } from "vitest";
import { DAFTAR_STATUS } from "@/lib/absensi";
import {
  keadaanIsi,
  kepatuhanQuery,
  rekapKelasQuery,
  urutkanKepatuhan,
} from "@/lib/rekap-pimpinan";

const h = vi.hoisted(() => ({ c: null as any, permintaan: 0 }));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: { rpc: (n: string, a: object) => h.c.rpc(n, a) },
}));
const URL_UJI = process.env["UJI_POSTGREST_URL"] ?? "";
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
const kelas = () =>
  (rekapKelasQuery("2026-12-14", "2026-12-20").queryFn as any)();
const patuh = (t = "2026-12-14") => (kepatuhanQuery(t).queryFn as any)();

describe.skipIf(!URL_UJI)("rekap_kelas dan kepatuhan_guru", () => {
  test("pimpinan: agregat per kelas, termasuk kelas kosong", async () => {
    for (const n of [1, 5]) {
      sebagai(n);
      h.permintaan = 0;
      const d = await kelas();
      expect(h.permintaan).toBe(1);
      expect(
        d.map((k: any) => [
          k.kelas,
          k.jumlah_murid,
          DAFTAR_STATUS.reduce((t, s) => t + k[s], 0),
        ]),
      ).toEqual([
        ["7A", 1100, 44000],
        ["7B", 1000, 40000],
        ["9Z", 0, 0],
      ]);
    }
  });

  test("pimpinan: kepatuhan per pelajaran, yang belum mengisi di atas", async () => {
    sebagai(1);
    const d = urutkanKepatuhan(await patuh());
    expect(d).toHaveLength(17);
    expect(d[0]).toMatchObject({
      pelajaran: "Mat",
      guru: "Staf 0000003",
      jumlah_murid: 1100,
      jumlah_tercatat: 0,
      ada_sesi: true,
    });
    expect(d.filter((k) => keadaanIsi(k) === "lengkap")).toHaveLength(16);
    expect(d.filter((k) => k.guru === null)).toHaveLength(8);
    expect(
      (await patuh("2020-01-06")).every(
        (k: any) => !k.ada_sesi && k.jumlah_tercatat === 0,
      ),
    ).toBe(true);
  });

  test("selain pimpinan mendapat daftar kosong, anon ditolak", async () => {
    for (const n of [2, 3, 4, 1000001]) {
      sebagai(n);
      expect(await kelas()).toEqual([]);
      expect(await patuh()).toEqual([]);
    }
    sebagai(null);
    await expect(kelas()).rejects.toMatchObject({ code: "42501" });
    await expect(patuh()).rejects.toMatchObject({ code: "42501" });
  });
});
