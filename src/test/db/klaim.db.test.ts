// Jalankan lewat src/test/db/jalankan.sh; dilewati pada `vitest run` biasa.
import { execFile } from "node:child_process";
import { createHmac } from "node:crypto";
import { promisify } from "node:util";
import { PostgrestClient } from "@supabase/postgrest-js";
import { beforeEach, describe, expect, test } from "vitest";

const URL_UJI = process.env["UJI_POSTGREST_URL"] ?? "";
const uid = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, "0")}`;
const b64 = (o: object) => Buffer.from(JSON.stringify(o)).toString("base64url");

function klien(role: "anon" | "authenticated" | "service_role") {
  const isi = `${b64({ alg: "HS256" })}.${b64({ role, sub: uid(3) })}`;
  const ttd = createHmac("sha256", "rahasia-uji-rahasia-uji-rahasia-uji").update(isi).digest("base64url");
  return new PostgrestClient(URL_UJI, { headers: { Authorization: `Bearer ${isi}.${ttd}` } });
}
const sql = async (perintah: string) =>
  (await promisify(execFile)("psql", ["-d", "gakko_uji", "-qtA", "-v", "ON_ERROR_STOP=1", "-c", perintah])).stdout.trim();
const jumlahAdmin = () => sql("select count(*) from user_roles where role = 'admin'");
const jeda = (ms: number) => new Promise((r) => setTimeout(r, ms));

describe.skipIf(!URL_UJI)("klaim_admin_pertama", () => {
  beforeEach(async () => {
    await sql("delete from user_roles where role = 'admin'");
  });

  test("klaim kedua menunggu transaksi pertama lalu ditolak", async () => {
    // Transaksi pertama sengaja ditahan 2 detik sebelum commit.
    const pertama = sql(`begin; select klaim_admin_pertama('${uid(3)}'); select pg_sleep(2); commit;`);
    await jeda(500);
    const mulai = Date.now();
    const kedua = await sql(`select klaim_admin_pertama('${uid(4)}')`);
    expect(Date.now() - mulai).toBeGreaterThan(1000);
    expect(kedua).toBe("f");
    expect((await pertama).startsWith("t")).toBe(true);
    expect(await jumlahAdmin()).toBe("1");
  });

  test("banyak klaim serentak lewat API: tepat satu berhasil", async () => {
    const c = klien("service_role");
    const hasil = await Promise.all(
      [1, 2, 3, 4, 5].map((n) => c.rpc("klaim_admin_pertama", { _user_id: uid(n) })),
    );
    expect(hasil.map((h) => h.error)).toEqual([null, null, null, null, null]);
    expect(hasil.filter((h) => h.data === true)).toHaveLength(1);
    expect(await jumlahAdmin()).toBe("1");
  });

  test("anon dan user biasa tidak boleh memanggil", async () => {
    for (const role of ["anon", "authenticated"] as const) {
      const r = await klien(role).rpc("klaim_admin_pertama", { _user_id: uid(3) });
      expect(r.error?.code).toBe("42501");
    }
    expect(await jumlahAdmin()).toBe("0");
  });
});
