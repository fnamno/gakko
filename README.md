# GAKKO — Aplikasi Absensi Digital Sekolah

**GAKKO** adalah aplikasi web absensi digital *mobile-first* untuk satu sekolah, dirancang sederhana dan bersih dalam Bahasa Indonesia. Aplikasi ini dibangun dengan autentikasi berbasis peran dan perlindungan data tingkat baris (*Row Level Security* / RLS) menggunakan **Supabase**.

---

## Fitur Utama

### Autentikasi & Keamanan
- Login berbasis peran menggunakan **nomor induk** dan **kata sandi**
- Setup akun **admin pertama** sekali pakai (hanya aktif bila sekolah belum memiliki admin)
- Isolasi akses dengan **Row Level Security (RLS)**: murid hanya dapat melihat datanya sendiri, guru mengelola kelas yang diampu, dan admin mengelola seluruh data sekolah

### Peran Pengguna
| Peran | Kemampuan |
| :--- | :--- |
| **Admin** | Mengelola akun guru/murid, reset kata sandi, mengelola data **kelas** dan **pelajaran** |
| **Guru** | Mengisi absensi per pelajaran & tanggal, serta membuka sesi **absen mandiri** berbasis lokasi & radius |
| **Murid** | Melihat **riwayat kehadiran** sendiri dan melakukan **absen mandiri** dalam radius yang ditentukan dengan foto selfie |

*(Struktur database dirancang modular dan siap dikembangkan untuk peran tambahan di masa depan.)*

---

## Tech Stack

- **Framework & Routing:** [TanStack Start](https://tanstack.com/start) (SSR), TanStack Router, TanStack Query
- **UI & Styling:** React 19, TypeScript, Tailwind CSS v4, Radix UI (`shadcn/ui`), Lucide Icons, Framer Motion
- **Form & Validasi:** React Hook Form, Zod
- **Backend & Database:** Supabase (Auth & PostgreSQL + RLS), Drizzle ORM & Migrations
- **Build & Testing:** Vite 8, Vitest, ESLint, Prettier

---

## Struktur Proyek

```text
gakko/
├── drizzle/
│   └── migrations/          # Skema & migrasi SQL (0000_skema_awal_gakko, 0001_absen_mandiri)
├── public/                  # Aset statis (favicon, robots.txt)
├── src/
│   ├── components/          # Komponen aplikasi & shadcn/ui
│   ├── hooks/               # Custom React hooks
│   ├── integrations/
│   │   └── supabase/        # Client browser, server (service role), middleware & types
│   ├── lib/                 # Utilitas, skema validasi, server functions & unit tests
│   ├── routes/              # File-based routing (auth, beranda, absensi, absen-mandiri, riwayat, admin)
│   ├── test/                # Konfigurasi & test routing
│   ├── router.tsx           # Konfigurasi TanStack Router & QueryClient
│   ├── server.ts            # SSR entry wrapper & error handling
│   ├── start.ts             # Middleware global (CSRF, error, auth Supabase)
│   └── styles.css           # Tema & global styles (Tailwind v4)
├── supabase/
│   └── config.toml          # Konfigurasi project Supabase
├── .env.example             # Template variabel lingkungan
├── drizzle.config.ts
├── package.json
├── roadmap.md               # Peta jalan pengembangan
├── tsconfig.json
├── vite.config.ts
└── vitest.config.ts
```

---

## Menjalankan di Lokal

### 1. Prasyarat
- **Node.js** (atau **Bun**)
- Project **Supabase** aktif

### 2. Clone & Install Dependensi
```bash
git clone https://github.com/fnamno/gakko.git
cd gakko
npm install
```
*(Alternatif dengan Bun: `bun install`)*

### 3. Konfigurasi Environment (`.env`)
Salin `.env.example` menjadi `.env`:
```bash
cp .env.example .env
```
Lalu isi variabel berikut dari dashboard Supabase Anda:

```env
# Client (Vite)
VITE_SUPABASE_URL=
VITE_SUPABASE_PUBLISHABLE_KEY=

# Server / SSR
SUPABASE_URL=
SUPABASE_PUBLISHABLE_KEY=
SUPABASE_SERVICE_ROLE_KEY=

# Opsional: migrasi Drizzle & endpoint cron
LOVABLE_DB_MIGRATION_URL=
LOVABLE_CRON_SECRET=
LOVABLE_CRON_SECRET_PREVIOUS=
```

> **Catatan keamanan:** Jangan pernah mengunggah file `.env` atau `SUPABASE_SERVICE_ROLE_KEY` ke repositori publik. File `.env` sudah diabaikan otomatis melalui `.gitignore`.

### 4. Jalankan Development Server
```bash
# Muat variabel .env ke environment shell agar terbaca oleh SSR
set -a && source .env && set +a
npm run dev
```
Untuk memaksa host & port tertentu (misalnya di Android/Termux):
```bash
npm run dev -- --host 127.0.0.1 --port 3000
```
Buka `http://127.0.0.1:3000/auth` di browser.

---

## Skrip Tersedia

| Perintah | Deskripsi |
| :--- | :--- |
| `npm run dev` | Menjalankan development server (Vite + SSR) |
| `npm run build` | Build aplikasi untuk produksi |
| `npm run build:dev` | Build aplikasi dengan mode development |
| `npm run preview` | Pratinjau hasil build secara lokal |
| `npm run lint` | Menjalankan pemeriksaan ESLint |
| `npm run format` | Merapikan kode dengan Prettier |
| `npm run test` | Menjalankan unit test dengan Vitest (`vitest run`) |
| `npm run test:watch` | Menjalankan Vitest dalam mode watch |

---

## Migrasi Database

File migrasi SQL berada di `drizzle/migrations/`:
- `0000_skema_awal_gakko.sql` — tabel utama (`profiles`, `user_roles`, `kelas`, `murid`, `pelajaran`, `sesi_absensi`, `catatan_absensi`) beserta kebijakan RLS.
- `0001_absen_mandiri.sql` — tabel & kebijakan untuk fitur absen mandiri (`sesi_mandiri`).

---

## Roadmap

Progres fitur dan rencana pembaruan tampilan dicatat di [roadmap.md](./roadmap.md).
