/**
 * Parses what a user types as an amount ("12", "12.5", "12,50", "1 200.00")
 * into minor units (cents). Returns null for an empty or invalid entry.
 */
export function parseAmount(input: string): number | null {
  const cleaned = input.replace(/[\s '’]/g, '').replace(',', '.');
  if (cleaned === '') return null;
  if (!/^\d+(\.\d{0,2})?$/.test(cleaned)) return null;
  const [whole, fraction = ''] = cleaned.split('.');
  return Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
}

/** Cents back to an editable string: 1250 -> "12.50", 1200 -> "12". */
export function amountToInput(minor: number | null): string {
  if (minor === null) return '';
  const whole = Math.floor(minor / 100);
  const cents = minor % 100;
  return cents === 0 ? String(whole) : `${whole}.${String(cents).padStart(2, '0')}`;
}

/**
 * Joins a date ("2027-03-12") and an optional time ("15:14") typed in two
 * fields into an ISO timestamp in the device's time zone. Null if no date.
 */
export function joinDateTime(date: string, time: string): string | null {
  const d = date.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return null;
  const t = /^\d{1,2}:\d{2}$/.test(time.trim()) ? time.trim().padStart(5, '0') : '00:00';
  const value = new Date(`${d}T${t}:00`);
  return Number.isNaN(value.getTime()) ? null : value.toISOString();
}

/** Splits an ISO timestamp back into local date and time fields. */
export function splitDateTime(iso: string | null): { date: string; time: string } {
  if (!iso) return { date: '', time: '' };
  const v = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  const time = `${pad(v.getHours())}:${pad(v.getMinutes())}`;
  return {
    date: `${v.getFullYear()}-${pad(v.getMonth() + 1)}-${pad(v.getDate())}`,
    time: time === '00:00' ? '' : time,
  };
}
