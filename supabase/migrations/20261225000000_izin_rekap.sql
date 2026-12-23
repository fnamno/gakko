alter type public.app_role add value if not exists 'kepala_sekolah';
alter type public.app_role add value if not exists 'kesiswaan';

create function public.pimpinan() returns boolean language sql stable security definer set search_path=public as
$$ select exists(select 1 from user_roles where user_id=auth.uid() and role::text in ('admin','kepala_sekolah','kesiswaan')) $$;
create function public.wali_kelas_murid(_murid uuid) returns boolean language sql stable security definer set search_path=public as
$$ select exists(select 1 from murid m join kelas k on k.id=m.kelas_id where m.id=_murid and k.wali_kelas_id=auth.uid()) $$;
create function public.wali_kelas_sesi(_sesi uuid) returns boolean language sql stable security definer set search_path=public as
$$ select exists(select 1 from sesi_absensi s join pelajaran p on p.id=s.pelajaran_id join kelas k on k.id=p.kelas_id where s.id=_sesi and k.wali_kelas_id=auth.uid()) $$;

create policy "rekap profil" on public.profiles for select to authenticated using (public.pimpinan());
create policy "rekap kelas" on public.kelas for select to authenticated using (public.pimpinan());
create policy "rekap murid" on public.murid for select to authenticated using (public.pimpinan());
create policy "rekap pelajaran" on public.pelajaran for select to authenticated using (public.pimpinan() or public.is_guru_kelas(auth.uid(),kelas_id));
create policy "rekap sesi" on public.sesi_absensi for select to authenticated using (public.pimpinan() or public.wali_kelas_sesi(id));
create policy "rekap catatan" on public.catatan_absensi for select to authenticated using (public.pimpinan() or public.wali_kelas_murid(murid_id));

create table public.pengajuan_izin (
  id uuid primary key default gen_random_uuid(),
  murid_id uuid not null references public.murid(id) on delete cascade,
  jenis public.status_hadir not null check (jenis in ('izin','sakit')),
  mulai date not null,
  selesai date not null check (selesai >= mulai and selesai - mulai <= 30),
  alasan text not null check (length(trim(alasan))>0),
  lampiran_path text,
  status text not null default 'menunggu' check (status in ('menunggu','disetujui','ditolak')),
  dibuat_pada timestamptz not null default now()
);
alter table public.pengajuan_izin enable row level security;
grant select, insert on public.pengajuan_izin to authenticated;
grant all on public.pengajuan_izin to service_role;
create policy "lihat izin" on public.pengajuan_izin for select to authenticated using (
  murid_id=public.murid_id_saya(auth.uid()) or public.wali_kelas_murid(murid_id) or public.pimpinan());
create policy "ajukan izin" on public.pengajuan_izin for insert to authenticated with check (
  (murid_id=public.murid_id_saya(auth.uid()) and status='menunggu') or public.wali_kelas_murid(murid_id));
create policy "baca surat" on storage.objects for select to authenticated using (
  bucket_id='tugas' and exists(select 1 from public.pengajuan_izin i where i.lampiran_path=objects.name));

-- Izin yang disetujui mengganti catatan alpa yang sudah tersimpan
create function public.terapkan_izin() returns trigger language plpgsql security definer set search_path=public as $$
begin
  if new.status='disetujui' then
    update catatan_absensi c set status=new.jenis, updated_at=now() from sesi_absensi s
    where s.id=c.sesi_id and c.murid_id=new.murid_id and c.status='alpa' and s.tanggal between new.mulai and new.selesai;
  end if;
  return new;
end $$;
create trigger izin_disetujui after insert or update on public.pengajuan_izin for each row execute function public.terapkan_izin();

create function public.putuskan_izin(_id uuid, _setuju boolean) returns void language plpgsql security definer set search_path=public as $$
begin
  update pengajuan_izin set status=case when _setuju then 'disetujui' else 'ditolak' end
  where id=_id and status='menunggu' and wali_kelas_murid(murid_id);
  if not found then raise exception 'Bukan wewenang Anda atau sudah diputuskan.'; end if;
end $$;
-- Guru mapel hanya melihat jenisnya, bukan alasan
create function public.izin_kelas(_kelas uuid, _tanggal date) returns table(murid_id uuid, jenis public.status_hadir)
language sql stable security definer set search_path=public as
$$ select i.murid_id, i.jenis from pengajuan_izin i join murid m on m.id=i.murid_id
   where m.kelas_id=_kelas and i.status='disetujui' and _tanggal between i.mulai and i.selesai and is_guru_kelas(auth.uid(),_kelas) $$;
grant execute on function public.pimpinan(), public.wali_kelas_murid(uuid), public.wali_kelas_sesi(uuid), public.putuskan_izin(uuid,boolean), public.izin_kelas(uuid,date) to authenticated;
create policy "pimpinan baca pengumuman" on public.pengumuman for select to authenticated using (public.pimpinan());
notify pgrst, 'reload schema';
