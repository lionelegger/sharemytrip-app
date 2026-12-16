-- Every traveller sees every event of the trip: the Plan is the group's
-- shared itinerary, and each person can filter it down to their own events
-- in the app. The "private" flag goes.

create or replace function public.can_see_action(p_action_id uuid)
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
  );
$$;

alter table public.actions drop column private;
