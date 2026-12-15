/**
 * Action types and categories, mirroring the reference rows in
 * supabase/migrations. Labels come from i18n (types.<key>, categories.<key>).
 */
export const CATEGORIES = ['travel', 'lodging', 'activity', 'other'] as const;
export type Category = (typeof CATEGORIES)[number];

export const ACTION_TYPES: { key: string; category: Category; icon: string }[] = [
  { key: 'plane', category: 'travel', icon: '✈️' },
  { key: 'train', category: 'travel', icon: '🚆' },
  { key: 'taxi', category: 'travel', icon: '🚕' },
  { key: 'car', category: 'travel', icon: '🚗' },
  { key: 'bus', category: 'travel', icon: '🚌' },
  { key: 'boat', category: 'travel', icon: '⛴️' },
  { key: 'bicycle', category: 'travel', icon: '🚲' },
  { key: 'foot', category: 'travel', icon: '🚶' },
  { key: 'hotel', category: 'lodging', icon: '🏨' },
  { key: 'bnb', category: 'lodging', icon: '🛏️' },
  { key: 'camping', category: 'lodging', icon: '⛺' },
  { key: 'restaurant', category: 'activity', icon: '🍽️' },
  { key: 'drinks', category: 'activity', icon: '🍷' },
  { key: 'shopping', category: 'activity', icon: '🛍️' },
  { key: 'museum', category: 'activity', icon: '🏛️' },
  { key: 'tour', category: 'activity', icon: '🧭' },
  { key: 'concert', category: 'activity', icon: '🎵' },
  { key: 'activity', category: 'activity', icon: '🎟️' },
  { key: 'bank', category: 'other', icon: '🏦' },
  { key: 'atm', category: 'other', icon: '🏧' },
  { key: 'other', category: 'other', icon: '📌' },
];

export const PAYMENT_METHODS = ['cash', 'credit_card', 'bank_transfer', 'atm', 'paypal'] as const;

export function typeIcon(key: string): string {
  return ACTION_TYPES.find((t) => t.key === key)?.icon ?? '📌';
}
