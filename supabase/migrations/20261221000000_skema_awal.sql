-- Migrasi 1: Skema dasar GAKKO (peran, profil, kelas, murid, pelajaran, absensi, absen mandiri, storage foto-absen)
-- Jalankan migrasi ini PERTAMA di SQL Editor Supabase, sebelum:
--   2. 20261222000000_orang_tua_tugas.sql
--   3. 20261223000000_pengumuman_pengumpulan.sql

-- 1. Enum
create type public.app_role as enum ('admin', 'guru', 'murid', 'orang_tua');
create type public.status_hadir as enum ('hadir', 'izin', 'sakit', 'alpa');

-- 2. Tabel inti
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  nama_lengkap text not null,
  nomor_induk text not null unique,
  created_at timestamptz not null default now()
);

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.app_role not null,
  unique (user_id, role)
);

create table public.kelas (
  id uuid primary key default gen_random_uuid(),
  nama text not null,
  tahun_ajaran text not null,
  wali_kelas_id uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.murid (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null unique references public.profiles(id) on delete cascade,
  kelas_id uuid references public.kelas(id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.pelajaran (
  id uuid primary key default gen_random_uuid(),
  nama text not null,
  kelas_id uuid not null references public.kelas(id) on delete cascade,
  guru_id uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.sesi_absensi (
  id uuid primary key default gen_random_uuid(),
  pelajaran_id uuid not null references public.pelajaran(id) on delete cascade,
  tanggal date not null default current_date,
  dibuat_oleh uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (pelajaran_id, tanggal)
);

create table public.sesi_mandiri (
  sesi_id uuid primary key references public.sesi_absensi(id) on delete cascade,
  lokasi_lat double precision not null,
  lokasi_lng double precision not null,
  radius_m double precision not null default 50 check (radius_m > 0),
  aktif boolean not null default true,
  dibuka_oleh uuid references public.profiles(id) on delete set null,
  dibuka_pada timestamptz not null default now()
);

create table public.catatan_absensi (
  id uuid primary key default gen_random_uuid(),
  sesi_id uuid not null references public.sesi_absensi(id) on delete cascade,
  murid_id uuid not null references public.murid(id) on delete cascade,
  status public.status_hadir not null default 'hadir',
  cara text not null default 'manual',
  jarak_m double precision,
  foto_path text,
  waktu_absen timestamptz,
  updated_at timestamptz not null default now(),
  unique (sesi_id, murid_id)
);

-- 3. Trigger otomatis buat profil saat akun auth dibuat
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, nama_lengkap, nomor_induk)
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'nama_lengkap'), ''), 'Pengguna'),
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'nomor_induk'), ''), new.id::text)
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 4. Fungsi bantu & RPC
create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.user_roles
    where user_id = _user_id and role = _role
  );
$$;

create or replace function public.admin_sudah_ada()
returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.user_roles where role = 'admin'
  );
$$;

create or replace function public.murid_id_saya(_user_id uuid)
returns uuid
language sql stable security definer set search_path = public as $$
  select id from public.murid where profile_id = _user_id limit 1;
$$;

create or replace function public.kelas_murid_saya(_user_id uuid)
returns uuid
language sql stable security definer set search_path = public as $$
  select kelas_id from public.murid where profile_id = _user_id limit 1;
$$;

create or replace function public.kelas_of_pelajaran(_pelajaran_id uuid)
returns uuid
language sql stable security definer set search_path = public as $$
  select kelas_id from public.pelajaran where id = _pelajaran_id limit 1;
$$;

create or replace function public.kelas_of_profile(_profile_id uuid)
returns uuid
language sql stable security definer set search_path = public as $$
  select kelas_id from public.murid where profile_id = _profile_id limit 1;
$$;

create or replace function public.pelajaran_of_sesi(_sesi_id uuid)
returns uuid
language sql stable security definer set search_path = public as $$
  select pelajaran_id from public.sesi_absensi where id = _sesi_id limit 1;
$$;

create or replace function public.is_guru_pelajaran(_user_id uuid, _pelajaran_id uuid)
returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.pelajaran
    where id = _pelajaran_id and guru_id = _user_id
  );
$$;

create or replace function public.is_guru_kelas(_user_id uuid, _kelas_id uuid)
returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.kelas where id = _kelas_id and wali_kelas_id = _user_id
  ) or exists (
    select 1 from public.pelajaran where kelas_id = _kelas_id and guru_id = _user_id
  );
$$;

create or replace function public.jarak_meter(
  lat1 double precision,
  lng1 double precision,
  lat2 double precision,
  lng2 double precision
)
returns double precision
language sql immutable as $$
  select 6371000 * 2 * asin(sqrt(
    power(sin(radians(lat2 - lat1) / 2), 2)
    + cos(radians(lat1)) * cos(radians(lat2)) * power(sin(radians(lng2 - lng1) / 2), 2)
  ));
