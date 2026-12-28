import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { SANDI_LEMAH, keEmailLogin, normalisasiNomorInduk } from "./akun";

const Masukan = z.object({
  nama_lengkap: z.string().trim().min(2).max(100),
  nomor_induk: z.string().trim().min(3).max(30),
  sandi: z.string().min(8).max(72),
});

// Satu kali saja: hanya berjalan bila sekolah belum punya admin.
export const buatAdminPertama = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => Masukan.parse(input))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { count, error: cekError } = await supabaseAdmin
      .from("user_roles")
      .select("id", { count: "exact", head: true })
      .eq("role", "admin");
    if (cekError) {
      console.error(cekError);
      return { ok: false as const, pesan: "Gagal memeriksa data. Coba lagi." };
    }
    if ((count ?? 0) > 0) {
      return { ok: false as const, pesan: "Admin sekolah sudah ada. Silakan masuk." };
    }

    const nomor = normalisasiNomorInduk(data.nomor_induk);
    if (nomor.length < 3) return { ok: false as const, pesan: "Nomor induk tidak valid." };

    const { data: dibuat, error } = await supabaseAdmin.auth.admin.createUser({
      email: keEmailLogin(nomor),
      password: data.sandi,
      email_confirm: true,
      user_metadata: { nama_lengkap: data.nama_lengkap, nomor_induk: nomor },
    });
    if (error?.code === "weak_password") {
      return { ok: false as const, pesan: SANDI_LEMAH };
    }
    if (error || !dibuat.user) {
      console.error(error);
      return { ok: false as const, pesan: "Akun tidak dapat dibuat. Periksa isian Anda." };
    }

    // Cek dan insert dilakukan atomik di database; cek di atas hanya jalan pintas.
    const { data: berhasil, error: peranError } = await supabaseAdmin.rpc("klaim_admin_pertama", {
      _user_id: dibuat.user.id,
    });
    if (peranError || !berhasil) {
      if (peranError) console.error(peranError);
      const { error: hapusError } = await supabaseAdmin.auth.admin.deleteUser(dibuat.user.id);
      if (hapusError) console.error(hapusError);
      return {
        ok: false as const,
        pesan: peranError ? "Peran admin gagal disimpan. Coba lagi." : "Admin sekolah sudah ada. Silakan masuk.",
      };
    }

    // Admin pertama memilih sandinya sendiri. Galat di sini hanya berarti ia diminta menggantinya.
    const bebas = await supabaseAdmin.from("profiles").update({ harus_ganti_sandi: false }).eq("id", dibuat.user.id);
    if (bebas.error) console.error(bebas.error);

    return { ok: true as const, nomor_induk: nomor };
  });
