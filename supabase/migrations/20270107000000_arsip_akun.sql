-- Jejak audit tidak boleh hilang: arsip akun, larang hapus absensi, kunci kelas/pelajaran bersesi.

-- 1. Klien tidak boleh menghapus absensi. Koreksi cukup UPDATE.
revoke delete, truncate on public.catatan_absensi, public.sesi_absensi from anon, authenticated;

-- 2. Pelajaran yang punya sesi tidak bisa dihapus (juga menahan hapus kelas lewat cascade pelajaran).
alter table public.sesi_absensi drop constraint sesi_absensi_pelajaran_id_fkey;
alter table public.sesi_absensi add constraint sesi_absensi_pelajaran_id_fkey
  foreign key (pelajaran_id) references public.pelajaran (id) on delete restrict;

-- 3. Arsip akun
alter table public.profiles add column if not exists nonaktif boolean not null default false;

create or replace function public.akun_aktif(_uid uuid default auth.uid()) returns boolean
language sql stable security definer set search_path = public as $$
  select not exists (select 1 from public.profiles where id = _uid and nonaktif)
$$;
revoke execute on function public.akun_aktif(uuid) from public, anon;
grant execute on function public.akun_aktif(uuid) to authenticated, service_role;

-- Fungsi SECURITY DEFINER memakai has_role, jadi peran akun nonaktif ikut mati.
create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean
language sql stable security definer set search_path = public as $$
  select public.akun_aktif(_user_id) and exists (
    select 1 from public.user_roles where user_id = _user_id and role = _role
  );
$$;

create or replace function public.is_guru_pelajaran(_user_id uuid, _pelajaran_id uuid)
returns boolean
language sql stable security definer set search_path = public as $$
  select public.akun_aktif(_user_id) and exists (
    select 1 from public.pelajaran where id = _pelajaran_id and guru_id = _user_id
  );
$$;

create or replace function public.is_guru_kelas(_user_id uuid, _kelas_id uuid)
returns boolean
language sql stable security definer set search_path = public as $$
  select public.akun_aktif(_user_id) and (
    exists (select 1 from public.kelas where id = _kelas_id and wali_kelas_id = _user_id)
    or exists (select 1 from public.pelajaran where kelas_id = _kelas_id and guru_id = _user_id)
  );
$$;

-- Akun nonaktif tidak bisa membaca atau menulis apa pun, kecuali membaca profilnya sendiri.
do $$
declare t text;
begin
  for t in select tablename from pg_tables where schemaname = 'public' and rowsecurity and tablename <> 'profiles' loop
    execute format('drop policy if exists "hanya akun aktif" on public.%I', t);
    execute format('create policy "hanya akun aktif" on public.%I as restrictive for all to authenticated using (public.akun_aktif()) with check (public.akun_aktif())', t);
  end loop;
end $$;

drop policy if exists "hanya akun aktif" on public.profiles;
create policy "hanya akun aktif" on public.profiles as restrictive for all to authenticated
  using (id = auth.uid() or public.akun_aktif()) with check (public.akun_aktif());

drop policy if exists "hanya akun aktif" on storage.objects;
create policy "hanya akun aktif" on storage.objects as restrictive for all to authenticated
  using (public.akun_aktif()) with check (public.akun_aktif());

-- absen_mandiri (SECURITY DEFINER) melewati RLS, jadi penulisan dijaga trigger.
create or replace function public.tolak_akun_nonaktif() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not public.akun_aktif() then
    raise exception 'Akun nonaktif.' using errcode = '42501';
  end if;
  return new;
end $$;
revoke execute on function public.tolak_akun_nonaktif() from public, anon, authenticated;
drop trigger if exists catatan_absensi_akun_aktif on public.catatan_absensi;
create trigger catatan_absensi_akun_aktif before insert or update on public.catatan_absensi
  for each row execute function public.tolak_akun_nonaktif();

notify pgrst, 'reload schema';
