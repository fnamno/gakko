import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { SkemaAkunBaru, SkemaResetSandi } from "./admin-skema";
import { SANDI_LEMAH, keEmailLogin, normalisasiNomorInduk } from "./akun";
import type { z } from "zod";

type Hasil = { ok: true } | { ok: false; pesan: string };

export const buatAkun = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: z.input<typeof SkemaAkunBaru>) => SkemaAkunBaru.parse(input))
  .handler(async ({ data, context }): Promise<Hasil> => {
    const { data: isAdmin } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (!isAdmin) return { ok: false, pesan: "Hanya admin yang boleh membuat akun." };

    const nomor = normalisasiNomorInduk(data.nomor_induk);
    if (nomor.length < 3) return { ok: false, pesan: "Nomor induk tidak valid." };

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: ada } = await supabaseAdmin
      .from("profiles")
      .select("id")
      .eq("nomor_induk", nomor)
      .maybeSingle();
    if (ada) return { ok: false, pesan: `Nomor induk ${nomor} sudah dipakai.` };

    let anakId: string | null = null;
    if (data.peran === "orang_tua") {
      const induk = normalisasiNomorInduk(data.nomor_induk_anak ?? "");
      const { data: anak } = await supabaseAdmin.from("profiles").select("id, murid(id)").eq("nomor_induk", induk).maybeSingle();
      const m = Array.isArray(anak?.murid) ? anak.murid[0] : anak?.murid;
      if (!m) return { ok: false, pesan: "Murid dengan nomor induk itu tidak ditemukan." };
      anakId = m.id;
    }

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
      return { ok: false, pesan: "Akun tidak dapat dibuat. Periksa isian Anda." };
    }
    const uid = dibuat.user.id;

    const { error: peranError } = await supabaseAdmin
      .from("user_roles")
      .insert({ user_id: uid, role: data.peran });
    const { error: muridError } =
      data.peran === "murid"
        ? await supabaseAdmin.from("murid").insert({ profile_id: uid, kelas_id: data.kelas_id })
        : { error: null };

    const { error: waliError } = anakId
      ? await supabaseAdmin.from("orang_tua_murid").insert({ orang_tua_id: uid, murid_id: anakId })
      : { error: null };

    if (peranError || muridError || waliError) {
      console.error(peranError ?? muridError ?? waliError);
      await supabaseAdmin.auth.admin.deleteUser(uid);
      return { ok: false, pesan: "Akun gagal disimpan. Coba lagi." };
    }
    return { ok: true };
  });

export const resetSandi = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: z.input<typeof SkemaResetSandi>) => SkemaResetSandi.parse(input))
  .handler(async ({ data, context }): Promise<Hasil> => {
    const { data: isAdmin } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (!isAdmin) return { ok: false, pesan: "Hanya admin yang boleh mereset kata sandi." };

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.auth.admin.updateUserById(data.user_id, {
      password: data.sandi,
    });
    if (error?.code === "weak_password") return { ok: false, pesan: SANDI_LEMAH };
    if (error) {
      console.error(error);
      return { ok: false, pesan: "Kata sandi gagal diganti. Coba lagi." };
    }
    return { ok: true };
  });
