alter table public.tugas add column terbit_pada timestamptz not null default now(), add column lampiran_path text;
create table public.pengumpulan (
  id uuid primary key default gen_random_uuid(),
  tugas_id uuid not null references public.tugas(id) on delete cascade,
  murid_id uuid not null references public.murid(id) on delete cascade,
  pesan text not null default '',
  lampiran_path text,
  dikirim_pada timestamptz not null default now(),
  unique (tugas_id, murid_id)
);
create table public.pengumuman (
  id uuid primary key default gen_random_uuid(),
  judul text not null,
  isi text not null default '',
  tanggal date not null,
  wajib boolean not null default false
);
alter table public.pengumpulan enable row level security;
alter table public.pengumuman enable row level security;
grant select, insert on public.pengumpulan, public.pengumuman to authenticated;
grant all on public.pengumpulan, public.pengumuman to service_role;

create or replace function public.boleh_lihat_tugas(_pel uuid) returns boolean
language sql stable security definer set search_path = public as
$$ select exists (select 1 from pelajaran p where p.id = _pel and (p.guru_id = auth.uid()
     or exists (select 1 from murid m where m.profile_id = auth.uid() and m.kelas_id = p.kelas_id))) $$;
drop policy "lihat tugas" on public.tugas;
create policy "lihat tugas" on public.tugas for select to authenticated using (
  public.guru_pengampu(pelajaran_id) or (terbit_pada <= now() and public.boleh_lihat_tugas(pelajaran_id)));

create policy "lihat pengumpulan" on public.pengumpulan for select to authenticated using (
  murid_id = public.murid_id_saya(auth.uid())
  or exists (select 1 from public.tugas t where t.id = tugas_id and public.guru_pengampu(t.pelajaran_id)));
create policy "murid mengumpulkan" on public.pengumpulan for insert to authenticated with check (
  murid_id = public.murid_id_saya(auth.uid()) and exists (select 1 from public.tugas t where t.id = tugas_id));

create policy "baca pengumuman" on public.pengumuman for select to authenticated using (
  public.has_role(auth.uid(), 'orang_tua') or public.has_role(auth.uid(), 'guru') or public.has_role(auth.uid(), 'admin'));
create policy "buat pengumuman" on public.pengumuman for insert to authenticated with check (
  public.has_role(auth.uid(), 'guru') or public.has_role(auth.uid(), 'admin'));

insert into storage.buckets (id, name, public, file_size_limit) values ('tugas', 'tugas', false, 5242880) on conflict (id) do nothing;
create policy "unggah file tugas" on storage.objects for insert to authenticated
  with check (bucket_id = 'tugas' and (storage.foldername(name))[1] = auth.uid()::text);
-- Pemilik file, atau siapa pun yang boleh melihat baris yang memakai file itu (ikut RLS).
create policy "baca file tugas" on storage.objects for select to authenticated using (
  bucket_id = 'tugas' and ((storage.foldername(name))[1] = auth.uid()::text
    or exists (select 1 from public.tugas t where t.lampiran_path = objects.name)
    or exists (select 1 from public.pengumpulan k where k.lampiran_path = objects.name)));
notify pgrst, 'reload schema';
