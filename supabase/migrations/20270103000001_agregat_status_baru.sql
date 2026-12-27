-- Jalankan setelah 20270103000000. Tipe hasil bisa berbeda, jadi fungsi dibuat ulang.
drop function if exists public.ringkasan_absensi(uuid[]);
create function public.ringkasan_absensi(_murid_ids uuid[])
returns table(murid_id uuid, hadir bigint, terlambat bigint, pulang_awal bigint, izin bigint, sakit bigint, alpa bigint)
language sql stable security invoker set search_path = public as $$
  select c.murid_id,
    count(*) filter (where c.status = 'hadir'),
    count(*) filter (where c.status = 'terlambat'),
    count(*) filter (where c.status = 'pulang_awal'),
    count(*) filter (where c.status = 'izin'),
    count(*) filter (where c.status = 'sakit'),
    count(*) filter (where c.status = 'alpa')
  from catatan_absensi c
  where c.murid_id = any(_murid_ids)
  group by c.murid_id
$$;
revoke execute on function public.ringkasan_absensi(uuid[]) from public, anon;
grant execute on function public.ringkasan_absensi(uuid[]) to authenticated, service_role;

drop function if exists public.rekap_pekan(date, date, uuid);
create function public.rekap_pekan(_awal date, _akhir date, _kelas uuid default null)
returns jsonb
language sql stable security invoker set search_path = public as $$
  with agregat as (
    select c.murid_id,
      count(*) filter (where c.status = 'hadir') as hadir,
      count(*) filter (where c.status = 'terlambat') as terlambat,
      count(*) filter (where c.status = 'pulang_awal') as pulang_awal,
      count(*) filter (where c.status = 'izin') as izin,
      count(*) filter (where c.status = 'sakit') as sakit,
      count(*) filter (where c.status = 'alpa') as alpa
    from sesi_absensi s
    join catatan_absensi c on c.sesi_id = s.id
    where s.tanggal between _awal and _akhir
      and (_kelas is null or c.murid_id in (select id from murid where kelas_id = _kelas))
    group by c.murid_id
  )
  select coalesce(jsonb_agg(jsonb_build_object(
    'murid_id', a.murid_id,
    'nama', coalesce(p.nama_lengkap, '-'),
    'nomor_induk', coalesce(p.nomor_induk::text, '-'),
    'kelas_id', m.kelas_id,
    'kelas', coalesce(k.nama, '-'),
    'hadir', a.hadir, 'terlambat', a.terlambat, 'pulang_awal', a.pulang_awal, 'izin', a.izin, 'sakit', a.sakit, 'alpa', a.alpa
  )), '[]'::jsonb)
  from agregat a
  left join murid m on m.id = a.murid_id
  left join profiles p on p.id = m.profile_id
  left join kelas k on k.id = m.kelas_id
$$;

revoke execute on function public.rekap_pekan(date, date, uuid) from public, anon;
grant execute on function public.rekap_pekan(date, date, uuid) to authenticated, service_role;
notify pgrst, 'reload schema';
