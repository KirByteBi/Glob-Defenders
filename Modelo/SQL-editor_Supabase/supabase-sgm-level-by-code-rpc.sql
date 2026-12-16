-- Super Glob Maker: busca un nivel público por su código corto ({CÓDIGO} en el chat de GlD).
-- Ejecutar una vez en el SQL editor de Supabase (no hace falta sesión).
-- GlD convierte el código en un rango de ids (mismo algoritmo que LevelCode.idRange de SGM)
-- y pide aquí el primer nivel público que cae dentro. Solo devuelve datos de tarjeta, no "data".

create or replace function public.gld_find_public_sgm_level_by_range(p_lo uuid, p_hi uuid default null)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (
      select jsonb_build_object(
        'id', l.id,
        'name', l.name,
        'author', l.author,
        'theme', (l.data::jsonb ->> 'theme'),
        'plays', coalesce(l.plays, 0),
        'likes', coalesce(l.likes, 0),
        'mine', (l.user_id = auth.uid())
      )
      from public.sgm_levels l
      where coalesce(l.is_public, false) = true
        and l.id >= p_lo
        and (p_hi is null or l.id < p_hi)
      order by l.published_at desc nulls last
      limit 1
    ),
    'null'::jsonb
  );
$$;

revoke all on function public.gld_find_public_sgm_level_by_range(uuid, uuid) from public;
grant execute on function public.gld_find_public_sgm_level_by_range(uuid, uuid) to anon, authenticated;
