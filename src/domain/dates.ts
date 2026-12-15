/**
 * Date and time values in forms are plain local strings:
 * dates as 'YYYY-MM-DD', times as 'HH:MM', empty when not set.
 */

const pad = (n: number) => String(n).padStart(2, '0');

export function toDateValue(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function toTimeValue(d: Date): string {
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** The Date a picker should open on: the value if set, else the fallback, else now. */
export function pickerDate(mode: 'date' | 'time', value: string, fallback?: string): Date {
  const v = value || fallback || '';
  if (mode === 'date' && /^\d{4}-\d{2}-\d{2}$/.test(v)) {
    const [y, m, d] = v.split('-').map(Number);
    return new Date(y, m - 1, d, 12, 0);
  }
  if (mode === 'time' && /^\d{1,2}:\d{2}$/.test(v)) {
    const [h, min] = v.split(':').map(Number);
    const d = new Date();
    d.setHours(h, min, 0, 0);
    return d;
  }
  const now = new Date();
  if (mode === 'time') now.setMinutes(0, 0, 0);
  return now;
}

/** A human label for a form value, in the given language ('' when empty). */
export function formatDateValue(value: string, language: string): string {
  if (!value) return '';
  return pickerDate('date', value).toLocaleDateString(language, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}
