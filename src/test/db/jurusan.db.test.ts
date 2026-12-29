// Jalankan lewat src/test/db/jalankan.sh; dilewati pada `vitest run` biasa.
import { createHmac } from "node:crypto";
import { PostgrestClient } from "@supabase/postgrest-js";
import { describe, expect, test } from "vitest";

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
const KELAS = "11111111-1111-1111-1111-111111111111";
const aktif = async () =>
  (
    (await h.c.from("pengaturan_sekolah").select("jurusan_aktif")).data![0] as {
      jurusan_aktif: boolean;
    }
  ).jurusan_aktif;

describe.skipIf(!URL_UJI)("jurusan", () => {
  test("bawaan nonaktif; hanya admin yang mengaktifkan", async () => {
    sebagai(3);
    expect(await aktif()).toBe(false);
    await h.c
      .from("pengaturan_sekolah")
      .update({ jurusan_aktif: true })
      .eq("id", true);
    expect(await aktif()).toBe(false);
    expect(
      (
        await h.c
          .from("jurusan")
          .insert({ nama: "Teknik Jaringan", singkatan: "TJKT" })
      ).error?.code,
    ).toBe("42501");
    sebagai(1);
    await h.c
      .from("pengaturan_sekolah")
      .update({ jurusan_aktif: true })
      .eq("id", true);
    expect(await aktif()).toBe(true);
  });

  test("singkatan unik dan sah; satu jurusan banyak kelas; yang terpakai tidak bisa dihapus", async () => {
    sebagai(1);
    const j = await h.c
      .from("jurusan")
      .insert({ nama: "Teknik Jaringan", singkatan: "TJKT" })
      .select("id")
      .single();
    const id = (j.data as { id: string }).id;
    expect(
      (await h.c.from("jurusan").insert({ nama: "Lain", singkatan: "TJKT" }))
        .error?.code,
    ).toBe("23505");
    expect(
      (await h.c.from("jurusan").insert({ nama: "Lain", singkatan: "t j" }))
        .error?.code,
    ).toBe("23514");
    await h.c.from("kelas").update({ jurusan_id: id }).eq("id", KELAS);
    await h.c
      .from("kelas")
      .insert({ nama: "X TJKT 2", tahun_ajaran: "2026/2027", jurusan_id: id });
    expect(
      (await h.c.from("kelas").select("id").eq("jurusan_id", id)).data,
    ).toHaveLength(2);
    expect((await h.c.from("jurusan").delete().eq("id", id)).error?.code).toBe(
      "23503",
    );
    sebagai(null);
    expect((await h.c.from("jurusan").select("id")).error?.code).toBe("42501");
  });
});
