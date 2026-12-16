import { randomUUID } from 'expo-crypto';

import type { Transfer, TripAction } from '@/domain/budget';

import { supabase } from './supabase';

/** A trip event, as stored. Amounts in cents of `currency`. */
export type ActionRecord = {
  id: string;
  trip_id: string;
  type_key: string;
  owner_id: string;
  name: string;
  company: string | null;
  reservation: string | null;
  note: string | null;
  price: number | null;
  currency: string | null;
  rate_to_trip: number;
  start_name: string | null;
  start_at: string | null;
  start_lat: number | null;
  start_lng: number | null;
  end_name: string | null;
  end_at: string | null;
  end_lat: number | null;
  end_lng: number | null;
  participantIds: string[];
  payments: PaymentRecord[];
};

export type PaymentRecord = {
  id: string;
  user_id: string;
  amount: number;
  method_key: string | null;
  /** The payment's own currency; null means the event's. */
  currency: string | null;
  rate_to_trip: number;
  paid_at: string | null;
};

export type ActionInput = Omit<ActionRecord, 'id' | 'owner_id' | 'participantIds' | 'payments'>;

const ACTION_COLUMNS = `
  id, trip_id, type_key, owner_id, name, company, reservation, note,
  price, currency, rate_to_trip, start_name, start_at, start_lat, start_lng,
  end_name, end_at, end_lat, end_lng,
  action_participants ( user_id ),
  payments ( id, user_id, amount, method_key, currency, rate_to_trip, paid_at )
`;

type ActionRow = Omit<ActionRecord, 'participantIds' | 'payments'> & {
  action_participants: { user_id: string }[];
  payments: PaymentRecord[];
};

function check<T>(result: { data: T | null; error: { message: string } | null }): T {
  if (result.error) throw new Error(result.error.message);
  return result.data as T;
}

function fromRow(row: ActionRow): ActionRecord {
  const { action_participants, payments, ...rest } = row;
  return {
    ...rest,
    price: rest.price === null ? null : Number(rest.price),
    rate_to_trip: Number(rest.rate_to_trip),
    participantIds: action_participants.map((p) => p.user_id),
    payments: payments.map((p) => ({
      ...p,
      amount: Number(p.amount),
      rate_to_trip: Number(p.rate_to_trip),
    })),
  };
}

export async function listActions(tripId: string): Promise<ActionRecord[]> {
  const rows = check(
    await supabase
      .from('actions')
      .select(ACTION_COLUMNS)
      .eq('trip_id', tripId)
      .order('start_at', { ascending: true, nullsFirst: false })
      .order('created_at', { ascending: true }),
  ) as unknown as ActionRow[];
  return rows.map(fromRow);
}

export async function getAction(id: string): Promise<ActionRecord | null> {
  const row = check(
    await supabase.from('actions').select(ACTION_COLUMNS).eq('id', id).maybeSingle(),
  ) as unknown as ActionRow | null;
  return row ? fromRow(row) : null;
}

/**
 * Creates an action and its participants. The id is made here rather than
 * read back from the insert, so creating never depends on reading it back.
 */
export async function createAction(
  input: ActionInput,
  ownerId: string,
  participantIds: string[],
): Promise<string> {
  const id = randomUUID();
  check(await supabase.from('actions').insert({ ...input, id, owner_id: ownerId }));
  await setParticipants(id, [], participantIds);
  return id;
}

export async function updateAction(
  id: string,
  input: ActionInput,
  before: string[],
  participantIds: string[],
): Promise<void> {
  check(
    await supabase
      .from('actions')
      .update({ ...input, updated_at: new Date().toISOString() })
      .eq('id', id),
  );
  await setParticipants(id, before, participantIds);
}

async function setParticipants(actionId: string, before: string[], after: string[]) {
  const added = after.filter((u) => !before.includes(u));
  const removed = before.filter((u) => !after.includes(u));
  if (added.length) {
    check(
      await supabase
        .from('action_participants')
        .insert(added.map((user_id) => ({ action_id: actionId, user_id }))),
    );
  }
  if (removed.length) {
    check(
      await supabase
        .from('action_participants')
        .delete()
        .eq('action_id', actionId)
        .in('user_id', removed),
    );
  }
}

export async function deleteAction(id: string): Promise<void> {
  const deleted = check(await supabase.from('actions').delete().eq('id', id).select('id'));
  // Row level security turns a forbidden delete into "0 rows", not an error.
  if (deleted.length === 0) throw new Error('not_allowed');
}

export async function addPayment(input: {
  actionId: string;
  userId: string;
  amount: number;
  methodKey: string | null;
  currency: string | null;
  rateToTrip: number;
}): Promise<void> {
  check(
    await supabase.from('payments').insert({
      action_id: input.actionId,
      user_id: input.userId,
      amount: input.amount,
      method_key: input.methodKey,
      currency: input.currency,
      rate_to_trip: input.rateToTrip,
      paid_at: new Date().toISOString(),
    }),
  );
}

export async function deletePayment(id: string): Promise<void> {
  check(await supabase.from('payments').delete().eq('id', id));
}

/** Converts stored actions to the budget engine's shape (trip currency, cents). */
export function toBudgetActions(actions: ActionRecord[]): TripAction[] {
  return actions.map((a) => ({
    id: a.id,
    name: a.name,
    price: a.price === null ? null : Math.round(a.price * a.rate_to_trip),
    participantIds: a.participantIds,
    payments: a.payments.map((p) => ({
      id: p.id,
      memberId: p.user_id,
      amount: Math.round(p.amount * p.rate_to_trip),
    })),
  }));
}

export async function listTransfers(tripId: string): Promise<Transfer[]> {
  const rows = check(
    await supabase.from('transfers').select('id, from_id, to_id, amount').eq('trip_id', tripId),
  ) as { id: string; from_id: string; to_id: string; amount: number }[];
  return rows.map((r) => ({
    id: r.id,
    fromId: r.from_id,
    toId: r.to_id,
    amount: Number(r.amount),
  }));
}

export async function recordTransfer(tripId: string, fromId: string, toId: string, amount: number) {
  check(
    await supabase
      .from('transfers')
      .insert({ trip_id: tripId, from_id: fromId, to_id: toId, amount }),
  );
}
