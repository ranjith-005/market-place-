-- Clutch-parity features: sponsorship, projects + matching, shortlists, packages,
-- quote threads, cached AI review summaries, profile views, certified badge.

-- ---------- sponsored placement (labelled; never changes the score) ----------
create table public.sponsorships (
  id uuid primary key default gen_random_uuid(),
  provider_id uuid not null references public.providers (id) on delete cascade,
  category_id int references public.categories (id) on delete cascade, -- null = every directory page
  tier text not null default 'standard' check (tier in ('standard', 'featured')),
  starts_on date not null default current_date,
  ends_on date not null default (current_date + 30),
  created_at timestamptz not null default now(),
  check (ends_on >= starts_on)
);
alter table public.sponsorships enable row level security;
create policy "sponsorships public read" on public.sponsorships for select using (true);
create policy "sponsorships admin write" on public.sponsorships for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create or replace function public.active_sponsors(category text default null)
returns setof public.providers
language sql stable security invoker set search_path = public as $$
  select distinct on (p.id) p.* from sponsorships s
  join providers p on p.id = s.provider_id and p.published
  where current_date between s.starts_on and s.ends_on
    and (s.category_id is null or category is null
         or s.category_id in (select c.id from categories c where c.slug = category
                              or c.parent_id = (select id from categories where slug = category)))
  order by p.id
  limit 3;
$$;
grant execute on function public.active_sponsors to anon, authenticated;

-- ---------- badges: "certified" = 3+ verified reviews in 24 months averaging 4.0+ ----------
create or replace view public.provider_badges with (security_invoker = true) as
select p.id as provider_id,
  (count(r.id) filter (where r.verified and r.created_at > now() - interval '24 months') >= 3
   and coalesce(avg(r.overall) filter (where r.verified and r.created_at > now() - interval '24 months'), 0) >= 4.0) as certified,
  exists (select 1 from sponsorships s where s.provider_id = p.id and current_date between s.starts_on and s.ends_on) as sponsored
from providers p
left join reviews r on r.provider_id = p.id and r.status = 'published'
group by p.id;
grant select on public.provider_badges to anon, authenticated;

-- ---------- packages / pricing snapshot ----------
create table public.provider_packages (
  id uuid primary key default gen_random_uuid(),
  provider_id uuid not null references public.providers (id) on delete cascade,
  name text not null,
  price_from int not null check (price_from >= 0),
  duration text,
  includes text,
  position int not null default 0
);
alter table public.provider_packages enable row level security;
create policy "packages public" on public.provider_packages for select using (true);
create policy "packages owner write" on public.provider_packages for all to authenticated
  using (exists (select 1 from providers p where p.id = provider_id and p.owner_id = auth.uid()))
  with check (exists (select 1 from providers p where p.id = provider_id and p.owner_id = auth.uid()));

-- ---------- shortlists ----------
create table public.shortlists (
  user_id uuid not null references auth.users (id) on delete cascade,
  provider_id uuid not null references public.providers (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, provider_id)
);
alter table public.shortlists enable row level security;
create policy "shortlist own" on public.shortlists for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ---------- projects (buyer posts a brief; firms are matched and respond) ----------
create table public.projects (
  id uuid primary key default gen_random_uuid(),
  buyer_id uuid not null references auth.users (id) on delete cascade,
  title text not null,
  category_id int references public.categories (id),
  budget text,
  timeline text,
  description text not null,
  status text not null default 'open' check (status in ('open', 'closed')),
  created_at timestamptz not null default now()
);
create table public.project_matches (
  project_id uuid references public.projects (id) on delete cascade,
  provider_id uuid references public.providers (id) on delete cascade,
  score int check (score between 0 and 100),
  reason text,
  source text not null default 'ai' check (source in ('ai', 'rules')),
  invited boolean not null default false,
  primary key (project_id, provider_id)
);
create table public.project_responses (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  provider_id uuid not null references public.providers (id) on delete cascade,
  message text not null,
  created_at timestamptz not null default now(),
  unique (project_id, provider_id)
);
alter table public.projects enable row level security;
alter table public.project_matches enable row level security;
alter table public.project_responses enable row level security;

create or replace function public.owns_matched_provider(project uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from project_matches m join providers p on p.id = m.provider_id
                 where m.project_id = project and m.invited and p.owner_id = auth.uid());
$$;

create policy "projects buyer all" on public.projects for all to authenticated
  using (buyer_id = auth.uid() or public.is_admin()) with check (buyer_id = auth.uid());
create policy "projects invited firm read" on public.projects for select to authenticated
  using (public.owns_matched_provider(id));

create policy "matches buyer" on public.project_matches for all to authenticated
  using (exists (select 1 from projects j where j.id = project_id and j.buyer_id = auth.uid()))
  with check (exists (select 1 from projects j where j.id = project_id and j.buyer_id = auth.uid()));
create policy "matches firm read" on public.project_matches for select to authenticated
  using (invited and exists (select 1 from providers p where p.id = provider_id and p.owner_id = auth.uid()));

create policy "responses firm write" on public.project_responses for insert to authenticated
  with check (exists (select 1 from providers p where p.id = provider_id and p.owner_id = auth.uid())
              and public.owns_matched_provider(project_id));
create policy "responses read" on public.project_responses for select to authenticated
  using (exists (select 1 from projects j where j.id = project_id and j.buyer_id = auth.uid())
         or exists (select 1 from providers p where p.id = provider_id and p.owner_id = auth.uid()));

-- ---------- quote threads ----------
create table public.quote_messages (
  id uuid primary key default gen_random_uuid(),
  quote_id uuid not null references public.quote_requests (id) on delete cascade,
  sender_id uuid not null references auth.users (id) on delete cascade,
  body text not null check (length(body) between 1 and 4000),
  created_at timestamptz not null default now()
);
alter table public.quote_messages enable row level security;
create or replace function public.can_see_quote(q uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from quote_requests r left join providers p on p.id = r.provider_id
                 where r.id = q and (r.buyer_id = auth.uid() or p.owner_id = auth.uid()));
$$;
create policy "quote messages read" on public.quote_messages for select to authenticated using (public.can_see_quote(quote_id));
create policy "quote messages write" on public.quote_messages for insert to authenticated
  with check (sender_id = auth.uid() and public.can_see_quote(quote_id));

-- ---------- cached AI review summaries (written by the server with the service key) ----------
create table public.review_summaries (
  provider_id uuid primary key references public.providers (id) on delete cascade,
  summary jsonb not null,
  review_count int not null,
  updated_at timestamptz not null default now()
);
alter table public.review_summaries enable row level security;
create policy "summaries public" on public.review_summaries for select using (true);

-- ---------- profile views (for the firm's dashboard) ----------
create table public.profile_views (
  provider_id uuid references public.providers (id) on delete cascade,
  day date not null default current_date,
  views int not null default 0,
  primary key (provider_id, day)
);
alter table public.profile_views enable row level security;
create policy "views owner read" on public.profile_views for select to authenticated
  using (exists (select 1 from providers p where p.id = provider_id and p.owner_id = auth.uid()) or public.is_admin());
create or replace function public.record_view(provider uuid)
returns void language sql security definer set search_path = public as $$
  insert into profile_views (provider_id, day, views) values (provider, current_date, 1)
  on conflict (provider_id, day) do update set views = profile_views.views + 1;
$$;
grant execute on function public.record_view to anon, authenticated;
