import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

type Admin = SupabaseClient<Database>;

/** Menghapus semua berkas milik pengguna di satu bucket. Gagal hanya dicatat: akunnya sudah terhapus. */
async function hapusFolder(admin: Admin, bucket: string, uid: string) {
  for (;;) {
    const { data, error } = await admin.storage.from(bucket).list(uid, { limit: 1000 });
    if (error) return console.error(error);
    if (!data.length) return;
    const hapus = await admin.storage.from(bucket).remove(data.map((f) => `${uid}/${f.name}`));
    // Berhenti bila tidak ada kemajuan, agar tidak berputar terus.
    if (hapus.error || !hapus.data.length) return console.error(hapus.error ?? "Berkas tidak terhapus.");
  }
}

async function cariMurid(admin: Admin, uid: string) {
  const { data, error } = await admin.from("murid").select("id").eq("profile_id", uid).maybeSingle();
  if (error) throw error;
  return data?.id ?? null;
}

/** Apakah menghapus akun ini akan menghilangkan data atau jejak siapa yang mencatat. */
export async function punyaCatatan(admin: Admin, uid: string): Promise<boolean> {
  const murid = await cariMurid(admin, uid);
  const cek = [
    ["sesi_absensi", "dibuat_oleh", uid],
    ["riwayat_perubahan_absensi", "diubah_oleh", uid],
    ...(murid
      ? [
          ["catatan_absensi", "murid_id", murid],
          ["pengajuan_izin", "murid_id", murid],
          ["pengumpulan", "murid_id", murid],
        ]
      : []),
  ];
  for (const [tabel, kolom, nilai] of cek) {
    const { count, error } = await admin
      .from(tabel as "sesi_absensi")
      .select("*", { count: "exact", head: true })
      .eq(kolom as "dibuat_oleh", nilai!);
    if (error) throw error;
    if (count) return true;
  }
  return false;
}

export async function statusAkun(admin: Admin, uid: string) {
  const { data, error } = await admin.from("profiles").select("nonaktif").eq("id", uid).single();
  if (error) throw error;
  return { nonaktif: data.nonaktif, punyaCatatan: await punyaCatatan(admin, uid) };
}

/** Arsip (nonaktif = true) atau aktifkan lagi. Data tidak disentuh. */
export async function aturNonaktif(admin: Admin, uid: string, nonaktif: boolean): Promise<boolean> {
  const { data, error } = await admin.from("profiles").update({ nonaktif }).eq("id", uid).select("id");
  if (error) console.error(error);
  return !!data?.length;
}

/**
 * Hapus permanen. Akun yang punya catatan harus diarsipkan dulu.
 * Data turunan (profil, murid, absensi, tautan anak) terhapus lewat cascade.
 */
export async function hapusSatuAkun(admin: Admin, uid: string): Promise<"ok" | "arsipkan" | "gagal"> {
  let murid: string | null;
  try {
    const s = await statusAkun(admin, uid);
    if (s.punyaCatatan && !s.nonaktif) return "arsipkan";
    murid = await cariMurid(admin, uid);
  } catch (e) {
    console.error(e);
    return "gagal";
  }
  const { error } = await admin.auth.admin.deleteUser(uid);
  if (error) {
    console.error(error);
    return "gagal";
  }
  await hapusFolder(admin, "foto-absen", uid);
  // Folder "tugas" milik guru dipakai lampiran yang masih tampil, jadi hanya milik murid yang dibuang.
  if (murid) await hapusFolder(admin, "tugas", uid);
  return "ok";
}
