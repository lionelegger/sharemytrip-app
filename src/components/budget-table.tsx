import { Link } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Avatar } from '@/components/avatar';
import { STATUS_COLORS } from '@/components/budget-view';
import { ThemedText } from '@/components/themed-text';
import { TypeIcon } from '@/components/type-icon';
import { FontFamily, Palette, Spacing } from '@/constants/theme';
import { balanceStatus, paymentStatus, type TripBudget, type TripAction } from '@/domain/budget';
import { formatMoney } from '@/i18n';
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
}: {
  records: ActionRecord[];
  actions: TripAction[];
  members: Member[];
  budget: TripBudget;
  currency: string;
  me: string | undefined;
}) {
  const { t } = useTranslation();
  const money = (n: number) => formatMoney(n, currency);
  const balanceOf = new Map(budget.members.map((b) => [b.memberId, b]));

  return (
    <ScrollView horizontal contentContainerStyle={styles.scroll}>
      <View style={styles.table}>
        <View style={[styles.row, styles.head]}>
          <ThemedText style={[styles.event, styles.headText]}>{t('action.events')}</ThemedText>
          {members.map((m) => (
            <View key={m.user_id} style={[styles.member, styles.center]}>
              <Avatar avatar={m.avatar} name={m.first_name || m.email || '?'} size={40} />
              <ThemedText
                type="small"
                numberOfLines={1}
                style={m.user_id === me ? styles.meName : undefined}>
                {m.first_name || m.email}
              </ThemedText>
            </View>
          ))}
          <ThemedText style={[styles.price, styles.headText]}>{t('budget.price')}</ThemedText>
        </View>

        {actions.map((action, i) => {
          const record = records[i];
          const status = paymentStatus(action);
          return (
            <View key={action.id} style={[styles.row, i % 2 === 1 && styles.striped]}>
              <Link href={{ pathname: '/action/[id]', params: { id: action.id } }} asChild>
                <Pressable style={styles.eventCell}>
                  <TypeIcon typeKey={record.type_key} color={STATUS_COLORS[status]} size={30} />
                  <ThemedText style={styles.eventName} numberOfLines={2}>
                    {action.name}
                  </ThemedText>
                </Pressable>
              </Link>
              {members.map((m) => {
                const shares = action.participantIds.includes(m.user_id);
                const paid = action.payments
                  .filter((p) => p.memberId === m.user_id)
                  .reduce((sum, p) => sum + p.amount, 0);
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
          <ThemedText style={[styles.event, styles.bold, styles.right]}>
            {t('budget.totalPaid')}
          </ThemedText>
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
          <ThemedText style={[styles.event, styles.right]} themeColor="textSecondary">
            {t('budget.totalTrip')}
          </ThemedText>
          {members.map((m) => (
            <ThemedText key={m.user_id} style={[styles.member, styles.num]}>
              {money(balanceOf.get(m.user_id)?.share ?? 0)}
            </ThemedText>
          ))}
          <ThemedText style={[styles.price, styles.num]}>{money(budget.totalPrice)}</ThemedText>
        </View>
        <View style={[styles.row, styles.totals]}>
          <ThemedText style={[styles.event, styles.bold, styles.right]}>
            {t('budget.stillToPay')}
          </ThemedText>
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
  scroll: { flexGrow: 1, justifyContent: 'center' },
  table: { backgroundColor: '#ffffff', borderRadius: 4, overflow: 'hidden' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 52,
    borderBottomWidth: 1,
    borderBottomColor: Palette.border,
  },
  striped: { backgroundColor: '#f9f9f9' },
  head: { paddingVertical: Spacing.two },
  headText: { fontFamily: FontFamily.bold, color: Palette.darkgrey, textAlign: 'center' },
  totals: { backgroundColor: '#f5f5f5' },
  event: { width: EVENT_COL, paddingHorizontal: Spacing.two },
  eventCell: {
    width: EVENT_COL,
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
  price: { width: PRICE_COL, paddingHorizontal: Spacing.two },
  center: { alignItems: 'center' },
  num: { textAlign: 'center', fontSize: 16 },
  right: { textAlign: 'right' },
  bold: { fontFamily: FontFamily.bold },
  paid: { color: Palette.primary },
  muted: { color: Palette.lightgrey },
  pill: { borderRadius: 4, paddingHorizontal: Spacing.two, paddingVertical: 2 },
  pillText: { color: '#ffffff', fontFamily: FontFamily.bold, fontSize: 15, lineHeight: 20 },
});
