-- Fase 1: koordinat guru tertutup, kode absen 4 digit, masa simpan foto, catatan error.

-- 1. Murid tidak lagi bisa membaca koordinat guru (mereka memakai sesi_mandiri_saya()).
drop policy if exists "lihat sesi mandiri" on public.sesi_mandiri;
create policy "lihat sesi mandiri" on public.sesi_mandiri for select to authenticated
  using (public.is_guru_pelajaran(auth.uid(), public.pelajaran_of_sesi(sesi_id)) or public.pimpinan());

-- 2. Kode absen
create table if not exists public.sesi_mandiri_kode (
  sesi_id uuid primary key references public.sesi_mandiri (sesi_id) on delete cascade,
  kode text not null
);
alter table public.sesi_mandiri_kode enable row level security;
revoke all on public.sesi_mandiri_kode from anon, authenticated;
grant select on public.sesi_mandiri_kode to authenticated;
grant all on public.sesi_mandiri_kode to service_role;
drop policy if exists "guru baca kode" on public.sesi_mandiri_kode;
create policy "guru baca kode" on public.sesi_mandiri_kode for select to authenticated
  using (public.is_guru_pelajaran(auth.uid(), public.pelajaran_of_sesi(sesi_id)));

create table if not exists public.percobaan_absen (
  sesi_id uuid not null references public.sesi_mandiri (sesi_id) on delete cascade,
  murid_id uuid not null references public.murid (id) on delete cascade,
  gagal integer not null default 0,
  primary key (sesi_id, murid_id)
);
alter table public.percobaan_absen enable row level security;
revoke all on public.percobaan_absen from anon, authenticated;
grant all on public.percobaan_absen to service_role;

create or replace function public.buat_kode_absen() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'UPDATE' then
    if new.dibuka_pada is not distinct from old.dibuka_pada then return null; end if;
  end if;
  insert into sesi_mandiri_kode (sesi_id, kode)
  values (new.sesi_id, lpad(floor(random() * 10000)::int::text, 4, '0'))
  on conflict (sesi_id) do update set kode = excluded.kode;
  delete from percobaan_absen where sesi_id = new.sesi_id;
  return null;
end $$;
revoke execute on function public.buat_kode_absen() from public, anon, authenticated;
drop trigger if exists sesi_mandiri_kode_baru on public.sesi_mandiri;
create trigger sesi_mandiri_kode_baru after insert or update on public.sesi_mandiri
  for each row execute function public.buat_kode_absen();
insert into public.sesi_mandiri_kode (sesi_id, kode)
  select sesi_id, lpad(floor(random() * 10000)::int::text, 4, '0') from public.sesi_mandiri
  on conflict do nothing;

-- Hasil: jarak (m) bila berhasil, -1 kode salah, -2 di luar radius.
-- Dua yang terakhir tidak memakai exception agar hitungan percobaan tidak di-rollback.
drop function if exists public.absen_mandiri(uuid, double precision, double precision, text);
drop function if exists public.absen_mandiri(uuid, double precision, double precision, text, text);
create function public.absen_mandiri(_sesi_id uuid, _lat double precision, _lng double precision, _foto_path text, _kode text)
returns double precision
language plpgsql security definer set search_path = public as $$
declare
  _murid_id uuid;
  _kelas_id uuid;
  _sm record;
  _jarak double precision;
  _salah integer := 0;
begin
  select m.id, m.kelas_id into _murid_id, _kelas_id from murid m where m.profile_id = auth.uid();
  if _murid_id is null then
    raise exception 'Data murid tidak ditemukan.';
  end if;

  select sm.lokasi_lat, sm.lokasi_lng, sm.radius_m, sm.aktif, sm.berakhir_pada, p.kelas_id
  into _sm
  from sesi_mandiri sm
  join sesi_absensi sa on sa.id = sm.sesi_id
  join pelajaran p on p.id = sa.pelajaran_id
  where sm.sesi_id = _sesi_id;

  if not found or not _sm.aktif then
    raise exception 'Sesi absen mandiri tidak aktif.';
  end if;
  if _sm.berakhir_pada <= now() then
    raise exception 'Waktu absen mandiri sudah habis.';
  end if;
  if _sm.kelas_id is distinct from _kelas_id then
    raise exception 'Sesi ini bukan untuk kelas Anda.';
  end if;

  -- Kunci per murid agar permintaan paralel tidak melewati batas percobaan.
  perform pg_advisory_xact_lock(hashtextextended(_sesi_id::text || _murid_id::text, 0));
  if exists (select 1 from percobaan_absen where sesi_id = _sesi_id and murid_id = _murid_id and gagal >= 5) then
    raise exception 'Terlalu banyak percobaan. Minta guru mencatat kehadiranmu.';
  end if;

  _jarak := jarak_meter(_sm.lokasi_lat, _sm.lokasi_lng, _lat, _lng);
  if _kode is distinct from (select kode from sesi_mandiri_kode where sesi_id = _sesi_id) then
    _salah := -1;
  elsif _jarak is null or not (_jarak <= _sm.radius_m) then
    -- Jarak sengaja tidak disebut agar lokasi guru tidak bisa dihitung.
    _salah := -2;
  end if;
  if _salah <> 0 then
    insert into percobaan_absen (sesi_id, murid_id, gagal) values (_sesi_id, _murid_id, 1)
    on conflict (sesi_id, murid_id) do update set gagal = percobaan_absen.gagal + 1;
    return _salah;
  end if;

  if _foto_path is null
    or split_part(_foto_path, '/', 1) <> auth.uid()::text
    or array_length(string_to_array(_foto_path, '/'), 1) is distinct from 2
    or not exists (select 1 from storage.objects o where o.bucket_id = 'foto-absen' and o.name = _foto_path)
  then
    raise exception 'Foto absen tidak valid. Ambil ulang foto.';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(_foto_path, 0));
  if exists (select 1 from catatan_absensi c where c.foto_path = _foto_path) then
    raise exception 'Foto ini sudah pernah dipakai. Ambil foto baru.';
  end if;

  insert into catatan_absensi (sesi_id, murid_id, status, cara, jarak_m, foto_path, waktu_absen, updated_at)
  values (_sesi_id, _murid_id, 'hadir', 'mandiri', _jarak, _foto_path, now(), now())
  on conflict (sesi_id, murid_id) do nothing;
  if not found then
    raise exception 'Kehadiranmu sudah dicatat.';
  end if;

  return _jarak;
