create table public.orang_tua_murid (
  orang_tua_id uuid not null references auth.users(id) on delete cascade,
  murid_id uuid not null references public.murid(id) on delete cascade,
  primary key (orang_tua_id, murid_id)
);
create table public.tugas (
  id uuid primary key default gen_random_uuid(),
  pelajaran_id uuid not null references public.pelajaran(id) on delete cascade,
  judul text not null check (length(trim(judul)) > 0),
  deskripsi text not null default '',
  tenggat date not null
);
alter table public.orang_tua_murid enable row level security;
alter table public.tugas enable row level security;
grant select on public.orang_tua_murid to authenticated;
grant select, insert on public.tugas to authenticated;
grant all on public.orang_tua_murid, public.tugas to service_role;

create function public.wali_dari_murid(_murid uuid) returns boolean
language sql stable security definer set search_path = public as
$$ select exists (select 1 from orang_tua_murid where orang_tua_id = auth.uid() and murid_id = _murid) $$;

create function public.wali_dari_kelas(_kelas uuid) returns boolean
language sql stable security definer set search_path = public as
$$ select exists (select 1 from orang_tua_murid o join murid m on m.id = o.murid_id
   where o.orang_tua_id = auth.uid() and m.kelas_id = _kelas) $$;

create function public.boleh_lihat_tugas(_pel uuid) returns boolean
language sql stable security definer set search_path = public as
$$ select exists (select 1 from pelajaran p where p.id = _pel and (
     p.guru_id = auth.uid()
     or exists (select 1 from murid m where m.profile_id = auth.uid() and m.kelas_id = p.kelas_id)
     or wali_dari_kelas(p.kelas_id))) $$;

create function public.guru_pengampu(_pel uuid) returns boolean
language sql stable security definer set search_path = public as
$$ select exists (select 1 from pelajaran where id = _pel and guru_id = auth.uid()) $$;

create policy "wali lihat tautan" on public.orang_tua_murid for select to authenticated using (orang_tua_id = auth.uid());
create policy "lihat tugas" on public.tugas for select to authenticated using (public.boleh_lihat_tugas(pelajaran_id));
create policy "guru beri tugas" on public.tugas for insert to authenticated with check (public.guru_pengampu(pelajaran_id));

create policy "wali lihat absensi anak" on public.catatan_absensi for select to authenticated using (public.wali_dari_murid(murid_id));
create policy "wali lihat data anak" on public.murid for select to authenticated using (public.wali_dari_murid(id));
create function public.wali_dari_profil(_profil uuid) returns boolean
language sql stable security definer set search_path = public as
$$ select exists (select 1 from orang_tua_murid o join murid m on m.id = o.murid_id
   where o.orang_tua_id = auth.uid() and m.profile_id = _profil) $$;
create policy "wali lihat profil anak" on public.profiles for select to authenticated using (public.wali_dari_profil(id));
create policy "wali lihat pelajaran anak" on public.pelajaran for select to authenticated using (public.wali_dari_kelas(kelas_id));
