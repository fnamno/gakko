# GAKKO

Aplikasi web absensi digital untuk satu sekolah, nyaman dipakai di HP. **Versi 0.1.3** · [Riwayat perubahan](./CHANGELOG.md)

## Fitur

| Peran | Yang bisa dilakukan |
| :--- | :--- |
| **Admin** | Mengelola akun, kelas, dan pelajaran; mereset kata sandi |
| **Guru** | Mengisi absensi, membuka absen mandiri (lokasi dan radius), memberi tugas |
| **Murid** | Absen mandiri dengan foto, melihat riwayat dan tugas |
| **Orang Tua** | Melihat rekap kehadiran dan tugas anak |

Masuk memakai **nomor induk** dan **kata sandi**.

## Cara Menjalankan

Siapkan Node.js 22 (atau Bun) dan proyek Supabase.

```bash
git clone https://github.com/fnamno/gakko.git
cd gakko
npm install --legacy-peer-deps
cp .env.example .env    # lalu isi dengan data Supabase Anda
set -a && source .env && set +a
npm run dev
```

Buka alamat `Local:` yang muncul di terminal.

**Penting:** jangan mengunggah `.env` atau `SUPABASE_SERVICE_ROLE_KEY` ke GitHub.

## Database

Fitur orang tua dan tugas memerlukan `supabase/migrations/20261222000000_orang_tua_tugas.sql`. Jalankan sekali di SQL Editor Supabase. File ini hanya berisi tambahan; skema dasar (akun, kelas, absensi) harus sudah ada.

## Perintah

| Perintah | Fungsi |
| :--- | :--- |
| `npm run dev` | Server pengembangan |
| `npm run build` | Build produksi |
| `npm run test` | Unit test |
| `npm run lint` | Pemeriksaan kode |

## Teknologi

TanStack Start, React 19, TypeScript, Tailwind CSS 4, Supabase, Vite, Vitest.

## Rencana

Lihat [roadmap.md](./roadmap.md).
