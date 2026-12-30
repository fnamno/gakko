-- Keduanya SECURITY INVOKER (RLS tetap berlaku) dan hanya berisi untuk pimpinan.
-- Satu nilai jsonb agar tidak terpotong max-rows PostgREST.
create or replace function public.rekap_kelas(_awal date, _akhir date)
returns jsonb
language sql stable security invoker set search_path = public as $$
  with agregat as (
    -- Menurut kelas pelajarannya, jadi angka lama tidak pindah saat murid pindah kelas.
    select p.kelas_id,
      count(*) filter (where c.status = 'hadir') as hadir,
      count(*) filter (where c.status = 'terlambat') as terlambat,
      count(*) filter (where c.status = 'pulang_awal') as pulang_awal,
      count(*) filter (where c.status = 'izin') as izin,
      count(*) filter (where c.status = 'sakit') as sakit,
      count(*) filter (where c.status = 'alpa') as alpa
    from sesi_absensi s
    join pelajaran p on p.id = s.pelajaran_id
    join catatan_absensi c on c.sesi_id = s.id
    where s.tanggal between _awal and _akhir
    group by p.kelas_id
  ), isi as (
    select kelas_id, count(*) as n from murid group by kelas_id
  )
  select coalesce(jsonb_agg(jsonb_build_object(
    'kelas_id', k.id, 'kelas', k.nama, 'tahun_ajaran', k.tahun_ajaran,
    'jumlah_murid', coalesce(i.n, 0),
    'hadir', coalesce(a.hadir, 0), 'terlambat', coalesce(a.terlambat, 0), 'pulang_awal', coalesce(a.pulang_awal, 0),
    'izin', coalesce(a.izin, 0), 'sakit', coalesce(a.sakit, 0), 'alpa', coalesce(a.alpa, 0)
  ) order by k.nama, k.tahun_ajaran), '[]'::jsonb)
  from kelas k
  left join agregat a on a.kelas_id = k.id
  left join isi i on i.kelas_id = k.id
  where public.pimpinan()
$$;

-- Belum ada jadwal pelajaran per hari, jadi semua pelajaran ditampilkan untuk tanggal yang dipilih.
create or replace function public.kepatuhan_guru(_tanggal date)
returns jsonb
language sql stable security invoker set search_path = public as $$
  with isi as (
    select kelas_id, count(*) as n from murid group by kelas_id
  ), catat as (
    select s.pelajaran_id, count(c.id) as n
    from sesi_absensi s left join catatan_absensi c on c.sesi_id = s.id
    where s.tanggal = _tanggal
    group by s.pelajaran_id
  )
  select coalesce(jsonb_agg(jsonb_build_object(
    'pelajaran_id', p.id, 'pelajaran', p.nama, 'guru', g.nama_lengkap,
    'kelas', k.nama, 'tahun_ajaran', k.tahun_ajaran,
    'jumlah_murid', coalesce(i.n, 0), 'jumlah_tercatat', coalesce(c.n, 0),
    'ada_sesi', c.pelajaran_id is not null
  ) order by k.nama, p.nama, p.id), '[]'::jsonb)
  from pelajaran p
  join kelas k on k.id = p.kelas_id
  left join profiles g on g.id = p.guru_id
  left join isi i on i.kelas_id = p.kelas_id
  left join catat c on c.pelajaran_id = p.id
  where public.pimpinan()
$$;

revoke execute on function public.rekap_kelas(date, date), public.kepatuhan_guru(date) from public, anon;
grant execute on function public.rekap_kelas(date, date), public.kepatuhan_guru(date) to authenticated, service_role;
notify pgrst, 'reload schema';
