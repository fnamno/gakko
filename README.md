# GAKKO — Aplikasi Absensi Digital Sekolah

Aplikasi web absensi digital *mobile-first* untuk satu sekolah, dirancang ringkas, cepat, dan nyaman digunakan di HP maupun desktop.

**Versi:** `0.5.10` · [Riwayat Perubahan](./CHANGELOG.md) · [Panduan Deploy](./DEPLOY.md)

---

## Fitur Utama

Semua pengguna masuk menggunakan **nomor induk** dan **kata sandi**. Akses data dipisahkan menggunakan **Row Level Security (RLS)** di Supabase.

| Peran | Kemampuan |
| :--- | :--- |
| **Admin** | Mengelola akun (guru, murid, orang tua + tautan anak, kepala sekolah, waka kesiswaan), reset kata sandi, mengelola kelas & pelajaran, membuat/menghapus pengumuman acara |
| **Kepala Sekolah / Waka Kesiswaan** | Melihat **rekap absensi mingguan**, mengekspor laporan CSV, dan membaca pengumuman acara |
| **Guru** | Mengisi absensi per pelajaran & tanggal, membuka sesi **absen mandiri** (lokasi GPS + radius), mengelola pengajuan **izin & sakit** (wali kelas), membuat/menghapus tugas (lampiran, petunjuk, jadwal kirim), memantau pengumpulan tugas, membuat/menghapus pengumuman |
| **Murid** | Melakukan **absen mandiri** dengan foto selfie di dalam radius, mengajukan **izin/sakit** beserta surat lampiran, melihat riwayat kehadiran, menerima & mengumpulkan tugas |
| **Orang Tua** | Memantau rekap kehadiran anak (hadir, izin, sakit, alpa) dan membaca pengumuman acara sekolah |

**Fitur Umum:**
- Halaman **Pengaturan** untuk memilih tema **Terang / Gelap** serta mengganti latar kartu sambutan dan latar halaman.
- Setup akun **admin pertama** sekali pakai (hanya aktif saat belum ada admin di database).
- Navigasi bawah kapsul melayang dengan animasi transisi antar menu.

---

## Prasyarat

