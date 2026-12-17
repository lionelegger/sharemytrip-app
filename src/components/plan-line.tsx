import { Link } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { fill } from '@/components/plan-views';
import { ThemedText } from '@/components/themed-text';
import { TypeIcon } from '@/components/type-icon';
import { FontFamily, Palette, Spacing } from '@/constants/theme';
import { endPlace, goesSomewhere, typeCategory } from '@/domain/action-types';
import { pickerDate } from '@/domain/dates';
import { planLine, type LineRow } from '@/domain/plan-line';
import type { ActionRecord } from '@/lib/actions';

const LEFT = 104;
const CENTER = 56;
const ICON = 40;
const LINE = 4;
const SPAN_LINE = 12;
const LINE_GREY = '#d1d1d1';

type Row = LineRow<ActionRecord> | { kind: 'undated'; key: string; spanBelow: null };

/**
 * The whole plan on one vertical line: times on the left, each activity's
 * icon on the line, its name and place on the right. Every day starts with
 * its date; from an activity's start to its end the line is thick, in its colour. Activities without
 * a date come first, on their own short line.
 */
export function PlanLine({
  actions,
  colorOf,
}: {
  actions: ActionRecord[];
  colorOf: (a: ActionRecord) => string;
}) {
  const { undated, rows } = planLine(actions);
  const undatedRows: Row[] = undated.length
    ? [
        { kind: 'undated', key: 'undated', spanBelow: null },
        ...undated.map((item): Row => ({
          kind: 'start',
          item,
          time: '',
          key: `s-${item.id}`,
          spanBelow: null,
        })),
      ]
    : [];
  return (
    <View style={styles.wrap}>
      {undatedRows.length ? (
        <View style={styles.block}>
          <Rows rows={undatedRows} colorOf={colorOf} />
        </View>
      ) : null}
      {rows.length ? <Rows rows={rows} colorOf={colorOf} /> : null}
    </View>
  );
}

function Rows({ rows, colorOf }: { rows: Row[]; colorOf: (a: ActionRecord) => string }) {
  const { t, i18n } = useTranslation();
  // Between an activity's start and end the line is thick, in its colour.
  const lineOf = (span: ActionRecord | null | undefined) =>
    span ? [styles.span, { backgroundColor: fill(span, colorOf) }] : styles.line;

  return rows.map((row, i) => {
    const above = i === 0 ? undefined : rows[i - 1].spanBelow;
    const center = (
      <>
        {i > 0 ? <View style={[styles.top, lineOf(above)]} /> : null}
        {i < rows.length - 1 ? <View style={[styles.bottom, lineOf(row.spanBelow)]} /> : null}
      </>
    );

    if (row.kind === 'day' || row.kind === 'undated') {
      return (
        <View key={row.key} style={[styles.row, styles.dayRow]}>
          <ThemedText style={[styles.left, styles.day]}>
            {row.kind === 'day' ? dayLabel(row.date, i18n.language) : t('trips.beforeAfter')}
          </ThemedText>
          <View style={styles.center}>
            {center}
            <View style={styles.tick} />
          </View>
          <View style={styles.rule} />
        </View>
      );
    }

    const a = row.item;
    const category = typeCategory(a.type_key);
    if (row.kind === 'end') {
      const arrival = goesSomewhere(a.type_key) ? endPlace(a) : null;
      return (
        <View key={row.key} style={[styles.row, styles.endRow]}>
          <ThemedText style={[styles.left, styles.time]}>{row.time}</ThemedText>
          <View style={styles.center}>
            {center}
            <View style={[styles.dot, { borderColor: colorOf(a) }]} />
          </View>
          <ThemedText style={[styles.place, styles.endPlace]} numberOfLines={2}>
            {arrival || `${t(`action.byCategory.${category}.end`)} · ${a.name}`}
          </ThemedText>
        </View>
      );
    }

    return (
      <View key={row.key} style={[styles.row, styles.startRow]}>
        <ThemedText style={[styles.left, styles.time]}>{row.time}</ThemedText>
        <View style={styles.center}>
          {center}
          <TypeIcon typeKey={a.type_key} color={fill(a, colorOf)} size={ICON} />
        </View>
        <Link href={{ pathname: '/action/[id]', params: { id: a.id } }} asChild>
          <Pressable accessibilityRole="link" style={styles.right}>
            <ThemedText style={styles.name} numberOfLines={2}>
              {a.name}
            </ThemedText>
            {a.start_name ? (
              <ThemedText style={styles.place} numberOfLines={2}>
                {a.start_name}
              </ThemedText>
            ) : null}
          </Pressable>
        </Link>
      </View>
    );
  });
}

/** 'Wed 16 Dec', the date at the start of each day. */
function dayLabel(date: string, language: string): string {
  return pickerDate('date', date).toLocaleDateString(language, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
}

const styles = StyleSheet.create({
  wrap: { width: '100%', maxWidth: 760, alignSelf: 'center' },
  block: { marginBottom: Spacing.four },
  row: { flexDirection: 'row', alignItems: 'center' },
  dayRow: { minHeight: 44 },
  startRow: { minHeight: ICON + Spacing.three },
  endRow: { minHeight: 32 },
  left: { width: LEFT, paddingRight: Spacing.two, textAlign: 'right' },
  day: { fontFamily: FontFamily.bold, fontSize: 17, color: '#333333' },
  time: { fontSize: 15, color: Palette.darkgrey },
  center: {
    width: CENTER,
    alignSelf: 'stretch',
    alignItems: 'center',
    justifyContent: 'center',
  },
  top: { position: 'absolute', top: 0, height: '50%' },
  bottom: { position: 'absolute', top: '50%', bottom: 0 },
  line: { width: LINE, backgroundColor: LINE_GREY },
  span: { width: SPAN_LINE },
  tick: { width: 18, height: 3, backgroundColor: Palette.darkgrey },
  rule: { flex: 1, height: 1, backgroundColor: Palette.border },
  dot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 3,
    backgroundColor: '#ffffff',
  },
  right: { flex: 1, paddingLeft: Spacing.two, paddingVertical: Spacing.one },
  name: { fontFamily: FontFamily.bold, fontSize: 18, lineHeight: 22, color: Palette.primary },
  place: { fontSize: 14, lineHeight: 18, color: Palette.darkgrey },
  endPlace: { flex: 1, paddingLeft: Spacing.two },
});
