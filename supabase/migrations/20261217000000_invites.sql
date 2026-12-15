-- Invite links: the trip owner shares a link; whoever opens it while signed in
-- (or after signing up) joins the trip. Links expire after 30 days and the
-- owner can withdraw them.

create table public.trip_invites (
  token uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips (id) on delete cascade,
  created_by uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '30 days'
);

alter table public.trip_invites enable row level security;

create policy "owner sees invites" on public.trip_invites for select
  using (public.is_trip_owner(trip_id));
create policy "owner creates invites" on public.trip_invites for insert
  with check (public.is_trip_owner(trip_id) and created_by = auth.uid());
create policy "owner withdraws invites" on public.trip_invites for delete
  using (public.is_trip_owner(trip_id));

-- What an invite is for, shown before joining. Knowing the token is the
-- permission, so it works for anyone signed in, member or not.
create function public.get_trip_invite(p_token uuid)
returns table (trip_id uuid, trip_name text, invited_by text, already_member boolean)
language sql
stable
security definer
set search_path = ''
as $$
  select t.id, t.name, p.first_name, public.is_trip_member(t.id)
  from public.trip_invites i
  join public.trips t on t.id = i.trip_id
  join public.profiles p on p.id = i.created_by
  where i.token = p_token and i.expires_at > now();
$$;

-- Joins the trip of a valid invite. Returns the trip id, or null when the
-- link is unknown or expired.
create function public.accept_trip_invite(p_token uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_trip_id uuid;
begin
  if auth.uid() is null then
    raise exception 'not_signed_in';
  end if;
  select trip_id into v_trip_id from public.trip_invites
  where token = p_token and expires_at > now();
  if v_trip_id is null then
    return null;
  end if;
  insert into public.trip_members (trip_id, user_id)
  values (v_trip_id, auth.uid())
  on conflict do nothing;
  return v_trip_id;
end;
$$;

-- The owner removes a traveller who has no part in the accounts yet:
-- no event shared, no payment, no refund. Returns 'removed' or 'in_use'.
create function public.remove_trip_member(p_trip_id uuid, p_user_id uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_trip_owner(p_trip_id) then
    raise exception 'Only the trip owner can remove members';
  end if;
  if exists (select 1 from public.trips where id = p_trip_id and owner_id = p_user_id) then
    raise exception 'The trip owner cannot be removed';
  end if;
  if exists (
       select 1 from public.action_participants ap
       join public.actions a on a.id = ap.action_id
       where a.trip_id = p_trip_id and ap.user_id = p_user_id)
     or exists (
       select 1 from public.payments pa
       join public.actions a on a.id = pa.action_id
       where a.trip_id = p_trip_id and pa.user_id = p_user_id)
     or exists (
       select 1 from public.transfers tr
       where tr.trip_id = p_trip_id and p_user_id in (tr.from_id, tr.to_id))
     or exists (
       select 1 from public.actions a
       where a.trip_id = p_trip_id and a.owner_id = p_user_id)
  then
    return 'in_use';
  end if;
  delete from public.trip_members where trip_id = p_trip_id and user_id = p_user_id;
  return 'removed';
end;
$$;

revoke execute on function public.get_trip_invite(uuid) from public, anon;
revoke execute on function public.accept_trip_invite(uuid) from public, anon;
revoke execute on function public.remove_trip_member(uuid, uuid) from public, anon;
grant execute on function public.get_trip_invite(uuid) to authenticated;
grant execute on function public.accept_trip_invite(uuid) to authenticated;
grant execute on function public.remove_trip_member(uuid, uuid) to authenticated;
