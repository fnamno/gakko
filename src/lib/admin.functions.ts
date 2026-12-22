import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { SkemaAkunBaru, SkemaResetSandi } from "./admin-skema";
import { DOMAIN_SINTETIS, SANDI_LEMAH, keEmailLogin, normalisasiNomorInduk } from "./akun";
import { z } from "zod";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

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
      const { data: anak } = await supabaseAdmin.from("profiles").select("id, murid!murid_profile_id_fkey(id)").eq("nomor_induk", induk).maybeSingle();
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

async function pastikanAdmin(context: { supabase: SupabaseClient<Database>; userId: string }) {
  const { data } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
  if (!data) throw new Error("Khusus admin.");
  return (await import("@/integrations/supabase/client.server")).supabaseAdmin;
}

export const ubahAkun = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: { user_id: string; nama_lengkap: string; nomor_induk: string }) =>
    z.object({ user_id: z.string().uuid(), nama_lengkap: z.string().trim().min(2).max(100), nomor_induk: z.string().trim().min(3).max(30) }).parse(i))
  .handler(async ({ data, context }): Promise<Hasil> => {
    const admin = await pastikanAdmin(context);
    const nomor = normalisasiNomorInduk(data.nomor_induk);
    if (nomor.length < 3) return { ok: false, pesan: "Nomor induk tidak valid." };
    const { data: ada } = await admin.from("profiles").select("id").eq("nomor_induk", nomor).neq("id", data.user_id).maybeSingle();
    if (ada) return { ok: false, pesan: `Nomor induk ${nomor} sudah dipakai.` };
    const { data: lama, error: galatUser } = await admin.auth.admin.getUserById(data.user_id);
    if (galatUser) return { ok: false, pesan: "Akun tidak ditemukan." };
    // Email login sintetis mengikuti nomor induk; email asli tidak diubah.
    const emailLama = lama.user.email;
    if (emailLama?.endsWith(`@${DOMAIN_SINTETIS}`)) {
      const { error } = await admin.auth.admin.updateUserById(data.user_id, { email: keEmailLogin(nomor), email_confirm: true });
      if (error) return { ok: false, pesan: "Nomor induk gagal diganti." };
    }
    const { error } = await admin.from("profiles").update({ nama_lengkap: data.nama_lengkap, nomor_induk: nomor }).eq("id", data.user_id);
    if (error) {
      if (emailLama) await admin.auth.admin.updateUserById(data.user_id, { email: emailLama, email_confirm: true });
      return { ok: false, pesan: "Data gagal disimpan." };
    }
    return { ok: true };
  });

export const anakOrangTua = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: { orang_tua_id: string }) => z.object({ orang_tua_id: z.string().uuid() }).parse(i))
  .handler(async ({ data, context }) => {
    const admin = await pastikanAdmin(context);
    const { data: baris, error } = await admin.from("orang_tua_murid")
      .select("murid_id, murid(profiles!murid_profile_id_fkey(nama_lengkap, nomor_induk))")
      .eq("orang_tua_id", data.orang_tua_id);
    if (error) throw error;
    return baris.map((b) => ({ murid_id: b.murid_id, nama: b.murid?.profiles?.nama_lengkap ?? "", nomor_induk: b.murid?.profiles?.nomor_induk ?? "" }));
  });

export const aturAnak = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: { orang_tua_id: string; nomor_induk?: string; hapus_murid_id?: string }) =>
    z.object({ orang_tua_id: z.string().uuid(), nomor_induk: z.string().max(30).optional(), hapus_murid_id: z.string().uuid().optional() }).parse(i))
  .handler(async ({ data, context }): Promise<Hasil> => {
    const admin = await pastikanAdmin(context);
    if (data.hapus_murid_id) {
      const { error } = await admin.from("orang_tua_murid").delete().eq("orang_tua_id", data.orang_tua_id).eq("murid_id", data.hapus_murid_id);
      return error ? { ok: false, pesan: "Gagal melepas anak." } : { ok: true };
    }
    const { data: p } = await admin.from("profiles").select("murid!murid_profile_id_fkey(id)")
      .eq("nomor_induk", normalisasiNomorInduk(data.nomor_induk ?? "")).maybeSingle();
    const m = Array.isArray(p?.murid) ? p.murid[0] : p?.murid;
    if (!m) return { ok: false, pesan: "Murid tidak ditemukan." };
    const { error } = await admin.from("orang_tua_murid").insert({ orang_tua_id: data.orang_tua_id, murid_id: m.id });
    return error ? { ok: false, pesan: "Gagal menambah (mungkin sudah terhubung)." } : { ok: true };
  });
