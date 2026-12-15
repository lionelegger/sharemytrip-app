import { splitDateTime } from './money';

/** What the plan needs of an event to place it on the timeline. */
export type PlanItem = { start_at: string | null; end_at: string | null };

export type PlanDay<T> = { date: string | null; items: T[] };

/**
 * Groups events by their local start day, in time order. Events without a
 * date come first, as the original plan's "Before/After" row.
 */
export function groupByDay<T extends PlanItem>(items: T[]): PlanDay<T>[] {
  const sorted = [...items].sort((a, b) => {
    if (!a.start_at || !b.start_at) return a.start_at ? 1 : b.start_at ? -1 : 0;
    return a.start_at.localeCompare(b.start_at);
  });
  const days: PlanDay<T>[] = [];
  for (const item of sorted) {
    const date = item.start_at ? splitDateTime(item.start_at).date : null;
    const last = days.at(-1);
    if (last && last.date === date) last.items.push(item);
    else days.push({ date, items: [item] });
  }
  return days;
}

/** How one event is drawn: times, whether it ends another day, and if it is a single point. */
export function planShape(item: PlanItem & { start_name: string | null; end_name: string | null }) {
  const start = splitDateTime(item.start_at);
  const end = splitDateTime(item.end_at);
  return {
    startTime: start.time,
    endTime: end.time,
    /** The end day, shown on the line, when the event ends on another day. */
    endDay: end.date && start.date && end.date !== start.date ? end.date : '',
    /** Nothing at the end: drawn as one dot, like the original. */
    singlePoint: !item.end_name && !item.end_at,
  };
}
