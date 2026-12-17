import { Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { BudgetTable } from '@/components/budget-table';
import { BudgetView } from '@/components/budget-view';
import {
  filterEvents,
  TripSubNav,
  useEventFilter,
  useSavedView,
  type ViewOption,
} from '@/components/event-filter';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { TripNav, tripNavHeader } from '@/components/trip-nav';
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
const BUDGET_VIEWS = ['list', 'detailed'] as const;
type BudgetViewKey = (typeof BUDGET_VIEWS)[number];

function budgetViewOptions(t: (key: string) => string): ViewOption<BudgetViewKey>[] {
  return [
    {
      key: 'list',
      label: t('planView.list'),
      icon: { ios: 'list.bullet', android: 'list', web: 'list' },
    },
    {
      key: 'detailed',
      label: t('planView.detailed'),
      icon: { ios: 'tablecells', android: 'table', web: 'table' },
    },
  ];
}

export default function TripBudgetScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useTranslation();
  const { session } = useAuth();
  const [trip, setTrip] = useState<Trip | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [actions, setActions] = useState<ActionRecord[]>([]);
  const [transfers, setTransfers] = useState<Transfer[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useEventFilter();
  const [view, setView] = useSavedView('budgetView', BUDGET_VIEWS);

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
  // The table can show only your events. Its totals then cover just those
  // events (refunds between travellers aren't theirs); the refunds below
  // always cover the whole trip.
  const me = session?.user.id;
  const tableRecords = filterEvents(actions, filter, me);
  const tableActions = toBudgetActions(tableRecords);
  const tableBudget = filter === 'all' ? budget : computeBudget(memberIds, tableActions, []);
  const names = Object.fromEntries(members.map((m) => [m.user_id, m.first_name || m.email || '?']));

  return (
    <View style={styles.screen}>
      <Stack.Screen
        options={{
          title: trip.name,
          ...tripNavHeader(
            <TripNav tripId={trip.id} active="budget" settings={trip.owner_id === me} />,
          ),
        }}
      />
      <Screen
        inTabs={false}
        wide
        top={
          actions.length > 0 ? (
            <TripSubNav
              wide
              filter={filter}
              onFilter={setFilter}
              views={budgetViewOptions(t)}
              view={view}
              onView={setView}
            />
          ) : null
        }>
        {actions.length === 0 ? (
          <ThemedText themeColor="textSecondary">{t('trips.noActions')}</ThemedText>
        ) : (
          <>
            <BudgetTable
              records={tableRecords}
              actions={tableActions}
              members={members}
              budget={tableBudget}
              currency={trip.currency}
              me={me}
              detailed={view === 'detailed'}
            />
            {tableRecords.length === 0 ? (
              <ThemedText themeColor="textSecondary">{t('trips.noneOfMine')}</ThemedText>
            ) : null}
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
