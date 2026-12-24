alter table public.sesi_mandiri add column if not exists berakhir_pada timestamptz;
update public.sesi_mandiri set berakhir_pada = dibuka_pada + interval '12 hours' where berakhir_pada is null;
alter table public.sesi_mandiri
  alter column berakhir_pada set default now() + interval '12 hours',
  alter column berakhir_pada set not null;

-- Waktu buka memakai jam server; dari client hanya durasinya yang dipakai, maksimal 12 jam.
create or replace function public.atur_waktu_sesi_mandiri() returns trigger
language plpgsql set search_path = public as $$
declare
  _durasi interval := new.berakhir_pada - new.dibuka_pada;
  _buka_baru boolean := tg_op = 'INSERT';
begin
  if tg_op = 'UPDATE' then
    _buka_baru := new.dibuka_pada is distinct from old.dibuka_pada;
  end if;
  if _buka_baru then
    new.dibuka_pada := now();
    new.berakhir_pada := now() + least(_durasi, interval '12 hours');
  else
    new.berakhir_pada := least(new.berakhir_pada, new.dibuka_pada + interval '12 hours');
  end if;
  return new;
end $$;
drop trigger if exists sesi_mandiri_waktu on public.sesi_mandiri;
create trigger sesi_mandiri_waktu before insert or update on public.sesi_mandiri
  for each row execute function public.atur_waktu_sesi_mandiri();

-- Tipe hasil berubah, jadi fungsi harus dibuat ulang.
drop function if exists public.sesi_mandiri_saya();
create function public.sesi_mandiri_saya()
returns table (sesi_id uuid, pelajaran text, dibuka_pada timestamptz, radius_m double precision,
  status public.status_hadir, cara text, berakhir_pada timestamptz, sisa_detik integer)
language sql stable security definer set search_path = public as $$
  select sm.sesi_id, p.nama, sm.dibuka_pada, sm.radius_m, ca.status, ca.cara, sm.berakhir_pada,
    floor(extract(epoch from sm.berakhir_pada - now()))::integer
  from sesi_mandiri sm
  join sesi_absensi sa on sa.id = sm.sesi_id
  join pelajaran p on p.id = sa.pelajaran_id
  join murid m on m.kelas_id = p.kelas_id and m.profile_id = auth.uid()
  left join catatan_absensi ca on ca.sesi_id = sa.id and ca.murid_id = m.id
  where sm.aktif and sm.berakhir_pada > now()
  order by sm.dibuka_pada desc
$$;
revoke execute on function public.sesi_mandiri_saya() from public, anon;
grant execute on function public.sesi_mandiri_saya() to authenticated, service_role;

-- Database bisa punya versi lama dengan tipe hasil berbeda, jadi buat ulang.
drop function if exists public.absen_mandiri(uuid, double precision, double precision, text);
create function public.absen_mandiri(_sesi_id uuid, _lat double precision, _lng double precision, _foto_path text)
returns double precision
language plpgsql security definer set search_path = public as $$
declare
  _murid_id uuid;
  _kelas_id uuid;
  _sm record;
  _jarak double precision;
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

  _jarak := jarak_meter(_sm.lokasi_lat, _sm.lokasi_lng, _lat, _lng);
  if _jarak is null or not (_jarak <= _sm.radius_m) then
    raise exception 'Anda berada di luar radius absensi (% m).', round(_jarak);
  end if;

  -- Harus tepat <uid>/<nama-berkas> dan objeknya ada.
  if _foto_path is null
    or split_part(_foto_path, '/', 1) <> auth.uid()::text
    or array_length(string_to_array(_foto_path, '/'), 1) is distinct from 2
    or not exists (select 1 from storage.objects o where o.bucket_id = 'foto-absen' and o.name = _foto_path)
  then
    raise exception 'Foto absen tidak valid. Ambil ulang foto.';
  end if;

  -- Cegah dua permintaan bersamaan memakai foto yang sama.
  perform pg_advisory_xact_lock(hashtextextended(_foto_path, 0));
  if exists (select 1 from catatan_absensi c where c.foto_path = _foto_path) then
    raise exception 'Foto ini sudah pernah dipakai. Ambil foto baru.';
  end if;

  -- Catatan yang sudah ada (diisi guru atau absen sebelumnya) tidak pernah ditimpa.
  insert into catatan_absensi (sesi_id, murid_id, status, cara, jarak_m, foto_path, waktu_absen, updated_at)
  values (_sesi_id, _murid_id, 'hadir', 'mandiri', _jarak, _foto_path, now(), now())
  on conflict (sesi_id, murid_id) do nothing;
  if not found then
    raise exception 'Kehadiranmu sudah dicatat.';
  end if;

  return _jarak;
end $$;

-- DROP menghapus hak akses lama, jadi pasang lagi.
revoke execute on function public.absen_mandiri(uuid, double precision, double precision, text) from public, anon;
grant execute on function public.absen_mandiri(uuid, double precision, double precision, text) to authenticated, service_role;

notify pgrst, 'reload schema';
