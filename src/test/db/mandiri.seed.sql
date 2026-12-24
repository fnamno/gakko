-- Sesi 7A (guru 3) dan foto yang "sudah diunggah" murid 1..6.
insert into sesi_absensi(id,pelajaran_id,tanggal) select ('aaaaaaaa-0000-0000-0000-00000000000'||i)::uuid,'22222222-2222-2222-2222-222222222222', date '2030-01-01'+i from generate_series(1,4) i;
insert into storage.objects(bucket_id,name)
  select 'foto-absen', '00000000-0000-0000-0000-'||lpad(n::text,12,'0')||'/'||f
  from generate_series(1000001,1000006) n, unnest(array['a.jpg','b.jpg']) f;
