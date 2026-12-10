create table if not exists public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 2 and 160),
  created_at timestamptz not null default now()
);

create table if not exists public.organization_memberships (
  organization_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'recruiter' check (role in ('owner', 'admin', 'recruiter', 'viewer')),
  created_at timestamptz not null default now(),
  primary key (organization_id, user_id)
);

create sequence if not exists public.athlete_public_number_seq;

create table if not exists public.athlete_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  anonymous_id text not null unique
    check (anonymous_id ~ '^Athlete #[0-9]{2,8}$'),
  sport text not null check (length(trim(sport)) between 1 and 80),
  position text not null check (length(trim(position)) between 1 and 100),
  sport_years integer not null default 0 check (sport_years between 0 and 60),
  exp integer not null default 0 check (exp >= 0),
  radar_scores jsonb not null default '{}'::jsonb
    check (jsonb_typeof(radar_scores) = 'object'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.athlete_private_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null check (length(trim(full_name)) between 1 and 160),
  contact_email text not null check (length(trim(contact_email)) between 3 and 320),
  updated_at timestamptz not null default now()
);

create table if not exists public.data_access_requests (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  athlete_id uuid not null references public.athlete_profiles(user_id) on delete cascade,
  requested_by uuid not null references auth.users(id) on delete cascade,
  status text not null default 'pending'
    check (status in ('pending', 'granted', 'declined', 'revoked')),
  requested_at timestamptz not null default now(),
  resolved_at timestamptz
);

create unique index if not exists data_access_requests_one_active_request
on public.data_access_requests (organization_id, athlete_id)
where status in ('pending', 'granted');

create table if not exists public.custom_sandboxes (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  created_by uuid not null references auth.users(id),
  title text not null check (length(trim(title)) between 2 and 160),
  role text not null check (length(trim(role)) between 1 and 100),
  requirements text not null check (length(trim(requirements)) between 12 and 2000),
  questions jsonb not null check (jsonb_typeof(questions) = 'array'),
  score_weights jsonb not null default '{}'::jsonb
    check (jsonb_typeof(score_weights) = 'object'),
  assigned_athlete_id uuid references public.athlete_profiles(user_id),
  published_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.recruiting_pipeline (
  organization_id uuid not null references public.organizations(id) on delete cascade,
  athlete_id uuid not null references public.athlete_profiles(user_id) on delete cascade,
  stage text not null default 'pending'
    check (stage in ('pending', 'reviewing', 'pivot', 'hired')),
  pivot_course text,
  updated_by uuid not null references auth.users(id),
  updated_at timestamptz not null default now(),
  primary key (organization_id, athlete_id)
);

create table if not exists public.sponsored_learning (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  athlete_id uuid not null references public.athlete_profiles(user_id) on delete cascade,
  course_id text not null check (length(trim(course_id)) between 1 and 120),
  course_hours numeric(7, 2) not null check (course_hours between 0 and 10000),
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  unique (organization_id, athlete_id, course_id)
);

create or replace function public.is_org_member(target_organization_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.organization_memberships as membership
    where membership.organization_id = target_organization_id
      and membership.user_id = (select auth.uid())
  );
$$;

create or replace function public.is_enterprise_member()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.organization_memberships as membership
    where membership.user_id = (select auth.uid())
  );
$$;

create or replace function public.has_active_data_access(
  target_athlete_id uuid,
  target_organization_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.data_access_requests as access_request
    where access_request.athlete_id = target_athlete_id
      and access_request.organization_id = target_organization_id
      and access_request.status = 'granted'
  );
$$;

revoke all on function public.is_org_member(uuid) from public, anon;
revoke all on function public.is_enterprise_member() from public, anon;
revoke all on function public.has_active_data_access(uuid, uuid) from public, anon;
grant execute on function public.is_org_member(uuid) to authenticated;
grant execute on function public.is_enterprise_member() to authenticated;
grant execute on function public.has_active_data_access(uuid, uuid) to authenticated;

create or replace function public.protect_data_access_request()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.organization_id <> old.organization_id
    or new.athlete_id <> old.athlete_id
    or new.requested_by <> old.requested_by
    or new.requested_at <> old.requested_at then
    raise exception 'Access request identity and ownership are immutable';
  end if;

  if (old.status = 'pending' and new.status not in ('granted', 'declined'))
    or (old.status = 'granted' and new.status <> 'revoked')
    or (old.status in ('declined', 'revoked') and new.status <> old.status) then
    raise exception 'Invalid access consent transition';
  end if;

  new.resolved_at = case
    when new.status = 'pending' then null
    else now()
  end;
  return new;
end;
$$;

drop trigger if exists protect_data_access_request on public.data_access_requests;
create trigger protect_data_access_request
before update on public.data_access_requests
for each row execute function public.protect_data_access_request();

