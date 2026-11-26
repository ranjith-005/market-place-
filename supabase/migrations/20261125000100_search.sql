-- Directory search: filters, sort and pagination in one call.
-- Runs as the caller (security invoker), so RLS still applies.
create or replace function public.search_providers(
  q text default null,
  category text default null,
  rates text[] default null,
  teams text[] default null,
  max_min_project int default null,
  country text default null,
  min_rating numeric default null,
  verified_only boolean default false,
  sort text default 'rank',
  lim int default 12,
  page int default 1
) returns jsonb
language sql stable security invoker set search_path = public as $$
  with cat as (
    select c.id from categories c
    where category is not null
      and (c.slug = category or c.parent_id = (select id from categories where slug = category))
  ),
  base as (
    select p.*, s.review_count, s.verified_count, s.avg_rating, s.rank_score,
      (select coalesce(sum(ps.focus_pct), 0) from provider_services ps where ps.provider_id = p.id
         and ps.category_id in (select id from cat)) as cat_focus
    from providers p
    join provider_stats s on s.provider_id = p.id
    where p.published
      and (q is null or p.name ilike '%' || q || '%' or p.tagline ilike '%' || q || '%')
      and (category is null or exists (select 1 from provider_services ps
            where ps.provider_id = p.id and ps.category_id in (select id from cat)))
      and (rates is null or p.hourly_rate = any (rates))
      and (teams is null or p.team_size = any (teams))
      and (max_min_project is null or p.min_project <= max_min_project)
      and (country is null or p.hq_country = country)
      and (min_rating is null or s.avg_rating >= min_rating)
      and (not verified_only or p.verified_tier <> 'none')
  ),
  ordered as (
    select * from base
    order by
      case when sort = 'rating' then avg_rating end desc nulls last,
      case when sort = 'reviews' then review_count end desc nulls last,
      case when sort = 'name' then name end asc,
      -- default "rank": our score, nudged up by focus in the chosen category
      case when sort not in ('rating', 'reviews', 'name') then rank_score + cat_focus * 0.05 end desc nulls last,
      name
    limit greatest(1, least(lim, 48)) offset (greatest(page, 1) - 1) * greatest(1, least(lim, 48))
  )
  select jsonb_build_object(
    'total', (select count(*) from base),
    'items', coalesce((select jsonb_agg(jsonb_build_object(
        'id', o.id, 'slug', o.slug, 'name', o.name, 'tagline', o.tagline,
        'hq_city', o.hq_city, 'hq_country', o.hq_country, 'team_size', o.team_size,
        'hourly_rate', o.hourly_rate, 'min_project', o.min_project, 'verified_tier', o.verified_tier,
        'stats', jsonb_build_object('review_count', o.review_count, 'verified_count', o.verified_count,
                                    'avg_rating', o.avg_rating, 'rank_score', o.rank_score),
        'services', (select jsonb_agg(jsonb_build_object('name', c.name, 'slug', c.slug, 'focus_pct', ps.focus_pct)
                       order by ps.focus_pct desc)
                     from provider_services ps join categories c on c.id = ps.category_id
                     where ps.provider_id = o.id)
      )) from ordered o), '[]'::jsonb)
  );
$$;

grant execute on function public.search_providers to anon, authenticated;

create or replace view public.provider_countries with (security_invoker = true) as
  select distinct hq_country as country from public.providers where published and hq_country is not null;
grant select on public.provider_countries to anon, authenticated;
