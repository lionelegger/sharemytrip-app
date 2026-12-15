import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BottomTabInset, MaxContentWidth, Spacing, TopTabInset } from '@/constants/theme';
import { computeBudget, paymentStatus, settle, type TripAction } from '@/domain/budget';
import { formatMoney } from '@/i18n';

// Demo data until the app is connected to Supabase.
const CURRENCY = 'EUR';
const MEMBERS: Record<string, string> = { toto: 'Toto', tata: 'Tata', titi: 'Titi' };
const ACTIONS: TripAction[] = [
  {
    id: 'flight',
    name: 'Flight to Bangkok',
    price: 240000,
    participantIds: ['toto', 'tata'],
    payments: [{ id: 'p1', memberId: 'toto', amount: 240000 }],
  },
  {
    id: 'hotel',
    name: '2 nights Hotel',
    price: 80000,
    participantIds: ['toto', 'tata'],
    payments: [{ id: 'p2', memberId: 'tata', amount: 80000 }],
  },
  {
    id: 'museum',
    name: 'Museum',
    price: 60000,
    participantIds: ['toto', 'tata', 'titi'],
    payments: [{ id: 'p3', memberId: 'toto', amount: 40000 }],
  },
  { id: 'bowling', name: 'Bowling', price: null, participantIds: ['tata', 'titi'], payments: [] },
];

const STATUS_COLORS = {
  not_priced: '#2F6DB5',
  nothing_paid: '#8E1B10',
  partially_paid: '#E39B4B',
  all_paid: '#2E7D32',
  overpaid: '#6E6E6E',
} as const;

export default function HomeScreen() {
  const { t } = useTranslation();
  const money = (n: number) => formatMoney(n, CURRENCY);
  const budget = computeBudget(Object.keys(MEMBERS), ACTIONS);
  const settlements = settle(budget);

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <ScrollView contentContainerStyle={styles.content}>
          <ThemedText type="subtitle">{t('app.name')}</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {t('app.tagline')}
          </ThemedText>

          <ThemedText type="smallBold" style={styles.section}>
            {t('budget.demoTitle')}
          </ThemedText>
          <ThemedView type="backgroundElement" style={styles.card}>
            {ACTIONS.map((action) => {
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

          <ThemedText type="smallBold" style={styles.section}>
            {t('budget.title')}
          </ThemedText>
          <ThemedView type="backgroundElement" style={styles.card}>
            {budget.members.map((m) => (
              <View key={m.memberId} style={styles.row}>
                <ThemedText style={styles.grow}>{MEMBERS[m.memberId]}</ThemedText>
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

          <ThemedText type="smallBold" style={styles.section}>
            {t('budget.whoRefundsWhom')}
          </ThemedText>
          <ThemedView type="backgroundElement" style={styles.card}>
            {settlements.length === 0 && <ThemedText>{t('budget.allSettled')}</ThemedText>}
            {settlements.map((s, i) => (
              <ThemedText key={i}>
                {s.toId === null
                  ? t('budget.paysVendors', { from: MEMBERS[s.fromId], amount: money(s.amount) })
                  : t('budget.pays', { from: MEMBERS[s.fromId], to: MEMBERS[s.toId], amount: money(s.amount) })}
              </ThemedText>
            ))}
          </ThemedView>
        </ScrollView>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, flexDirection: 'row', justifyContent: 'center' },
  safeArea: { flex: 1, maxWidth: MaxContentWidth },
  content: {
    padding: Spacing.four,
    paddingTop: TopTabInset + Spacing.four,
    paddingBottom: BottomTabInset + Spacing.four,
    gap: Spacing.two,
  },
  section: { marginTop: Spacing.three },
  card: { borderRadius: Spacing.three, padding: Spacing.three, gap: Spacing.two },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  dot: { width: 10, height: 10, borderRadius: 5 },
  grow: { flex: 1 },
});
