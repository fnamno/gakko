alter table public.pengumuman add column lampiran_path text;
create policy "baca foto pengumuman" on storage.objects for select to authenticated using (
  bucket_id='tugas' and exists(select 1 from public.pengumuman p where p.lampiran_path=objects.name));
alter publication supabase_realtime add table public.pengumuman;
notify pgrst, 'reload schema';
