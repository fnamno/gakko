import { z } from "zod";

// Aturan isian admin, dipakai di formulir dan di server.
export const SkemaAkunBaru = z
  .object({
    nama_lengkap: z.string().trim().min(2, "Nama minimal 2 huruf.").max(100, "Nama terlalu panjang."),
    nomor_induk: z
      .string()
      .trim()
      .min(3, "Nomor induk minimal 3 karakter.")
      .max(30, "Nomor induk maksimal 30 karakter."),
    sandi: z.string().min(8, "Kata sandi minimal 8 karakter.").max(72, "Kata sandi terlalu panjang."),
    peran: z.enum(["guru", "murid", "orang_tua", "kepala_sekolah", "kesiswaan"]),
    nomor_induk_anak: z.string().trim().max(30).optional(),
    kelas_id: z.string().uuid().nullable(),
  })
  .refine((d) => d.peran !== "orang_tua" || !!d.nomor_induk_anak, {
    message: "Isi nomor induk anak.",
    path: ["nomor_induk_anak"],
  })
  .refine((d) => d.peran !== "murid" || !!d.kelas_id, {
    message: "Murid harus dimasukkan ke sebuah kelas.",
    path: ["kelas_id"],
  });

export const SkemaResetSandi = z.object({
  user_id: z.string().uuid(),
  sandi: z.string().min(8, "Kata sandi minimal 8 karakter.").max(72, "Kata sandi terlalu panjang."),
});

/** Pesan galat pertama dari zod, untuk ditampilkan di formulir. */
export function pesanGalat(err: z.ZodError): string {
  return err.issues[0]?.message ?? "Isian tidak valid.";
}
