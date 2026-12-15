-- Super Glob Maker: lista los niveles publicados del usuario que ha iniciado sesión.
-- Ejecutar una vez en el SQL editor de Supabase.
-- Lee public.sgm_levels (columnas: id, user_id, name, is_public, plays, likes, clears,
-- favorite, published_at). No devuelve el campo "data" (el nivel completo).
-- El dueño se toma siempre de auth.uid(): el cliente no puede pedir niveles de otro usuario.

create or replace function public.gld_list_my_sgm_levels()
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', l.id,
        'name', l.name,
        'plays', coalesce(l.plays, 0),
        'likes', coalesce(l.likes, 0),
        'clears', coalesce(l.clears, 0),
        'favorite', coalesce(l.favorite, false),
        'theme', (l.data::jsonb ->> 'theme'),
        'published_at', l.published_at
      )
      order by l.published_at desc nulls last
    ),
    '[]'::jsonb
  )
  from public.sgm_levels l
  where l.user_id = auth.uid()
    and coalesce(l.is_public, false) = true;
$$;

revoke all on function public.gld_list_my_sgm_levels() from public, anon;
grant execute on function public.gld_list_my_sgm_levels() to authenticated;