$$;

create or replace function public.sesi_mandiri_saya()
returns table (
  sesi_id uuid,
  pelajaran text,
  dibuka_pada timestamptz,
  radius_m double precision,
  status public.status_hadir,
  cara text
)
language sql stable security definer set search_path = public as $$
  select
    sm.sesi_id,
    p.nama as pelajaran,
    sm.dibuka_pada,
    sm.radius_m,
    ca.status,
    ca.cara
  from public.sesi_mandiri sm
  join public.sesi_absensi sa on sa.id = sm.sesi_id
  join public.pelajaran p on p.id = sa.pelajaran_id
  join public.murid m on m.kelas_id = p.kelas_id and m.profile_id = auth.uid()
  left join public.catatan_absensi ca on ca.sesi_id = sa.id and ca.murid_id = m.id
  where sm.aktif = true
  order by sm.dibuka_pada desc;
$$;

create or replace function public.absen_mandiri(
  _sesi_id uuid,
  _lat double precision,
  _lng double precision,
  _foto_path text
)
returns double precision
language plpgsql security definer set search_path = public as $$
declare
  _murid_id uuid;
  _kelas_id uuid;
  _sm record;
  _jarak double precision;
begin
  select m.id, m.kelas_id into _murid_id, _kelas_id
  from public.murid m
  where m.profile_id = auth.uid();
  if _murid_id is null then
    raise exception 'Data murid tidak ditemukan.';
  end if;

  select sm.lokasi_lat, sm.lokasi_lng, sm.radius_m, sm.aktif, p.kelas_id
  into _sm
  from public.sesi_mandiri sm
  join public.sesi_absensi sa on sa.id = sm.sesi_id
  join public.pelajaran p on p.id = sa.pelajaran_id
  where sm.sesi_id = _sesi_id;

  if not found or not _sm.aktif then
    raise exception 'Sesi absen mandiri tidak aktif.';
  end if;
  if _sm.kelas_id is distinct from _kelas_id then
    raise exception 'Sesi ini bukan untuk kelas Anda.';
  end if;

  _jarak := public.jarak_meter(_sm.lokasi_lat, _sm.lokasi_lng, _lat, _lng);
  if _jarak > _sm.radius_m then
    raise exception 'Anda berada di luar radius absensi (% m).', round(_jarak);
  end if;

  insert into public.catatan_absensi (sesi_id, murid_id, status, cara, jarak_m, foto_path, waktu_absen, updated_at)
  values (_sesi_id, _murid_id, 'hadir', 'mandiri', _jarak, _foto_path, now(), now())
  on conflict (sesi_id, murid_id) do update set
    status = 'hadir',
    cara = 'mandiri',
    jarak_m = excluded.jarak_m,
    foto_path = excluded.foto_path,
    waktu_absen = now(),
    updated_at = now();

  return _jarak;
end;
$$;

-- 5. Hak akses dasar
grant usage on schema public to anon, authenticated, service_role;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant all on all tables in schema public to service_role;
grant execute on function public.admin_sudah_ada() to anon, authenticated, service_role;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;
grant execute on function public.murid_id_saya(uuid) to authenticated, service_role;
grant execute on function public.kelas_murid_saya(uuid) to authenticated, service_role;
grant execute on function public.kelas_of_pelajaran(uuid) to authenticated, service_role;
grant execute on function public.kelas_of_profile(uuid) to authenticated, service_role;
grant execute on function public.pelajaran_of_sesi(uuid) to authenticated, service_role;
grant execute on function public.is_guru_pelajaran(uuid, uuid) to authenticated, service_role;
grant execute on function public.is_guru_kelas(uuid, uuid) to authenticated, service_role;
grant execute on function public.jarak_meter(double precision, double precision, double precision, double precision) to authenticated, service_role;
grant execute on function public.sesi_mandiri_saya() to authenticated, service_role;
grant execute on function public.absen_mandiri(uuid, double precision, double precision, text) to authenticated, service_role;

-- 6. Aktifkan RLS
alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;
alter table public.kelas enable row level security;
alter table public.murid enable row level security;
alter table public.pelajaran enable row level security;
alter table public.sesi_absensi enable row level security;
alter table public.sesi_mandiri enable row level security;
alter table public.catatan_absensi enable row level security;

-- 7. Kebijakan RLS
-- profiles
create policy "lihat profil sendiri" on public.profiles for select to authenticated
  using (id = auth.uid() or public.has_role(auth.uid(), 'admin'));
create policy "guru lihat profil murid kelas" on public.profiles for select to authenticated
  using (
    public.has_role(auth.uid(), 'guru')
    and public.is_guru_kelas(auth.uid(), public.kelas_of_profile(id))
  );
create policy "admin ubah profil" on public.profiles for update to authenticated
  using (public.has_role(auth.uid(), 'admin'))
  with check (public.has_role(auth.uid(), 'admin'));

