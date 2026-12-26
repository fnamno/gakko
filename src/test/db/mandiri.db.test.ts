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
const uid = (n: number) =>
  `00000000-0000-0000-0000-${String(n).padStart(12, "0")}`;
const sesi = (n: number) => `aaaaaaaa-0000-0000-0000-00000000000${n}`;

async function buka(n: number, menit: number, jamHp = Date.now()) {
  sebagai(3);
  const { error } = await h.c.from("sesi_mandiri").upsert({
    sesi_id: sesi(n),
    lokasi_lat: 0,
    lokasi_lng: 0,
    radius_m: 50,
    aktif: true,
    dibuka_pada: new Date(jamHp).toISOString(),
    berakhir_pada: new Date(jamHp + menit * 60_000).toISOString(),
  });
  expect(error).toBeNull();
  const r = await h.c
    .from("sesi_mandiri")
    .select("dibuka_pada, berakhir_pada")
    .eq("sesi_id", sesi(n));
  const x = r.data![0] as { dibuka_pada: string; berakhir_pada: string };
  return {
    buka: Date.parse(x.dibuka_pada),
    akhir: Date.parse(x.berakhir_pada),
  };
}
async function absen(
  murid: number,
  n: number,
  foto = `${uid(murid)}/a.jpg`,
  lat = 0,
) {
  sebagai(murid);
  const { error } = await h.c.rpc("absen_mandiri", {
    _sesi_id: sesi(n),
    _lat: lat,
    _lng: 0,
    _foto_path: foto,
  });
  return error?.message ?? "ok";
}

describe.skipIf(!URL_UJI)("absen_mandiri", () => {
  test("waktu memakai jam server dan dibatasi 12 jam", async () => {
    const x = await buka(1, 24 * 60, Date.now() + 3 * 86_400_000);
    expect(Math.abs(x.buka - Date.now())).toBeLessThan(60_000);
    expect(x.akhir - x.buka).toBe(12 * 3_600_000);
    sebagai(3);
    await h.c
      .from("sesi_mandiri")
      .update({ berakhir_pada: "2099-01-01" })
      .eq("sesi_id", sesi(1));
    const r = await h.c
      .from("sesi_mandiri")
      .select("berakhir_pada")
      .eq("sesi_id", sesi(1));
    expect(
      Date.parse((r.data![0] as { berakhir_pada: string }).berakhir_pada),
    ).toBe(x.akhir);
  });

  test("sesi habis, ditutup, atau tidak ada ditolak", async () => {
    await buka(2, 0);
    expect(await absen(1000001, 2)).toMatch("sudah habis");
    await buka(3, 15);
    sebagai(3);
    await h.c
      .from("sesi_mandiri")
      .update({ aktif: false })
      .eq("sesi_id", sesi(3));
    expect(await absen(1000001, 3)).toMatch("tidak aktif");
    expect(await absen(1000001, 4)).toMatch("tidak aktif");
  });

  test("murid tidak bisa memperpanjang sesi", async () => {
    sebagai(1000001);
    const r = await h.c
      .from("sesi_mandiri")
      .update({ aktif: true })
      .eq("sesi_id", sesi(3))
      .select();
    expect(r.data).toEqual([]);
  });

  test("foto harus milik sendiri, ada, dan belum pernah dipakai", async () => {
    await buka(1, 15);
    for (const foto of [
      `${uid(1000002)}/a.jpg`,
      `${uid(1000001)}/tidak-ada.jpg`,
      `${uid(1000001)}/x/a.jpg`,
      "",
    ]) {
      expect(await absen(1000001, 1, foto)).toMatch("tidak valid");
    }
    expect(await absen(1000001, 1, undefined, 1)).toMatch("di luar radius");
    expect(await absen(1000001, 1)).toBe("ok");
    await buka(3, 15);
    expect(await absen(1000001, 3)).toMatch("sudah pernah dipakai");
  });

  test("catatan yang sudah ada tidak ditimpa", async () => {
    const murid = async (n: number) => {
      sebagai(1);
      return (
        (await h.c.from("murid").select("id").eq("profile_id", uid(n)))
          .data![0] as { id: string }
      ).id;
    };
    const id2 = await murid(1000002);
    sebagai(3);
    await h.c
      .from("catatan_absensi")
      .insert({ sesi_id: sesi(1), murid_id: id2, status: "alpa" });
    expect(await absen(1000002, 1)).toMatch("sudah dicatat");
    // Koreksi guru atas absen mandiri tidak boleh dibalik murid.
    const id1 = await murid(1000001);
    sebagai(3);
    await h.c
      .from("catatan_absensi")
      .update({ status: "alpa" })
      .eq("sesi_id", sesi(1))
      .eq("murid_id", id1);
    expect(await absen(1000001, 1, `${uid(1000001)}/b.jpg`)).toMatch(
      "sudah dicatat",
    );
    sebagai(3);
    const r = await h.c
      .from("catatan_absensi")
      .select("status")
      .eq("sesi_id", sesi(1));
    expect((r.data as { status: string }[]).map((c) => c.status)).toEqual([
      "alpa",
      "alpa",
    ]);
  });

  test("simpan guru dengan ignoreDuplicates tidak menimpa absen mandiri", async () => {
    await buka(3, 15);
    expect(await absen(1000004, 3)).toBe("ok");
    sebagai(1);
    const m = (await h.c.from("murid").select("id").eq("profile_id", uid(1000004))).data![0] as { id: string };
    sebagai(3);
    const { error } = await h.c
      .from("catatan_absensi")
      .upsert([{ sesi_id: sesi(3), murid_id: m.id, status: "alpa" }], { onConflict: "sesi_id,murid_id", ignoreDuplicates: true });
    expect(error).toBeNull();
    const r = await h.c.from("catatan_absensi").select("status, cara").eq("sesi_id", sesi(3)).eq("murid_id", m.id);
    expect(r.data).toEqual([{ status: "hadir", cara: "mandiri" }]);
  });

  test("daftar sesi murid hanya yang masih berlaku, beserta sisa waktu", async () => {
    sebagai(1000003);
    const d = (await h.c.rpc("sesi_mandiri_saya")).data as {
      sesi_id: string;
      sisa_detik: number;
    }[];
    expect(d.map((x) => x.sesi_id).sort()).toEqual([sesi(1), sesi(3)]);
    expect(d.every((x) => x.sisa_detik > 800 && x.sisa_detik <= 900)).toBe(
      true,
    );
  });
});
