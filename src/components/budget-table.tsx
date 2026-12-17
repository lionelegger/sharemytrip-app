import { Link } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';

import { Avatar } from '@/components/avatar';
import { STATUS_COLORS } from '@/components/budget-view';
import { DATE_COL, EDGE_CELL_WIDTH, EdgeCell, shortDate, when } from '@/components/plan-views';
import { SortHeader, SortMark } from '@/components/sort-header';
import { ThemedText } from '@/components/themed-text';
import { TypeIcon } from '@/components/type-icon';
import { FontFamily, Palette, Spacing } from '@/constants/theme';
import { endPlace } from '@/domain/action-types';
import { balanceStatus, paymentStatus, type TripBudget, type TripAction } from '@/domain/budget';
import { formatWholeMoney } from '@/i18n';
import { splitDateTime } from '@/domain/money';
import { nextSort, sortRows, type Sort } from '@/domain/sort';
import type { ActionRecord } from '@/lib/actions';
import type { Member } from '@/lib/trips';

const EVENT_COL = 190;
const MEMBER_COL = 96;
const PRICE_COL = 104;

/**
 * The original Budget tab: one row per event, one column per traveller with
 * what they paid (× when they do not share it), the price, then each
 * traveller's total paid, share of the trip, and still to pay.
 */
