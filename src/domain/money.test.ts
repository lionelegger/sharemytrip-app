import { describe, expect, it } from 'vitest';

import { amountToInput, joinDateTime, parseAmount, splitDateTime } from './money';

describe('parseAmount', () => {
  it('reads the usual ways of typing an amount', () => {
    expect(parseAmount('12')).toBe(1200);
    expect(parseAmount('12.5')).toBe(1250);
    expect(parseAmount('12,50')).toBe(1250);
    expect(parseAmount('1 200.05')).toBe(120005);
    expect(parseAmount("1'200")).toBe(120000);
    expect(parseAmount('0.07')).toBe(7);
  });

  it('rejects what is not an amount', () => {
    expect(parseAmount('')).toBeNull();
    expect(parseAmount('abc')).toBeNull();
    expect(parseAmount('-5')).toBeNull();
    expect(parseAmount('1.234')).toBeNull();
  });
});

describe('amountToInput', () => {
  it('round-trips with parseAmount', () => {
    for (const cents of [0, 7, 1200, 1250, 120005]) {
      expect(parseAmount(amountToInput(cents))).toBe(cents);
    }
    expect(amountToInput(null)).toBe('');
  });
});

describe('date and time in two fields', () => {
  it('round-trips a date with a time', () => {
    const iso = joinDateTime('2027-03-12', '15:14');
    expect(splitDateTime(iso)).toEqual({ date: '2027-03-12', time: '15:14' });
  });

  it('allows a date without a time', () => {
    expect(splitDateTime(joinDateTime('2027-03-12', ''))).toEqual({ date: '2027-03-12', time: '' });
  });

  it('returns null without a valid date', () => {
    expect(joinDateTime('', '10:00')).toBeNull();
    expect(joinDateTime('12.03.2027', '')).toBeNull();
    expect(splitDateTime(null)).toEqual({ date: '', time: '' });
  });
});
