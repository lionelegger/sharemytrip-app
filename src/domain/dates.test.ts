import { describe, expect, it } from 'vitest';

import { pickerDate, toDateValue, toTimeValue } from './dates';

describe('dates', () => {
  it('round-trips a date value', () => {
    expect(toDateValue(pickerDate('date', '2027-03-12'))).toBe('2027-03-12');
  });

  it('round-trips a time value', () => {
    expect(toTimeValue(pickerDate('time', '7:05'))).toBe('07:05');
  });

  it('opens on the fallback when empty', () => {
    expect(toDateValue(pickerDate('date', '', '2027-03-13'))).toBe('2027-03-13');
  });

  it('opens on a whole hour when no time is known', () => {
    expect(toTimeValue(pickerDate('time', '')).endsWith(':00')).toBe(true);
  });
});
