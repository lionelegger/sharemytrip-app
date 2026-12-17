import { Link } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';

import { Avatar } from '@/components/avatar';
import { SortHeader, SortMark } from '@/components/sort-header';
import { ThemedText } from '@/components/themed-text';
import { TypeIcon } from '@/components/type-icon';
import { FontFamily, Palette, Spacing } from '@/constants/theme';
import { endPlace, typeCategory } from '@/domain/action-types';
import { lighten } from '@/domain/colors';
import { pickerDate } from '@/domain/dates';
import { splitDateTime } from '@/domain/money';
import { nextSort, sortRows, type Sort } from '@/domain/sort';
import type { TimelineDay } from '@/domain/timeline';
import { formatWholeMoney } from '@/i18n';
import type { ActionRecord } from '@/lib/actions';
import type { Member } from '@/lib/trips';

/** A stay is drawn lighter, as on the timeline. */
export function fill(a: ActionRecord, colorOf: (a: ActionRecord) => string): string {
  return typeCategory(a.type_key) === 'lodging' ? lighten(colorOf(a), 0.5) : colorOf(a);
}

/** '3 Mar', for an end on another day than the start. */
export function shortDate(date: string, language: string): string {
  return pickerDate('date', date).toLocaleDateString(language, { day: 'numeric', month: 'short' });
}

/**
 * When an event starts or ends: its time, with the date in front when it is
 * not `sameDay` (an end on a later day). Empty when nothing is known.
 */
export function when(iso: string | null, language: string, sameDay?: string): string {
  const { date, time } = splitDateTime(iso);
  if (!date) return '';
  const day = date === sameDay ? '' : shortDate(date, language);
  return [day, time].filter(Boolean).join(' ');
}

export const DATE_COL = 110;
const EVENT_COL = 220;
const EDGE_COL = 220;
const MEMBER_COL = 88;
const PRICE_COL = 96;

/** The whole plan as a table: one row per activity, in date order unless sorted by a column. */
export function PlanList({
  days,
  colorOf,
  members,
  currency,
}: {
  days: TimelineDay<ActionRecord>[];
  colorOf: (a: ActionRecord) => string;
  /** The trip's travellers: one column each, ticked when they take part. */
  members: Member[];
  currency: string;
}) {
  const { t, i18n } = useTranslation();
  const { width } = useWindowDimensions();
  const show = visibleColumns(width, members.length);
  // Columns: date, activity, start, end, price, or 'member:<id>' for one traveller.
  const [sort, setSort] = useState<Sort<string>>(null);
  const priceOf = (a: ActionRecord) =>
    a.price === null ? null : Math.round(a.price * a.rate_to_trip);
  const rows = sortRows(
    days.flatMap((d) =>
      d.entries.filter((e) => e.startsToday).map((e) => ({ date: d.date, a: e.item })),
    ),
    sort,
    ({ a }, key) => {
      if (key === 'activity') return a.name;
      if (key === 'end') return a.end_at ?? endPlace(a);
      if (key === 'start') return a.start_at ?? a.start_name;
      if (key === 'price') return priceOf(a);
      // Taking part sorts first when ascending.
      if (key.startsWith('member:'))
        return a.participantIds.includes(key.slice('member:'.length)) ? 0 : 1;
      return a.start_at;
    },
  );
  const onSort = (column: string) => setSort((s) => nextSort(s, column));
  const header = (column: string, label: string, style: object, align?: 'left' | 'center') => (
    <SortHeader
      label={label}
      column={column}
      sort={sort}
      onSort={onSort}
      style={style}
      align={align}
    />
  );
  return (
    <ScrollView horizontal style={styles.bleed} contentContainerStyle={styles.listScroll}>
      <View style={styles.table}>
        <View style={[styles.row, styles.head]}>
          {show.date && header('date', t('planView.date'), styles.dateCell)}
          {show.start && header('start', t('action.departure'), styles.edgeCell)}
          {show.end && header('end', t('action.arrival'), styles.edgeCell)}
          {header('activity', t('planView.event'), styles.eventHead)}
          {show.price && header('price', t('budget.price'), styles.priceCell, 'center')}
          {(show.members ? members : []).map((m) => {
            const column = `member:${m.user_id}`;
            const name = m.first_name || m.email || '?';
            return (
              <Pressable
                key={m.user_id}
                accessibilityRole="button"
                accessibilityLabel={name}
                onPress={() => onSort(column)}
                style={styles.memberCell}>
                <Avatar avatar={m.avatar} name={name} size={32} />
                <View style={styles.memberName}>
                  <ThemedText type="small" numberOfLines={1}>
                    {name}
                  </ThemedText>
                  <SortMark dir={sort?.key === column ? sort.dir : null} />
                </View>
              </Pressable>
            );
          })}
        </View>
        {rows.map(({ date, a }, i) => {
          const startDay = splitDateTime(a.start_at).date;
          const price = priceOf(a);
          return (
            <View key={a.id} style={[styles.row, i % 2 === 1 && styles.striped]}>
              {show.date && (
                <ThemedText style={styles.dateCell}>
                  {date ? shortDate(date, i18n.language) : t('trips.beforeAfter')}
                </ThemedText>
              )}
              {show.start && (
                <EdgeCell time={splitDateTime(a.start_at).time} place={a.start_name} />
              )}
              {show.end && (
                <EdgeCell time={when(a.end_at, i18n.language, startDay)} place={endPlace(a)} />
              )}
              <Link href={{ pathname: '/action/[id]', params: { id: a.id } }} asChild>
                <Pressable accessibilityRole="link" style={styles.eventCell}>
                  <TypeIcon typeKey={a.type_key} color={fill(a, colorOf)} size={30} />
                  <ThemedText style={styles.eventName} numberOfLines={2}>
                    {a.name}
                  </ThemedText>
                </Pressable>
              </Link>
              {show.price && (
                <ThemedText style={[styles.priceCell, styles.priceText]}>
                  {price === null ? '—' : formatWholeMoney(price, currency)}
                </ThemedText>
              )}
              {(show.members ? members : []).map((m) => (
                <View key={m.user_id} style={styles.memberCell}>
                  <Check checked={a.participantIds.includes(m.user_id)} />
                </View>
              ))}
            </View>
          );
        })}
      </View>
    </ScrollView>
  );
}

