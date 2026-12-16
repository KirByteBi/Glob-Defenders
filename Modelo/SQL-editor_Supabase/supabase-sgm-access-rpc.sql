-- Super Glob Maker: registro de acceso. Una cuenta de Glob Defenders está "registrada en SGM"
-- cuando ha iniciado sesión en SGM alguna vez (también si la creó desde SGM).
-- Ejecutar una vez en el SQL editor de Supabase.

create table if not exists public.sgm_access (
  user_id uuid primary key references auth.users (id) on delete cascade,
  first_seen timestamptz not null default now(),
  last_seen timestamptz not null default now()
);

alter table public.sgm_access enable row level security;

revoke all on public.sgm_access from public, anon, authenticated;
grant select on public.sgm_access to authenticated;
grant all on public.sgm_access to service_role;

drop policy if exists "Users can read their own SGM access" on public.sgm_access;
create policy "Users can read their own SGM access"
  on public.sgm_access for select
  to authenticated
  using (auth.uid() = user_id);

-- SGM llama a esta función al iniciar sesión (o al crear la cuenta desde SGM).
-- Registra el acceso de la cuenta que tiene la sesión; el user_id sale siempre de auth.uid().
create or replace function public.sgm_register_access()
returns void
language sql
security definer
set search_path = public
as $$
  insert into public.sgm_access (user_id, first_seen, last_seen)
  values (auth.uid(), now(), now())
  on conflict (user_id) do update set last_seen = excluded.last_seen
  where auth.uid() is not null;
$$;

-- GlD pregunta si la cuenta de la sesión actual ha accedido a SGM.
create or replace function public.gld_is_sgm_registered()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.sgm_access where user_id = auth.uid());
$$;

revoke all on function public.sgm_register_access() from public, anon;
grant execute on function public.sgm_register_access() to authenticated;
revoke all on function public.gld_is_sgm_registered() from public, anon;
grant execute on function public.gld_is_sgm_registered() to authenticated;
