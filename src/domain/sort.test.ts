import { describe, expect, it } from 'vitest';

import { nextSort, sortRows } from './sort';

const rows = [
  { name: 'b', price: 20 },
  { name: 'A', price: null },
  { name: 'c', price: 10 },
];
const valueOf = (r: (typeof rows)[number], key: 'name' | 'price') => r[key];

describe('sortRows', () => {
  it('sorts text ignoring case, and numbers by value', () => {
    expect(sortRows(rows, { key: 'name', dir: 'asc' }, valueOf).map((r) => r.name)).toEqual([
      'A',
      'b',
      'c',
    ]);
    expect(sortRows(rows, { key: 'price', dir: 'asc' }, valueOf).map((r) => r.price)).toEqual([
      10,
      20,
      null,
    ]);
  });

  it('keeps missing values last when descending', () => {
    expect(sortRows(rows, { key: 'price', dir: 'desc' }, valueOf).map((r) => r.price)).toEqual([
      20,
      10,
      null,
    ]);
  });

  it('leaves the rows alone without a sort', () => {
    expect(sortRows(rows, null, valueOf)).toBe(rows);
  });
});

describe('nextSort', () => {
  it('goes ascending, descending, then back to none', () => {
    const first = nextSort(null, 'name');
    expect(first).toEqual({ key: 'name', dir: 'asc' });
    const second = nextSort(first, 'name');
    expect(second).toEqual({ key: 'name', dir: 'desc' });
    expect(nextSort(second, 'name')).toBeNull();
    expect(nextSort(second, 'price')).toEqual({ key: 'price', dir: 'asc' });
  });
});
