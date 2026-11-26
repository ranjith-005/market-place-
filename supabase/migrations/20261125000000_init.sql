-- Vettd core schema: categories, providers, services, portfolio, reviews, quotes, profiles.
-- Every table has RLS. Public visitors can read published directory data only.

create extension if not exists pg_trgm;

-- ---------- profiles (one per auth user) ----------
create type public.user_role as enum ('buyer', 'provider', 'admin');

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  company text,
  job_title text,
  role public.user_role not null default 'buyer',
  created_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1)));
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

-- ---------- categories (two-level tree) ----------
create table public.categories (
  id serial primary key,
  parent_id int references public.categories (id) on delete cascade,
  slug text not null unique,
  name text not null,
  description text
);

-- ---------- providers ----------
create type public.verified_tier as enum ('none', 'verified', 'premier');

create table public.providers (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references auth.users (id) on delete set null,
  slug text not null unique,
  name text not null,
  tagline text,
  description text,
  website text,
  hq_city text,
  hq_country text,
  team_size text check (team_size in ('2-9', '10-49', '50-249', '250-999', '1000+')),
  hourly_rate text check (hourly_rate in ('<25', '25-49', '50-99', '100-149', '150-199', '200+')),
  min_project int check (min_project >= 0),
  founded int check (founded between 1900 and 2100),
  verified_tier public.verified_tier not null default 'none',
  published boolean not null default true,
  created_at timestamptz not null default now()
);
create index providers_name_trgm on public.providers using gin (name gin_trgm_ops);

create table public.provider_services (
  provider_id uuid references public.providers (id) on delete cascade,
  category_id int references public.categories (id) on delete cascade,
  focus_pct int not null check (focus_pct between 1 and 100),
  primary key (provider_id, category_id)
);

create table public.portfolio_items (
  id uuid primary key default gen_random_uuid(),
  provider_id uuid not null references public.providers (id) on delete cascade,
  title text not null,
  client_name text,
  summary text,
  budget int,
  created_at timestamptz not null default now()
);

-- ---------- reviews ----------
create type public.review_status as enum ('pending', 'published', 'rejected');

create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  provider_id uuid not null references public.providers (id) on delete cascade,
  reviewer_id uuid references auth.users (id) on delete set null,
  reviewer_name text not null,
  reviewer_title text,
  reviewer_company text not null,
  project_title text not null,
  service_category_id int references public.categories (id),
  project_budget int,
  project_months int check (project_months between 1 and 120),
  rating_quality int not null check (rating_quality between 1 and 5),
  rating_schedule int not null check (rating_schedule between 1 and 5),
  rating_cost int not null check (rating_cost between 1 and 5),
  rating_refer int not null check (rating_refer between 1 and 5),
  overall numeric(2,1) generated always as
    (round((rating_quality + rating_schedule + rating_cost + rating_refer) / 4.0, 1)) stored,
  background text not null,
  outcome text not null,
  status public.review_status not null default 'pending',
  verified boolean not null default false,
  provider_response text,
  project_ended_on date,
  created_at timestamptz not null default now(),
  -- one review per reviewer company per provider
  unique (provider_id, reviewer_company)
);
create index reviews_provider_status on public.reviews (provider_id, status);

-- ---------- quote requests ----------
create table public.quote_requests (
  id uuid primary key default gen_random_uuid(),
  provider_id uuid not null references public.providers (id) on delete cascade,
  buyer_id uuid references auth.users (id) on delete set null,
  name text not null,
  email text not null,
  company text,
  budget text,
  timeline text,
  message text not null,
  created_at timestamptz not null default now()
);

