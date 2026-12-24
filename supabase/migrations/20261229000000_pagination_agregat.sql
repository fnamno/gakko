-- Semua fungsi SECURITY INVOKER: RLS pemanggil tetap berlaku.
create or replace function public.cari_akun(_cari text default '', _peran text default null)
returns table(id uuid, nama_lengkap text, nomor_induk text, peran text, murid_id uuid, kelas_id uuid, kelas_nama text)
language sql stable security invoker set search_path = public as $$
  select * from (
    select p.id, p.nama_lengkap::text, p.nomor_induk::text,
      (select r.role::text from user_roles r where r.user_id = p.id
        order by array_position(array['admin','guru','murid','orang_tua','kepala_sekolah','kesiswaan'], r.role::text)
        limit 1) as peran,
      m.id as murid_id, m.kelas_id, k.nama::text as kelas_nama
    from profiles p
    left join murid m on m.profile_id = p.id
    left join kelas k on k.id = m.kelas_id
    where coalesce(btrim(_cari), '') = ''
      or p.nama_lengkap ilike '%' || replace(replace(replace(btrim(_cari), '\', '\\'), '%', '\%'), '_', '\_') || '%'
      or p.nomor_induk ilike '%' || replace(replace(replace(btrim(_cari), '\', '\\'), '%', '\%'), '_', '\_') || '%'
  ) a
  where _peran is null or a.peran = _peran
$$;

create or replace function public.ringkasan_absensi(_murid_ids uuid[])
returns table(murid_id uuid, hadir bigint, izin bigint, sakit bigint, alpa bigint)
language sql stable security invoker set search_path = public as $$
  select c.murid_id,
    count(*) filter (where c.status = 'hadir'),
    count(*) filter (where c.status = 'izin'),
    count(*) filter (where c.status = 'sakit'),
    count(*) filter (where c.status = 'alpa')
  from catatan_absensi c
  where c.murid_id = any(_murid_ids)
  group by c.murid_id
$$;

-- Mengembalikan satu nilai jsonb agar tidak terpotong max-rows PostgREST.
create or replace function public.jumlah_pengumpulan()
returns jsonb
language sql stable security invoker set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('tugas_id', x.id, 'jumlah', x.jumlah)), '[]'::jsonb)
  from (
    select t.id, count(k.id) as jumlah
    from tugas t left join pengumpulan k on k.tugas_id = t.id
    group by t.id
  ) x
$$;

revoke execute on function public.cari_akun(text, text), public.ringkasan_absensi(uuid[]), public.jumlah_pengumpulan() from public, anon;
grant execute on function public.cari_akun(text, text), public.ringkasan_absensi(uuid[]), public.jumlah_pengumpulan() to authenticated;
notify pgrst, 'reload schema';
