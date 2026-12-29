-- Jurusan untuk SMA/SMK.
create table if not exists public.jurusan (
  id uuid primary key default gen_random_uuid(),
  nama text not null check (char_length(btrim(nama)) between 2 and 100),
  singkatan text not null check (singkatan ~ '^[A-Z0-9-]{1,12}$'),
  created_at timestamptz not null default now()
);
create unique index if not exists jurusan_nama_key on public.jurusan (lower(nama));
create unique index if not exists jurusan_singkatan_key on public.jurusan (lower(singkatan));

-- Jurusan yang masih dipakai kelas tidak bisa dihapus.
alter table public.kelas add column if not exists jurusan_id uuid references public.jurusan (id) on delete restrict;
create index if not exists kelas_jurusan_id_idx on public.kelas (jurusan_id);

-- Satu baris saja.
create table if not exists public.pengaturan_sekolah (
  id boolean primary key default true check (id),
  jurusan_aktif boolean not null default false
);
insert into public.pengaturan_sekolah (id) values (true) on conflict do nothing;

alter table public.jurusan enable row level security;
alter table public.pengaturan_sekolah enable row level security;
revoke all on public.jurusan, public.pengaturan_sekolah from anon;
grant select, insert, update, delete on public.jurusan to authenticated, service_role;
grant select, update on public.pengaturan_sekolah to authenticated, service_role;

drop policy if exists "baca jurusan" on public.jurusan;
create policy "baca jurusan" on public.jurusan for select to authenticated using (true);
drop policy if exists "admin kelola jurusan" on public.jurusan;
create policy "admin kelola jurusan" on public.jurusan for all to authenticated
  using (public.has_role(auth.uid(), 'admin')) with check (public.has_role(auth.uid(), 'admin'));
drop policy if exists "baca pengaturan sekolah" on public.pengaturan_sekolah;
create policy "baca pengaturan sekolah" on public.pengaturan_sekolah for select to authenticated using (true);
drop policy if exists "admin ubah pengaturan sekolah" on public.pengaturan_sekolah;
create policy "admin ubah pengaturan sekolah" on public.pengaturan_sekolah for update to authenticated
  using (public.has_role(auth.uid(), 'admin')) with check (public.has_role(auth.uid(), 'admin'));
notify pgrst, 'reload schema';
