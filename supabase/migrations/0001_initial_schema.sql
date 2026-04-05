create extension if not exists pgcrypto;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null,
  avatar_url text,
  created_at timestamptz not null default now()
);

create table public.groups (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_by uuid not null references public.profiles(id),
  invite_code text not null unique,
  created_at timestamptz not null default now()
);

create table public.group_members (
  group_id uuid not null references public.groups(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role text not null default 'member' check (role in ('owner', 'member')),
  is_active boolean not null default true,
  joined_at timestamptz not null default now(),
  primary key (group_id, user_id)
);

create table public.member_monthly_availability (
  group_id uuid not null references public.groups(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  year int not null,
  month int not null check (month between 1 and 12),
  status text not null check (status in ('available', 'unavailable')),
  updated_at timestamptz not null default now(),
  primary key (group_id, user_id, year, month)
);

create table public.monthly_selections (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  year int not null,
  month int not null check (month between 1 and 12),
  selected_user_id uuid not null references public.profiles(id),
  selected_at timestamptz not null default now(),
  selection_source text not null default 'initial'
    check (selection_source in ('initial', 'replacement')),
  replaced_user_id uuid references public.profiles(id),
  unique (group_id, year, month)
);

create table public.restaurants (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  instagram_url text,
  menu_url text,
  location_name text,
  address text,
  latitude numeric,
  longitude numeric,
  created_at timestamptz not null default now()
);

create table public.restaurant_visits (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  restaurant_id uuid not null references public.restaurants(id),
  chosen_by_user_id uuid not null references public.profiles(id),
  year int not null,
  month int not null check (month between 1 and 12),
  visit_date date,
  notes text,
  created_at timestamptz not null default now(),
  unique (group_id, year, month)
);

create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  visit_id uuid not null references public.restaurant_visits(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  rating int not null check (rating between 1 and 5),
  comment text,
  created_at timestamptz not null default now(),
  unique (visit_id, user_id)
);

create or replace function public.generate_invite_code()
returns text
language plpgsql
as $$
declare
  code text;
begin
  loop
    code := upper(substr(encode(gen_random_bytes(6), 'hex'), 1, 8));
    exit when not exists (
      select 1 from public.groups where invite_code = code
    );
  end loop;

  return code;
end;
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'display_name', split_part(new.email, '@', 1))
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

create or replace trigger on_auth_user_created
after insert on auth.users
for each row execute procedure public.handle_new_user();

create or replace function public.create_group_with_owner(p_name text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_group_id uuid;
  v_actor uuid := auth.uid();
begin
  if v_actor is null then
    raise exception 'Not authenticated';
  end if;

  insert into public.groups (name, created_by, invite_code)
  values (trim(p_name), v_actor, public.generate_invite_code())
  returning id into v_group_id;

  insert into public.group_members (group_id, user_id, role)
  values (v_group_id, v_actor, 'owner');

  return v_group_id;
end;
$$;

create or replace function public.join_group_by_invite_code(p_invite_code text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_group_id uuid;
  v_actor uuid := auth.uid();
begin
  if v_actor is null then
    raise exception 'Not authenticated';
  end if;

  select id
  into v_group_id
  from public.groups
  where invite_code = upper(trim(p_invite_code));

  if v_group_id is null then
    raise exception 'Invite code does not exist';
  end if;

  insert into public.group_members (group_id, user_id, role)
  values (v_group_id, v_actor, 'member')
  on conflict (group_id, user_id)
  do update set is_active = true;

  return v_group_id;
end;
$$;

create or replace function public.spin_monthly_selector(
  p_group_id uuid,
  p_year int,
  p_month int
)
returns public.monthly_selections
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor uuid := auth.uid();
  v_existing public.monthly_selections;
  v_selected uuid;
  v_existing_status text;
begin
  if v_actor is null then
    raise exception 'Not authenticated';
  end if;

  if not exists (
    select 1
    from public.group_members gm
    where gm.group_id = p_group_id
      and gm.user_id = v_actor
      and gm.is_active = true
  ) then
    raise exception 'User is not a member of this group';
  end if;

  select *
  into v_existing
  from public.monthly_selections ms
  where ms.group_id = p_group_id
    and ms.year = p_year
    and ms.month = p_month
  for update;

  if found then
    select coalesce(mma.status, 'available')
    into v_existing_status
    from public.profiles p
    left join public.member_monthly_availability mma
      on mma.group_id = p_group_id
     and mma.user_id = v_existing.selected_user_id
     and mma.year = p_year
     and mma.month = p_month
    where p.id = v_existing.selected_user_id;

    if v_existing_status = 'available' then
      raise exception 'Monthly selection already exists';
    end if;
  end if;

  select candidate.user_id
  into v_selected
  from (
    select gm.user_id
    from public.group_members gm
    left join public.member_monthly_availability mma
      on mma.group_id = gm.group_id
     and mma.user_id = gm.user_id
     and mma.year = p_year
     and mma.month = p_month
    where gm.group_id = p_group_id
      and gm.is_active = true
      and coalesce(mma.status, 'available') = 'available'
      and (
        v_existing.id is null
        or gm.user_id <> v_existing.selected_user_id
      )
    order by random()
    limit 1
  ) candidate;

  if v_selected is null then
    raise exception 'No available members for this month';
  end if;

  if v_existing.id is null then
    insert into public.monthly_selections (
      group_id,
      year,
      month,
      selected_user_id,
      selection_source,
      replaced_user_id
    )
    values (
      p_group_id,
      p_year,
      p_month,
      v_selected,
      'initial',
      null
    )
    returning * into v_existing;
  else
    update public.monthly_selections
    set selected_user_id = v_selected,
        selected_at = now(),
        selection_source = 'replacement',
        replaced_user_id = v_existing.selected_user_id
    where id = v_existing.id
    returning * into v_existing;
  end if;

  return v_existing;
end;
$$;

create or replace view public.yearly_restaurant_rankings as
select
  rv.group_id,
  rv.year,
  r.id as restaurant_id,
  r.name as restaurant_name,
  round(avg(rev.rating)::numeric, 2) as avg_rating,
  count(rev.id) as reviews_count,
  count(distinct rv.id) as visits_count
from public.restaurant_visits rv
join public.restaurants r on r.id = rv.restaurant_id
left join public.reviews rev on rev.visit_id = rv.id
group by rv.group_id, rv.year, r.id, r.name;

create or replace function public.is_group_member(p_group_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.group_members gm
    where gm.group_id = p_group_id
      and gm.user_id = auth.uid()
      and gm.is_active = true
  );
$$;

alter table public.profiles enable row level security;
alter table public.groups enable row level security;
alter table public.group_members enable row level security;
alter table public.member_monthly_availability enable row level security;
alter table public.monthly_selections enable row level security;
alter table public.restaurant_visits enable row level security;
alter table public.reviews enable row level security;
alter table public.restaurants enable row level security;

create policy "profiles_select_own_or_shared_group"
on public.profiles
for select
to authenticated
using (
  id = auth.uid()
  or exists (
    select 1
    from public.group_members gm_self
    join public.group_members gm_other on gm_other.group_id = gm_self.group_id
    where gm_self.user_id = auth.uid()
      and gm_self.is_active = true
      and gm_other.user_id = profiles.id
      and gm_other.is_active = true
  )
);

create policy "profiles_update_self"
on public.profiles
for update
to authenticated
using (id = auth.uid())
with check (id = auth.uid());

create policy "groups_select_member"
on public.groups
for select
to authenticated
using (public.is_group_member(id));

create policy "group_members_select_member"
on public.group_members
for select
to authenticated
using (public.is_group_member(group_id));

create policy "availability_select_member"
on public.member_monthly_availability
for select
to authenticated
using (public.is_group_member(group_id));

create policy "availability_upsert_self"
on public.member_monthly_availability
for insert
to authenticated
with check (public.is_group_member(group_id) and user_id = auth.uid());

create policy "availability_update_self"
on public.member_monthly_availability
for update
to authenticated
using (public.is_group_member(group_id) and user_id = auth.uid())
with check (public.is_group_member(group_id) and user_id = auth.uid());

create policy "selections_select_member"
on public.monthly_selections
for select
to authenticated
using (public.is_group_member(group_id));

create policy "visits_select_member"
on public.restaurant_visits
for select
to authenticated
using (public.is_group_member(group_id));

create policy "visits_insert_member"
on public.restaurant_visits
for insert
to authenticated
with check (public.is_group_member(group_id));

create policy "reviews_select_member"
on public.reviews
for select
to authenticated
using (
  exists (
    select 1
    from public.restaurant_visits rv
    where rv.id = reviews.visit_id
      and public.is_group_member(rv.group_id)
  )
);

create policy "reviews_insert_self"
on public.reviews
for insert
to authenticated
with check (
  user_id = auth.uid()
  and exists (
    select 1
    from public.restaurant_visits rv
    where rv.id = reviews.visit_id
      and public.is_group_member(rv.group_id)
  )
);

create policy "reviews_update_self"
on public.reviews
for update
to authenticated
using (user_id = auth.uid())
with check (user_id = auth.uid());

create policy "restaurants_select_authenticated"
on public.restaurants
for select
to authenticated
using (true);
