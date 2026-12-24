# Changelog

## 0.2.35 (24 Desember 2026)

- **Database:** menambahkan migrasi `20261228000000_indeks_performa.sql` berisi indeks performa (`murid`, `pelajaran`, `catatan_absensi`, `sesi_absensi`, `pengumpulan`, `pengajuan_izin`, `orang_tua_murid`) serta unique index `(nama, tahun_ajaran)` pada `kelas`.
- **Pagination & Agregat:** menambahkan migrasi `20261229000000_pagination_agregat.sql` (`cari_akun`, `ringkasan_absensi`, `jumlah_pengumpulan`), utilitas `ambil-semua.ts` & `ringkasan.ts`, serta pembaruan halaman admin, anak, riwayat, tugas, dan statistik tugas.
- **Types:** sinkronisasi `src/integrations/supabase/types.ts` untuk `pengajuan_izin` dan RPC izin; hapus cast manual di `izin.tsx`.
- **Pengujian DB:** menambahkan test pagination & skrip SQL di `src/test/db/`.

## 0.2.3 (24 Desember 2026)

- **Pengumuman:** dukungan lampiran gambar/file (`lampiran_path`), pemantauan pengumuman real-time (`PantauPengumuman`), dan perbaikan tampilan.
- **Tugas:** statistik pengerjaan tugas (`StatistikTugas`) untuk murid, guru, dan orang tua; label pelajaran beserta nama guru (`label_pelajaran`).
- **Upload & Berkas:** komponen `Berkas` terpadu untuk unggah dan pratinjau file/gambar.
- **Perizinan lokasi:** komponen `Perizinan` untuk membantu penanganan izin lokasi/kamera.
- **Tampilan & Navigasi:** penyempurnaan `KartuSambutan`, `pengaturan`, `anak`, `izin`, dan navigasi `route.tsx`.
- Jalankan migrasi `20261226000000_lampiran_pengumuman.sql` dan `20261227000000_statistik_label.sql`.

## 0.2.0 (23 Desember 2026)

- Peran baru: **Kepala Sekolah** (`kepala_sekolah`) dan **Waka Kesiswaan** (`kesiswaan`).
- Halaman **Rekap Absensi** (`/rekap`): ringkasan kehadiran mingguan per kelas dan ekspor CSV (rekap & rincian).
- Halaman **Izin & Sakit** (`/izin`): murid mengajukan surat izin/sakit dengan lampiran; wali kelas mencatat, menyetujui, atau menolak pengajuan.
- Izin yang disetujui otomatis memperbarui catatan `alpa` yang sudah tersimpan pada rentang tanggal terkait.
- Jalankan migrasi `20261225000000_izin_rekap.sql`.

## 0.1.6 (23 Desember 2026)

- Tampilan baru: navigasi bawah melayang berbentuk kapsul dengan animasi sliding, kartu sambutan, dan logo diperbarui.
- Halaman **Pengaturan**: pilih tema terang/gelap serta latar kartu sambutan dan latar halaman.
- Pengumuman: tambah jam mulai/selesai, waktu dibuat, dan fitur hapus pengumuman.
- Tugas: guru dapat menghapus tugas dengan dialog konfirmasi.
- Jalankan migrasi `20261224000000_hapus_waktu.sql`.
- Menghapus bagian roadmap/rencana yang tidak lagi digunakan.

## 0.1.5

- Semua jendela muncul di tengah dengan animasi lebih halus.
- Memperbaiki sisa bingkai kosong saat jendela ditutup.

## 0.1.4

- Admin dapat mengubah nama, nomor induk, dan anak pada akun orang tua.
- Filter akun bisa digeser; dialog di tengah tanpa keyboard otomatis.

## 0.1.3

- Pengumuman acara untuk orang tua; menu tugas orang tua dihapus.
- Tugas: lampiran, pengumpulan, jadwal kirim, petunjuk guru, dan penanda tugas baru di menu.
- Perpindahan menu dipercepat.
- Jalankan migrasi 20261223000000.

## 0.1.2 (22 Desember 2026)

### Ditambahkan
- Peran **Orang Tua**: admin membuat akunnya dan menghubungkannya ke satu anak.
- Halaman **Anak**: rekap hadir, izin, sakit, dan alpa.
- Fitur **Tugas**: guru memberi tugas; murid dan orang tua melihatnya.
- Migrasi database untuk tabel `tugas` dan `orang_tua_murid` beserta aturan aksesnya (RLS).

### Diubah
- README ditulis ulang agar lebih ringkas.

### Catatan
- Migrasi belum diuji pada database.
