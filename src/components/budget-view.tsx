import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Palette, Spacing } from '@/constants/theme';
import {
  computeBudget,
  paymentStatus,
  settle,
  type PaymentStatus,
  type Settlement,
  type Transfer,
  type TripAction,
} from '@/domain/budget';
import { Chip } from '@/components/ui/form';
import { formatMoney } from '@/i18n';

/** The original app's status colours. */
export const STATUS_COLORS: Record<PaymentStatus, string> = {
  not_priced: Palette.primary,
  nothing_paid: Palette.danger,
  partially_paid: Palette.warning,
  all_paid: Palette.success,
  overpaid: Palette.darkgrey,
};

type Props = {
  names: Record<string, string>;
  actions: TripAction[];
  currency: string;
  transfers?: Transfer[];
  /** Records a refund between two travellers. */
  onSettle?: (s: Settlement) => void;
  /** Hides the list of events, when the page shows them already. */
  showActions?: boolean;
  /** Hides each traveller's balance, when the page shows them already. */
  showBalances?: boolean;
};

/** Trip events with their payment status, each traveller's balance, and who refunds whom. */
export function BudgetView({
  names,
  actions,
  currency,
  transfers = [],
  onSettle,
  showActions = true,
  showBalances = true,
}: Props) {
  const { t } = useTranslation();
  const money = (n: number) => formatMoney(n, currency);
  const budget = computeBudget(Object.keys(names), actions, transfers);
  const settlements = settle(budget);
  const name = (id: string) => names[id] ?? '?';

  return (
    <>
      {showActions && (
        <ThemedView type="backgroundElement" style={styles.card}>
          {actions.map((action) => {
            const status = paymentStatus(action);
            return (
              <View key={action.id} style={styles.row}>
                <View style={[styles.dot, { backgroundColor: STATUS_COLORS[status] }]} />
                <ThemedText style={styles.grow}>{action.name}</ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  {action.price === null ? t(`status.${status}`) : money(action.price)}
                </ThemedText>
              </View>
            );
          })}
        </ThemedView>
      )}

      {showBalances && (
        <>
          <ThemedText type="smallBold" style={styles.section}>
            {t('budget.title')}
          </ThemedText>
          <ThemedView type="backgroundElement" style={styles.card}>
            {budget.members.map((m) => (
              <View key={m.memberId} style={styles.row}>
                <ThemedText style={styles.grow}>{name(m.memberId)}</ThemedText>
                <ThemedText type="small">
                  {t('budget.stillToPay')}: {money(m.stillToPay)}
                </ThemedText>
              </View>
            ))}
            <View style={styles.row}>
              <ThemedText style={styles.grow}>{t('budget.toVendors')}</ThemedText>
              <ThemedText type="small">{money(budget.stillToPayToVendors)}</ThemedText>
            </View>
          </ThemedView>
        </>
      )}

      <ThemedText type="smallBold" style={styles.section}>
        {t('budget.whoRefundsWhom')}
      </ThemedText>
      <ThemedView type="backgroundElement" style={styles.card}>
        {settlements.length === 0 && <ThemedText>{t('budget.allSettled')}</ThemedText>}
        {settlements.map((s, i) => (
          <View key={i} style={styles.row}>
            <ThemedText style={styles.grow}>
              {s.toId === null
                ? t('budget.paysVendors', { from: name(s.fromId), amount: money(s.amount) })
                : t('budget.pays', {
                    from: name(s.fromId),
                    to: name(s.toId),
                    amount: money(s.amount),
                  })}
            </ThemedText>
            {s.toId !== null && onSettle && (
              <Chip label={t('settle.markDone')} selected={false} onPress={() => onSettle(s)} />
            )}
          </View>
        ))}
      </ThemedView>
    </>
  );
}

export const cardStyles = StyleSheet.create({
  card: { borderRadius: Spacing.three, padding: Spacing.three, gap: Spacing.two },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  section: { marginTop: Spacing.three },
});

const styles = StyleSheet.create({
  ...cardStyles,
  dot: { width: 10, height: 10, borderRadius: 5 },
  grow: { flex: 1 },
});
