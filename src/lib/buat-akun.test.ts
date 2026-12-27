import { expect, it, vi } from "vitest";
import { simpanAkun } from "./buat-akun";

const akun = {
  nama_lengkap: "Sari",
  nomor_induk: "123",
  sandi: "rahasia-sekali",
  peran: "guru" as const,
  kelas_id: null,
};
function tiruan(
  sudahAda: boolean,
  error: { status?: number; code?: string } | null = null,
) {
  const createUser = vi
    .fn()
    .mockResolvedValue({ data: { user: error ? null : { id: "u" } }, error });
  const insert = vi.fn().mockResolvedValue({ error: null });
  const admin = {
    from: () => ({
      insert,
      select: () => ({
        eq: () => ({
          maybeSingle: async () => ({ data: sudahAda ? { id: "x" } : null }),
        }),
      }),
    }),
    auth: { admin: { createUser } },
  } as unknown as Parameters<typeof simpanAkun>[0];
  return { admin, createUser, insert };
}

it("nomor induk yang sudah ada dilewati tanpa membuat akun", async () => {
  const t = tiruan(true);
  expect((await simpanAkun(t.admin, akun)).status).toBe("ada");
  expect(t.createUser).not.toHaveBeenCalled();
});

it("akun baru dibuat beserta perannya", async () => {
  const t = tiruan(false);
  expect(await simpanAkun(t.admin, akun)).toEqual({ status: "dibuat" });
  expect(t.insert).toHaveBeenCalledWith({ user_id: "u", role: "guru" });
});

it("429 dilaporkan agar diulang, dan sandi tidak masuk log", async () => {
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  expect(
    (await simpanAkun(tiruan(false, { status: 429 }).admin, akun)).status,
  ).toBe("batas");
  expect(JSON.stringify(log.mock.calls)).not.toContain(akun.sandi);
  log.mockRestore();
});
