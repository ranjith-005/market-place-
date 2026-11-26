-- Projects: one record per client project that powers both a portfolio item and a review request.
alter table portfolio_items
  add column if not exists category_id int references categories(id) on delete set null,
  add column if not exists started_on date,
  add column if not exists ended_on date,
  add column if not exists outcome text,
  add column if not exists show_on_profile boolean not null default true;

alter table reviews
  add column if not exists portfolio_item_id uuid references portfolio_items(id) on delete set null;
create index if not exists reviews_portfolio_item on reviews(portfolio_item_id);

-- Firm owners can see the status of reviews of their own firm (not the text of unpublished ones).
create or replace function my_review_statuses()
returns table (id uuid, status review_status, portfolio_item_id uuid, overall numeric)
language sql stable security definer set search_path = public as $$
  select r.id, r.status, r.portfolio_item_id, r.overall
  from reviews r join providers p on p.id = r.provider_id
  where p.owner_id = auth.uid();
$$;
revoke all on function my_review_statuses() from public, anon;
grant execute on function my_review_statuses() to authenticated;
