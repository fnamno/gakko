# Gakkobeta

Bangun aplikasi web "GAKKO": absensi digital untuk SATU sekolah. Tampilan mobile-first, bahasa antarmuka Indonesia, desain bersih dan sederhana.



Gunakan Supabase untuk login dan database.



Peran: admin, guru, murid. (Orang tua belum dibuat sekarang, tetapi struktur database harus siap menambah peran ini nanti.)



Tahap 1 saja, kerjakan sekarang:

1. Login berbasis peran.

2. Rancang skema database: pengguna, kelas, murid, pelajaran, sesi absensi, catatan absensi. Aktifkan Row Level Security: murid hanya melihat datanya sendiri, guru hanya kelasnya.

3. Tampilkan skema itu dulu dan tunggu persetujuan saya sebelum membuat halaman lain.



Jangan membuat fitur tugas, dashboard orang tua, atau notifikasi. Jangan menambah fitur di luar permintaan ini. Simpan data minimal (nama, kelas, nomor induk, status hadir).

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/fb6f476a-0859-4f4f-9f59-49d5ca74f8b7).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
