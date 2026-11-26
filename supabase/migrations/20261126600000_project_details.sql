-- Richer projects: client details, the story in four parts, service lines, focus areas and a privacy choice.
alter table portfolio_items
  add column if not exists client_website text,
  add column if not exists client_industry text,
  add column if not exists client_size text,
  add column if not exists service_ids int[] not null default '{}',
  add column if not exists focus_areas text[] not null default '{}',
  add column if not exists background text,
  add column if not exists challenge text,
  add column if not exists solution text,
  add column if not exists privacy text not null default 'keep' check (privacy in ('keep', 'hide_client', 'hide_client_cost')),
  add column if not exists source text not null default 'manual' check (source in ('manual', 'url', 'document'));

-- up to five images, resized in the browser to small JPEG data URLs until file storage is set up
alter table portfolio_items add column if not exists images text[] not null default '{}';

