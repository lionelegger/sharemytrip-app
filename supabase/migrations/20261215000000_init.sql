-- Share My Trip — initial schema (PostgreSQL / Supabase)
--
-- Adapted from the 2016 CakePHP/MySQL schema:
--   users -> profiles (sign-in itself is handled by Supabase Auth)
--   trips_users -> trip_members, actions_users -> action_participants
--   categories/types/methods keep their rows but use text keys, so the app
--   translates their labels (i18n) instead of storing English names.
--   transfers is new: it records refunds between members.
-- Amounts are integers in minor units (cents) to avoid rounding drift.

-- ---------------------------------------------------------------------------
-- Reference data
-- ---------------------------------------------------------------------------

create table public.categories (
  key text primary key,
  sort_order int not null default 0
);

create table public.action_types (
  key text primary key,
  category_key text not null references public.categories (key),
  sort_order int not null default 0
);

create table public.payment_methods (
  key text primary key,
  sort_order int not null default 0
);

insert into public.categories (key, sort_order) values
  ('travel', 1), ('lodging', 2), ('activity', 3), ('other', 4);

insert into public.action_types (key, category_key, sort_order) values
  ('plane', 'travel', 1), ('train', 'travel', 2), ('taxi', 'travel', 3),
  ('car', 'travel', 4), ('bus', 'travel', 5), ('boat', 'travel', 6),
  ('bicycle', 'travel', 7), ('foot', 'travel', 8), ('travel', 'travel', 9),
  ('hotel', 'lodging', 1), ('bnb', 'lodging', 2), ('camping', 'lodging', 3),
  ('lodging', 'lodging', 4),
  ('restaurant', 'activity', 1), ('drinks', 'activity', 2),
  ('shopping', 'activity', 3), ('museum', 'activity', 4), ('tour', 'activity', 5),
  ('concert', 'activity', 6), ('activity', 'activity', 7),
  ('bank', 'other', 1), ('atm', 'other', 2), ('other', 'other', 3);

insert into public.payment_methods (key, sort_order) values
  ('cash', 1), ('bank_transfer', 2), ('credit_card', 3), ('atm', 4), ('paypal', 5);

-- ---------------------------------------------------------------------------
-- Users, trips and members
-- ---------------------------------------------------------------------------

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  -- Copied from auth.users so travel companions can see who is who.
  email text,
  first_name text not null default '',
  last_name text,
  avatar_url text,
  locale text not null default 'en',
  created_at timestamptz not null default now()
);

create table public.trips (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  owner_id uuid not null references public.profiles (id),
  currency char(3) not null default 'EUR',
  date_start date,
  date_end date,
  created_at timestamptz not null default now()
);

