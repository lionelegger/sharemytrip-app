import { Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { BudgetView, cardStyles } from '@/components/budget-view';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Button, ErrorText, TextField } from '@/components/ui/form';
import { Spacing } from '@/constants/theme';
import type { TripAction } from '@/domain/budget';
import { useAuth } from '@/lib/auth';
import {
  addMemberByEmail,
  getTrip,
  listBudgetActions,
  listMembers,
  type Member,
  type Trip,
} from '@/lib/trips';

export default function TripScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useTranslation();
  const { session } = useAuth();
  const [trip, setTrip] = useState<Trip | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [actions, setActions] = useState<TripAction[]>([]);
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
      const [ms, as] = await Promise.all([listMembers(id), listBudgetActions(id)]);
      setTrip(tr);
      setMembers(ms);
      setActions(as);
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

  const names = Object.fromEntries(members.map((m) => [m.user_id, m.first_name || m.email || '?']));

  return (
    <Screen inTabs={false}>
      <Stack.Screen options={{ title: trip?.name ?? '' }} />
      {trip && <ThemedText type="subtitle">{trip.name}</ThemedText>}

      {!trip && <ErrorText message={error} />}
      {trip && (
        <>
          <ThemedText type="smallBold" style={cardStyles.section}>
            {t('trips.members')}
          </ThemedText>
          <ThemedView type="backgroundElement" style={cardStyles.card}>
            {members.map((m) => (
              <View key={m.user_id} style={cardStyles.row}>
                <ThemedText style={styles.grow}>{m.first_name || m.email}</ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  {m.user_id === trip?.owner_id ? t('trips.owner') : m.email}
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

          <ThemedText type="smallBold" style={cardStyles.section}>
            {t('budget.title')}
          </ThemedText>
          {trip && actions.length === 0 ? (
            <ThemedText themeColor="textSecondary">{t('trips.noActions')}</ThemedText>
          ) : (
            trip && <BudgetView names={names} actions={actions} currency={trip.currency} />
          )}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  grow: { flex: 1 },
  addMember: { gap: Spacing.two, marginTop: Spacing.two },
});
