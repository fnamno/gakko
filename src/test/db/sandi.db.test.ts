// Jalankan lewat src/test/db/jalankan.sh; dilewati pada `vitest run` biasa.
import { execFile } from "node:child_process";
import { createHmac } from "node:crypto";
import { promisify } from "node:util";
import { PostgrestClient } from "@supabase/postgrest-js";
import { describe, expect, test, vi } from "vitest";
vi.mock("@/integrations/supabase/client", () => ({
  supabase: { from: (t: string) => h.c.from(t) },
}));
import { muridWaliQuery } from "@/lib/murid-wali";
import { bolehResetSandi } from "@/lib/reset-sandi";

const h = vi.hoisted(() => ({ c: null as any, permintaan: 0 }));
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
const uid = (n: number) =>
  `00000000-0000-0000-0000-${String(n).padStart(12, "0")}`;
const sql = async (p: string) =>
  (
    await promisify(execFile)("psql", [
      "-d",
      "gakko_uji",
      "-qtA",
      "-v",
      "ON_ERROR_STOP=1",
      "-c",
      p,
    ])
  ).stdout.trim();
const flag = (n: number) =>
  sql(`select harus_ganti_sandi from profiles where id='${uid(n)}'`);
const gantiHash = (n: number, hash: string) =>
  sql(
    `update auth.users set encrypted_password='${hash}' where id='${uid(n)}'`,
  );
const selesai = async () => (await h.c.rpc("selesai_ganti_sandi")).data;

function service() {
  const isi = `${b64({ alg: "HS256" })}.${b64({ role: "service_role" })}`;
  const ttd = createHmac("sha256", "rahasia-uji-rahasia-uji-rahasia-uji")
    .update(isi)
    .digest("base64url");
  return new PostgrestClient(URL_UJI, {
    headers: { Authorization: `Bearer ${isi}.${ttd}` },
  }) as any;
}

describe.skipIf(!URL_UJI)("wajib ganti sandi dan reset oleh wali", () => {
  test("migrasi: akun lama false, akun baru true", async () => {
    await sql(
      "drop trigger profiles_sidik_sandi on profiles; alter table profiles drop column harus_ganti_sandi",
    );
    await promisify(execFile)("psql", [
      "-d",
      "gakko_uji",
      "-q",
      "-v",
      "ON_ERROR_STOP=1",
      "-f",
      "supabase/migrations/20270104000000_wajib_ganti_sandi.sql",
    ]);
    expect(
      await sql("select count(*) from profiles where harus_ganti_sandi"),
    ).toBe("0");
    await sql(
      `insert into auth.users(id, encrypted_password) values ('${uid(9)}','awal')`,
    );
    await sql(
      `insert into profiles(id,nama_lengkap,nomor_induk) values ('${uid(9)}','Baru','0000009') on conflict (id) do nothing`,
    );
    expect(await flag(9)).toBe("t");
    await sql("notify pgrst, 'reload schema'");
    await new Promise((r) => setTimeout(r, 1500));
  });

  test("penanda hanya hilang setelah sandi benar-benar diganti", async () => {
    sebagai(9);
    expect(await selesai()).toBe(false);
    expect(await flag(9)).toBe("t");
    await gantiHash(9, "baru");
    expect(await selesai()).toBe(true);
    expect(await flag(9)).toBe("f");
  });

  test("reset menandai lagi, dan sidik yang dicatat adalah sandi hasil reset", async () => {
    await gantiHash(9, "hasil-reset");
    await service()
      .from("profiles")
      .update({ harus_ganti_sandi: true })
      .eq("id", uid(9));
    sebagai(9);
    expect(await selesai()).toBe(false);
    await gantiHash(9, "milik-sendiri");
    expect(await selesai()).toBe(true);
  });

  test("klien tidak bisa mengubah penanda sendiri atau membaca sidik; anon ditolak", async () => {
    await sql(
      `update profiles set harus_ganti_sandi = true where id='${uid(1000001)}'`,
    );
    sebagai(1000001);
    await h.c
      .from("profiles")
      .update({ harus_ganti_sandi: false })
      .eq("id", uid(1000001));
    expect(await flag(1000001)).toBe("t");
    expect((await h.c.from("sidik_sandi_awal").select("*")).error?.code).toBe(
      "42501",
    );
    sebagai(null);
    expect((await h.c.rpc("selesai_ganti_sandi")).error?.code).toBe("42501");
  });

  test("menu reset sandi hanya memuat murid kelas wali, walau wali tidak mengajar di sana", async () => {
    await sql(`update kelas set wali_kelas_id='${uid(4)}' where nama='8B'`);
    await sql("update profiles set harus_ganti_sandi=false");
    sebagai(4);
    const d = await (muridWaliQuery(uid(4)).queryFn as any)();
    expect(d.map((m: any) => [m.profil_id, m.kelas])).toEqual([
      [uid(1000002), "8B"],
    ]);
    expect(d[0].nama).not.toBe("-");
    // Meminta atas nama wali lain tetap dibatasi RLS dan filter: tidak ada murid 7A yang bocor.
    expect(await (muridWaliQuery(uid(3)).queryFn as any)()).toEqual([]);
    await sql(`update kelas set wali_kelas_id=null where nama='8B'`);
  });

  test("siapa boleh mereset sandi", async () => {
    const c = service();
    const boleh = (pemanggil: number, target: number, admin = false) =>
      bolehResetSandi(c, uid(pemanggil), admin, uid(target));
    expect(await boleh(3, 1000001)).toBe(true); // wali 7A, murid 7A
    expect(await boleh(3, 1000002)).toBe(false); // murid kelas lain
    expect(await boleh(4, 1000001)).toBe(false); // guru bukan wali
    expect(await boleh(3, 4)).toBe(false); // target guru
    expect(await boleh(1000001, 1000003)).toBe(false);
    expect(await boleh(1, 4, true)).toBe(true); // admin
    await sql(
      `insert into user_roles(user_id,role) values ('${uid(1000001)}','admin')`,
    );
    expect(await boleh(3, 1000001)).toBe(false); // murid yang juga berperan lain
  });
});
