import { Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { BudgetTable } from '@/components/budget-table';
import { BudgetView } from '@/components/budget-view';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { TripNav } from '@/components/trip-nav';
import { ErrorText } from '@/components/ui/form';
import { computeBudget, type Settlement, type Transfer } from '@/domain/budget';
import {
  listActions,
  listTransfers,
  recordTransfer,
  toBudgetActions,
  type ActionRecord,
} from '@/lib/actions';
import { useAuth } from '@/lib/auth';
import { getTrip, listMembers, type Member, type Trip } from '@/lib/trips';

/** The trip's Budget tab: who paid what for each event, balances and refunds. */
export default function TripBudgetScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useTranslation();
  const { session } = useAuth();
  const [trip, setTrip] = useState<Trip | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [actions, setActions] = useState<ActionRecord[]>([]);
  const [transfers, setTransfers] = useState<Transfer[]>([]);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const tr = await getTrip(id);
      if (!tr) {
        setError(t('trips.notFound'));
        return;
      }
      const [ms, as, ts] = await Promise.all([listMembers(id), listActions(id), listTransfers(id)]);
      setTrip(tr);
      setMembers(ms);
      setActions(as);
      setTransfers(ts);
    } catch (e) {
      setError((e as Error).message);
    }
  }, [id, t]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  async function settleUp(s: Settlement) {
    if (s.toId === null) return;
    try {
      await recordTransfer(id, s.fromId, s.toId, s.amount);
      setTransfers(await listTransfers(id));
    } catch (e) {
      setError((e as Error).message);
    }
  }

  if (!trip) {
    return (
      <Screen inTabs={false}>
        <ErrorText message={error} />
      </Screen>
    );
  }

  const budgetActions = toBudgetActions(actions);
  const memberIds = members.map((m) => m.user_id);
  const budget = computeBudget(memberIds, budgetActions, transfers);
  const names = Object.fromEntries(members.map((m) => [m.user_id, m.first_name || m.email || '?']));

  return (
    <View style={styles.screen}>
      <Stack.Screen
        options={{
          title: trip.name,
          headerRight: () => <TripNav tripId={trip.id} active="budget" />,
        }}
      />
      <Screen inTabs={false}>
        {actions.length === 0 ? (
          <ThemedText themeColor="textSecondary">{t('trips.noActions')}</ThemedText>
        ) : (
          <>
            <BudgetTable
              records={actions}
              actions={budgetActions}
              members={members}
              budget={budget}
              currency={trip.currency}
              me={session?.user.id}
            />
            <BudgetView
              names={names}
              actions={budgetActions}
              currency={trip.currency}
              transfers={transfers}
              onSettle={settleUp}
              showActions={false}
              showBalances={false}
            />
          </>
        )}
        <ErrorText message={error} />
      </Screen>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
});
