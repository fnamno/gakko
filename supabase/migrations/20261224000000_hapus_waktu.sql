alter table public.pengumuman add column jam time, add column jam_selesai time, add column dibuat_pada timestamptz;
alter table public.pengumuman alter column dibuat_pada set default now();
grant delete on public.pengumuman, public.tugas to authenticated;
create policy "hapus pengumuman" on public.pengumuman for delete to authenticated using (
  public.has_role(auth.uid(), 'guru') or public.has_role(auth.uid(), 'admin'));
create policy "guru hapus tugas" on public.tugas for delete to authenticated using (public.guru_pengampu(pelajaran_id));
notify pgrst, 'reload schema';
