/**
 * Action types and categories, mirroring the reference rows in
 * supabase/migrations. Labels come from i18n (types.<key>, categories.<key>).
 */
export const CATEGORIES = ['travel', 'lodging', 'activity', 'other'] as const;
export type Category = (typeof CATEGORIES)[number];

/**
 * `glyph` is the character in the map-icons font (assets/fonts/map-icons.ttf)
 * that the original app used for the type; a plain letter is drawn in the text font.
 */
export const ACTION_TYPES: { key: string; category: Category; glyph: string }[] = [
  { key: 'plane', category: 'travel', glyph: '\ue802' },
  { key: 'train', category: 'travel', glyph: '\ue89d' },
  { key: 'taxi', category: 'travel', glyph: '\ue899' },
  { key: 'car', category: 'travel', glyph: '\ue81c' },
  { key: 'bus', category: 'travel', glyph: '\ue817' },
  { key: 'boat', category: 'travel', glyph: '\ue812' },
  { key: 'bicycle', category: 'travel', glyph: '\ue860' },
  { key: 'foot', category: 'travel', glyph: '\ue8a5' },
  { key: 'hotel', category: 'lodging', glyph: '\ue85a' },
  { key: 'bnb', category: 'lodging', glyph: '\ue87b' },
  { key: 'camping', category: 'lodging', glyph: '\ue819' },
  { key: 'restaurant', category: 'activity', glyph: '\ue87a' },
  { key: 'drinks', category: 'activity', glyph: '\ue866' },
  { key: 'shopping', category: 'activity', glyph: '\ue884' },
  { key: 'museum', category: 'activity', glyph: '\ue864' },
  { key: 'tour', category: 'activity', glyph: '\ue83b' },
  { key: 'concert', category: 'activity', glyph: '\ue862' },
  { key: 'activity', category: 'activity', glyph: 'A' },
  { key: 'bank', category: 'other', glyph: '\ue80b' },
  { key: 'atm', category: 'other', glyph: '\ue808' },
  { key: 'other', category: 'other', glyph: '\ue877' },
];

export const PAYMENT_METHODS = ['cash', 'credit_card', 'bank_transfer', 'atm', 'paypal'] as const;

/** The map-icons glyph for a type, or '?' for an unknown one, as in the original. */
export function typeGlyph(key: string): string {
  return ACTION_TYPES.find((t) => t.key === key)?.glyph ?? '?';
}

/**
 * Whether activities of this type go from one place to another (Travel): only
 * those have an end place. The others happen in one place.
 */
export function goesSomewhere(key: string): boolean {
  return typeCategory(key) === 'travel';
}

/** The end place to show: only a trip has one (see goesSomewhere). */
export function endPlace(a: { type_key: string; end_name: string | null }): string | null {
  return goesSomewhere(a.type_key) ? a.end_name : null;
}

/** The category of a type ('other' for an unknown one). */
export function typeCategory(key: string): Category {
  return ACTION_TYPES.find((t) => t.key === key)?.category ?? 'other';
}
