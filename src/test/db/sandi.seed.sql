-- Guru 3 wali 7A; murid 1000002 dipindah ke 8B.
update kelas set wali_kelas_id='00000000-0000-0000-0000-000000000003' where nama='7A';
insert into kelas(id,nama,tahun_ajaran) values ('77777777-7777-7777-7777-777777777777','8B','2026/2027');
update murid set kelas_id='77777777-7777-7777-7777-777777777777' where profile_id='00000000-0000-0000-0000-000001000002';
