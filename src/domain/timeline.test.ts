import { describe, expect, it } from 'vitest';

import { spread, timelineDays } from './timeline';

const at = (s: string) => new Date(s).toISOString();
const ev = (id: string, start: string | null, end: string | null = null) => ({
  id,
  start_at: start && at(start),
  end_at: end && at(end),
  start_name: null,
  end_name: null,
});

describe('timelineDays', () => {
  it('puts undated events first and orders each day by time', () => {
    const days = timelineDays([
      ev('b', '2027-03-12T18:00'),
      ev('x', null),
      ev('a', '2027-03-12T09:00', '2027-03-12T11:30'),
    ]);
    expect(days.map((d) => [d.date, d.entries.map((e) => e.item.id)])).toEqual([
      [null, ['x']],
      ['2027-03-12', ['a', 'b']],
    ]);
    const a = days[1].entries[0];
    expect([a.from, a.to, a.startTime, a.endTime, a.point]).toEqual([
      540,
      690,
      '09:00',
      '11:30',
      false,
    ]);
    const b = days[1].entries[1];
    expect([b.from, b.to, b.point]).toEqual([1080, 1080, true]);
  });

  it('draws an event over every day it covers, its icon on the first', () => {
    const days = timelineDays([ev('hotel', '2027-03-13T18:00', '2027-03-15T11:00')]);
    expect(
      days.map((d) => {
        const e = d.entries[0];
        return [d.date, e.from, e.to, e.startsToday, e.endsToday, e.startTime, e.endTime];
      }),
    ).toEqual([
      ['2027-03-13', 1080, 1440, true, false, '18:00', ''],
      ['2027-03-14', 0, 1440, false, false, '', ''],
      ['2027-03-15', 0, 660, false, true, '', '11:00'],
    ]);
  });

  it('places an event without a time at the top of its day', () => {
    const [day] = timelineDays([ev('d', '2027-03-13T00:00')]);
    expect([day.entries[0].from, day.entries[0].startTime]).toEqual([0, '']);
  });

  it('ignores an end before the start', () => {
    const [day] = timelineDays([ev('e', '2027-03-13T10:00', '2027-03-12T10:00')]);
    expect(day.entries[0].point).toBe(true);
  });
});

describe('spread', () => {
  it('keeps boxes where they want to be when they do not overlap', () => {
    const tops = spread(
      [
        { key: 'a', y: 50, h: 20 },
        { key: 'b', y: 100, h: 20 },
      ],
      4,
    );
    expect([tops.get('a'), tops.get('b')]).toEqual([40, 90]);
  });

  it('pushes a box down just enough to clear the one above', () => {
    const tops = spread(
      [
        { key: 'b', y: 55, h: 20 },
        { key: 'a', y: 50, h: 20 },
      ],
      4,
    );
    expect([tops.get('a'), tops.get('b')]).toEqual([40, 64]);
  });

  it('keeps boxes below the top', () => {
    expect(spread([{ key: 'a', y: 0, h: 20 }], 4, 10).get('a')).toBe(10);
  });
});
