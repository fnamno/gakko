# Changelog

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
