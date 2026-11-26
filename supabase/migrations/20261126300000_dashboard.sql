-- Firm dashboard: awards and recognition, and the team shown on a profile.
create table if not exists provider_awards (
  id uuid primary key default gen_random_uuid(),
  provider_id uuid not null references providers(id) on delete cascade,
  title text not null,
  issuer text,
  year int,
  url text,
  created_at timestamptz not null default now()
);
create table if not exists provider_team (
  id uuid primary key default gen_random_uuid(),
  provider_id uuid not null references providers(id) on delete cascade,
  name text not null,
  title text,
  email text,
  role text not null default 'viewer',
  created_at timestamptz not null default now()
);

do $$
declare t text;
begin
  foreach t in array array['provider_awards', 'provider_team'] loop
    execute format('alter table %I enable row level security', t);
    execute format('drop policy if exists "%s owner" on %I', t, t);
    execute format($p$create policy "%s owner" on %I for all
      using (exists (select 1 from providers p where p.id = provider_id and p.owner_id = auth.uid()))
      with check (exists (select 1 from providers p where p.id = provider_id and p.owner_id = auth.uid()))$p$, t, t);
  end loop;
end $$;

-- awards are public; team emails are not, so only owners read the team table
drop policy if exists "awards public" on provider_awards;
create policy "awards public" on provider_awards for select using (true);