/**
 * Which columns of the plan list fit a screen this wide. The activity always
 * shows; as the screen narrows, End goes first, then Start, the travellers,
 * Price and last Date.
 */
export function visibleColumns(width: number, memberCount: number) {
  const show = { date: true, start: true, end: true, price: true, members: memberCount > 0 };
  const cost = {
    date: DATE_COL,
    start: EDGE_COL,
    end: EDGE_COL,
    price: PRICE_COL + Spacing.two,
    members: memberCount * MEMBER_COL,
  };
  const used = () =>
    EVENT_COL +
    (Object.keys(show) as (keyof typeof show)[]).reduce((n, k) => n + (show[k] ? cost[k] : 0), 0);
  for (const column of ['end', 'start', 'members', 'price', 'date'] as const) {
    if (used() <= width) break;
    show[column] = false;
  }
  return show;
}

/** A small grey tick when the traveller takes part in the activity; nothing otherwise. */
function Check({ checked }: { checked: boolean }) {
  if (!checked) return null;
  return (
    <SymbolView
      name={{ ios: 'checkmark', android: 'check', web: 'check' }}
      size={18}
      tintColor={Palette.darkgrey}
    />
  );
}

/** A Start or End cell: the time, and the place under it, when known. */
export function EdgeCell({ time, place }: { time: string; place: string | null }) {
  return (
    <View style={styles.edgeCell}>
      {time ? <ThemedText style={styles.cellTime}>{time}</ThemedText> : null}
      {place ? (
        <ThemedText style={styles.cellPlace} numberOfLines={2}>
          {place}
        </ThemedText>
      ) : null}
    </View>
  );
}

export const EDGE_CELL_WIDTH = EDGE_COL;

const styles = StyleSheet.create({
  // Edge to edge right under the bar, as the budget's table.
  bleed: { marginHorizontal: -Spacing.four, marginTop: -Spacing.four },
  listScroll: { flexGrow: 1 },
  table: { backgroundColor: '#ffffff', flexGrow: 1 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 52,
    borderBottomWidth: 1,
    borderBottomColor: Palette.border,
  },
  striped: { backgroundColor: '#f9f9f9' },
  head: { paddingVertical: Spacing.two },
  dateCell: {
    width: DATE_COL,
    paddingLeft: Spacing.four,
    paddingRight: Spacing.two,
    fontSize: 16,
  },
  eventHead: { width: EVENT_COL, flexGrow: 1, paddingHorizontal: Spacing.two },
  eventCell: {
    width: EVENT_COL,
    flexGrow: 1,
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.two,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  eventName: {
    flex: 1,
    color: Palette.primary,
    fontFamily: FontFamily.bold,
    fontSize: 16,
    lineHeight: 19,
  },
  edgeCell: { width: EDGE_COL, paddingHorizontal: Spacing.two, paddingVertical: Spacing.one },
  cellTime: { fontSize: 16, lineHeight: 20, color: '#333333' },
  memberCell: {
    width: MEMBER_COL,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.one,
  },
  memberName: { flexDirection: 'row', alignItems: 'center', gap: 2, maxWidth: '100%' },
  priceCell: {
    width: PRICE_COL + Spacing.two,
    paddingLeft: Spacing.two,
    paddingRight: Spacing.four,
  },
  priceText: { textAlign: 'center', fontSize: 16, fontFamily: FontFamily.bold },
  cellPlace: { fontSize: 14, lineHeight: 17, color: Palette.darkgrey },
});
