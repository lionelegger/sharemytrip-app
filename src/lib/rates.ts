/**
 * Exchange rates from Frankfurter (api.frankfurter.dev): European Central Bank
 * reference rates, free and without a key. About 30 major currencies; others
 * return null and the rate is typed by hand.
 */

export type Rate = { rate: number; date: string };

export async function fetchRate(
  from: string,
  to: string,
  day: string | 'latest',
  signal?: AbortSignal,
): Promise<Rate | null> {
  if (from === to) return { rate: 1, date: day };
  const url = `https://api.frankfurter.dev/v1/${day}?base=${from}&symbols=${to}`;
  const res = await fetch(url, { signal });
  if (res.status === 404 || res.status === 422) return null;
  if (!res.ok) throw new Error(`Exchange rate unavailable (${res.status})`);
  const data = (await res.json()) as { date: string; rates: Record<string, number> };
  const rate = data.rates[to];
  return rate ? { rate, date: data.date } : null;
}
