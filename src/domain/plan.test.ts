import { describe, expect, it } from 'vitest';

import { groupByDay, planShape } from './plan';

const at = (s: string) => new Date(s).toISOString();

describe('plan', () => {
  it('groups by start day, undated first, in time order', () => {
    const days = groupByDay([
      { id: 'b', start_at: at('2027-03-12T18:00'), end_at: null },
      { id: 'x', start_at: null, end_at: null },
      { id: 'a', start_at: at('2027-03-12T09:00'), end_at: null },
      { id: 'c', start_at: at('2027-03-13T10:00'), end_at: null },
    ]);
    expect(days.map((d) => [d.date, d.items.map((i) => i.id)])).toEqual([
      [null, ['x']],
      ['2027-03-12', ['a', 'b']],
      ['2027-03-13', ['c']],
    ]);
  });

  it('marks events ending another day', () => {
    const shape = planShape({
      start_at: at('2027-03-12T15:14'),
      end_at: at('2027-03-13T12:23'),
      start_name: 'Geneva',
      end_name: 'Bangkok',
    });
    expect(shape).toEqual({
      startTime: '15:14',
      endTime: '12:23',
      endDay: '2027-03-13',
      singlePoint: false,
    });
  });

  it('draws events with no end as a single point', () => {
    const shape = planShape({
      start_at: at('2027-03-12T20:00'),
      end_at: null,
      start_name: 'Irish pub',
      end_name: null,
    });
    expect(shape.singlePoint).toBe(true);
    expect(shape.endDay).toBe('');
  });
});