-- user_roles
create policy "lihat peran sendiri atau admin" on public.user_roles for select to authenticated
  using (user_id = auth.uid() or public.has_role(auth.uid(), 'admin'));
create policy "admin kelola peran" on public.user_roles for all to authenticated
  using (public.has_role(auth.uid(), 'admin'))
  with check (public.has_role(auth.uid(), 'admin'));

-- kelas
create policy "lihat kelas" on public.kelas for select to authenticated
  using (
    public.has_role(auth.uid(), 'admin')
    or public.is_guru_kelas(auth.uid(), id)
    or id = public.kelas_murid_saya(auth.uid())
  );
create policy "admin kelola kelas" on public.kelas for all to authenticated
  using (public.has_role(auth.uid(), 'admin'))
  with check (public.has_role(auth.uid(), 'admin'));

-- murid
create policy "lihat murid" on public.murid for select to authenticated
  using (
    profile_id = auth.uid()
    or public.has_role(auth.uid(), 'admin')
    or public.is_guru_kelas(auth.uid(), kelas_id)
  );
create policy "admin kelola murid" on public.murid for all to authenticated
  using (public.has_role(auth.uid(), 'admin'))
  with check (public.has_role(auth.uid(), 'admin'));

-- pelajaran
create policy "lihat pelajaran" on public.pelajaran for select to authenticated
  using (
    public.has_role(auth.uid(), 'admin')
    or guru_id = auth.uid()
    or kelas_id = public.kelas_murid_saya(auth.uid())
  );
create policy "admin kelola pelajaran" on public.pelajaran for all to authenticated
  using (public.has_role(auth.uid(), 'admin'))
  with check (public.has_role(auth.uid(), 'admin'));

-- sesi_absensi
create policy "lihat sesi absensi" on public.sesi_absensi for select to authenticated
  using (
    public.has_role(auth.uid(), 'admin')
    or public.is_guru_pelajaran(auth.uid(), pelajaran_id)
    or public.kelas_of_pelajaran(pelajaran_id) = public.kelas_murid_saya(auth.uid())
  );
create policy "guru kelola sesi absensi" on public.sesi_absensi for all to authenticated
  using (
    public.has_role(auth.uid(), 'admin')
    or public.is_guru_pelajaran(auth.uid(), pelajaran_id)
  )
  with check (
    public.has_role(auth.uid(), 'admin')
    or public.is_guru_pelajaran(auth.uid(), pelajaran_id)
  );

-- sesi_mandiri
create policy "lihat sesi mandiri" on public.sesi_mandiri for select to authenticated
  using (
    public.has_role(auth.uid(), 'admin')
    or public.is_guru_pelajaran(auth.uid(), public.pelajaran_of_sesi(sesi_id))
    or public.kelas_of_pelajaran(public.pelajaran_of_sesi(sesi_id)) = public.kelas_murid_saya(auth.uid())
  );
create policy "guru kelola sesi mandiri" on public.sesi_mandiri for all to authenticated
  using (
    public.has_role(auth.uid(), 'admin')
    or public.is_guru_pelajaran(auth.uid(), public.pelajaran_of_sesi(sesi_id))
  )
  with check (
    public.has_role(auth.uid(), 'admin')
    or public.is_guru_pelajaran(auth.uid(), public.pelajaran_of_sesi(sesi_id))
  );

-- catatan_absensi
create policy "lihat catatan absensi" on public.catatan_absensi for select to authenticated
  using (
    murid_id = public.murid_id_saya(auth.uid())
    or public.has_role(auth.uid(), 'admin')
    or public.is_guru_pelajaran(auth.uid(), public.pelajaran_of_sesi(sesi_id))
  );
create policy "guru kelola catatan absensi" on public.catatan_absensi for all to authenticated
  using (
    public.has_role(auth.uid(), 'admin')
    or public.is_guru_pelajaran(auth.uid(), public.pelajaran_of_sesi(sesi_id))
  )
  with check (
    public.has_role(auth.uid(), 'admin')
    or public.is_guru_pelajaran(auth.uid(), public.pelajaran_of_sesi(sesi_id))
  );

-- 8. Storage bucket foto-absen (selfie absen mandiri)
insert into storage.buckets (id, name, public, file_size_limit)
values ('foto-absen', 'foto-absen', false, 5242880)
on conflict (id) do nothing;

create policy "murid unggah foto absen" on storage.objects for insert to authenticated
  with check (
    bucket_id = 'foto-absen'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "baca foto absen" on storage.objects for select to authenticated
  using (
    bucket_id = 'foto-absen'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or public.has_role(auth.uid(), 'admin')
      or exists (
        select 1 from public.catatan_absensi ca
        where ca.foto_path = objects.name
          and public.is_guru_pelajaran(auth.uid(), public.pelajaran_of_sesi(ca.sesi_id))
      )
    )
  );

notify pgrst, 'reload schema';
