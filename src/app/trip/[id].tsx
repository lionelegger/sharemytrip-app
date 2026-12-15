import { Link, Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { BudgetView, cardStyles, STATUS_COLORS } from '@/components/budget-view';
import { Avatar } from '@/components/avatar';
import { Screen } from '@/components/screen';
import { PlanAction } from '@/components/plan-action';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Button, ErrorText, TextField } from '@/components/ui/form';
import { Palette, Spacing } from '@/constants/theme';
import { paymentStatus, type Settlement, type Transfer } from '@/domain/budget';
import { pickerDate } from '@/domain/dates';
import { groupByDay } from '@/domain/plan';
import {
  listActions,
  listTransfers,
  recordTransfer,
  toBudgetActions,
  type ActionRecord,
} from '@/lib/actions';
import { useAuth } from '@/lib/auth';
import { addMemberByEmail, getTrip, listMembers, type Member, type Trip } from '@/lib/trips';

export default function TripScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t, i18n } = useTranslation();
  const { session } = useAuth();
  const [trip, setTrip] = useState<Trip | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [actions, setActions] = useState<ActionRecord[]>([]);
  const [transfers, setTransfers] = useState<Transfer[]>([]);
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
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

  const isOwner = trip !== null && trip.owner_id === session?.user.id;

  async function addMember() {
    if (!email.trim()) return;
    setBusy(true);
    setError(null);
    try {
      const found = await addMemberByEmail(id, email);
      if (!found) setError(t('trips.memberNotFound'));
      else {
        setEmail('');
        setMembers(await listMembers(id));
      }
    } catch (e) {
      setError((e as Error).message);
    }
    setBusy(false);
  }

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

  const names = Object.fromEntries(members.map((m) => [m.user_id, m.first_name || m.email || '?']));
  const budgetActions = toBudgetActions(actions);
  const statusOf = new Map(actions.map((a, i) => [a.id, paymentStatus(budgetActions[i])]));

  return (
    <Screen inTabs={false}>
      <Stack.Screen
        options={{
          title: trip.name,
          headerRight: isOwner
            ? () => (
                <Link href={{ pathname: '/trip-settings/[id]', params: { id: trip.id } }} asChild>
                  <Pressable accessibilityRole="button" hitSlop={8} style={styles.settings}>
                    <ThemedText style={styles.settingsText}>⚙︎ {t('tripSettings.title')}</ThemedText>
                  </Pressable>
                </Link>
              )
            : undefined,
        }}
      />

      {actions.length > 0 && (
        <Link href={{ pathname: '/trip-map/[id]', params: { id: trip.id } }} asChild>
          <Pressable accessibilityRole="button" style={styles.mapButton}>
            <ThemedText style={styles.mapText}>🗺 {t('map.show')}</ThemedText>
          </Pressable>
        </Link>
      )}
      {actions.length === 0 && (
        <ThemedText themeColor="textSecondary">{t('trips.noActions')}</ThemedText>
      )}
      {groupByDay(actions).map((day) => (
        <View key={day.date ?? 'undated'}>
          <ThemedText style={styles.day}>
            {day.date ? dayTitle(day.date, i18n.language) : t('trips.beforeAfter')}
          </ThemedText>
          <View style={styles.dayActions}>
            {day.items.map((a) => (
              <PlanAction key={a.id} action={a} color={STATUS_COLORS[statusOf.get(a.id)!]} />
            ))}
          </View>
        </View>
      ))}
      {actions.length > 0 && <StatusLegend />}
      <Link href={{ pathname: '/action/[id]', params: { id: 'new', tripId: trip.id } }} asChild>
        <Pressable style={styles.addEvent}>
          <ThemedText type="smallBold" style={styles.addEventText}>
            + {t('action.addEvent')}
          </ThemedText>
        </Pressable>
      </Link>

      {actions.length > 0 && (
        <BudgetView
          names={names}
          actions={budgetActions}
          currency={trip.currency}
          transfers={transfers}
          onSettle={settleUp}
          showActions={false}
        />
      )}

      <ThemedText type="smallBold" style={cardStyles.section}>
        {t('trips.members')}
      </ThemedText>
      <ThemedView type="backgroundElement" style={cardStyles.card}>
        {members.map((m) => (
          <View key={m.user_id} style={[cardStyles.row, styles.member]}>
            <Avatar avatar={m.avatar} name={m.first_name || m.email || '?'} size={40} />
            <ThemedText style={styles.grow}>{m.first_name || m.email}</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {m.user_id === trip.owner_id ? t('trips.owner') : m.email}
            </ThemedText>
          </View>
        ))}
      </ThemedView>

      {isOwner && (
        <View style={styles.addMember}>
          <TextField
            label={t('trips.addMember')}
            placeholder="friend@example.com"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
          />
          <Button title={t('trips.add')} onPress={addMember} busy={busy} variant="secondary" />
        </View>
      )}
      <ErrorText message={error} />
    </Screen>
  );
}

/** '12 March', the plan's day heading, as in the original. */
function dayTitle(date: string, language: string): string {
  return pickerDate('date', date).toLocaleDateString(language, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
}

/** The colour key under the plan, as in the original. */
function StatusLegend() {
  const { t } = useTranslation();
  return (
    <View style={styles.legend}>
      {(Object.keys(STATUS_COLORS) as (keyof typeof STATUS_COLORS)[]).map((status) => (
        <View key={status} style={styles.legendItem}>
          <View style={[styles.legendPill, { backgroundColor: STATUS_COLORS[status] }]} />
          <ThemedText type="small" themeColor="textSecondary">
            {t(`status.${status}`)}
          </ThemedText>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  mapButton: {
    alignSelf: 'center',
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#cccccc',
    borderRadius: 6,
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.four,
  },
  mapText: { fontSize: 20, lineHeight: 26 },
  day: { fontSize: 30, lineHeight: 36, color: '#a3a3a3', marginTop: Spacing.three },
  dayActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    columnGap: Spacing.three,
  },
  legend: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: Spacing.three,
    marginTop: Spacing.two,
  },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: Spacing.one },
  legendPill: { width: 22, height: 12, borderRadius: 6 },
  settings: { paddingHorizontal: Spacing.two },
  settingsText: { color: '#ffffff', fontSize: 18 },
  member: { alignItems: 'center', gap: Spacing.three },
  grow: { flex: 1 },
  addMember: { gap: Spacing.two, marginTop: Spacing.two },
  event: { flexDirection: 'row', alignItems: 'center' },
  right: { alignItems: 'flex-end', gap: Spacing.one },
  addEvent: { paddingVertical: Spacing.two },
  addEventText: { color: Palette.primary },
});
