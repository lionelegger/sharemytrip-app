/**
 * Share My Trip — cost-sharing engine.
 *
 * Pure functions, no I/O: easy to test and identical on iOS, Android and web.
 *
 * All amounts are integers in minor units (cents) of the trip currency, so
 * sums never drift. Converting a foreign-currency price or payment into the
 * trip currency happens before data reaches this module.
 */

export type MemberId = string;

export type Payment = {
  id: string;
  /** Who paid. Does not have to be a participant of the action. */
  memberId: MemberId;
  amount: number;
};

export type TripAction = {
  id: string;
  name: string;
  /** null = not priced yet (only name and type are required). */
  price: number | null;
  /** Members who share the cost of this action. */
  participantIds: MemberId[];
  payments: Payment[];
};

/** A refund or other money given directly from one member to another. */
export type Transfer = {
  id: string;
  fromId: MemberId;
  toId: MemberId;
  amount: number;
};

export type PaymentStatus =
  'not_priced' | 'nothing_paid' | 'partially_paid' | 'all_paid' | 'overpaid';

export function sumPayments(action: TripAction): number {
  return action.payments.reduce((total, p) => total + p.amount, 0);
}

/** The five colour-coded statuses of the original app. */
export function paymentStatus(action: TripAction): PaymentStatus {
  if (action.price === null) return 'not_priced';
  const paid = sumPayments(action);
  if (paid === 0 && action.price > 0) return 'nothing_paid';
  if (paid < action.price) return 'partially_paid';
  if (paid === action.price) return 'all_paid';
  return 'overpaid';
}

/**
 * Splits an amount evenly. Leftover cents go one each to the first members in
 * id order, so the result is deterministic and always sums to `amount`.
 */
export function splitEvenly(amount: number, memberIds: MemberId[]): Map<MemberId, number> {
  const shares = new Map<MemberId, number>();
  const ids = [...new Set(memberIds)].sort();
  if (ids.length === 0) return shares;
  const base = Math.floor(amount / ids.length);
  let remainder = amount - base * ids.length;
  for (const id of ids) {
    shares.set(id, base + (remainder > 0 ? 1 : 0));
    if (remainder > 0) remainder--;
  }
  return shares;
}

export type MemberBalance = {
  memberId: MemberId;
  /** Paid to vendors (payments on actions). */
  paid: number;
  /** This member's part of the cost of the actions they take part in. */
  share: number;
  /** Net of transfers: received minus sent. */
  transfersNet: number;
  /**
   * What the member still has to pay: share - paid + transfersNet.
   * Negative means others owe them money.
   */
  stillToPay: number;
};

export type TripBudget = {
  members: MemberBalance[];
  /** Sum of all priced actions. */
  totalPrice: number;
  /** Sum of all payments to vendors. */
  totalPaid: number;
  /** Still owed to vendors: totalPrice - totalPaid. */
  stillToPayToVendors: number;
  /** Price of actions that have no participant, so nobody's share. */
  unassigned: number;
};

export function computeBudget(
  memberIds: MemberId[],
  actions: TripAction[],
  transfers: Transfer[] = [],
): TripBudget {
  const balances = new Map<MemberId, MemberBalance>();
  const get = (id: MemberId) => {
    let b = balances.get(id);
    if (!b) {
      b = { memberId: id, paid: 0, share: 0, transfersNet: 0, stillToPay: 0 };
      balances.set(id, b);
    }
    return b;
  };
  memberIds.forEach(get);

  let totalPrice = 0;
  let totalPaid = 0;
  let unassigned = 0;

  for (const action of actions) {
    for (const p of action.payments) {
      get(p.memberId).paid += p.amount;
      totalPaid += p.amount;
    }
    if (action.price === null) continue;
    totalPrice += action.price;
    if (action.participantIds.length === 0) {
      unassigned += action.price;
      continue;
    }
    for (const [id, share] of splitEvenly(action.price, action.participantIds)) {
      get(id).share += share;
    }
  }

  for (const t of transfers) {
    get(t.fromId).transfersNet -= t.amount;
    get(t.toId).transfersNet += t.amount;
  }

  for (const b of balances.values()) {
    b.stillToPay = b.share - b.paid + b.transfersNet;
  }

  return {
    members: [...balances.values()],
    totalPrice,
    totalPaid,
    stillToPayToVendors: totalPrice - totalPaid,
    unassigned,
  };
}

/** `toId === null` means the money goes to vendors (what's left to pay). */
export type Settlement = { fromId: MemberId; toId: MemberId | null; amount: number };

/**
 * Who should refund whom: a short list of transfers that brings every member's
 * stillToPay to zero. Members who owe money first pay back the members who
 * paid too much; what is left is owed to vendors.
 *
 * Greedy largest-first matching: at most (members - 1) transfers between
 * members, which is what people expect from a travel-expense app.
 */
export function settle(budget: TripBudget): Settlement[] {
  const debtors = budget.members
    .filter((m) => m.stillToPay > 0)
    .map((m) => ({ id: m.memberId, left: m.stillToPay }))
    .sort((a, b) => b.left - a.left || a.id.localeCompare(b.id));
  const creditors = budget.members
    .filter((m) => m.stillToPay < 0)
    .map((m) => ({ id: m.memberId, left: -m.stillToPay }))
    .sort((a, b) => b.left - a.left || a.id.localeCompare(b.id));

  const result: Settlement[] = [];
  let c = 0;
  for (const debtor of debtors) {
    while (debtor.left > 0 && c < creditors.length) {
      const creditor = creditors[c];
      const amount = Math.min(debtor.left, creditor.left);
      result.push({ fromId: debtor.id, toId: creditor.id, amount });
      debtor.left -= amount;
      creditor.left -= amount;
      if (creditor.left === 0) c++;
    }
    if (debtor.left > 0) {
      result.push({ fromId: debtor.id, toId: null, amount: debtor.left });
    }
  }
  return result;
}

/**
 * Colour of a traveller's "still to pay" pill, as in the original budget table:
 * overpaid (others owe them), settled, nothing paid yet, or partly paid.
 */
export function balanceStatus(balance: MemberBalance): PaymentStatus {
  if (balance.stillToPay < 0) return 'overpaid';
  if (balance.stillToPay === 0) return 'all_paid';
  return balance.paid + Math.max(0, -balance.transfersNet) === 0
    ? 'nothing_paid'
    : 'partially_paid';
}
