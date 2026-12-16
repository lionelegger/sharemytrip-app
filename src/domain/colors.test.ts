import { describe, expect, it } from 'vitest';

import { lighten } from './colors';

describe('lighten', () => {
  it('mixes a colour with white', () => {
    expect(lighten('#2e753f', 0)).toBe('#2e753f');
    expect(lighten('#2e753f', 1)).toBe('#ffffff');
    expect(lighten('#000000', 0.5)).toBe('#808080');
    expect(lighten('#2E753F', 0.5)).toBe('#97ba9f');
  });

  it('leaves other formats alone', () => {
    expect(lighten('red', 0.5)).toBe('red');
  });
});
