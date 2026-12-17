import { Redirect, router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { TripCard } from '@/components/trip-card';
import { Button, ErrorText } from '@/components/ui/form';
import { Spacing } from '@/constants/theme';
import { useAuth } from '@/lib/auth';
import { pendingInvite } from '@/lib/invites';
import { listTrips, type TripWithMembers } from '@/lib/trips';

export default function TripsScreen() {
  const { t } = useTranslation();
  const { session } = useAuth();
  const userId = session?.user.id;
  const [pending, setPending] = useState<string | null>(null);
  const [trips, setTrips] = useState<TripWithMembers[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const fetchTrips = useCallback(() => {
    if (!userId || pendingInvite()) return;
    listTrips()
      .then(setTrips)
      .catch((e: Error) => setError(e.message));
  }, [userId]);
  // Load when the screen mounts or the user changes: right after signing in,
  // the screen appears without a focus event, so the focus effect alone
  // would leave the list empty.
  useEffect(fetchTrips, [fetchTrips]);
  // And again on coming back to it, to show changes made elsewhere.
  useFocusEffect(
    useCallback(() => {
      // Back from signing in with an invite link: finish joining first.
      setPending(pendingInvite());
      fetchTrips();
    }, [fetchTrips]),
  );

  if (pending)
    return <Redirect href={{ pathname: '/invite/[token]', params: { token: pending } }} />;

  return (
    <Screen>
      <View style={styles.header}>
        <ThemedText type="subtitle" style={styles.title}>
          {t('trips.title')}
        </ThemedText>
        <Button
          title={t('trips.newTrip')}
          icon={{ ios: 'plus', android: 'add', web: 'add' }}
          onPress={() => router.push({ pathname: '/trip-settings/[id]', params: { id: 'new' } })}
        />
      </View>

      {trips?.length === 0 && (
        <ThemedText themeColor="textSecondary">{t('trips.empty')}</ThemedText>
      )}
      {trips?.map((trip) => (
        <TripCard key={trip.id} trip={trip} me={session?.user.id} />
      ))}

      <ErrorText message={error} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  title: { flex: 1 },
});