create or replace function public.protect_athlete_metrics()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if coalesce((select auth.role()), '') = 'service_role' then
    return new;
  end if;

  if tg_op = 'INSERT' then
    new.anonymous_id := 'Athlete #' || lpad(nextval('public.athlete_public_number_seq')::text, 2, '0');
    new.exp := 0;
    new.radar_scores := '{}'::jsonb;
    return new;
  end if;

  if new.anonymous_id is distinct from old.anonymous_id
    or new.exp is distinct from old.exp
    or new.radar_scores is distinct from old.radar_scores then
    raise exception 'Athlete identity and assessment metrics are server-managed';
  end if;
  return new;
end;
$$;

drop trigger if exists protect_athlete_metrics on public.athlete_profiles;
create trigger protect_athlete_metrics
before insert or update on public.athlete_profiles
for each row execute function public.protect_athlete_metrics();

grant usage on sequence public.athlete_public_number_seq to authenticated;

alter table public.organizations enable row level security;
alter table public.organization_memberships enable row level security;
alter table public.athlete_profiles enable row level security;
alter table public.athlete_private_profiles enable row level security;
alter table public.data_access_requests enable row level security;
alter table public.custom_sandboxes enable row level security;
alter table public.recruiting_pipeline enable row level security;
alter table public.sponsored_learning enable row level security;

create policy "Organization members can read their organization"
on public.organizations for select to authenticated
using (public.is_org_member(id));

create policy "Members can read their own membership and colleagues"
on public.organization_memberships for select to authenticated
using (user_id = (select auth.uid()) or public.is_org_member(organization_id));

create policy "Athletes and authenticated recruiters can read public profiles"
on public.athlete_profiles for select to authenticated
using (user_id = (select auth.uid()) or public.is_enterprise_member());

create policy "Athletes can create their own public profile"
on public.athlete_profiles for insert to authenticated
with check (user_id = (select auth.uid()));

create policy "Athletes can update their own public profile"
on public.athlete_profiles for update to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));

create policy "Private details require athlete ownership or active consent"
on public.athlete_private_profiles for select to authenticated
using (
  user_id = (select auth.uid())
  or exists (
    select 1
    from public.data_access_requests as access_request
    where access_request.athlete_id = user_id
      and access_request.status = 'granted'
      and public.is_org_member(access_request.organization_id)
  )
);

create policy "Athletes manage only their private details"
on public.athlete_private_profiles for insert to authenticated
with check (user_id = (select auth.uid()));

create policy "Athletes update only their private details"
on public.athlete_private_profiles for update to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));

create policy "Athletes and requesting organization can read access requests"
on public.data_access_requests for select to authenticated
using (
  athlete_id = (select auth.uid())
  or public.is_org_member(organization_id)
);

create policy "Organization members can request athlete access"
on public.data_access_requests for insert to authenticated
with check (
  requested_by = (select auth.uid())
  and status = 'pending'
  and public.is_org_member(organization_id)
);

create policy "Only the athlete can grant decline or revoke consent"
on public.data_access_requests for update to authenticated
using (athlete_id = (select auth.uid()))
with check (athlete_id = (select auth.uid()));

create policy "Organizations create their custom sandboxes"
on public.custom_sandboxes for insert to authenticated
with check (public.is_org_member(organization_id) and created_by = (select auth.uid()));

create policy "Organizations update their custom sandboxes"
on public.custom_sandboxes for update to authenticated
using (public.is_org_member(organization_id))
with check (public.is_org_member(organization_id));

create policy "Organizations delete their custom sandboxes"
on public.custom_sandboxes for delete to authenticated
using (public.is_org_member(organization_id));

create policy "Assigned athletes can read published sandbox questions"
on public.custom_sandboxes for select to authenticated
using (published_at is not null and assigned_athlete_id = (select auth.uid()));

create policy "Organizations manage their recruiting pipeline"
on public.recruiting_pipeline for all to authenticated
using (public.is_org_member(organization_id))
with check (public.is_org_member(organization_id) and updated_by = (select auth.uid()));

create policy "Athletes can read their own pipeline status"
on public.recruiting_pipeline for select to authenticated
using (athlete_id = (select auth.uid()));

create policy "Organizations manage sponsored learning records"
on public.sponsored_learning for all to authenticated
using (public.is_org_member(organization_id))
with check (public.is_org_member(organization_id));

create policy "Athletes can read their own sponsored learning"
on public.sponsored_learning for select to authenticated
using (athlete_id = (select auth.uid()));

grant select on public.organizations to authenticated;
grant select on public.organization_memberships to authenticated;
grant select, insert, update on public.athlete_profiles to authenticated;
grant select, insert, update on public.athlete_private_profiles to authenticated;
grant select, insert, update on public.data_access_requests to authenticated;
grant select, insert, update, delete on public.custom_sandboxes to authenticated;
grant select, insert, update, delete on public.recruiting_pipeline to authenticated;
grant select, insert, update, delete on public.sponsored_learning to authenticated;
