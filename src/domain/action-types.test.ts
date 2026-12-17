import { describe, expect, it } from 'vitest';

import { endPlace, goesSomewhere } from './action-types';

describe('end places', () => {
  it('belong to trips only', () => {
    expect(goesSomewhere('plane')).toBe(true);
    expect(goesSomewhere('hotel')).toBe(false);
    expect(goesSomewhere('museum')).toBe(false);
    expect(goesSomewhere('unknown')).toBe(false);
  });

  it('are hidden, not lost, for anything else', () => {
    expect(endPlace({ type_key: 'train', end_name: 'Bern' })).toBe('Bern');
    expect(endPlace({ type_key: 'hotel', end_name: 'Bern' })).toBeNull();
  });
});
