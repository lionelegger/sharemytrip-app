import { supabase } from './supabase';

export type Trip = {
  id: string;
  name: string;
  owner_id: string;
  currency: string;
  date_start: string | null;
  date_end: string | null;
};

export type Member = {
  user_id: string;
  first_name: string;
  email: string | null;
  avatar: number | null;
};

/** A trip with its travellers, for the trip list. */
export type TripWithMembers = Trip & { members: Member[] };

type MemberRow = {
  user_id: string;
  profiles: { first_name: string; email: string | null; avatar: number | null } | null;
};

const MEMBER_COLUMNS = 'user_id, profiles ( first_name, email, avatar )';

function toMember(r: MemberRow): Member {
  return {
    user_id: r.user_id,
    first_name: r.profiles?.first_name ?? '',
    email: r.profiles?.email ?? null,
    avatar: r.profiles?.avatar ?? null,
  };
}

const TRIP_COLUMNS = 'id, name, owner_id, currency, date_start, date_end';

function check<T>(result: { data: T | null; error: { message: string } | null }): T {
  if (result.error) throw new Error(result.error.message);
  return result.data as T;
}

export async function listTrips(): Promise<TripWithMembers[]> {
  const rows = check(
    await supabase
      .from('trips')
      .select(`${TRIP_COLUMNS}, trip_members ( ${MEMBER_COLUMNS} )`)
      .order('date_start', { ascending: false, nullsFirst: true }),
  ) as unknown as (Trip & { trip_members: MemberRow[] })[];
  return rows.map(({ trip_members, ...trip }) => ({
    ...trip,
    members: trip_members.map(toMember),
  }));
}

export async function createTrip(input: {
  name: string;
  currency: string;
  ownerId: string;
}): Promise<Trip> {
  return check(
    await supabase
      .from('trips')
      .insert({ name: input.name, currency: input.currency, owner_id: input.ownerId })
      .select(TRIP_COLUMNS)
      .single(),
  );
}

/** Returns null when the trip does not exist or is not shared with the user. */
export async function getTrip(id: string): Promise<Trip | null> {
  return check(await supabase.from('trips').select(TRIP_COLUMNS).eq('id', id).maybeSingle());
}

export async function listMembers(tripId: string): Promise<Member[]> {
  const rows = check(
    await supabase.from('trip_members').select(MEMBER_COLUMNS).eq('trip_id', tripId),
  ) as unknown as MemberRow[];
  return rows.map(toMember);
}

/** Returns false when nobody has signed up with that email yet. */
export async function addMemberByEmail(tripId: string, email: string): Promise<boolean> {
  return check(
    await supabase.rpc('add_trip_member_by_email', { p_trip_id: tripId, p_email: email }),
  );
}
