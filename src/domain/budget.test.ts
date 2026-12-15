import { describe, expect, it } from 'vitest';

import {
  balanceStatus,
  computeBudget,
  paymentStatus,
  settle,
  splitEvenly,
  type TripAction,
} from './budget';

const eur = (n: number) => n * 100;

/** A Toto / Tata / Titi trip, in the spirit of the original presentation's budget page. */
function presentationTrip(): TripAction[] {
  return [
    {
      id: 'flight',
      name: 'Flight to Bangkok',
      price: eur(2400),
      participantIds: ['toto', 'tata'],
      payments: [
        { id: 'p1', memberId: 'toto', amount: eur(1600) },
        { id: 'p2', memberId: 'toto', amount: eur(800) },
      ],
    },
    {
      id: 'hotel',
      name: '2 nights Hotel',
      price: eur(800),
      participantIds: ['toto', 'tata'],
      payments: [{ id: 'p3', memberId: 'tata', amount: eur(800) }],
    },
    {
      id: 'museum',
      name: 'Museum',
      price: eur(600),
      participantIds: ['toto', 'tata', 'titi'],
      payments: [{ id: 'p4', memberId: 'toto', amount: eur(400) }],
    },
    {
      id: 'shoes',
      name: 'Another pair of shoes',
      price: null,
      participantIds: ['toto'],
      payments: [],
    },
  ];
}

describe('paymentStatus', () => {
  const base = { id: 'a', name: 'a', participantIds: ['x'] };
  it('covers the five statuses', () => {
    expect(paymentStatus({ ...base, price: null, payments: [] })).toBe('not_priced');
    expect(paymentStatus({ ...base, price: 100, payments: [] })).toBe('nothing_paid');
    expect(
      paymentStatus({ ...base, price: 100, payments: [{ id: 'p', memberId: 'x', amount: 40 }] }),
    ).toBe('partially_paid');
    expect(
      paymentStatus({ ...base, price: 100, payments: [{ id: 'p', memberId: 'x', amount: 100 }] }),
    ).toBe('all_paid');
    expect(
      paymentStatus({ ...base, price: 100, payments: [{ id: 'p', memberId: 'x', amount: 120 }] }),
    ).toBe('overpaid');
  });
});

describe('splitEvenly', () => {
  it('never loses a cent', () => {
    const shares = splitEvenly(1000, ['c', 'a', 'b']);
    expect([...shares.values()].reduce((s, v) => s + v, 0)).toBe(1000);
    expect(shares.get('a')).toBe(334);
    expect(shares.get('b')).toBe(333);
    expect(shares.get('c')).toBe(333);
  });

  it('ignores duplicate participants', () => {
    expect(splitEvenly(100, ['a', 'a', 'b']).get('a')).toBe(50);
  });
});

describe('computeBudget', () => {
  it('matches the presentation example', () => {
    const budget = computeBudget(['toto', 'tata', 'titi'], presentationTrip());
    const byId = Object.fromEntries(budget.members.map((m) => [m.memberId, m]));

    // Toto: share 1200 + 400 + 200 = 1800, paid 2800
    expect(byId.toto).toMatchObject({ paid: eur(2800), share: eur(1800), stillToPay: eur(-1000) });
    expect(byId.tata).toMatchObject({ paid: eur(800), share: eur(1800), stillToPay: eur(1000) });
    expect(byId.titi).toMatchObject({ paid: 0, share: eur(200), stillToPay: eur(200) });
    expect(budget.totalPrice).toBe(eur(3800));
    expect(budget.totalPaid).toBe(eur(3600));
    expect(budget.stillToPayToVendors).toBe(eur(200));
  });

  it('applies refunds between members', () => {
    const budget = computeBudget(['toto', 'tata', 'titi'], presentationTrip(), [
      { id: 't1', fromId: 'tata', toId: 'toto', amount: eur(1000) },
    ]);
    const byId = Object.fromEntries(budget.members.map((m) => [m.memberId, m]));
    expect(byId.toto.stillToPay).toBe(0);
    expect(byId.tata.stillToPay).toBe(0);
    expect(byId.titi.stillToPay).toBe(eur(200));
  });

  it('keeps the price of actions without participants apart', () => {
    const budget = computeBudget(
      ['a'],
      [{ id: 'x', name: 'x', price: 500, participantIds: [], payments: [] }],
    );
    expect(budget.unassigned).toBe(500);
    expect(budget.members[0].share).toBe(0);
  });

  it('counts payments made by someone who does not take part', () => {
    const budget = computeBudget(
      ['a', 'b'],
      [
        {
          id: 'x',
          name: 'gift',
          price: 300,
          participantIds: ['b'],
          payments: [{ id: 'p', memberId: 'a', amount: 300 }],
        },
      ],
    );
    const byId = Object.fromEntries(budget.members.map((m) => [m.memberId, m]));
    expect(byId.a.stillToPay).toBe(-300);
    expect(byId.b.stillToPay).toBe(300);
  });
});

describe('settle', () => {
  it('says who refunds whom, and what is left for vendors', () => {
    const budget = computeBudget(['toto', 'tata', 'titi'], presentationTrip());
    expect(settle(budget)).toEqual([
      { fromId: 'tata', toId: 'toto', amount: eur(1000) },
      { fromId: 'titi', toId: null, amount: eur(200) },
    ]);
  });

  it('brings everyone to zero once settlements are recorded as transfers', () => {
    const actions: TripAction[] = [
      {
        id: '1',
        name: 'dinner',
        price: 9000,
        participantIds: ['a', 'b', 'c'],
        payments: [{ id: 'p', memberId: 'a', amount: 9000 }],
      },
      {
        id: '2',
        name: 'taxi',
        price: 3000,
        participantIds: ['b', 'c'],
        payments: [{ id: 'q', memberId: 'b', amount: 3000 }],
      },
    ];
    const ids = ['a', 'b', 'c'];
    const settlements = settle(computeBudget(ids, actions));
    const transfers = settlements.map((s, i) => ({
      id: String(i),
      fromId: s.fromId,
      toId: s.toId!,
      amount: s.amount,
    }));
    const after = computeBudget(ids, actions, transfers);
    expect(after.members.every((m) => m.stillToPay === 0)).toBe(true);
  });
});

describe('balanceStatus', () => {
  const b = (paid: number, share: number) => ({
    memberId: 'x',
    paid,
    share,
    transfersNet: 0,
    stillToPay: share - paid,
  });
  it('colours the still-to-pay pill like the original', () => {
    expect(balanceStatus(b(0, 100))).toBe('nothing_paid');
    expect(balanceStatus(b(40, 100))).toBe('partially_paid');
    expect(balanceStatus(b(100, 100))).toBe('all_paid');
    expect(balanceStatus(b(150, 100))).toBe('overpaid');
  });
});