export function BudgetTable({
  records,
  actions,
  members,
  budget,
  currency,
  me,
  detailed = false,
}: {
  records: ActionRecord[];
  actions: TripAction[];
  members: Member[];
  budget: TripBudget;
  currency: string;
  me: string | undefined;
  /** Also show each event's start and end (time and place), after its name. */
  detailed?: boolean;
}) {
  const { t, i18n } = useTranslation();
  const { width } = useWindowDimensions();
  // On a narrow screen columns go one by one: End, then Start, then Date.
  const show = { date: true, start: detailed, end: detailed };
  const used = () =>
    EVENT_COL +
    members.length * MEMBER_COL +
    PRICE_COL +
    Spacing.two +
    (show.date ? DATE_COL : 0) +
    (show.start ? EDGE_CELL_WIDTH : 0) +
    (show.end ? EDGE_CELL_WIDTH : 0);
  for (const column of ['end', 'start', 'date'] as const) {
    if (used() <= width) break;
    show[column] = false;
  }
  const edgeSpace = ((show.start ? 1 : 0) + (show.end ? 1 : 0)) * EDGE_CELL_WIDTH;
  // Whole units in the table: easier to scan than cents.
  const money = (n: number) => formatWholeMoney(n, currency);
  const balanceOf = new Map(budget.members.map((b) => [b.memberId, b]));
  const [sort, setSort] = useState<Sort<string>>(null);
  const onSort = (column: string) => setSort((s) => nextSort(s, column));
  const paidBy = (action: TripAction, memberId: string) =>
    action.payments.filter((p) => p.memberId === memberId).reduce((sum, p) => sum + p.amount, 0);
  // Columns: date, activity, start, end, price, or 'member:<id>' for what one traveller paid.
  const order = sortRows(
    actions.map((_, i) => i),
    sort,
    (i, key) => {
      const action = actions[i];
      const record = records[i];
      if (key === 'activity') return action.name;
      if (key === 'start') return record.start_at ?? record.start_name;
      if (key === 'end') return record.end_at ?? endPlace(record);
      if (key === 'price') return action.price;
      if (key.startsWith('member:')) {
        const id = key.slice('member:'.length);
        // Not sharing it sorts with the empty cells, after any amount.
        return action.participantIds.includes(id) || paidBy(action, id) > 0
          ? paidBy(action, id)
          : null;
      }
      return record.start_at;
    },
  );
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
    <ScrollView horizontal style={styles.bleed} contentContainerStyle={styles.scroll}>
      <View style={styles.table}>
        <View style={[styles.row, styles.head]}>
          {show.date && header('date', t('planView.date'), styles.date)}
          {header('activity', t('budget.activity'), styles.event)}
          {show.start && header('start', t('action.departure'), styles.edge)}
          {show.end && header('end', t('action.arrival'), styles.edge)}
          {members.map((m) => {
            const column = `member:${m.user_id}`;
            const dir = sort?.key === column ? sort.dir : null;
            const name = m.first_name || m.email || '?';
            return (
              <Pressable
                key={m.user_id}
                accessibilityRole="button"
                accessibilityLabel={name}
                onPress={() => onSort(column)}
                style={[styles.member, styles.center]}>
                <Avatar avatar={m.avatar} name={name} size={40} />
                <View style={styles.memberName}>
                  <ThemedText
                    type="small"
                    numberOfLines={1}
                    style={m.user_id === me ? styles.meName : undefined}>
                    {name}
                  </ThemedText>
                  <SortMark dir={dir} />
                </View>
              </Pressable>
            );
          })}
          {header('price', t('budget.price'), styles.price, 'center')}
        </View>

        {order.map((index, i) => {
          const action = actions[index];
          const record = records[index];
          const status = paymentStatus(action);
          return (
            <View key={action.id} style={[styles.row, i % 2 === 1 && styles.striped]}>
              {show.date && (
                <ThemedText style={styles.date}>
                  {record.start_at
                    ? shortDate(splitDateTime(record.start_at).date, i18n.language)
                    : t('trips.beforeAfter')}
                </ThemedText>
              )}
              <Link href={{ pathname: '/action/[id]', params: { id: action.id } }} asChild>
                <Pressable style={styles.eventCell}>
                  <TypeIcon typeKey={record.type_key} color={STATUS_COLORS[status]} size={30} />
                  <ThemedText style={styles.eventName} numberOfLines={2}>
                    {action.name}
                  </ThemedText>
                </Pressable>
              </Link>
              {show.start && (
                <EdgeCell time={splitDateTime(record.start_at).time} place={record.start_name} />
              )}
              {show.end && (
                <EdgeCell
                  time={when(record.end_at, i18n.language, splitDateTime(record.start_at).date)}
                  place={endPlace(record)}
                />
              )}
              {members.map((m) => {
                const shares = action.participantIds.includes(m.user_id);
                const paid = paidBy(action, m.user_id);
                return (
                  <ThemedText
                    key={m.user_id}
                    style={[styles.member, styles.num, paid > 0 ? styles.paid : styles.muted]}>
                    {paid > 0 ? money(paid) : shares ? money(0) : '×'}
                  </ThemedText>
                );
              })}
              <ThemedText style={[styles.price, styles.num, styles.bold]}>
                {action.price === null ? '—' : money(action.price)}
              </ThemedText>
            </View>
          );
        })}

        <View style={[styles.row, styles.totals]}>
          {show.date && <View style={styles.date} />}
          <ThemedText style={[styles.event, styles.bold, styles.right]}>
            {t('budget.totalPaid')}
          </ThemedText>
          {edgeSpace > 0 && <View style={{ width: edgeSpace }} />}
          {members.map((m) => (
            <ThemedText key={m.user_id} style={[styles.member, styles.num, styles.bold]}>
              {money(balanceOf.get(m.user_id)?.paid ?? 0)}
            </ThemedText>
          ))}
          <ThemedText style={[styles.price, styles.num, styles.bold]}>
            {money(budget.totalPaid)}
          </ThemedText>
        </View>
        <View style={styles.row}>
          {show.date && <View style={styles.date} />}
          <ThemedText style={[styles.event, styles.right]} themeColor="textSecondary">
            {t('budget.totalTrip')}
          </ThemedText>
          {edgeSpace > 0 && <View style={{ width: edgeSpace }} />}
          {members.map((m) => (
            <ThemedText key={m.user_id} style={[styles.member, styles.num]}>
              {money(balanceOf.get(m.user_id)?.share ?? 0)}
            </ThemedText>
          ))}
          <ThemedText style={[styles.price, styles.num]}>{money(budget.totalPrice)}</ThemedText>
        </View>
        <View style={[styles.row, styles.totals]}>
          {show.date && <View style={styles.date} />}
          <ThemedText style={[styles.event, styles.bold, styles.right]}>
            {t('budget.stillToPay')}
          </ThemedText>
          {edgeSpace > 0 && <View style={{ width: edgeSpace }} />}
          {members.map((m) => {
            const b = balanceOf.get(m.user_id);
            if (!b) return <View key={m.user_id} style={styles.member} />;
            return (
              <View key={m.user_id} style={[styles.member, styles.center]}>
                <View style={[styles.pill, { backgroundColor: STATUS_COLORS[balanceStatus(b)] }]}>
                  <ThemedText style={styles.pillText}>{money(b.stillToPay)}</ThemedText>
                </View>
              </View>
            );
          })}
          <View style={[styles.price, styles.center]}>
            <View style={[styles.pill, { backgroundColor: Palette.warning }]}>
              <ThemedText style={styles.pillText}>{money(budget.stillToPayToVendors)}</ThemedText>
            </View>
          </View>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  // Edge to edge and right under the bar: past the page's padding, to give
  // the columns more room.
  bleed: { marginHorizontal: -Spacing.four, marginTop: -Spacing.four },
  scroll: { flexGrow: 1 },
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
  totals: { backgroundColor: '#f5f5f5' },
  // The events column takes the room left over on a wide screen.
  event: {
    width: EVENT_COL,
    flexGrow: 1,
    paddingHorizontal: Spacing.two,
  },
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
  member: { width: MEMBER_COL, paddingHorizontal: Spacing.one },
  meName: { fontFamily: FontFamily.bold, color: Palette.danger },
  memberName: { flexDirection: 'row', alignItems: 'center', gap: 2, maxWidth: '100%' },
  price: { width: PRICE_COL + Spacing.two, paddingLeft: Spacing.two, paddingRight: Spacing.four },
  center: { alignItems: 'center' },
  num: { textAlign: 'center', fontSize: 16 },
  date: { width: DATE_COL, paddingLeft: Spacing.four, paddingRight: Spacing.two, fontSize: 16 },
  right: { textAlign: 'right' },
  left: { textAlign: 'left' },
  edge: { width: EDGE_CELL_WIDTH, paddingHorizontal: Spacing.two },
  bold: { fontFamily: FontFamily.bold },
  paid: { color: Palette.primary },
  muted: { color: Palette.lightgrey },
  pill: { borderRadius: 4, paddingHorizontal: Spacing.two, paddingVertical: 2 },
  pillText: { color: '#ffffff', fontFamily: FontFamily.bold, fontSize: 15, lineHeight: 20 },
});
