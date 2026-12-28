-- Akun yang sudah ada tidak diwajibkan (false); akun baru setelah ini wajib (true).
alter table public.profiles add column if not exists harus_ganti_sandi boolean not null default false;
alter table public.profiles alter column harus_ganti_sandi set default true;

-- Sidik sandi saat diwajibkan, untuk memastikan sandi benar-benar diganti. Tidak bisa dibaca klien.
create table if not exists public.sidik_sandi_awal (
  user_id uuid primary key references auth.users (id) on delete cascade,
  sidik text
);
alter table public.sidik_sandi_awal enable row level security;
revoke all on public.sidik_sandi_awal from anon, authenticated;

create or replace function public.catat_sidik_sandi() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.harus_ganti_sandi then
    insert into sidik_sandi_awal (user_id, sidik)
    values (new.id, (select md5(u.encrypted_password) from auth.users u where u.id = new.id))
    on conflict (user_id) do update set sidik = excluded.sidik;
  end if;
  return null;
end $$;
revoke execute on function public.catat_sidik_sandi() from public, anon, authenticated;
drop trigger if exists profiles_sidik_sandi on public.profiles;
create trigger profiles_sidik_sandi after insert or update of harus_ganti_sandi on public.profiles
  for each row execute function public.catat_sidik_sandi();

drop function if exists public.selesai_ganti_sandi();
create function public.selesai_ganti_sandi() returns boolean
language plpgsql security definer set search_path = public as $$
declare
  _sekarang text;
begin
  if not exists (select 1 from profiles where id = auth.uid() and harus_ganti_sandi) then
    return auth.uid() is not null;
  end if;
  select md5(u.encrypted_password) into _sekarang from auth.users u where u.id = auth.uid();
  if _sekarang is not distinct from (select s.sidik from sidik_sandi_awal s where s.user_id = auth.uid()) then
    return false;
  end if;
  update profiles set harus_ganti_sandi = false where id = auth.uid();
  delete from sidik_sandi_awal where user_id = auth.uid();
  return true;
end $$;
revoke execute on function public.selesai_ganti_sandi() from public, anon;
grant execute on function public.selesai_ganti_sandi() to authenticated;
notify pgrst, 'reload schema';
