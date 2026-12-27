import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { SANDI_LEMAH, keEmailLogin, normalisasiNomorInduk } from "./akun";

export type AkunMasukan = {
  nama_lengkap: string;
  nomor_induk: string;
  sandi: string;
  peran: Database["public"]["Enums"]["app_role"];
  kelas_id: string | null;
  nomor_induk_anak?: string | undefined;
};
export type HasilSimpan =
  { status: "dibuat" } | { status: "ada" | "batas" | "gagal"; pesan: string };

/** Membuat satu akun beserta peran dan tautannya. Dipakai buatAkun dan imporAkun; hanya di server. */
export async function simpanAkun(
  admin: SupabaseClient<Database>,
  data: AkunMasukan,
): Promise<HasilSimpan> {
  const nomor = normalisasiNomorInduk(data.nomor_induk);
  if (nomor.length < 3)
    return { status: "gagal", pesan: "Nomor induk tidak valid." };

  const { data: ada } = await admin
    .from("profiles")
    .select("id")
    .eq("nomor_induk", nomor)
    .maybeSingle();
  if (ada)
    return { status: "ada", pesan: `Nomor induk ${nomor} sudah dipakai.` };

  let anakId: string | null = null;
  if (data.peran === "orang_tua") {
    const induk = normalisasiNomorInduk(data.nomor_induk_anak ?? "");
    const { data: anak } = await admin
      .from("profiles")
      .select("id, murid!murid_profile_id_fkey(id)")
      .eq("nomor_induk", induk)
      .maybeSingle();
    const m = Array.isArray(anak?.murid) ? anak.murid[0] : anak?.murid;
    if (!m)
      return {
        status: "gagal",
        pesan: "Murid dengan nomor induk itu tidak ditemukan.",
      };
    anakId = m.id;
  }

  const { data: dibuat, error } = await admin.auth.admin.createUser({
    email: keEmailLogin(nomor),
    password: data.sandi,
    email_confirm: true,
    user_metadata: { nama_lengkap: data.nama_lengkap, nomor_induk: nomor },
  });
  if (error?.code === "weak_password")
    return { status: "gagal", pesan: SANDI_LEMAH };
  if (error || !dibuat.user) {
    console.error(error);
    const status =
      error?.status === 429
        ? "batas"
        : error?.code === "email_exists"
          ? "ada"
          : "gagal";
    return { status, pesan: "Akun tidak dapat dibuat. Periksa isian Anda." };
  }
  const uid = dibuat.user.id;

  const { error: peranError } = await admin
    .from("user_roles")
    .insert({ user_id: uid, role: data.peran });
  const { error: muridError } =
    data.peran === "murid"
      ? await admin
          .from("murid")
          .insert({ profile_id: uid, kelas_id: data.kelas_id })
      : { error: null };
  const { error: waliError } = anakId
    ? await admin
        .from("orang_tua_murid")
        .insert({ orang_tua_id: uid, murid_id: anakId })
    : { error: null };

  if (peranError || muridError || waliError) {
    console.error(peranError ?? muridError ?? waliError);
    await admin.auth.admin.deleteUser(uid);
    return { status: "gagal", pesan: "Akun gagal disimpan. Coba lagi." };
  }
  return { status: "dibuat" };
}
