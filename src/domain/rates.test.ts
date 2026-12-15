import { describe, expect, it } from 'vitest';

import { rateDay, rateToInput } from './rates';

describe('rates', () => {
  it('uses the start day once it has passed', () => {
    expect(rateDay('2026-03-12', '2026-12-15')).toBe('2026-03-12');
    expect(rateDay('2026-12-15', '2026-12-15')).toBe('2026-12-15');
  });

  it('uses the latest rate for future or undated events', () => {
    expect(rateDay('2027-03-12', '2026-12-15')).toBe('latest');
    expect(rateDay('', '2026-12-15')).toBe('latest');
  });

  it('keeps 6 significant digits', () => {
    expect(rateToInput(0.0274271234)).toBe('0.0274271');
    expect(rateToInput(1.0396)).toBe('1.0396');
    expect(rateToInput(1)).toBe('1');
  });
});
