-- SECURITY INVOKER: RLS pemanggil tetap berlaku.
-- Mengembalikan satu nilai jsonb agar tidak terpotong max-rows PostgREST.
create or replace function public.rekap_pekan(_awal date, _akhir date, _kelas uuid default null)
returns jsonb
language sql stable security invoker set search_path = public as $$
  with agregat as (
    select c.murid_id,
      count(*) filter (where c.status = 'hadir') as hadir,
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
    'hadir', a.hadir, 'izin', a.izin, 'sakit', a.sakit, 'alpa', a.alpa
  )), '[]'::jsonb)
  from agregat a
  left join murid m on m.id = a.murid_id
  left join profiles p on p.id = m.profile_id
  left join kelas k on k.id = m.kelas_id
$$;

revoke execute on function public.rekap_pekan(date, date, uuid) from public, anon;
grant execute on function public.rekap_pekan(date, date, uuid) to authenticated;
notify pgrst, 'reload schema';
