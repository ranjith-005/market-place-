-- Firm onboarding wizard: contact fields, draft progress, and multiple locations.
alter table providers
  add column if not exists sales_email text,
  add column if not exists scheduling_link text,
  add column if not exists phone text,
  add column if not exists onboarding_step int not null default 5,
  add column if not exists submitted_at timestamptz;

create table if not exists provider_locations (
  id uuid primary key default gen_random_uuid(),
  provider_id uuid not null references providers(id) on delete cascade,
  is_hq boolean not null default false,
  country text not null,
  city text not null,
  street text,
  phone text,
  employees text,
  position int not null default 0
);
create index if not exists provider_locations_provider on provider_locations(provider_id);

alter table provider_locations enable row level security;
drop policy if exists "locations public" on provider_locations;
create policy "locations public" on provider_locations for select using (true);
drop policy if exists "locations owner write" on provider_locations;
create policy "locations owner write" on provider_locations for all
  using (exists (select 1 from providers p where p.id = provider_id and p.owner_id = auth.uid()))
  with check (exists (select 1 from providers p where p.id = provider_id and p.owner_id = auth.uid()));
