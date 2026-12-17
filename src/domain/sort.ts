/**
 * Sorting table rows by a column. Values that are missing (null, '') always
 * go last, whichever the direction, so empty cells never hide the others.
 */
export type SortDir = 'asc' | 'desc';
export type Sort<K extends string> = { key: K; dir: SortDir } | null;

export type SortValue = string | number | null;

/** The next sort after a click on `key`: ascending, then descending, then none. */
export function nextSort<K extends string>(current: Sort<K>, key: K): Sort<K> {
  if (!current || current.key !== key) return { key, dir: 'asc' };
  return current.dir === 'asc' ? { key, dir: 'desc' } : null;
}

/** `rows` sorted by the value `valueOf` gives for the sorted column; unchanged when none. */
export function sortRows<R, K extends string>(
  rows: R[],
  sort: Sort<K>,
  valueOf: (row: R, key: K) => SortValue,
): R[] {
  if (!sort) return rows;
  const sign = sort.dir === 'asc' ? 1 : -1;
  return rows
    .map((row, index) => ({ row, index, value: valueOf(row, sort.key) }))
    .sort((a, b) => {
      const aMissing = a.value === null || a.value === '';
      const bMissing = b.value === null || b.value === '';
      if (aMissing || bMissing)
        return aMissing === bMissing ? a.index - b.index : aMissing ? 1 : -1;
      const c =
        typeof a.value === 'number' && typeof b.value === 'number'
          ? a.value - b.value
          : String(a.value).localeCompare(String(b.value), undefined, { sensitivity: 'base' });
      // Equal values keep their order, so a sort on one column stays stable.
      return c === 0 ? a.index - b.index : sign * c;
    })
    .map((x) => x.row);
}
