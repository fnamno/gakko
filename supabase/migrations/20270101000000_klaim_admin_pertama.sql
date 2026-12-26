-- Klaim admin pertama secara atomik: kunci, cek, lalu insert dalam satu transaksi.
create or replace function public.klaim_admin_pertama(_user_id uuid)
returns boolean
language plpgsql security definer set search_path = public as $$
begin
  perform pg_advisory_xact_lock(hashtextextended('klaim_admin_pertama', 0));
  if exists (select 1 from user_roles where role = 'admin') then
    return false;
  end if;
  insert into user_roles (user_id, role) values (_user_id, 'admin');
  return true;
end $$;

-- Hanya server (service_role). Tanpa ini siapa pun bisa mengangkat dirinya jadi admin.
revoke execute on function public.klaim_admin_pertama(uuid) from public, anon, authenticated;
grant execute on function public.klaim_admin_pertama(uuid) to service_role;
notify pgrst, 'reload schema';
