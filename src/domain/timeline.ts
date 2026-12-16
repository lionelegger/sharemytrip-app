import { splitDateTime } from './money';

/**
 * The trip plan as a vertical timeline: one 24-hour line per day, each event
 * placed on it by its start and end. Pure functions, no drawing.
 */

export const DAY_MINUTES = 24 * 60;

/** Days drawn for one event at most, so a wrong end year cannot draw years. */
const MAX_DAYS_PER_EVENT = 62;

/** What the timeline needs of an event. */
export type TimelineItem = {
  start_at: string | null;
  end_at: string | null;
  start_name: string | null;
  end_name: string | null;
};

/** One event on one day's line. */
export type TimelineEntry<T> = {
  item: T;
  /** Minutes after midnight where the event is on this day's line (0 to 1440). */
  from: number;
  to: number;
  /** The event starts on this day: its icon, name, start time and place are drawn here. */
  startsToday: boolean;
  /** The event ends on this day: its end time and place are drawn here. */
  endsToday: boolean;
  /** No end: drawn as an icon on the line, without a coloured span. */
  point: boolean;
  /** 'HH:MM', or '' when the event has no time (or does not start/end today). */
  startTime: string;
  endTime: string;
};

/** A day of the plan; date null holds the events without a date. */
export type TimelineDay<T> = { date: string | null; entries: TimelineEntry<T>[] };

function midnight(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

function minutesBetween(a: Date, b: Date): number {
  return Math.round((b.getTime() - a.getTime()) / 60000);
}

/**
 * Splits the events into days. An event shows on every day it covers, so a
 * hotel for two nights draws its span over three days, with its icon on the
 * first. Events without a date come first, in their own group.
 */
export function timelineDays<T extends TimelineItem>(items: T[]): TimelineDay<T>[] {
  const undated: TimelineEntry<T>[] = [];
  const byDate = new Map<string, TimelineEntry<T>[]>();

  for (const item of items) {
    if (!item.start_at) {
      undated.push({
        item,
        from: 0,
        to: 0,
        startsToday: true,
        endsToday: true,
        point: true,
        startTime: '',
        endTime: '',
      });
      continue;
    }
    const start = new Date(item.start_at);
    let end = item.end_at ? new Date(item.end_at) : null;
    if (end && end < start) end = null;
    const point = !end;
    const startTime = splitDateTime(item.start_at).time;
    const endTime = end ? splitDateTime(item.end_at).time : '';
    const lastDay = midnight(end ?? start);

    let day = midnight(start);
    for (let n = 0; n < MAX_DAYS_PER_EVENT && day <= lastDay; n++) {
      const date = toDate(day);
      const startsToday = n === 0;
      const endsToday = day.getTime() === lastDay.getTime();
      const from = startsToday ? minutesBetween(day, start) : 0;
      const to = point ? from : endsToday ? minutesBetween(day, end!) : DAY_MINUTES;
      const entries = byDate.get(date) ?? [];
      entries.push({
        item,
        from,
        to: Math.max(from, Math.min(DAY_MINUTES, to)),
        startsToday,
        endsToday,
        point,
        startTime: startsToday ? startTime : '',
        endTime: endsToday ? endTime : '',
      });
      byDate.set(date, entries);
      day = new Date(day.getFullYear(), day.getMonth(), day.getDate() + 1);
    }
  }

  const days: TimelineDay<T>[] = [];
  if (undated.length) days.push({ date: null, entries: undated });
  for (const date of [...byDate.keys()].sort()) {
    const entries = byDate.get(date)!;
    entries.sort((a, b) => a.from - b.from || Number(b.startsToday) - Number(a.startsToday));
    days.push({ date, entries });
  }
  return days;
}

function toDate(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** A label or icon to place: its wanted centre and its height, in pixels. */
export type Box = { key: string; y: number; h: number };

/**
 * Places boxes in one column as close as possible to where they want to be,
 * without overlapping: each one goes down just enough to clear the one above.
 * Returns the top of each box.
 */
export function spread(boxes: Box[], gap: number, minTop = 0): Map<string, number> {
  const tops = new Map<string, number>();
  let bottom = minTop - gap;
  for (const b of [...boxes].sort((p, q) => p.y - q.y)) {
    const top = Math.max(b.y - b.h / 2, bottom + gap, minTop);
    tops.set(b.key, top);
    bottom = top + b.h;
  }
  return tops;
}
