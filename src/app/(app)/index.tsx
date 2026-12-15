import { Link, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet } from 'react-native';

import { cardStyles } from '@/components/budget-view';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Button, ErrorText, TextField } from '@/components/ui/form';
import { useAuth } from '@/lib/auth';
import { createTrip, listTrips, type Trip } from '@/lib/trips';

export default function TripsScreen() {
  const { t } = useTranslation();
  const { session } = useAuth();
  const [trips, setTrips] = useState<Trip[] | null>(null);
  const [name, setName] = useState('');
  const [currency, setCurrency] = useState('EUR');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    listTrips()
      .then(setTrips)
      .catch((e: Error) => setError(e.message));
  }, []);
  useFocusEffect(load);

  async function create() {
    if (!session || !name.trim()) return;
    setBusy(true);
    setError(null);
    try {
      const trip = await createTrip({
        name: name.trim(),
        currency: currency.trim().toUpperCase() || 'EUR',
        ownerId: session.user.id,
      });
      setTrips((list) => [trip, ...(list ?? [])]);
      setName('');
    } catch (e) {
      setError((e as Error).message);
    }
    setBusy(false);
  }

  return (
    <Screen>
      <ThemedText type="subtitle">{t('trips.title')}</ThemedText>

      {trips?.length === 0 && (
        <ThemedText themeColor="textSecondary">{t('trips.empty')}</ThemedText>
      )}
      {trips?.map((trip) => (
        <Link key={trip.id} href={{ pathname: '/trip/[id]', params: { id: trip.id } }} asChild>
          <Pressable>
            <ThemedView type="backgroundElement" style={cardStyles.card}>
              <ThemedText type="smallBold">{trip.name}</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {[trip.date_start, trip.date_end].filter(Boolean).join(' → ') || trip.currency}
              </ThemedText>
            </ThemedView>
          </Pressable>
        </Link>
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
