import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

/** Menghapus semua berkas milik pengguna di satu bucket. Gagal hanya dicatat: akunnya sudah terhapus. */
async function hapusFolder(
  admin: SupabaseClient<Database>,
  bucket: string,
  uid: string,
) {
  for (;;) {
    const { data, error } = await admin.storage
      .from(bucket)
      .list(uid, { limit: 1000 });
    if (error) return console.error(error);
    if (!data.length) return;
    const hapus = await admin.storage
      .from(bucket)
      .remove(data.map((f) => `${uid}/${f.name}`));
    // Berhenti bila tidak ada kemajuan, agar tidak berputar terus.
    if (hapus.error || !hapus.data.length)
      return console.error(hapus.error ?? "Berkas tidak terhapus.");
  }
}

/** Hanya di server. Data turunan (profil, murid, absensi, tautan anak) terhapus lewat cascade. */
export async function hapusSatuAkun(
  admin: SupabaseClient<Database>,
  uid: string,
): Promise<boolean> {
  const { data: murid, error: cekError } = await admin
    .from("murid")
    .select("id")
    .eq("profile_id", uid)
    .maybeSingle();
  if (cekError) {
    console.error(cekError);
    return false;
  }
  const { error } = await admin.auth.admin.deleteUser(uid);
  if (error) {
    console.error(error);
    return false;
  }
  await hapusFolder(admin, "foto-absen", uid);
  // Folder "tugas" milik guru dipakai lampiran yang masih tampil, jadi hanya milik murid yang dibuang.
  if (murid) await hapusFolder(admin, "tugas", uid);
  return true;
}
