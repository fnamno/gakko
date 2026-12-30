-- Sepekan penuh: 2100 murid x 40 jam pelajaran, dua kelas. Guru 3 mengajar 7A, guru 4 wali 7B.
insert into kelas(id,nama,tahun_ajaran,wali_kelas_id) values ('55555555-5555-5555-5555-555555555555','7B','2026/2027','00000000-0000-0000-0000-000000000004');
update murid set kelas_id='55555555-5555-5555-5555-555555555555' where profile_id in (select id from profiles where nomor_induk::int > 1001100);
insert into pelajaran(nama,kelas_id,guru_id)
  select 'P'||i, k.id, case when k.nama='7A' then '00000000-0000-0000-0000-000000000003'::uuid end from kelas k, generate_series(1,8) i;
insert into sesi_absensi(pelajaran_id,tanggal) select p.id, date '2026-12-14'+d from pelajaran p, generate_series(0,4) d where p.nama like 'P%';
insert into catatan_absensi(sesi_id,murid_id,status)
  select s.id, m.id, (array['hadir','terlambat','pulang_awal','izin','sakit','alpa'])[1 + (row_number() over (partition by m.id order by s.id) % 6)]::status_hadir
  from sesi_absensi s join pelajaran p on p.id=s.pelajaran_id join murid m on m.kelas_id=p.kelas_id where s.tanggal >= '2026-12-14';
analyze;
-- Kelas tanpa murid, dan sesi "Mat" yang dibuat tetapi belum berisi catatan.
insert into kelas(nama,tahun_ajaran) values ('9Z','2026/2027');
insert into sesi_absensi(pelajaran_id,tanggal) values ('22222222-2222-2222-2222-222222222222','2026-12-14');
