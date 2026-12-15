-- Avatars from the original app: each traveller picks one of the 20 drawings
-- (assets/avatars/avatar-1.png … avatar-20.png). Null shows their initial.
alter table public.profiles
  add column avatar smallint check (avatar between 1 and 20);
