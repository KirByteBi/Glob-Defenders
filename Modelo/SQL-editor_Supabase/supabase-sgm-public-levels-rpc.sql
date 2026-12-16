-- Super Glob Maker: lista de niveles públicos de la comunidad para el perfil/portada de GlD.
-- Ejecutar una vez en el SQL editor de Supabase (no hace falta sesión).
-- Solo devuelve filas con is_public = true y NO devuelve el campo "data" (el nivel completo):
-- del JSON solo se saca el tema, que decide el fondo de la tarjeta.

-- Sustituye la versión anterior. p_user_id filtra por dueño y p_featured_only solo devuelve
-- los niveles marcados como favoritos del autor (sgm_levels.favorite): así el perfil de otro
-- jugador muestra solo los niveles que el autor ha destacado.
drop function if exists public.gld_list_public_sgm_levels(int, uuid);

create or replace function public.gld_list_public_sgm_levels(
  p_limit int default 30,
  p_user_id uuid default null,
  p_featured_only boolean default false
)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', x.id,
        'name', x.name,
        'author', x.author,
        'theme', x.theme,
        'plays', x.plays,
        'likes', x.likes
      )
      order by x.published_at desc nulls last
    ),
    '[]'::jsonb
  )
  from (
    select
      l.id,
      l.name,
      l.author,
      (l.data::jsonb ->> 'theme') as theme,
      coalesce(l.plays, 0) as plays,
      coalesce(l.likes, 0) as likes,
      l.published_at
    from public.sgm_levels l
    where coalesce(l.is_public, false) = true
      and (p_user_id is null or l.user_id = p_user_id)
      and (not coalesce(p_featured_only, false) or coalesce(l.favorite, false) = true)
    order by l.published_at desc nulls last
    limit least(greatest(coalesce(p_limit, 30), 1), 100)
  ) x;
$$;

revoke all on function public.gld_list_public_sgm_levels(int, uuid, boolean) from public;
grant execute on function public.gld_list_public_sgm_levels(int, uuid, boolean) to anon, authenticated;
