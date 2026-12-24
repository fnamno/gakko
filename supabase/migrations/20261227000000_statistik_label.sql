create function public.statistik_tugas() returns table(murid_id uuid, nama text, total int, selesai int)
language sql stable security definer set search_path=public as $$
  select m.id, p.nama_lengkap::text, count(t.id)::int, count(t.id) filter (where exists(
    select 1 from pengumpulan k where k.tugas_id=t.id and k.murid_id=m.id))::int
  from murid m join profiles p on p.id=m.profile_id
  join pelajaran l on l.kelas_id=m.kelas_id
  left join tugas t on t.pelajaran_id=l.id and t.terbit_pada<=now()
  where m.profile_id=auth.uid() or l.guru_id=auth.uid()
    or exists(select 1 from orang_tua_murid o where o.murid_id=m.id and o.orang_tua_id=auth.uid())
  group by m.id, p.nama_lengkap order by p.nama_lengkap $$;
create function public.label_pelajaran() returns table(id uuid, nama text, guru text)
language sql stable security definer set search_path=public as $$
  select l.id, l.nama::text, p.nama_lengkap::text from pelajaran l left join profiles p on p.id=l.guru_id
  where l.guru_id=auth.uid() or exists(select 1 from murid m where m.kelas_id=l.kelas_id and m.profile_id=auth.uid()) $$;
revoke execute on function public.statistik_tugas(), public.label_pelajaran() from public, anon;
grant execute on function public.statistik_tugas(), public.label_pelajaran() to authenticated;
notify pgrst, 'reload schema';
