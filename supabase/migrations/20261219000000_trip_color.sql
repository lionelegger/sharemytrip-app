-- Each trip gets a colour, chosen in its settings, for its card on the trips
-- page. Existing trips keep the original blue.

alter table public.trips
  add column color text not null default '#337ab7'
  check (color ~ '^#[0-9a-f]{6}$');
