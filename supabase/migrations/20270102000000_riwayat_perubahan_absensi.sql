-- Sebagian database sudah punya versi lama (kolom alasan, diubah_pada) yang dibuat di luar migrasi.
-- Diganti hanya bila masih kosong, agar tidak ada data yang hilang.
do $$
begin
  if exists (select 1 from information_schema.columns
      where table_schema = 'public' and table_name = 'riwayat_perubahan_absensi' and column_name = 'diubah_pada') then
    if exists (select 1 from public.riwayat_perubahan_absensi) then
      raise exception 'Tabel riwayat versi lama berisi data. Migrasi dibatalkan.';
    end if;
    drop trigger if exists catat_perubahan on public.catatan_absensi;
    drop function if exists public.catat_perubahan();
    drop table public.riwayat_perubahan_absensi;
  end if;
end $$;

create table if not exists public.riwayat_perubahan_absensi (
  id uuid primary key default gen_random_uuid(),
  catatan_id uuid not null references public.catatan_absensi (id) on delete cascade,
  sesi_id uuid not null references public.sesi_absensi (id) on delete cascade,
  murid_id uuid not null references public.murid (id) on delete cascade,
  status_lama public.status_hadir not null,
  status_baru public.status_hadir not null,
  -- Tanpa foreign key: riwayat tetap utuh walau akun pengubah dihapus.
  diubah_oleh uuid,
  dibuat_pada timestamptz not null default now()
);
create index if not exists riwayat_perubahan_sesi_murid_idx on public.riwayat_perubahan_absensi (sesi_id, murid_id, dibuat_pada);
create index if not exists riwayat_perubahan_catatan_idx on public.riwayat_perubahan_absensi (catatan_id);
create index if not exists riwayat_perubahan_murid_idx on public.riwayat_perubahan_absensi (murid_id);

create or replace function public.catat_perubahan_absensi() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into riwayat_perubahan_absensi (catatan_id, sesi_id, murid_id, status_lama, status_baru, diubah_oleh)
  values (new.id, new.sesi_id, new.murid_id, old.status, new.status, auth.uid());
  return null;
end $$;
revoke execute on function public.catat_perubahan_absensi() from public, anon, authenticated;

drop trigger if exists catatan_absensi_riwayat on public.catatan_absensi;
create trigger catatan_absensi_riwayat
  after update of status on public.catatan_absensi
  for each row when (old.status is distinct from new.status)
  execute function public.catat_perubahan_absensi();

-- Satu aturan baca, dipakai kebijakan RLS dan fungsi di bawah. pimpinan() sudah mencakup admin.
create or replace function public.boleh_lihat_riwayat(_sesi_id uuid, _murid_id uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_guru_pelajaran(auth.uid(), public.pelajaran_of_sesi(_sesi_id))
    or public.wali_kelas_murid(_murid_id)
    or public.pimpinan()
$$;

alter table public.riwayat_perubahan_absensi enable row level security;
-- Hanya trigger yang menulis: tidak ada hak maupun kebijakan insert/update/delete.
revoke all on public.riwayat_perubahan_absensi from anon, authenticated;
grant select on public.riwayat_perubahan_absensi to authenticated;
grant all on public.riwayat_perubahan_absensi to service_role;
drop policy if exists "baca riwayat absensi" on public.riwayat_perubahan_absensi;
create policy "baca riwayat absensi" on public.riwayat_perubahan_absensi
  for select to authenticated using (public.boleh_lihat_riwayat(sesi_id, murid_id));

-- Nama pengubah tidak selalu bisa dibaca lewat RLS profiles, jadi diambil di sini dengan cek izin yang sama.
create or replace function public.riwayat_absensi(_sesi_id uuid, _murid_id uuid)
returns table (id uuid, status_lama public.status_hadir, status_baru public.status_hadir, nama_pengubah text, dibuat_pada timestamptz)
language sql stable security definer set search_path = public as $$
  select r.id, r.status_lama, r.status_baru, p.nama_lengkap::text, r.dibuat_pada
  from riwayat_perubahan_absensi r
  left join profiles p on p.id = r.diubah_oleh
  where r.sesi_id = _sesi_id and r.murid_id = _murid_id
    and public.boleh_lihat_riwayat(_sesi_id, _murid_id)
  order by r.dibuat_pada desc, r.id
$$;
revoke execute on function public.boleh_lihat_riwayat(uuid, uuid), public.riwayat_absensi(uuid, uuid) from public, anon;
grant execute on function public.boleh_lihat_riwayat(uuid, uuid), public.riwayat_absensi(uuid, uuid) to authenticated, service_role;
notify pgrst, 'reload schema';
