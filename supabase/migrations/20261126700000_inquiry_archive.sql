-- Firms can pass on a project invitation (archive it) and bring it back within 30 days.
alter table project_matches add column if not exists archived_at timestamptz;

create or replace function set_match_archived(p_project uuid, p_archived boolean)
returns void language sql security definer set search_path = public as $$
  update project_matches m
     set archived_at = case when p_archived then now() else null end
   where m.project_id = p_project
     and m.invited
     and exists (select 1 from providers p where p.id = m.provider_id and p.owner_id = auth.uid());
$$;
revoke all on function set_match_archived(uuid, boolean) from public, anon;
grant execute on function set_match_archived(uuid, boolean) to authenticated;