-- ---------- ranking (published, transparent) ----------
-- score (0-100) = 50 * bayesian_avg/5  +  30 * volume  +  20 * recency
--   bayesian_avg: (5 * 4.0 + sum(overall)) / (5 + n), so few reviews pull toward 4.0
--   volume:  min(1, ln(1 + verified reviews) / ln(51))   (50 verified reviews = full marks)
--   recency: share of published reviews created in the last 24 months
create or replace view public.provider_stats with (security_invoker = true) as
select
  p.id as provider_id,
  count(r.id)::int as review_count,
  count(r.id) filter (where r.verified)::int as verified_count,
  coalesce(round(avg(r.overall), 1), 0)::numeric(2,1) as avg_rating,
  round(
    50 * ((5 * 4.0 + coalesce(sum(r.overall), 0)) / (5 + count(r.id))) / 5
    + 30 * least(1, ln((1 + count(r.id) filter (where r.verified))::numeric) / ln(51::numeric))
    + 20 * coalesce(
        count(r.id) filter (where r.created_at > now() - interval '24 months')::numeric
        / nullif(count(r.id), 0), 0)
  , 1)::numeric(4,1) as rank_score
from public.providers p
left join public.reviews r on r.provider_id = p.id and r.status = 'published'
group by p.id;

-- ---------- RLS ----------
alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.providers enable row level security;
alter table public.provider_services enable row level security;
alter table public.portfolio_items enable row level security;
alter table public.reviews enable row level security;
alter table public.quote_requests enable row level security;

create policy "own profile read" on public.profiles for select using (id = auth.uid() or public.is_admin());
create policy "own profile update" on public.profiles for update using (id = auth.uid())
  with check (id = auth.uid() and role = (select role from public.profiles where id = auth.uid()));

create policy "categories public" on public.categories for select using (true);

create policy "providers public" on public.providers for select
  using (published or owner_id = auth.uid() or public.is_admin());
create policy "providers owner insert" on public.providers for insert to authenticated
  with check (owner_id = auth.uid() and verified_tier = 'none');
create policy "providers owner update" on public.providers for update to authenticated
  using (owner_id = auth.uid() or public.is_admin())
  with check (owner_id = auth.uid() or public.is_admin());

create policy "services public" on public.provider_services for select using (true);
create policy "services owner write" on public.provider_services for all to authenticated
  using (exists (select 1 from public.providers p where p.id = provider_id and p.owner_id = auth.uid()))
  with check (exists (select 1 from public.providers p where p.id = provider_id and p.owner_id = auth.uid()));

create policy "portfolio public" on public.portfolio_items for select using (true);
create policy "portfolio owner write" on public.portfolio_items for all to authenticated
  using (exists (select 1 from public.providers p where p.id = provider_id and p.owner_id = auth.uid()))
  with check (exists (select 1 from public.providers p where p.id = provider_id and p.owner_id = auth.uid()));

create policy "reviews published public" on public.reviews for select
  using (status = 'published' or reviewer_id = auth.uid() or public.is_admin());
create policy "reviews submit" on public.reviews for insert to authenticated
  with check (
    reviewer_id = auth.uid() and status = 'pending' and verified = false and provider_response is null
    and not exists (select 1 from public.providers p where p.id = provider_id and p.owner_id = auth.uid())
  );
create policy "reviews admin moderate" on public.reviews for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy "quotes create" on public.quote_requests for insert
  with check (buyer_id is null or buyer_id = auth.uid());
create policy "quotes read" on public.quote_requests for select to authenticated
  using (
    buyer_id = auth.uid() or public.is_admin()
    or exists (select 1 from public.providers p where p.id = provider_id and p.owner_id = auth.uid())
  );

-- providers answer reviews through this function only (cannot touch ratings or status)
create or replace function public.respond_to_review(review uuid, response text)
returns void language plpgsql security definer set search_path = public as $$
begin
  update public.reviews r set provider_response = left(response, 2000)
  where r.id = review and r.status = 'published'
    and exists (select 1 from public.providers p where p.id = r.provider_id and p.owner_id = auth.uid());
  if not found then raise exception 'not allowed'; end if;
end $$;
revoke execute on function public.respond_to_review(uuid, text) from anon;

grant select on public.provider_stats to anon, authenticated;
