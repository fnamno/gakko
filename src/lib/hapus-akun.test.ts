import { expect, it, vi } from "vitest";
import { aturNonaktif, hapusSatuAkun } from "./hapus-akun";

function tiruan({ murid = false, gagal = false, nonaktif = false, catatan = false } = {}) {
  const isi: Record<string, string[]> = { "foto-absen": ["a.jpg"], tugas: ["t.pdf"] };
  const deleteUser = vi.fn().mockResolvedValue({ error: gagal ? { message: "x" } : null });
  const update = vi.fn(() => ({ eq: () => ({ select: async () => ({ data: [{ id: "u" }], error: null }) }) }));
  const admin = {
    from: (tabel: string) => ({
      update,
      select: () => ({
        eq: () => ({
          maybeSingle: async () => ({ data: murid ? { id: "m" } : null, error: null }),
          single: async () => ({ data: { nonaktif }, error: null }),
          // Hitungan baris (head: true) dipakai langsung dengan await.
          then: (f: (v: unknown) => unknown) =>
            f({ count: catatan && tabel === "sesi_absensi" ? 1 : 0, error: null }),
        }),
      }),
    }),
    auth: { admin: { deleteUser } },
    storage: {
      from: (b: string) => ({
        list: async () => ({ data: isi[b]!.map((name) => ({ name })), error: null }),
        remove: async (p: string[]) => ((isi[b] = []), { data: p, error: null }),
      }),
    },
  } as unknown as Parameters<typeof hapusSatuAkun>[0];
  return { admin, isi, deleteUser, update };
}

it("murid tanpa catatan: akun, foto, dan berkas tugasnya dihapus", async () => {
  const t = tiruan({ murid: true });
  expect(await hapusSatuAkun(t.admin, "u")).toBe("ok");
  expect(t.isi).toEqual({ "foto-absen": [], tugas: [] });
});

it("guru: lampiran tugas tetap ada", async () => {
  const t = tiruan();
  await hapusSatuAkun(t.admin, "u");
  expect(t.isi["tugas"]).toEqual(["t.pdf"]);
});

it("akun aktif yang punya catatan harus diarsipkan dulu", async () => {
  const t = tiruan({ catatan: true });
  expect(await hapusSatuAkun(t.admin, "u")).toBe("arsipkan");
  expect(t.deleteUser).not.toHaveBeenCalled();
});

it("akun arsip yang punya catatan boleh dihapus permanen", async () => {
  const t = tiruan({ catatan: true, nonaktif: true });
  expect(await hapusSatuAkun(t.admin, "u")).toBe("ok");
});

it("arsip hanya mengubah profil", async () => {
  const t = tiruan({ murid: true });
  expect(await aturNonaktif(t.admin, "u", true)).toBe(true);
  expect(t.update).toHaveBeenCalledWith({ nonaktif: true });
  expect(t.deleteUser).not.toHaveBeenCalled();
});

it("bila akun gagal dihapus, berkas tidak disentuh", async () => {
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  const t = tiruan({ murid: true, gagal: true });
  expect(await hapusSatuAkun(t.admin, "u")).toBe("gagal");
  expect(t.isi["foto-absen"]).toEqual(["a.jpg"]);
  log.mockRestore();
});
