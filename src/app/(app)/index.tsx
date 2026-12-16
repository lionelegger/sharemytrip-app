import { Redirect, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet } from 'react-native';

import { cardStyles } from '@/components/budget-view';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { TripCard } from '@/components/trip-card';
import { Button, ErrorText, TextField } from '@/components/ui/form';
import { useAuth } from '@/lib/auth';
import { pendingInvite } from '@/lib/invites';
import { createTrip, listTrips, type TripWithMembers } from '@/lib/trips';

export default function TripsScreen() {
  const { t } = useTranslation();
  const { session } = useAuth();
  const userId = session?.user.id;
  const [pending, setPending] = useState<string | null>(null);
  const [trips, setTrips] = useState<TripWithMembers[] | null>(null);
  const [name, setName] = useState('');
  const [currency, setCurrency] = useState('EUR');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    // Back from signing in with an invite link: finish joining first.
    const invite = pendingInvite();
    setPending(invite);
    if (invite || !userId) return;
    listTrips()
      .then(setTrips)
      .catch((e: Error) => setError(e.message));
    // Reload when the signed-in user changes: right after signing in, the
    // screen can mount before the client has the new session.
  }, [userId]);
  useFocusEffect(load);

  async function create() {
    if (!session || !name.trim()) return;
    setBusy(true);
    setError(null);
    try {
      await createTrip({
        name: name.trim(),
        currency: currency.trim().toUpperCase() || 'EUR',
        ownerId: session.user.id,
      });
      load();
      setName('');
    } catch (e) {
      setError((e as Error).message);
    }
    setBusy(false);
  }

  if (pending)
    return <Redirect href={{ pathname: '/invite/[token]', params: { token: pending } }} />;

  return (
    <Screen>
      <ThemedText type="subtitle">{t('trips.title')}</ThemedText>

      {trips?.length === 0 && (
        <ThemedText themeColor="textSecondary">{t('trips.empty')}</ThemedText>
      )}
      {trips?.map((trip) => (
        <TripCard key={trip.id} trip={trip} me={session?.user.id} />
      ))}

      <ThemedText type="smallBold" style={styles.section}>
        {t('trips.newTrip')}
      </ThemedText>
      <TextField
        label={t('trips.name')}
        placeholder={t('trips.namePlaceholder')}
        value={name}
        onChangeText={setName}
      />
      <TextField
        label={t('trips.currency')}
        value={currency}
        onChangeText={setCurrency}
        autoCapitalize="characters"
        maxLength={3}
      />
      <ErrorText message={error} />
      <Button title={t('trips.create')} onPress={create} busy={busy} disabled={!name.trim()} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  section: cardStyles.section,
});