end $$;
revoke execute on function public.absen_mandiri(uuid, double precision, double precision, text, text) from public, anon;
grant execute on function public.absen_mandiri(uuid, double precision, double precision, text, text) to authenticated, service_role;

-- 3. Masa simpan foto, diatur admin
create table if not exists public.pengaturan_sekolah (
  id boolean primary key default true check (id),
  simpan_foto_hari integer not null default 30 check (simpan_foto_hari between 1 and 365)
);
insert into public.pengaturan_sekolah (id) values (true) on conflict do nothing;
alter table public.pengaturan_sekolah enable row level security;
revoke all on public.pengaturan_sekolah from anon, authenticated;
grant select, update on public.pengaturan_sekolah to authenticated;
grant all on public.pengaturan_sekolah to service_role;
drop policy if exists "baca pengaturan" on public.pengaturan_sekolah;
create policy "baca pengaturan" on public.pengaturan_sekolah for select to authenticated using (true);
drop policy if exists "admin ubah pengaturan" on public.pengaturan_sekolah;
create policy "admin ubah pengaturan" on public.pengaturan_sekolah for update to authenticated
  using (public.has_role(auth.uid(), 'admin')) with check (public.has_role(auth.uid(), 'admin'));

-- 4. Catatan error dari HP pengguna
create table if not exists public.log_galat (
  id bigint generated always as identity primary key,
  user_id uuid not null,
  pesan text not null,
  jalur text not null default '',
  dibuat_pada timestamptz not null default now()
);
create index if not exists log_galat_user_waktu_idx on public.log_galat (user_id, dibuat_pada);
alter table public.log_galat enable row level security;
revoke all on public.log_galat from anon, authenticated;
grant select on public.log_galat to authenticated;
grant all on public.log_galat to service_role;
drop policy if exists "admin baca galat" on public.log_galat;
create policy "admin baca galat" on public.log_galat for select to authenticated
  using (public.has_role(auth.uid(), 'admin'));

create or replace function public.catat_galat(_pesan text, _jalur text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null
    or (select count(*) from log_galat where user_id = auth.uid() and dibuat_pada > now() - interval '1 hour') >= 10
  then return; end if;
  insert into log_galat (user_id, pesan, jalur)
  values (auth.uid(), left(coalesce(_pesan, '-'), 500), left(coalesce(_jalur, ''), 200));
end $$;
revoke execute on function public.catat_galat(text, text) from public, anon;
grant execute on function public.catat_galat(text, text) to authenticated;

-- 5. Dipakai bersihkan-foto.mjs (service role). File dihapus lewat Storage API, bukan SQL.
create or replace function public.foto_kedaluwarsa() returns setof text
language plpgsql security definer set search_path = public as $$
begin
  return query
    select o.name::text from storage.objects o, pengaturan_sekolah p
    where o.bucket_id = 'foto-absen' and o.created_at < now() - make_interval(days => p.simpan_foto_hari)
    order by o.created_at limit 500;
end $$;
create or replace function public.rapikan_setelah_hapus(_nama text[]) returns void
language plpgsql security definer set search_path = public as $$
begin
  update catatan_absensi set foto_path = null where foto_path = any(_nama);
  delete from log_galat where dibuat_pada < now() - interval '30 days';
end $$;
revoke execute on function public.foto_kedaluwarsa(), public.rapikan_setelah_hapus(text[]) from public, anon, authenticated;
grant execute on function public.foto_kedaluwarsa(), public.rapikan_setelah_hapus(text[]) to service_role;

-- 6. Pengumuman baru dicek saat aplikasi dibuka (menggantikan realtime).
alter table public.pengumuman add column if not exists dibuat_pada timestamptz not null default now();

do $$
declare t text;
begin
  foreach t in array array['sesi_mandiri_kode', 'percobaan_absen', 'pengaturan_sekolah', 'log_galat'] loop
    execute format('drop policy if exists "hanya akun aktif" on public.%I', t);
    execute format('create policy "hanya akun aktif" on public.%I as restrictive for all to authenticated using (public.akun_aktif()) with check (public.akun_aktif())', t);
  end loop;
end $$;

notify pgrst, 'reload schema';