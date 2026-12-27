-- 1=admin, 2=orang tua (+guru tidak), 3=guru pengampu, 4=guru lain (juga orang_tua), 5=kesiswaan; murid 1000001..1002100
insert into auth.users(id) select ('00000000-0000-0000-0000-'||lpad(i::text,12,'0'))::uuid
  from (select generate_series(1,5) i union all select generate_series(1000001,1002100)) x;
insert into profiles(id,nama_lengkap,nomor_induk) select id, 'Staf '||right(id::text,7), right(id::text,7) from auth.users
  on conflict (id) do update set nama_lengkap=excluded.nama_lengkap, nomor_induk=excluded.nomor_induk;
-- 300 murid bernama sama untuk menguji urutan stabil antarhalaman
update profiles set nama_lengkap = case when nomor_induk::int <= 1000300 then 'Murid Kembar' else 'Murid '||nomor_induk end where nomor_induk like '100%';
delete from user_roles;
insert into user_roles(user_id,role) select id, case right(id::text,7) when '0000001' then 'admin' when '0000002' then 'orang_tua'
  when '0000003' then 'guru' when '0000004' then 'guru' when '0000005' then 'kesiswaan' else 'murid' end::app_role from profiles;
insert into user_roles(user_id,role) values ('00000000-0000-0000-0000-000000000004','orang_tua');
insert into kelas(id,nama,tahun_ajaran) values ('11111111-1111-1111-1111-111111111111','7A','2026/2027');
insert into murid(profile_id,kelas_id) select id,'11111111-1111-1111-1111-111111111111' from profiles where nomor_induk like '100%';
insert into orang_tua_murid select '00000000-0000-0000-0000-000000000002', id from murid order by profile_id limit 2;
insert into pelajaran(id,nama,kelas_id,guru_id) values ('22222222-2222-2222-2222-222222222222','Mat','11111111-1111-1111-1111-111111111111','00000000-0000-0000-0000-000000000003');
insert into sesi_absensi(pelajaran_id,tanggal) select '22222222-2222-2222-2222-222222222222', date '2022-01-01'+i from generate_series(1,1500) i;
insert into catatan_absensi(sesi_id,murid_id,status)
  select s.id, o.murid_id, (case when s.n<=1100 then 'hadir' when s.n<=1160 then 'terlambat' when s.n<=1200 then 'pulang_awal' when s.n<=1350 then 'izin' when s.n<=1450 then 'sakit' else 'alpa' end)::status_hadir
  from (select id, row_number() over (order by tanggal) n from sesi_absensi) s cross join orang_tua_murid o;
insert into tugas(id,pelajaran_id,judul,tenggat) values
  ('33333333-3333-3333-3333-333333333333','22222222-2222-2222-2222-222222222222','T1','2027-01-01'),
  ('44444444-4444-4444-4444-444444444444','22222222-2222-2222-2222-222222222222','T2','2027-01-01');
-- 1100 tugas tanpa jawaban: hasil RPC harus tetap utuh walau > max-rows
insert into tugas(pelajaran_id,judul,tenggat) select '22222222-2222-2222-2222-222222222222','Kosong '||i,'2027-01-01' from generate_series(1,1100) i;
insert into pengumpulan(tugas_id,murid_id) select '33333333-3333-3333-3333-333333333333', id from murid;
insert into pengumpulan(tugas_id,murid_id) select '44444444-4444-4444-4444-444444444444', id from murid order by profile_id limit 1300;
