/**
 * Mixes a '#rrggbb' colour with white: 0 keeps it, 1 gives white. The result
 * is opaque, so nothing behind it shows through. Other formats are returned
 * as they are.
 */
export function lighten(color: string, amount: number): string {
  const m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(color);
  if (!m) return color;
  return (
    '#' +
    m
      .slice(1)
      .map((hex) => {
        const c = parseInt(hex, 16);
        return Math.round(c + (255 - c) * amount)
          .toString(16)
          .padStart(2, '0');
      })
      .join('')
  );
}
