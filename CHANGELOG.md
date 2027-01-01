# Changelog — GAKKO

Catatan perubahan untuk setiap versi aplikasi **GAKKO**.

---

## `0.5.30` — 1 Januari 2027

### Diperbaiki
- **Gulir sidebar & posisi menu aktif (`src/routes/_authenticated/_app/route.tsx`):** oleh [@ImSmouth](https://github.com/ImSmouth) ([PR #22](https://github.com/fnamno/gakko/pull/22)):
  - Membatasi gulir hanya pada daftar menu (`motion.nav` dengan `layoutScroll` dan `flex-1 overflow-y-auto`) agar logo GAKKO dan tombol **Keluar** tetap terlihat (`shrink-0`).
  - Menambahkan `overflow-y-auto overscroll-contain` pada `aside` untuk layar pendek, `aria-current="page"` pada menu aktif, serta `scrollIntoView({ block: "nearest" })` agar menu aktif otomatis terlihat saat di luar area gulir.

---

## `0.5.20` — 1 Januari 2027

### Diubah
- **Dynamic Island (`DynamicIsland.tsx`, `HeaderHalaman.tsx`):** lapisan gelap tambahan di atas foto latar agar teks tetap terbaca, animasi dimatikan saat perangkat memakai pengaturan "kurangi gerakan", dan perhitungan layout kapsul diisolasi (`contain: layout`).
- **Navigasi bawah (`NavBawah.tsx`):** garis fokus saat dinavigasi dengan keyboard.
- **Editor latar (`EditorLatar.tsx`):** posisi dan zoom kini bisa diatur juga dengan roda mouse, tombol panah, serta `+` dan `−`.

---

## `0.5.10` — 1 Januari 2027

### Ditambahkan
- **Sapaan dinamis kartu sambutan (`src/lib/sapaan.ts`, `KartuSambutan.tsx`):** menampilkan sapaan sesuai jam lokal (*Selamat pagi / siang / sore / malam*) dengan teks netral *"Selamat datang"* sebelum hidrasi SSR, beserta unit test di `src/lib/fitur-ui.test.ts` ([PR #21](https://github.com/fnamno/gakko/pull/21)).
- **Tombol lihat/sembunyikan kata sandi (`InputSandi` di `src/routes/auth.tsx`):** menambahkan tombol toggle `Eye`/`EyeOff` pada formulir masuk dan formulir admin pertama dengan atribut aksesibilitas (`aria-label` & `aria-pressed`).

### Diubah
- **Kartu sambutan (`KartuSambutan.tsx`):** meringankan overlay gelap (`black/45`, `black/10`, `black/40`) agar gradien hero lebih terlihat.
- **Daftar menu beranda (`src/routes/_authenticated/_app/beranda.tsx`):** menambahkan efek *hover* (`hover:bg-muted/60`), *focus ring* (`focus-visible:ring-inset`), animasi geser chevron (`group-hover:translate-x-0.5`), serta pewarnaan ikon per makna menu (`primary` untuk aksi/kelola, `teal` untuk memantau/membaca).
- **Halaman masuk (`src/routes/auth.tsx`):** menambahkan spinner `LoaderCircle` pada tombol *"Memeriksa…"* / *"Membuat akun…"* dan menggunakan utilitas `bg-hero` pada header dengan motif seigaiha `opacity-15`.

---

## `0.5.00` — 31 Desember 2026

### Ditambahkan
- **Antarmuka Dynamic Island (`DynamicIsland.tsx`, `PulauBeranda.tsx`):** header kapsul melayang dengan animasi transisi ala Dynamic Island pada beranda (menampilkan logo GAKKO dan kredit tMagics) serta seluruh halaman lainnya (`HeaderHalaman.tsx`).
- **Editor latar & zoom kustom (`EditorLatar.tsx`, `GambarLatar.tsx`, `src/lib/latar.ts`):** mendukung geser posisi satu jari dan cubit dua jari untuk zoom pada latar kartu sambutan maupun latar Dynamic Island secara terpisah atau disamakan (`samakan-latar`).
- **Profil tim `ImSmouth` (`TimKami.tsx`):** menambahkan `ImSmouth` beserta foto `public/tim/imsmouth.webp` ke dialog *Meet the Team*.

### Diubah
- **Tema yang diperbarui (`src/tema.css`, `src/lib/tampilan.ts`):** bar atas melayang (*sticky*), latar abu muda ala iOS (`#f2f2f7`) pada mode terang dan hitam pekat (`#000000`) pada mode gelap, kartu semi-transparan dengan gradien latar, serta penyesuaian warna `meta[name="theme-color"]`.
- **Navigasi bawah kapsul (`NavBawah.tsx`):** efek lensa kaca cair yang mengikuti gerakan jari, melar dinamis berdasarkan kecepatan geser, dan *preload* rute saat disentuh.
- **Halaman beranda & pengaturan (`beranda.tsx`, `pengaturan.tsx`):** daftar menu beranda bergaya grup iOS, pemindahan tombol **Keluar** (mobile) ke halaman `/pengaturan`, serta integrasi `EditorLatar` dan sakelar *"Samakan latar kapsul dengan kartu"*.

---

## `0.4.60` — 31 Desember 2026

### Ditambahkan
- **Perluasan halaman `/anak` untuk orang tua** oleh [@ImSmouth](https://github.com/ImSmouth) ([PR #20](https://github.com/fnamno/gakko/pull/20), menutup [#18](https://github.com/fnamno/gakko/issues/18)):
  - **Riwayat kehadiran anak (`RiwayatAnak.tsx`):** menampilkan riwayat kehadiran anak per tanggal dan pelajaran dengan muat bertahap (*"Tampilkan lebih lama"*).
  - **Pengajuan izin/sakit oleh orang tua (`IzinAnak.tsx`):** orang tua dapat mengajukan surat izin/sakit beserta lampiran dan memantau status pengajuannya.

### Diubah
- Memperbarui `src/routes/_authenticated/_app/anak.tsx` dan menyinkronkan `src/integrations/supabase/types.ts` untuk RPC `riwayat_anak()`.

### Database
- Jalankan migrasi [`20270108000000_anak_orang_tua.sql`](./supabase/migrations/20270108000000_anak_orang_tua.sql):
  - RPC `riwayat_anak(_murid)` (`SECURITY DEFINER`) dengan cek `wali_dari_murid()` dan kebijakan RLS baca/ajukan izin untuk orang tua.

---

## `0.4.50` — 31 Desember 2026

### Ditambahkan
- **Arsip akun & jejak audit utuh (`HapusAkun.tsx`, `nonaktif.ts`, `routes/nonaktif.tsx`):** akun yang sudah memiliki catatan tidak langsung dihapus permanen melainkan diarsipkan (`nonaktif = true`); akun nonaktif diarahkan ke halaman `/nonaktif` dan ditolak di tingkat RLS/trigger.
- Pengujian database arsip akun (`src/test/db/arsip.db.test.ts`) dan pembaruan `hapus-akun.test.ts`.

### Diubah
- **`hapus-akun.ts` & `admin.functions.ts`:** menambahkan `infoHapus()`, `arsipAkun()`, `statusAkun()`, dan `aturNonaktif()`.
- **`admin-data.ts`, `admin.akun.tsx`, `admin.kelas.tsx`, `admin.pelajaran.tsx`:** menampilkan status `Nonaktif` dan pesan ramah `pesanHapus()` saat kelas/pelajaran sudah memiliki sesi absensi.
- **`absensi.tsx`:** menyembunyikan murid berstatus nonaktif di lembar absensi baru (kecuali sudah punya catatan di sesi tersebut).
- **`_authenticated/route.tsx`, `HapusDialog.tsx`, `routeTree.gen.ts`, `types.ts`:** penjaga rute `/nonaktif` dan sinkronisasi tipe `profiles.nonaktif` & `akun_aktif()`.

### Database
- Jalankan migrasi [`20270107000000_arsip_akun.sql`](./supabase/migrations/20270107000000_arsip_akun.sql):
  - Mencabut hak `delete`/`truncate` klien pada `catatan_absensi` & `sesi_absensi`, mengunci `sesi_absensi.pelajaran_id` (`on delete restrict`), serta menambahkan `profiles.nonaktif`, `akun_aktif()`, policy restriktif, dan trigger `catatan_absensi_akun_aktif`.

---

## `0.4.40` — 31 Desember 2026

### Ditambahkan
- **Konfigurasi deploy produksi (`DEPLOY.md`, `Dockerfile`, `docker-compose.yml`, `Caddyfile`, `.dockerignore`):** dukungan deploy ke VPS/domain publik dengan HTTPS otomatis via Caddy.
- **Server produksi (`server.mjs`, `scripts/cek-bundle.mjs`, `src/lib/http-produksi.ts`):** server Node mandiri untuk hasil build SSR, pemeriksaan bundle sebelum jalan, endpoint `/healthz`, serta header keamanan (`strict-transport-security`, `x-content-type-options`, `referrer-policy`).

### Diubah
- **`src/server.ts`:** menerapkan `cekSehat()` dan `beriHeaderKeamanan()` pada seluruh respons SSR & error.

---

## `0.4.35` — 30 Desember 2026

### Ditambahkan
- **Dialog "Meet the Team" (`TimKami.tsx`):** tombol di halaman `/pengaturan` untuk menampilkan profil tim pengembang (`namnooo`, `tMagics Team`), tautan komunitas Discord, dan aset gambar di `public/tim/` (`discord.svg`, `namnooo.webp`, `tim-tmagics.webp`, `tmagics.webp`), beserta unit test `src/test/tim-kami.test.tsx`.
- **Branding tMagics di halaman masuk (`auth.tsx`):** logo `tmagics-transparan.webp` (tema terang) dan `tmagics-transparan-gelap.webp` (tema gelap).

### Diubah
- **PWA precache (`pwa-config.ts`):** menyertakan ekstensi `webp` dan `svg` ke `WORKBOX.globPatterns`.
- **Logo (`Logo.tsx`):** menyesuaikan token warna varian terang agar tetap kontras dengan `--brand-deep`.

---

## `0.4.30` — 30 Desember 2026

### Ditambahkan
- **Rekap per kelas & kepatuhan guru (`/rekap`):** tab ringkasan tingkat sekolah per kelas (`rekap_kelas`) dan kepatuhan pengisian absensi guru harian (`kepatuhan_guru`), lengkap dengan ekspor CSV (`RekapPimpinan.tsx`, `rekap-pimpinan.ts`, `PilihRentang.tsx`).
- Pengujian unit (`rekap-pimpinan.test.ts`) serta pengujian DB (`pimpinan.db.test.ts`, `pimpinan.seed.sql`, dan pembaruan `jalankan.sh`).

### Diubah
- Pembaruan `src/routes/_authenticated/_app/rekap.tsx` dan sinkronisasi `src/integrations/supabase/types.ts` untuk fungsi `rekap_kelas()` dan `kepatuhan_guru()`.

### Database
- Jalankan migrasi [`20270106000000_rekap_kelas_kepatuhan.sql`](./supabase/migrations/20270106000000_rekap_kelas_kepatuhan.sql):
  - RPC `rekap_kelas(_awal, _akhir)` dan `kepatuhan_guru(_tanggal)` (`SECURITY INVOKER`, khusus `pimpinan()`).

---

## `0.4.15` — 29 Desember 2026

### Ditambahkan
- **Dukungan PWA (Progressive Web App):** manifest, ikon aplikasi (`icon-192.png`, `icon-512.png`, `icon-maskable-512.png`, `apple-touch-icon.png`), halaman fallback `public/offline.html`, konfigurasi Workbox (`src/pwa-config.ts`), pendaftaran service worker (`src/lib/pasang.ts`), tombol pasang aplikasi (`src/components/TombolPasang.tsx`), dan unit test `src/test/pwa.test.ts`.
- Dependensi build PWA: `vite-plugin-pwa`, `workbox-build`, `workbox-window`.

### Diperbaiki
- **Build PWA di Termux/Android (`vite.config.ts`):** melewati minifier terser Workbox pada `process.platform === "android"` (`mode: "development"`) agar `npm run build` tidak berhenti mendadak.

### Diubah
- Pembaruan `src/routes/__root.tsx`, `beranda.tsx`, `pengaturan.tsx`, `src/lib/sesi.ts`, dan `src/lib/tampilan.ts` untuk integrasi PWA dan warna tema.

---

## `0.4.00` — 29 Desember 2026

### Ditambahkan
- **Dukungan Jurusan SMA/SMK (`/admin/jurusan`):** admin dapat mengaktifkan fitur jurusan (`pengaturan_sekolah.jurusan_aktif`), mengelola daftar jurusan & singkatan (`jurusan.ts`, `admin.jurusan.tsx`), serta membuat kelas otomatis berbasis tingkat dan singkatan jurusan (`namaKelasJurusan()`).
- **Komponen konfirmasi (`Yakin.tsx`):** dialog konfirmasi bersama untuk aksi sensitif.
- Pengujian unit (`jurusan.test.ts`, pembaruan `fitur-ui.test.ts`) dan pengujian database (`jurusan.db.test.ts`).

### Diubah
- Pembaruan `admin.kelas.tsx`, `admin-data.ts`, `ImporAkunDialog.tsx`, `impor-csv.ts`, `absensi.tsx`, `beranda.tsx`, `route.tsx`, `NavBawah.tsx`, `input-waktu.tsx`, `native-select.tsx`, `routeTree.gen.ts`, dan sinkronisasi `types.ts`.

### Database
- Jalankan migrasi [`20270105000000_jurusan.sql`](./supabase/migrations/20270105000000_jurusan.sql):
  - Tabel `jurusan`, kolom `kelas.jurusan_id` (`on delete restrict`), dan tabel `pengaturan_sekolah` (`jurusan_aktif`) beserta kebijakan RLS.

---

## `0.3.60` — 28 Desember 2026

### Ditambahkan
- **Wajib ganti kata sandi (`/ganti-sandi`):** akun baru maupun akun yang kata sandinya direset wajib mengganti kata sandi awal sebelum mengakses menu lain (`wajib-sandi.ts`, `ganti-sandi.tsx`).
- **Reset sandi murid oleh wali kelas (`/reset-sandi`):** wali kelas dapat mereset kata sandi murid di kelas perwaliannya (`ResetSandiMurid.tsx`, `reset-sandi.ts`, `murid-wali.ts`, `TabWali.tsx`, `wali.ts`).
- Pengujian database untuk mekanisme wajib ganti sandi (`src/test/db/sandi.db.test.ts`, `sandi.seed.sql`, dan pembaruan `stub.sql`).

### Diubah
- Pembaruan `admin-pertama.functions.ts`, `admin.functions.ts`, `absensi.tsx`, `beranda.tsx`, `izin.tsx`, `route.tsx`, `routeTree.gen.ts`, dan sinkronisasi `types.ts`.

### Database
- Jalankan migrasi [`20270104000000_wajib_ganti_sandi.sql`](./supabase/migrations/20270104000000_wajib_ganti_sandi.sql):
  - Kolom `harus_ganti_sandi` pada `profiles`, tabel `sidik_sandi_awal` + trigger `profiles_sidik_sandi`, serta RPC `selesai_ganti_sandi()`.

---

## `0.3.50` — 28 Desember 2026

### Ditambahkan
- **Pemilih tanggal & jam kustom (`InputWaktu`, `kalender.ts`):** dialog kalender & pemilih jam/menit bergaya aplikasi menggantikan popup bawaan perangkat untuk `Input` bertipe `date`, `time`, dan `datetime-local` (tetap mendukung `FormData`, `onChange`, dan batas `min`/`max`).
- Unit test `src/test/input-waktu.test.tsx` untuk `InputWaktu` dan `kisiBulan()`.

### Diubah
- Memakai `Input` (pemilih waktu kustom) pada formulir di `izin.tsx`, `pengumuman.tsx`, dan `tugas.tsx`.

---

## `0.3.40` — 28 Desember 2026

### Ditambahkan
- **Komponen pilihan kustom (`NativeSelect`):** dialog pilihan bergaya aplikasi menggantikan popup bawaan perangkat sambil tetap menjaga kompatibilitas `<select>` (nilai, `onChange`, `required`, `FormData`, reset formulir), disertai unit test `src/test/pilihan.test.tsx`.
- **Menu Izin otomatis untuk wali kelas (`route.tsx`):** guru yang menjadi wali kelas otomatis mendapat pintasan menu `/izin`.

### Diubah
- Penyetelan kurva & durasi animasi (`gerak.ts`, `NavBawah.tsx`, `styles.css`) agar terasa lebih cepat dan halus.
- Pemakaian `NativeSelect` dan penyesuaian tampilan di `HeaderHalaman.tsx`, `absensi.tsx`, `admin.akun.tsx`, `izin.tsx`, dan `tugas.tsx`.

---

## `0.3.30` — 27 Desember 2026

### Ditambahkan
- **Rentang rekap fleksibel (`rentang.ts`, `rentang.test.ts`):** halaman `/rekap` kini mendukung preset **Hari ini**, **Pekan ini**, **Bulan ini**, rentang tanggal kustom (`Dari` – `Sampai`), serta muat bertahap (`50` murid per klik).

### Diubah
- **Konsistensi tema & komponen:** penyeragaman `HeaderHalaman`, `DaftarMemuat`, `Kosong`, `PesanGalat`, serta kartu dan tombol UI pada `anak.tsx`, `izin.tsx`, `pengumuman.tsx`, `rekap.tsx`, `tugas.tsx`, `beranda.tsx`, `admin.akun.tsx`, `StatistikTugas.tsx`, `NavBawah.tsx`, `route.tsx`, `__root.tsx`, dan `styles.css`.
- **Vite dev server (`vite.config.ts`):** mengaktifkan `server: { host: true }` agar alamat `Local` dan `Network` sama-sama tersedia.

---

## `0.3.20` — 27 Desember 2026

### Ditambahkan
- **Status absensi baru:** `terlambat` dan `pulang_awal` pada enum `status_hadir`, token warna tema (`styles.css`), label & ringkasan (`absensi.ts`, `ringkasan.ts`), serta tampilan di `absensi.tsx`, `riwayat.tsx`, `anak.tsx`, dan `rekap.tsx`.
- Pembaruan unit test & pengujian DB (`absensi.test.ts`, `pagination.db.test.ts`, `rekap.db.test.ts`, `rekap.seed.sql`, `riwayat.db.test.ts`, `seed.sql`).

### Diubah
- Sinkronisasi `src/integrations/supabase/types.ts` untuk enum `status_hadir` dan nilai balik `ringkasan_absensi()`.

### Database
- Jalankan berurutan (dalam dua query terpisah):
  1. [`20270103000000_status_terlambat_pulang_awal.sql`](./supabase/migrations/20270103000000_status_terlambat_pulang_awal.sql) — menambahkan nilai enum `terlambat` dan `pulang_awal`.
  2. [`20270103000001_agregat_status_baru.sql`](./supabase/migrations/20270103000001_agregat_status_baru.sql) — memperbarui RPC `ringkasan_absensi()` dan `rekap_pekan()`.

---

## `0.3.10` — 27 Desember 2026

### Ditambahkan
- **Audit log perubahan absensi (`RiwayatAbsensi.tsx`):** dialog riwayat perubahan status per murid pada halaman absensi guru (`absensi.tsx`), menampilkan status lama → baru, nama pengubah, dan waktu perubahan.
- Pengujian database untuk riwayat perubahan absensi (`src/test/db/riwayat.db.test.ts`, `riwayat.seed.sql`).

### Diubah
- Sinkronisasi `src/integrations/supabase/types.ts` untuk tabel `riwayat_perubahan_absensi` serta RPC `riwayat_absensi()` dan `boleh_lihat_riwayat()`.

### Database
- Jalankan migrasi [`20270102000000_riwayat_perubahan_absensi.sql`](./supabase/migrations/20270102000000_riwayat_perubahan_absensi.sql):
  - Tabel `riwayat_perubahan_absensi` (hanya ditulis oleh trigger `catatan_absensi_riwayat` saat kolom `status` berubah), RLS baca untuk guru pengampu, wali kelas, dan pimpinan, serta RPC `riwayat_absensi()`.

---

## `0.3.00` — 27 Desember 2026

### Ditambahkan
- **Navigasi bawah gestur geser (`NavBawah.tsx`, `geser-nav.ts`):** mendukung tap maupun geser jari untuk berpindah antar menu dengan animasi dan umpan balik haptik.
- **Impor akun massal via CSV (`ImporAkunDialog.tsx`, `impor-csv.ts`, `jalankan-impor.ts`, `sandi-acak.ts`, `csv.ts`):** admin dapat mengimpor daftar akun guru/murid/orang tua dari CSV lengkap dengan generator kata sandi acak dan ekspor hasil.
- **Kelola buat & hapus akun (`buat-akun.ts`, `hapus-akun.ts`):** pemisahan logika dan penambahan fitur hapus akun di admin.
- **Pengelompokan mapel / MGMP (`mgmp.ts`):** pengelompokan pelajaran berdasarkan nama mata pelajaran di halaman `admin.pelajaran.tsx`.
- **Caching sesi & peran (`sesi.ts`):** `penggunaMasuk()` (cache 1 menit) dan `punyaPeran()` (cache 5 menit) agar perpindahan menu lebih cepat tanpa menunggu verifikasi jaringan ulang.
- **Unit test:** `buat-akun.test.ts`, `hapus-akun.test.ts`, `impor-csv.test.ts`, `fitur-ui.test.ts`, serta pembaruan `pagination.db.test.ts`.

### Diubah
- Pembaruan tampilan dan alur pada `admin.akun.tsx`, `admin.kelas.tsx`, `admin.pelajaran.tsx`, `admin.tsx`, `admin-data.ts`, `admin.functions.ts`, `absensi.tsx`, `absen-mandiri.tsx`, `riwayat.tsx`, `pengaturan.tsx`, `tampilan.ts`, `route.tsx`, `_authenticated/route.tsx`, dan `styles.css`.

---

## `0.2.60` — 26 Desember 2026

### Ditambahkan
- Pengujian database klaim admin pertama (`src/test/db/klaim.db.test.ts`, `klaim.seed.sql`, dan pembaruan `stub.sql`).

### Diubah
- **Klaim admin pertama (`admin-pertama.functions.ts`):** proses pengecekan dan penyimpanan peran `admin` kini menggunakan RPC `klaim_admin_pertama()` yang berjalan atomik di database, disertai penghapusan akun auth bila gagal.
- Sinkronisasi `src/integrations/supabase/types.ts` untuk fungsi `klaim_admin_pertama`.

### Database
- Jalankan migrasi [`20270101000000_klaim_admin_pertama.sql`](./supabase/migrations/20270101000000_klaim_admin_pertama.sql):
  - Fungsi `klaim_admin_pertama(_user_id)` dengan `pg_advisory_xact_lock` (khusus `service_role`) untuk mencegah race condition pembuatan admin pertama.

---

## `0.2.55` — 26 Desember 2026

### Ditambahkan
- Helper `pilahSimpan()` di `src/lib/absensi.ts` beserta unit test `src/test/pilah-simpan.test.ts`.
- Pengujian DB pada `src/test/db/mandiri.db.test.ts` untuk memastikan simpan guru dengan `ignoreDuplicates: true` tidak menimpa catatan absen mandiri.

### Diperbaiki
- **Simpan absensi guru (`absensi.tsx`):** hanya baris yang diubah yang menimpa catatan tersimpan, sedangkan baris baru memakai `ignoreDuplicates: true` agar tidak menimpa absen mandiri yang masuk bersamaan.
- **Pagination admin (`admin-data.ts`):** `daftarKelasQuery` dan `daftarPelajaranQuery` kini memakai `ambilSemua()` agar tidak terpotong batas `max-rows`.
- **Penanda tugas baru (`route.tsx`):** menggunakan RPC `jumlah_pengumpulan()` yang mengikuti RLS dan lebih ringan.

---

## `0.2.50` — 24 Desember 2026

### Ditambahkan
- **Tombol "Tandai semua hadir"** di halaman absensi guru (`src/routes/_authenticated/_app/absensi.tsx`).
- **Batas waktu sesi absen mandiri:** guru dapat memilih durasi sesi (`berakhir_pada`, maksimal 12 jam) dengan penghitung mundur (`src/lib/hitung-mundur.ts`) di halaman guru dan murid.
- Paket pengujian database untuk absen mandiri ketat (`src/test/db/mandiri.db.test.ts`, `mandiri.seed.sql`).

### Diubah
- `absen_mandiri()` dan `sesi_mandiri_saya()` diperketat: validasi waktu server (`berakhir_pada > now()`), validasi kepemilikan & keberadaan file foto di bucket `foto-absen`, pencegahan pemakaian ulang foto (`pg_advisory_xact_lock`), serta tidak menimpa catatan yang sudah ada.
- Sinkronisasi `src/integrations/supabase/types.ts` untuk kolom `berakhir_pada` dan nilai balik `sesi_mandiri_saya`.

### Database
- Jalankan migrasi [`20261231000000_absen_mandiri_ketat.sql`](./supabase/migrations/20261231000000_absen_mandiri_ketat.sql).

---

## `0.2.45` — 24 Desember 2026

### Ditambahkan
- Paket pengujian database untuk rekap (`src/test/db/rekap.db.test.ts`, `rekap.seed.sql`) dan pembaruan `src/test/db/jalankan.sh`.

### Diubah
- Halaman `/rekap` (`src/routes/_authenticated/_app/rekap.tsx`) kini memakai RPC `rekap_pekan()` di server dan mengambil rincian per jam pelajaran (`ambilRincian`) dengan pagination hanya saat unduh CSV.
- Sinkronisasi `src/integrations/supabase/types.ts` untuk fungsi `rekap_pekan`.

### Database
- Jalankan migrasi [`20261230000000_rekap_pekan.sql`](./supabase/migrations/20261230000000_rekap_pekan.sql):
  - RPC `rekap_pekan(_awal, _akhir, _kelas)` (`SECURITY INVOKER`) yang mengembalikan agregat `jsonb` agar tidak terpotong batas `max-rows` PostgREST.

---

## `0.2.40` — 24 Desember 2026

### Ditambahkan
- Helper `ambilSemua()` (`src/lib/ambil-semua.ts`) dan `ringkasanAbsensi()` (`src/lib/ringkasan.ts`) untuk mengambil data melewati batas `max-rows` PostgREST.
- Paket pengujian database (`src/test/db/pagination.db.test.ts`, `seed.sql`, `stub.sql`, `jalankan.sh`).

### Diubah
- Sinkronisasi `src/integrations/supabase/types.ts` untuk tabel `pengajuan_izin` serta RPC terkait, dan menghapus cast manual di `izin.tsx`.
- Penyesuaian pagination dan agregat pada `admin-data.ts`, `admin.akun.tsx`, `admin.kelas.tsx`, `admin.pelajaran.tsx`, `anak.tsx`, `riwayat.tsx`, `tugas.tsx`, `KartuSambutan.tsx`, dan `StatistikTugas.tsx`.

### Database
- Jalankan migrasi [`20261229000000_pagination_agregat.sql`](./supabase/migrations/20261229000000_pagination_agregat.sql):
  - RPC `cari_akun()`, `ringkasan_absensi()`, dan `jumlah_pengumpulan()` (`SECURITY INVOKER`).

---

## `0.2.35` — 24 Desember 2026

### Database
- Jalankan migrasi [`20261228000000_indeks_performa.sql`](./supabase/migrations/20261228000000_indeks_performa.sql):
  - Menambahkan indeks performa pada `murid`, `pelajaran`, `catatan_absensi`, `sesi_absensi`, `pengumpulan`, `pengajuan_izin`, dan `orang_tua_murid`.
  - Menambahkan unique index `(nama, tahun_ajaran)` pada tabel `kelas`.

---

## `0.2.30` — 24 Desember 2026

### Ditambahkan
- **Pengumuman:** dukungan lampiran gambar/file (`lampiran_path`) dan pemantauan real-time (`PantauPengumuman`).
- **Tugas:** statistik pengerjaan tugas (`StatistikTugas`) untuk murid, guru, dan orang tua, serta label pelajaran beserta nama guru (`label_pelajaran`).
- **Komponen baru:** `Berkas` (unggah & pratinjau file/gambar terpadu) dan `Perizinan` (penanganan izin lokasi & kamera).

### Diubah
- Penyempurnaan tampilan dan alur pada `KartuSambutan`, `pengaturan`, `anak`, `izin`, `pengumuman`, `tugas`, dan navigasi `route.tsx`.

### Database
- Jalankan migrasi [`20261226000000_lampiran_pengumuman.sql`](./supabase/migrations/20261226000000_lampiran_pengumuman.sql) (lampiran & realtime `pengumuman`).
- Jalankan migrasi [`20261227000000_statistik_label.sql`](./supabase/migrations/20261227000000_statistik_label.sql) (RPC `statistik_tugas()` & `label_pelajaran()`).

---

## `0.2.00` — 23 Desember 2026

### Ditambahkan
- **Peran baru:** **Kepala Sekolah** (`kepala_sekolah`) dan **Waka Kesiswaan** (`kesiswaan`).
- **Halaman `/rekap`:** ringkasan kehadiran mingguan per kelas beserta ekspor CSV (rekap & rincian).
- **Halaman `/izin`:** murid dapat mengajukan surat izin/sakit dengan lampiran; wali kelas dapat mencatat, menyetujui, atau menolak pengajuan.
- Otomatis memperbarui catatan `alpa` yang sudah tersimpan ketika pengajuan izin disetujui.

### Database
- Jalankan migrasi [`20261225000000_izin_rekap.sql`](./supabase/migrations/20261225000000_izin_rekap.sql).

---

## `0.1.60` — 23 Desember 2026

### Ditambahkan
- **Halaman Pengaturan (`/pengaturan`):** pilihan tema **Terang / Gelap** serta penggantian latar kartu sambutan dan latar halaman.
- **Pengumuman:** kolom jam mulai, jam selesai, waktu dibuat, dan fitur hapus pengumuman.
- **Tugas:** guru dapat menghapus tugas dengan dialog konfirmasi.

### Diubah
- Tampilan baru: navigasi bawah kapsul melayang dengan animasi sliding, kartu sambutan baru, dan pembaruan logo.
- Menghapus bagian roadmap/rencana yang tidak lagi digunakan.

### Database
- Jalankan migrasi [`20261224000000_hapus_waktu.sql`](./supabase/migrations/20261224000000_hapus_waktu.sql).

---

## `0.1.50` — 22 Desember 2026

### Diperbaiki
- Semua dialog/jendela muncul di tengah dengan animasi lebih halus.
- Menghilangkan sisa bingkai kosong saat dialog ditutup.

---

## `0.1.40` — 22 Desember 2026

### Ditambahkan
- Admin dapat mengubah nama, nomor induk, dan anak pada akun orang tua.

### Diubah
- Filter akun dapat digeser secara horizontal; dialog tampil di tengah tanpa memicu keyboard otomatis.

---

## `0.1.30` — 22 Desember 2026

### Ditambahkan
- **Pengumuman acara** untuk orang tua.
- **Tugas:** dukungan lampiran, pengumpulan tugas murid, jadwal kirim (`terbit_pada`), petunjuk guru, dan penanda tugas baru di menu.

### Diubah
- Perpindahan menu dipercepat.
- Menu tugas untuk peran orang tua dihapus.

### Database
- Jalankan migrasi [`20261223000000_pengumuman_pengumpulan.sql`](./supabase/migrations/20261223000000_pengumuman_pengumpulan.sql).

---

## `0.1.20` — 22 Desember 2026

### Ditambahkan
- Peran **Orang Tua**: admin membuat akun dan menautkannya ke satu anak.
- Halaman **Anak (`/anak`)**: rekap hadir, izin, sakit, dan alpa.
- Fitur **Tugas (`/tugas`)**: guru memberi tugas; murid dan orang tua melihatnya.

### Diubah
- `README.md` ditulis ulang agar lebih ringkas.

### Database
- Jalankan migrasi [`20261222000000_orang_tua_tugas.sql`](./supabase/migrations/20261222000000_orang_tua_tugas.sql) (tabel `orang_tua_murid`, `tugas`, dan RLS).
