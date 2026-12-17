import { describe, expect, it } from 'vitest';

import { planLine } from './plan-line';

type A = { id: string; start_at: string | null; end_at: string | null };
const at = (day: number, h: number) => new Date(2026, 11, day, h, 0).toISOString();
const describeRows = (items: A[]) =>
  planLine(items).rows.map(
    (r) => (r.kind === 'day' ? r.date : `${r.kind}:${r.item.id}`) + (r.spanBelow ? '*' : ''),
  );

describe('planLine', () => {
  it('marks every day from the first to the last, and orders starts and ends', () => {
    const items: A[] = [
      { id: 'flight', start_at: at(16, 8), end_at: at(16, 12) },
      { id: 'pub', start_at: at(18, 21), end_at: null },
    ];
    expect(describeRows(items)).toEqual([
      '2026-12-16',
      'start:flight*',
      'end:flight',
      '2026-12-17',
      '2026-12-18',
      'start:pub',
    ]);
  });

  it('draws an activity between its start and end, and puts a check-out before a departure at the same time', () => {
    const items: A[] = [
      { id: 'hotel', start_at: at(16, 18), end_at: at(17, 10) },
      { id: 'shop', start_at: at(16, 19), end_at: null },
      { id: 'bus', start_at: at(17, 10), end_at: null },
    ];
    expect(describeRows(items)).toEqual([
      '2026-12-16',
      'start:hotel*',
      'start:shop*',
      '2026-12-17*',
      'end:hotel',
      'start:bus',
    ]);
  });

  it('keeps the activities without a date apart', () => {
    const { undated, rows } = planLine<A>([{ id: 'x', start_at: null, end_at: null }]);
    expect(undated.map((a) => a.id)).toEqual(['x']);
    expect(rows).toEqual([]);
  });
});
