-- Halaman /anak untuk orang tua: riwayat kehadiran per tanggal dan pengajuan izin/sakit.

-- SECURITY DEFINER: riwayat dari kelas lama anak tetap terbaca, hanya untuk walinya sendiri.
create function public.riwayat_anak(_murid uuid)
returns table(id uuid, status public.status_hadir, tanggal date, pelajaran text)
language sql stable security definer set search_path=public as
$$ select c.id, c.status, s.tanggal, p.nama::text
   from catatan_absensi c
   join sesi_absensi s on s.id=c.sesi_id
   join pelajaran p on p.id=s.pelajaran_id
   where c.murid_id=_murid and wali_dari_murid(_murid)
   order by s.tanggal desc, p.nama, c.id $$;
revoke execute on function public.riwayat_anak(uuid) from public, anon;
grant execute on function public.riwayat_anak(uuid) to authenticated;

create policy "wali lihat izin anak" on public.pengajuan_izin for select to authenticated
  using (public.wali_dari_murid(murid_id));
-- Pengajuan orang tua selalu menunggu keputusan wali kelas; lampiran harus unggahannya sendiri.
create policy "wali ajukan izin anak" on public.pengajuan_izin for insert to authenticated
  with check (
    public.wali_dari_murid(murid_id)
    and status='menunggu'
    and (lampiran_path is null or split_part(lampiran_path,'/',1)=auth.uid()::text)
  );
notify pgrst, 'reload schema';
