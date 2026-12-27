-- Guru 3 mengampu 7A, guru 4 wali kelas 7A, guru 6 tidak terkait.
insert into auth.users(id) values ('00000000-0000-0000-0000-000000000006');
insert into profiles(id,nama_lengkap,nomor_induk) values ('00000000-0000-0000-0000-000000000006','Guru Lain','0000006') on conflict (id) do nothing;
delete from user_roles where user_id='00000000-0000-0000-0000-000000000006';
insert into user_roles(user_id,role) values ('00000000-0000-0000-0000-000000000006','guru');
update kelas set wali_kelas_id='00000000-0000-0000-0000-000000000004' where nama='7A';
insert into sesi_absensi(id,pelajaran_id,tanggal) values ('aaaaaaaa-0000-0000-0000-000000000001','22222222-2222-2222-2222-222222222222','2030-01-02');
