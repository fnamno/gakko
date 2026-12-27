import { expect, it, vi } from "vitest";
import { hapusSatuAkun } from "./hapus-akun";

function tiruan(murid: boolean, gagal = false) {
  const isi: Record<string, string[]> = {
    "foto-absen": ["a.jpg"],
    tugas: ["t.pdf"],
  };
  const deleteUser = vi
    .fn()
    .mockResolvedValue({ error: gagal ? { message: "x" } : null });
  const admin = {
    from: () => ({
      select: () => ({
        eq: () => ({
          maybeSingle: async () => ({
            data: murid ? { id: "m" } : null,
            error: null,
          }),
        }),
      }),
    }),
    auth: { admin: { deleteUser } },
    storage: {
      from: (b: string) => ({
        list: async () => ({
          data: isi[b]!.map((name) => ({ name })),
          error: null,
        }),
        remove: async (p: string[]) => (
          (isi[b] = []),
          { data: p, error: null }
        ),
      }),
    },
  } as unknown as Parameters<typeof hapusSatuAkun>[0];
  return { admin, isi, deleteUser };
}

it("murid: akun, foto, dan berkas tugasnya dihapus", async () => {
  const t = tiruan(true);
  expect(await hapusSatuAkun(t.admin, "u")).toBe(true);
  expect(t.isi).toEqual({ "foto-absen": [], tugas: [] });
});

it("guru: lampiran tugas tetap ada", async () => {
  const t = tiruan(false);
  await hapusSatuAkun(t.admin, "u");
  expect(t.isi["tugas"]).toEqual(["t.pdf"]);
});

it("bila akun gagal dihapus, berkas tidak disentuh", async () => {
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  const t = tiruan(true, true);
  expect(await hapusSatuAkun(t.admin, "u")).toBe(false);
  expect(t.isi["foto-absen"]).toEqual(["a.jpg"]);
  log.mockRestore();
});
