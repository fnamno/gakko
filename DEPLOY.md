# Deploy GAKKO ke domain publik

> **WAJIB HTTPS.** PWA (pasang aplikasi, service worker), kamera selfie, dan GPS
> hanya berjalan di HTTPS. `http://IP-server` tidak akan berfungsi penuh.

## 1. VPS
Ubuntu 24.04, disarankan RAM minimal 2 GB (build cukup berat). Buka port 22, 80, 443.

```bash
curl -fsSL https://get.docker.com | sh
sudo ufw allow OpenSSH && sudo ufw allow 80 && sudo ufw allow 443 && sudo ufw enable
sudo timedatectl set-timezone Asia/Jakarta
```

## 2. DNS
Di pengelola domain, buat **A record**: nama `absensi` (atau `@`), nilai = IP publik VPS.
Hapus record AAAA bila VPS tidak memakai IPv6. Cek: `dig +short absensi.sekolah.sch.id`.

## 3. Kode dan environment
```bash
git clone https://github.com/fnamno/gakko.git && cd gakko
nano .env && chmod 600 .env
```

```env
DOMAIN=absensi.sekolah.sch.id

# Dibaca saat BUILD (masuk bundle browser)
VITE_SUPABASE_URL=https://<project-ref>.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=<publishable-key>

# Dibaca saat RUNTIME (hanya server)
SUPABASE_URL=https://<project-ref>.supabase.co
SUPABASE_PUBLISHABLE_KEY=<publishable-key>
SUPABASE_SERVICE_ROLE_KEY=<service-role-key>
```

- **Jangan pernah** memberi awalan `VITE_` pada service role key.
- Mengubah `VITE_*` berarti harus build ulang. Variabel runtime cukup `docker compose up -d`.

## 4. Supabase
Pastikan semua migrasi sudah dijalankan (lihat README), lalu di dashboard:

1. **Authentication → URL Configuration**: Site URL = `https://absensi.sekolah.sch.id`,
   tambahkan juga di Redirect URLs.
2. **Authentication → Rate Limits**: batas dihitung per IP, dan satu sekolah di Wi-Fi yang sama
   biasanya berbagi satu IP. Naikkan *token requests* (bawaan 150 per 5 menit) dan
   *sign-ups and sign-ins* (bawaan 30 per 5 menit). Perkiraan awal: minimal sebanyak orang
   yang bisa masuk bersamaan dalam 5 menit. Catatan: burst per IP bisa tetap terbatas,
   jadi minta murid login bertahap pada hari pertama.

## 5. Jalankan
```bash
docker compose up -d --build
docker compose ps
curl -I https://absensi.sekolah.sch.id/healthz
```
Harus `200` dengan header `strict-transport-security`, `x-content-type-options`, `referrer-policy`.
Lalu buka `/auth`, coba login, pasang PWA, dan tes kamera serta GPS dari HP.

## 6. Timezone
Container dan VPS memakai `Asia/Jakarta`. Database Supabase tetap UTC; `TZ` tidak mengubahnya.

## 7. Update dan log
```bash
git pull && docker compose up -d --build
docker compose logs -f app caddy
```

## Tanpa Docker
Butuh Node 22+. Dari folder proyek:
```bash
set -a && source .env && set +a
npm run build && node scripts/cek-bundle.mjs
HOST=127.0.0.1 PORT=3000 TZ=Asia/Jakarta node server.mjs
```
Pasang Caddy di host, ganti `app:3000` menjadi `127.0.0.1:3000`, isi domain, dan jalankan
server lewat systemd agar otomatis menyala.

## Kendala umum
- **Sertifikat gagal**: DNS belum mengarah ke VPS atau port 80/443 tertutup.
- **`Cannot find package ...` di log app**: paket yang dibutuhkan runtime ada di
  `devDependencies`; pindahkan ke `dependencies`.
- **Kompresi** dilakukan Caddy, bukan Node. Jangan tambahkan kompresi di `src/server.ts`.
