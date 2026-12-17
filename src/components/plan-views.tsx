import { Link } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { SortHeader } from '@/components/sort-header';
import { ThemedText } from '@/components/themed-text';
import { TypeIcon } from '@/components/type-icon';
import { FontFamily, Palette, Spacing } from '@/constants/theme';
import { endPlace, typeCategory } from '@/domain/action-types';
import { lighten } from '@/domain/colors';
import { pickerDate } from '@/domain/dates';
import { splitDateTime } from '@/domain/money';
import { nextSort, sortRows, type Sort } from '@/domain/sort';
import type { TimelineDay, TimelineEntry } from '@/domain/timeline';
import type { ActionRecord } from '@/lib/actions';

/** A stay is drawn lighter, as on the timeline. */
function fill(a: ActionRecord, colorOf: (a: ActionRecord) => string): string {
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

const TIME_W = 64;
const ICON = 44;
const TRACK = 12;
const DOT = 8;

/**
 * One day of the plan with every event the same height: the start time and
 * place above the icon and name, the end time and place below, when known.
 */
export function FixedDay({
  entries,
  colorOf,
}: {
  entries: TimelineEntry<ActionRecord>[];
  colorOf: (a: ActionRecord) => string;
}) {
  const { i18n } = useTranslation();
  return (
    <View style={styles.fixedDay}>
      {entries
        .filter((e) => e.startsToday)
        .map((e) => {
          const a = e.item;
          const startDay = splitDateTime(a.start_at).date;
          const start = splitDateTime(a.start_at).time;
          const end = when(a.end_at, i18n.language, startDay);
          const hasStart = !!(start || a.start_name);
          const hasEnd = !!(end || endPlace(a));
          const color = fill(a, colorOf);
          return (
            <View key={a.id} style={styles.fixedEvent}>
              {hasStart || hasEnd ? (
                <View
                  style={[
                    styles.fixedTrack,
                    {
                      backgroundColor: color,
                      top: hasStart ? 10 : ICON / 2,
                      bottom: hasEnd ? 10 : ICON / 2,
                    },
                  ]}
                />
              ) : null}
              {hasStart ? <Edge time={start} place={a.start_name} /> : null}
              <Link href={{ pathname: '/action/[id]', params: { id: a.id } }} asChild>
                <Pressable accessibilityRole="link" style={styles.fixedMain}>
                  <View style={styles.timeCol} />
                  <TypeIcon typeKey={a.type_key} color={color} size={ICON} />
                  <ThemedText style={styles.fixedName} numberOfLines={2}>
                    {a.name}
                  </ThemedText>
                </Pressable>
              </Link>
              {hasEnd ? <Edge time={end} place={endPlace(a)} /> : null}
            </View>
          );
        })}
    </View>
  );
}

/** A start or end line: the time on the left, a white dot on the line, the place. */
function Edge({ time, place }: { time: string; place: string | null }) {
  return (
    <View style={styles.edge}>
      <ThemedText style={[styles.timeCol, styles.time]}>{time}</ThemedText>
      <View style={styles.dotCol}>
        <View style={styles.dot} />
      </View>
      <ThemedText style={styles.place} numberOfLines={2}>
        {place ?? ''}
      </ThemedText>
    </View>
  );
}

type ListColumn = 'date' | 'activity' | 'start' | 'end';

export const DATE_COL = 110;
const EVENT_COL = 220;
const EDGE_COL = 220;

/** The whole plan as a table: one row per activity, in date order unless sorted by a column. */
export function PlanList({
  days,
  colorOf,
}: {
  days: TimelineDay<ActionRecord>[];
  colorOf: (a: ActionRecord) => string;
}) {
  const { t, i18n } = useTranslation();
  const [sort, setSort] = useState<Sort<ListColumn>>(null);
  const rows = sortRows(
    days.flatMap((d) =>
      d.entries.filter((e) => e.startsToday).map((e) => ({ date: d.date, a: e.item })),
    ),
    sort,
    ({ a }, key) =>
      key === 'activity'
        ? a.name
        : key === 'end'
          ? (a.end_at ?? endPlace(a))
          : key === 'start'
            ? (a.start_at ?? a.start_name)
            : a.start_at,
  );
  const onSort = (column: ListColumn) => setSort((s) => nextSort(s, column));
  const header = (column: ListColumn, label: string, style: object) => (
    <SortHeader label={label} column={column} sort={sort} onSort={onSort} style={style} />
  );
  return (
    <ScrollView horizontal style={styles.bleed} contentContainerStyle={styles.listScroll}>
      <View style={styles.table}>
        <View style={[styles.row, styles.head]}>
          {header('date', t('planView.date'), styles.dateCell)}
          {header('activity', t('planView.event'), styles.eventHead)}
          {header('start', t('action.departure'), styles.edgeCell)}
          {header('end', t('action.arrival'), styles.edgeCell)}
        </View>
        {rows.map(({ date, a }, i) => {
          const startDay = splitDateTime(a.start_at).date;
          return (
            <View key={a.id} style={[styles.row, i % 2 === 1 && styles.striped]}>
              <ThemedText style={styles.dateCell}>
                {date ? shortDate(date, i18n.language) : t('trips.beforeAfter')}
              </ThemedText>
              <Link href={{ pathname: '/action/[id]', params: { id: a.id } }} asChild>
                <Pressable accessibilityRole="link" style={styles.eventCell}>
                  <TypeIcon typeKey={a.type_key} color={fill(a, colorOf)} size={30} />
                  <ThemedText style={styles.eventName} numberOfLines={2}>
                    {a.name}
                  </ThemedText>
                </Pressable>
              </Link>
              <EdgeCell time={splitDateTime(a.start_at).time} place={a.start_name} />
              <EdgeCell time={when(a.end_at, i18n.language, startDay)} place={endPlace(a)} />
            </View>
          );
        })}
      </View>
    </ScrollView>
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
  fixedDay: { gap: Spacing.three },
  fixedEvent: { gap: 2 },
  fixedTrack: {
    position: 'absolute',
    left: TIME_W + Spacing.two + (ICON - TRACK) / 2,
    width: TRACK,
    borderRadius: TRACK / 2,
  },
  fixedMain: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  fixedName: {
    flex: 1,
    color: Palette.primary,
    fontFamily: FontFamily.bold,
    fontSize: 22,
    lineHeight: 26,
  },
  edge: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, minHeight: 20 },
  timeCol: { width: TIME_W },
  time: { textAlign: 'right', color: '#333333', fontSize: 16, lineHeight: 20 },
  dotCol: { width: ICON, alignItems: 'center' },
  dot: {
    width: DOT,
    height: DOT,
    borderRadius: DOT / 2,
    backgroundColor: '#ffffff',
  },
  place: { flex: 1, color: '#333333', fontSize: 15, lineHeight: 18 },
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
  cellPlace: { fontSize: 14, lineHeight: 17, color: Palette.darkgrey },
});
