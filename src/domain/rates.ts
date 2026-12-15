/**
 * Which day's exchange rate an event uses: its start day when that is already
 * past (the rate when it was paid), otherwise the latest published rate.
 */
export function rateDay(startDate: string, today: string): string | 'latest' {
  return /^\d{4}-\d{2}-\d{2}$/.test(startDate) && startDate <= today ? startDate : 'latest';
}

/** Rounds a rate for the form: 6 significant digits, no trailing zeros. */
export function rateToInput(rate: number): string {
  return String(Number(rate.toPrecision(6)));
}