create table public.trip_members (
  trip_id uuid not null references public.trips (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (trip_id, user_id)
);

-- ---------------------------------------------------------------------------
-- Actions (trip events), participants and payments
-- ---------------------------------------------------------------------------

create table public.actions (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips (id) on delete cascade,
  type_key text not null references public.action_types (key),
  owner_id uuid not null references public.profiles (id),
  name text not null,
  company text,
  reservation text,
  identifier text,
  note text,
  -- Price in `currency`; null = not priced yet.
  price bigint check (price >= 0),
  currency char(3),
  -- Rate to the trip currency at the time of entry (1 when same currency).
  rate_to_trip numeric(18, 8) not null default 1,
  start_name text,
  start_at timestamptz,
  start_lat double precision,
  start_lng double precision,
  end_name text,
  end_at timestamptz,
  end_lat double precision,
  end_lng double precision,
  private boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index actions_trip_id_idx on public.actions (trip_id);

create table public.action_participants (
  action_id uuid not null references public.actions (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  primary key (action_id, user_id)
);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  action_id uuid not null references public.actions (id) on delete cascade,
  user_id uuid not null references public.profiles (id),
  method_key text references public.payment_methods (key),
  amount bigint not null check (amount > 0),
  currency char(3),
  rate_to_trip numeric(18, 8) not null default 1,
  paid_at timestamptz,
  created_at timestamptz not null default now()
);

create index payments_action_id_idx on public.payments (action_id);

-- Refunds between members ("who refunds whom"), in the trip currency.
create table public.transfers (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips (id) on delete cascade,
  from_id uuid not null references public.profiles (id),
  to_id uuid not null references public.profiles (id),
  amount bigint not null check (amount > 0),
  note text,
  created_at timestamptz not null default now(),
  check (from_id <> to_id)
);

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------

-- security definer avoids policy recursion on trip_members.
create function public.is_trip_member(p_trip_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.trip_members
    where trip_id = p_trip_id and user_id = auth.uid()
  );
$$;

create function public.is_trip_owner(p_trip_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.trips
    where id = p_trip_id and owner_id = auth.uid()
  );
$$;

-- A private action is visible only to its owner and its participants.
create function public.can_see_action(p_action_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.actions a
    where a.id = p_action_id
      and public.is_trip_member(a.trip_id)
      and (
        not a.private
        or a.owner_id = auth.uid()
        or exists (
          select 1 from public.action_participants ap
          where ap.action_id = a.id and ap.user_id = auth.uid()
        )
      )
  );
$$;

-- New sign-ups get a profile.
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, first_name)
  values (new.id, new.email, coalesce(new.raw_user_meta_data ->> 'first_name', ''));
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- The trip owner is always a member.
create function public.add_owner_as_member()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.trip_members (trip_id, user_id) values (new.id, new.owner_id);
  return new;
end;
$$;

create trigger on_trip_created
  after insert on public.trips
  for each row execute function public.add_owner_as_member();

-- The trip owner adds a member by email. Returns false when nobody has
-- signed up with that email yet (invite links will cover that case later).
create function public.add_trip_member_by_email(p_trip_id uuid, p_email text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid;
begin
  if not public.is_trip_owner(p_trip_id) then
    raise exception 'Only the trip owner can add members';
  end if;
  select id into v_user_id from public.profiles
  where lower(email) = lower(trim(p_email));
  if v_user_id is null then
    return false;
  end if;
  insert into public.trip_members (trip_id, user_id)
  values (p_trip_id, v_user_id)
  on conflict do nothing;
  return true;
end;
$$;

revoke execute on function public.add_trip_member_by_email(uuid, text) from public, anon;
grant execute on function public.add_trip_member_by_email(uuid, text) to authenticated;

-- ---------------------------------------------------------------------------
-- Row level security
-- Rules from the user tests: only the trip owner edits or deletes the trip and
-- manages members; only the action owner deletes an action; any member can
-- add actions and payments; private actions stay private.
-- ---------------------------------------------------------------------------

alter table public.categories enable row level security;
alter table public.action_types enable row level security;
alter table public.payment_methods enable row level security;
alter table public.profiles enable row level security;
alter table public.trips enable row level security;
alter table public.trip_members enable row level security;
alter table public.actions enable row level security;
alter table public.action_participants enable row level security;
alter table public.payments enable row level security;
alter table public.transfers enable row level security;

create policy "reference data is readable" on public.categories for select using (true);
create policy "reference data is readable" on public.action_types for select using (true);
create policy "reference data is readable" on public.payment_methods for select using (true);

create policy "see own profile and travel companions" on public.profiles for select
  using (
    id = auth.uid()
    or exists (
      select 1 from public.trip_members mine
      join public.trip_members theirs on theirs.trip_id = mine.trip_id
      where mine.user_id = auth.uid() and theirs.user_id = profiles.id
    )
  );
create policy "edit own profile" on public.profiles for update
  using (id = auth.uid()) with check (id = auth.uid());

create policy "members see trip" on public.trips for select
  using (owner_id = auth.uid() or public.is_trip_member(id));
create policy "create own trip" on public.trips for insert
  with check (owner_id = auth.uid());
create policy "owner edits trip" on public.trips for update
  using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy "owner deletes trip" on public.trips for delete
  using (owner_id = auth.uid());

create policy "members see members" on public.trip_members for select
  using (public.is_trip_member(trip_id));
create policy "owner adds members" on public.trip_members for insert
  with check (public.is_trip_owner(trip_id));
create policy "owner removes members, members leave" on public.trip_members for delete
  using (public.is_trip_owner(trip_id) or user_id = auth.uid());

create policy "members see actions" on public.actions for select
  using (public.can_see_action(id));
create policy "members add actions" on public.actions for insert
  with check (public.is_trip_member(trip_id) and owner_id = auth.uid());
create policy "members edit visible actions" on public.actions for update
  using (public.can_see_action(id)) with check (public.is_trip_member(trip_id));
create policy "owner deletes action" on public.actions for delete
  using (owner_id = auth.uid());

create policy "see participants" on public.action_participants for select
  using (public.can_see_action(action_id));
create policy "join or add participants" on public.action_participants for insert
  with check (public.can_see_action(action_id));
create policy "leave or remove participants" on public.action_participants for delete
  using (public.can_see_action(action_id));

create policy "see payments" on public.payments for select
  using (public.can_see_action(action_id));
create policy "add payments" on public.payments for insert
  with check (public.can_see_action(action_id));
create policy "edit payments" on public.payments for update
  using (public.can_see_action(action_id)) with check (public.can_see_action(action_id));
create policy "delete payments" on public.payments for delete
  using (public.can_see_action(action_id));

create policy "members see transfers" on public.transfers for select
  using (public.is_trip_member(trip_id));
create policy "members record transfers" on public.transfers for insert
  with check (public.is_trip_member(trip_id));
create policy "sender or receiver deletes transfer" on public.transfers for delete
  using (from_id = auth.uid() or to_id = auth.uid());
