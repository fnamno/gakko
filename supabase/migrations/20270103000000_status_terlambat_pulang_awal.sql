-- Harus dijalankan SENDIRI: nilai enum baru belum boleh dipakai dalam transaksi yang sama.
alter type public.status_hadir add value if not exists 'terlambat';
alter type public.status_hadir add value if not exists 'pulang_awal';
notify pgrst, 'reload schema';
