// Jalankan lewat src/test/db/jalankan.sh; dilewati pada `vitest run` biasa.
import { createHmac } from "node:crypto";
import { PostgrestClient } from "@supabase/postgrest-js";
import { beforeAll, describe, expect, test } from "vitest";

const h = { c: null as unknown as PostgrestClient, permintaan: 0 };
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
const SESI = "aaaaaaaa-0000-0000-0000-000000000001";
let murid = "";

const simpan = async (status: string) => {
  sebagai(3);
  const { error } = await h.c
    .from("catatan_absensi")
    .upsert([{ sesi_id: SESI, murid_id: murid, status }], {
      onConflict: "sesi_id,murid_id",
    });
  expect(error).toBeNull();
};
const riwayat = async () =>
  (
    await h.c
      .from("riwayat_perubahan_absensi")
      .select("status_lama, status_baru, diubah_oleh")
      .order("dibuat_pada")
  ).data;

describe.skipIf(!URL_UJI)("riwayat perubahan absensi", () => {
  beforeAll(async () => {
    sebagai(1);
    murid = (
      (await h.c.from("murid").select("id").eq("profile_id", uid(1000001)))
        .data![0] as { id: string }
    ).id;
  });

  test("trigger hanya mencatat perubahan status, bukan insert atau simpan ulang", async () => {
    await simpan("alpa");
    await simpan("alpa");
    expect(await riwayat()).toEqual([]);
    await simpan("hadir");
    await simpan("hadir");
    await simpan("terlambat");
    await simpan("pulang_awal");
    expect(await riwayat()).toEqual([
      { status_lama: "alpa", status_baru: "hadir", diubah_oleh: uid(3) },
      { status_lama: "hadir", status_baru: "terlambat", diubah_oleh: uid(3) },
      {
        status_lama: "terlambat",
        status_baru: "pulang_awal",
        diubah_oleh: uid(3),
      },
    ]);
  });

  test("klien tidak bisa menulis, mengubah, atau menghapus riwayat", async () => {
    for (const n of [1, 3]) {
      sebagai(n);
      const t = h.c.from("riwayat_perubahan_absensi");
      const baris = {
        catatan_id: SESI,
        sesi_id: SESI,
        murid_id: murid,
        status_lama: "alpa",
        status_baru: "hadir",
      };
      expect((await t.insert(baris)).error?.code).toBe("42501");
      expect(
        (
          await h.c
            .from("riwayat_perubahan_absensi")
            .update({ status_baru: "izin" })
            .eq("sesi_id", SESI)
        ).error?.code,
      ).toBe("42501");
      expect(
        (
          await h.c
            .from("riwayat_perubahan_absensi")
            .delete()
            .eq("sesi_id", SESI)
        ).error?.code,
      ).toBe("42501");
    }
  });

  test("guru pengampu, wali kelas, pimpinan, dan admin boleh membaca, beserta nama pengubah", async () => {
    for (const n of [3, 4, 5, 1]) {
      sebagai(n);
      expect(await riwayat()).toHaveLength(3);
      const r = (
        await h.c.rpc("riwayat_absensi", { _sesi_id: SESI, _murid_id: murid })
      ).data as { nama_pengubah: string }[];
      expect(r.map((x) => x.nama_pengubah)).toEqual([
        "Staf 0000003",
        "Staf 0000003",
        "Staf 0000003",
      ]);
    }
  });

  test("guru lain, orang tua, murid, dan anon tidak boleh", async () => {
    for (const n of [6, 2, 1000001]) {
      sebagai(n);
      expect(await riwayat()).toEqual([]);
      expect(
        (await h.c.rpc("riwayat_absensi", { _sesi_id: SESI, _murid_id: murid }))
          .data,
      ).toEqual([]);
    }
    sebagai(null);
    expect(
      (await h.c.rpc("riwayat_absensi", { _sesi_id: SESI, _murid_id: murid }))
        .error?.code,
    ).toBe("42501");
  });

  test("query halaman absensi bisa menyertakan riwayat dan catatan sekaligus", async () => {
    sebagai(3);
    const r = await h.c
      .from("sesi_absensi")
      .select(
        "id, catatan_absensi(murid_id, status), riwayat_perubahan_absensi(murid_id)",
      )
      .eq("id", SESI)
      .single();
    expect(r.error).toBeNull();
    const d = r.data as unknown as {
      catatan_absensi: unknown[];
      riwayat_perubahan_absensi: unknown[];
    };
    expect([
      d.catatan_absensi.length,
      d.riwayat_perubahan_absensi.length,
    ]).toEqual([1, 3]);
  });
});
