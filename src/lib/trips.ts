import type { TripAction } from '@/domain/budget';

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
};

const TRIP_COLUMNS = 'id, name, owner_id, currency, date_start, date_end';

function check<T>(result: { data: T | null; error: { message: string } | null }): T {
  if (result.error) throw new Error(result.error.message);
  return result.data as T;
}

export async function listTrips(): Promise<Trip[]> {
  return check(
    await supabase
      .from('trips')
      .select(TRIP_COLUMNS)
      .order('date_start', { ascending: false, nullsFirst: true }),
  );
}

export async function createTrip(input: { name: string; currency: string; ownerId: string }): Promise<Trip> {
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
    await supabase
      .from('trip_members')
      .select('user_id, profiles ( first_name, email )')
      .eq('trip_id', tripId),
  ) as unknown as { user_id: string; profiles: { first_name: string; email: string | null } | null }[];
  return rows.map((r) => ({
    user_id: r.user_id,
    first_name: r.profiles?.first_name ?? '',
    email: r.profiles?.email ?? null,
  }));
}

/** Returns false when nobody has signed up with that email yet. */
export async function addMemberByEmail(tripId: string, email: string): Promise<boolean> {
  return check(
    await supabase.rpc('add_trip_member_by_email', { p_trip_id: tripId, p_email: email }),
  );
}

type ActionRow = {
  id: string;
  name: string;
  price: number | null;
  rate_to_trip: number;
  action_participants: { user_id: string }[];
  payments: { id: string; user_id: string; amount: number; rate_to_trip: number }[];
};

/** Loads a trip's actions in the shape the budget engine expects (trip currency, cents). */
export async function listBudgetActions(tripId: string): Promise<TripAction[]> {
  const rows = check(
    await supabase
      .from('actions')
      .select(
        'id, name, price, rate_to_trip, action_participants ( user_id ), payments ( id, user_id, amount, rate_to_trip )',
      )
      .eq('trip_id', tripId),
  ) as unknown as ActionRow[];
  return rows.map((a) => ({
    id: a.id,
    name: a.name,
    price: a.price === null ? null : Math.round(Number(a.price) * Number(a.rate_to_trip)),
    participantIds: a.action_participants.map((p) => p.user_id),
    payments: a.payments.map((p) => ({
      id: p.id,
      memberId: p.user_id,
      amount: Math.round(Number(p.amount) * Number(p.rate_to_trip)),
    })),
  }));
}
