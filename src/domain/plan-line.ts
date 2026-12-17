import { splitDateTime } from './money';

/**
 * The plan as one long vertical line, from the first day with an activity to
 * the last: a mark at the start of every day, then each activity's start and
 * end, in time order. The scale is compact: rows follow each other, whatever
 * the hours between them. Pure functions, no drawing.
 */

/** What the line needs of an activity. */
export type LineItem = {
  id: string;
  start_at: string | null;
  end_at: string | null;
};

type RowBase<T> = (
  | { kind: 'day'; date: string }
  | { kind: 'start'; item: T; time: string }
  | { kind: 'end'; item: T; time: string }
) & { key: string };

export type LineRow<T> = RowBase<T> & {
  /** The activity the line is inside below this row, between its start and end, if any. */
  spanBelow: T | null;
};

/** Every day is drawn when the trip spans at most this; beyond, only days with something. */
const MAX_ALL_DAYS = 120;

function dayOf(iso: string): string {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Midnight of a 'YYYY-MM-DD' day, local time, in ms. */
function midnight(date: string): number {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(y, m - 1, d).getTime();
}

function nextDay(date: string): string {
  const [y, m, d] = date.split('-').map(Number);
  return dayOf(new Date(y, m - 1, d + 1).toISOString());
}

/**
 * The rows of the line for the dated activities, and apart the activities
 * without a date. Between an activity's start and end the line belongs to it
 * (drawn in its colour); when several overlap, the one that started last wins,
 * so a trip during a hotel stay shows over the stay.
 */
export function planLine<T extends LineItem>(items: T[]): { undated: T[]; rows: LineRow<T>[] } {
  const undated = items.filter((i) => !i.start_at);
  type Point = { at: number; order: number; row: RowBase<T> };
  const points: Point[] = [];
  const days = new Set<string>();

  for (const item of items) {
    if (!item.start_at) continue;
    const start = new Date(item.start_at).getTime();
    days.add(dayOf(item.start_at));
    points.push({
      at: start,
      order: 2,
      row: { kind: 'start', item, time: splitDateTime(item.start_at).time, key: `s-${item.id}` },
    });
    if (item.end_at && new Date(item.end_at).getTime() > start) {
      days.add(dayOf(item.end_at));
      // At the same minute an end comes before a start: check out, then leave.
      points.push({
        at: new Date(item.end_at).getTime(),
        order: 1,
        row: { kind: 'end', item, time: splitDateTime(item.end_at).time, key: `e-${item.id}` },
      });
    }
  }
  if (!points.length) return { undated, rows: [] };

  const sorted = [...days].sort();
  const first = sorted[0];
  const last = sorted[sorted.length - 1];
  let allDays = sorted;
  if ((midnight(last) - midnight(first)) / 86400000 < MAX_ALL_DAYS) {
    allDays = [];
    for (let d = first; d <= last; d = nextDay(d)) allDays.push(d);
  }
  for (const date of allDays) {
    points.push({ at: midnight(date), order: 0, row: { kind: 'day', date, key: `d-${date}` } });
  }

  points.sort((a, b) => a.at - b.at || a.order - b.order);

  const spans = items
    .filter((i) => i.start_at && i.end_at && new Date(i.end_at) > new Date(i.start_at))
    .map((i) => ({
      item: i,
      from: new Date(i.start_at!).getTime(),
      to: new Date(i.end_at!).getTime(),
    }));
  const rows = points.map((p, index) => {
    const next = points[index + 1];
    // The segment below this row belongs to the innermost activity covering all of it.
    const span = next
      ? spans
          .filter((s) => s.from <= p.at && s.to >= next.at && s.to > p.at)
          .reduce<(typeof spans)[number] | undefined>(
            (a, s) => (!a || s.from > a.from ? s : a),
            undefined,
          )
      : undefined;
    return { ...p.row, spanBelow: span?.item ?? null } as LineRow<T>;
  });
  return { undated, rows };
}