- **Node.js 22+** (atau **Bun**)
- **Git**
- Akun & proyek aktif di [Supabase](https://supabase.com/)

---

## Panduan Instalasi & Menjalankan

### 1. Clone Repositori
```bash
git clone https://github.com/fnamno/gakko.git
cd gakko
```

### 2. Install Dependensi
```bash
npm install --legacy-peer-deps
```
*(Gunakan `bun install` jika memakai Bun.)*

### 3. Konfigurasi Environment (`.env`)
Salin file template `.env.example` menjadi `.env`:
```bash
cp .env.example .env
```

Buka dashboard proyek Supabase Anda → **Project Settings → API**, lalu isi variabel berikut di `.env`:

```env
# Supabase (Client / Vite)
VITE_SUPABASE_URL=https://<project-ref>.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=<anon-atau-publishable-key>

# Supabase (Server / SSR)
SUPABASE_URL=https://<project-ref>.supabase.co
SUPABASE_PUBLISHABLE_KEY=<anon-atau-publishable-key>
SUPABASE_SERVICE_ROLE_KEY=<service-role-key>
```

> **Keamanan:** Jangan pernah mengunggah file `.env` atau membagikan `SUPABASE_SERVICE_ROLE_KEY` ke repositori publik. File `.env` sudah otomatis diabaikan oleh `.gitignore`.

### 4. Migrasi Database Supabase
Lakukan migrasi database sesuai panduan di bagian [Migrasi Database (Supabase)](#migrasi-database-supabase) di bawah ini sebelum menjalankan aplikasi.

### 5. Build & Jalankan Aplikasi (Preview)
Aplikasi dijalankan dari hasil *build* produksi. Jalankan `npm run build` terlebih dahulu; menjalankan `npm run preview` saja tanpa *build* akan gagal atau menampilkan versi lama.

```bash
# Muat variabel .env ke shell agar terbaca oleh SSR
set -a && source .env && set +a

# Build lalu jalankan preview
npm run build && npm run preview
```

Secara bawaan, `preview` berjalan di `http://localhost:4173` (buka `http://localhost:4173/auth`). Karena `vite.config.ts` mengatur `server: { host: true }`, alamat `Network:` juga dapat muncul untuk akses dari perangkat lain di jaringan yang sama.

Untuk memaksa alamat & port tertentu (misalnya di **Android / Termux**):
```bash
set -a && source .env && set +a
npm run build && npm run preview -- --host 127.0.0.1 --port 3000
```

Buka alamat `Local:` yang muncul di terminal (contoh: `http://127.0.0.1:3000/auth`).

> **Catatan:** Setiap kali ada perubahan pada kode atau file `.env`, hentikan server terlebih dahulu (`Ctrl+C`), lalu jalankan `build` dan `preview` ulang.

### 6. Buat Akun Admin Pertama
Saat database masih kosong (belum memiliki akun admin), halaman `/auth` akan menyediakan formulir untuk membuat **akun admin pertama**. Setelah admin dibuat, semua akun guru, murid, dan orang tua dikelola melalui menu **Akun** oleh admin.

---

## Migrasi Database (Supabase)

Semua file migrasi berada di folder `supabase/migrations/` dan **wajib dijalankan berurutan** berdasarkan nama file (timestamp) karena setiap migrasi bergantung pada tabel/fungsi dari migrasi sebelumnya.

### Daftar & Urutan Migrasi

| Urutan | File Migrasi | Isi Perubahan |
| :---: | :--- | :--- |
| **1** | [`20261221000000_skema_awal.sql`](./supabase/migrations/20261221000000_skema_awal.sql) | Skema dasar: enum `app_role` & `status_hadir`, tabel `profiles`, `user_roles`, `kelas`, `murid`, `pelajaran`, `sesi_absensi`, `sesi_mandiri`, `catatan_absensi`, trigger `on_auth_user_created`, fungsi/RPC (`admin_sudah_ada`, `has_role`, `sesi_mandiri_saya`, `absen_mandiri`, dll.), RLS, dan bucket storage `foto-absen`. |
| **2** | [`20261222000000_orang_tua_tugas.sql`](./supabase/migrations/20261222000000_orang_tua_tugas.sql) | Tabel `orang_tua_murid` dan `tugas`, fungsi `wali_dari_murid`, `wali_dari_kelas`, `wali_dari_profil`, `boleh_lihat_tugas`, `guru_pengampu`, serta kebijakan RLS terkait. |
| **3** | [`20261223000000_pengumuman_pengumpulan.sql`](./supabase/migrations/20261223000000_pengumuman_pengumpulan.sql) | Kolom `terbit_pada` & `lampiran_path` pada `tugas`, tabel `pengumpulan` & `pengumuman`, pembaruan RLS tugas/pengumuman, serta bucket storage `tugas`. |
| **4** | [`20261224000000_hapus_waktu.sql`](./supabase/migrations/20261224000000_hapus_waktu.sql) | Kolom `jam`, `jam_selesai`, & `dibuat_pada` pada `pengumuman`, izin `delete` dan kebijakan RLS untuk menghapus pengumuman & tugas. |
| **5** | [`20261225000000_izin_rekap.sql`](./supabase/migrations/20261225000000_izin_rekap.sql) | Peran baru `kepala_sekolah` & `kesiswaan`, fungsi `pimpinan`/`wali_kelas_*`, tabel `pengajuan_izin`, trigger `izin_disetujui`, RPC `putuskan_izin` & `izin_kelas`, serta kebijakan RLS rekap & surat izin. |
| **6** | [`20261226000000_lampiran_pengumuman.sql`](./supabase/migrations/20261226000000_lampiran_pengumuman.sql) | Kolom `lampiran_path` pada `pengumuman`, kebijakan baca foto pengumuman di bucket `tugas`, dan pengaktifan `supabase_realtime` untuk `pengumuman`. |
| **7** | [`20261227000000_statistik_label.sql`](./supabase/migrations/20261227000000_statistik_label.sql) | RPC `statistik_tugas()` (ringkasan tugas selesai per murid) dan `label_pelajaran()` (nama pelajaran & guru). |
| **8** | [`20261228000000_indeks_performa.sql`](./supabase/migrations/20261228000000_indeks_performa.sql) | Indeks performa pada tabel inti dan unique index `(nama, tahun_ajaran)` pada `kelas`. |
| **9** | [`20261229000000_pagination_agregat.sql`](./supabase/migrations/20261229000000_pagination_agregat.sql) | RPC agregat & pencarian (`cari_akun`, `ringkasan_absensi`, `jumlah_pengumpulan`) dengan `SECURITY INVOKER` untuk menghindari batas `max-rows` PostgREST. |
| **10** | [`20261230000000_rekap_pekan.sql`](./supabase/migrations/20261230000000_rekap_pekan.sql) | RPC `rekap_pekan()` (`SECURITY INVOKER`) untuk agregasi rekap mingguan di database tanpa terpotong `max-rows`. |
| **11** | [`20261231000000_absen_mandiri_ketat.sql`](./supabase/migrations/20261231000000_absen_mandiri_ketat.sql) | Batas waktu `berakhir_pada` + trigger server `sesi_mandiri`, pembaruan `sesi_mandiri_saya()`, dan validasi ketat foto/duplikasi pada `absen_mandiri()`. |
| **12** | [`20270101000000_klaim_admin_pertama.sql`](./supabase/migrations/20270101000000_klaim_admin_pertama.sql) | RPC `klaim_admin_pertama()` (`service_role` only, `pg_advisory_xact_lock`) untuk klaim akun admin pertama secara atomik. |
| **13** | [`20270102000000_riwayat_perubahan_absensi.sql`](./supabase/migrations/20270102000000_riwayat_perubahan_absensi.sql) | Tabel `riwayat_perubahan_absensi`, trigger `catatan_absensi_riwayat`, kebijakan RLS, dan RPC `riwayat_absensi()` untuk audit log perubahan status absensi. |
| **14** | [`20270103000000_status_terlambat_pulang_awal.sql`](./supabase/migrations/20270103000000_status_terlambat_pulang_awal.sql) | Menambahkan nilai enum `terlambat` dan `pulang_awal` ke `status_hadir` *(wajib dijalankan terpisah sebelum #15)*. |
| **15** | [`20270103000001_agregat_status_baru.sql`](./supabase/migrations/20270103000001_agregat_status_baru.sql) | Memperbarui RPC `ringkasan_absensi()` dan `rekap_pekan()` untuk menyertakan `terlambat` dan `pulang_awal`. |
| **16** | [`20270104000000_wajib_ganti_sandi.sql`](./supabase/migrations/20270104000000_wajib_ganti_sandi.sql) | Kolom `harus_ganti_sandi` pada `profiles`, tabel `sidik_sandi_awal` + trigger `profiles_sidik_sandi`, dan RPC `selesai_ganti_sandi()` untuk mewajibkan ganti sandi awal/reset. |
| **17** | [`20270105000000_jurusan.sql`](./supabase/migrations/20270105000000_jurusan.sql) | Tabel `jurusan`, kolom `kelas.jurusan_id`, dan tabel `pengaturan_sekolah` (`jurusan_aktif`) beserta RLS. |
| **18** | [`20270106000000_rekap_kelas_kepatuhan.sql`](./supabase/migrations/20270106000000_rekap_kelas_kepatuhan.sql) | RPC `rekap_kelas()` dan `kepatuhan_guru()` (`SECURITY INVOKER`) untuk rekap tingkat sekolah per kelas serta pemantauan kepatuhan pengisian absensi guru. |
| **19** | [`20270107000000_arsip_akun.sql`](./supabase/migrations/20270107000000_arsip_akun.sql) | Arsip akun (`profiles.nonaktif`, `akun_aktif()`, policy restriktif & trigger `catatan_absensi_akun_aktif`), larangan `delete`/`truncate` absensi oleh klien, serta `on delete restrict` pada `sesi_absensi.pelajaran_id`. |
| **20** | [`20270108000000_anak_orang_tua.sql`](./supabase/migrations/20270108000000_anak_orang_tua.sql) | RPC `riwayat_anak()` (`SECURITY DEFINER`) dan kebijakan RLS pada `pengajuan_izin` agar orang tua dapat melihat riwayat kehadiran dan mengajukan izin/sakit anak. |

### Cara Menjalankan Migrasi

#### Opsi A: Lewat SQL Editor Dashboard Supabase (Paling Mudah)
1. Buka proyek Anda di dashboard Supabase → menu **SQL Editor → New query**.
2. Salin seluruh isi file migrasi **#1** (`20261221000000_skema_awal.sql`), tempel, lalu klik **Run**.
3. Pastikan muncul status **Success**, lalu lanjutkan satu per satu dengan **New query** baru untuk:
   - **#2** `20261222000000_orang_tua_tugas.sql`
   - **#3** `20261223000000_pengumuman_pengumpulan.sql`
   - **#4** `20261224000000_hapus_waktu.sql`
   - **#5** `20261225000000_izin_rekap.sql`
   - **#6** `20261226000000_lampiran_pengumuman.sql`
   - **#7** `20261227000000_statistik_label.sql`
   - **#8** `20261228000000_indeks_performa.sql`
   - **#9** `20261229000000_pagination_agregat.sql`
   - **#10** `20261230000000_rekap_pekan.sql`
   - **#11** `20261231000000_absen_mandiri_ketat.sql`
   - **#12** `20270101000000_klaim_admin_pertama.sql`
   - **#13** `20270102000000_riwayat_perubahan_absensi.sql`
   - **#14** `20270103000000_status_terlambat_pulang_awal.sql` *(jalankan terpisah sebelum #15)*
   - **#15** `20270103000001_agregat_status_baru.sql`
   - **#16** `20270104000000_wajib_ganti_sandi.sql`
   - **#17** `20270105000000_jurusan.sql`
   - **#18** `20270106000000_rekap_kelas_kepatuhan.sql`
   - **#19** `20270107000000_arsip_akun.sql`
   - **#20** `20270108000000_anak_orang_tua.sql`

> **Sudah punya database lama?**
> - Jika skema dasar (`profiles`, `kelas`, `murid`, `absensi`, dll.) **sudah ada**, **lewati #1** dan jalankan hanya migrasi yang belum pernah dijalankan (**#2 → … → #20**).
> - Jika Anda memperbarui dari versi **0.4.50**, cukup jalankan **#20** (`20270108000000_anak_orang_tua.sql`).

#### Opsi B: Lewat Supabase CLI
Jika Anda sudah menginstal dan menautkan proyek dengan Supabase CLI:
```bash
supabase link --project-ref <project-ref>
supabase db push
```

### Troubleshooting Migrasi Umum
- **`relation "public.tugas" does not exist`** → Anda menjalankan migrasi #3 atau #4 sebelum migrasi #2 selesai. Jalankan sesuai urutan **#1 → #2 → #3 → #4**.
- **`type "app_role" already exists`** → Skema dasar sudah pernah dibuat di database. Lewati migrasi #1 dan lanjutkan ke migrasi berikutnya yang belum dijalankan.
- **Perubahan tabel/kolom belum terbaca aplikasi (error schema cache)** → Jalankan `notify pgrst, 'reload schema';` di SQL Editor Supabase (sudah disertakan di akhir file migrasi #1, #3, dan #4).
- **Gagal unggah foto selfie atau lampiran tugas** → Pastikan bucket `foto-absen` (dari migrasi #1) dan `tugas` (dari migrasi #3) sudah muncul di menu **Storage** Supabase.

---

## Perintah Tersedia

| Perintah | Fungsi |
| :--- | :--- |
| `npm run dev` | Menjalankan development server (Vite + SSR) |
| `npm run build` | Build aplikasi untuk produksi |
| `npm run build:dev` | Build aplikasi dalam mode development |
| `npm run preview` | Pratinjau hasil build produksi secara lokal |
| `npm run lint` | Pemeriksaan kualitas kode dengan ESLint |
| `npm run format` | Merapikan format kode dengan Prettier |
| `npm run test` | Menjalankan unit test dengan Vitest |
| `npm run test:watch` | Menjalankan Vitest dalam mode watch |

---

## Struktur Proyek

```text
gakko/
├── public/                  # Aset statis (favicon, robots.txt)
├── src/
│   ├── components/          # Komponen aplikasi & shadcn/ui
│   ├── hooks/               # Custom React hooks
│   ├── integrations/
│   │   └── supabase/        # Client browser, server (service role), middleware & types
│   ├── lib/                 # Utilitas, skema validasi, server functions & unit tests
│   ├── routes/              # File-based routing TanStack Router
│   ├── router.tsx           # Konfigurasi TanStack Router & QueryClient
│   ├── server.ts            # Entry point SSR
│   ├── start.ts             # Middleware global
│   ├── styles.css           # Tema & style global (Tailwind CSS v4)
│   └── tema.css             # Pengaturan tema terang/gelap & latar kustom
├── supabase/
│   ├── config.toml          # Konfigurasi proyek Supabase
│   └── migrations/          # 20 file migrasi SQL berurutan
├── .env.example             # Template variabel lingkungan
├── CHANGELOG.md             # Riwayat perubahan versi
└── package.json
```

---

## Teknologi

TanStack Start, TanStack Router, TanStack Query, React 19, TypeScript, Tailwind CSS 4, Radix UI (`shadcn/ui`), Framer Motion, Supabase, Vite 8, Vitest.

---

## Kontributor

- [@fnamno](https://github.com/fnamno) — Pembuat & pengelola utama
- [@ImSmouth](https://github.com/ImSmouth) — Kontributor (perluasan halaman `/anak` untuk orang tua pada `v0.4.60`)
