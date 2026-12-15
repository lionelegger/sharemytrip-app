import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { cardStyles } from '@/components/budget-view';
import { Screen } from '@/components/screen';
import { TravellersSettings } from '@/components/travellers-settings';
import { ThemedText } from '@/components/themed-text';
import { DateTimeField } from '@/components/ui/date-time-field';
import { Button, ErrorText, TextField } from '@/components/ui/form';
import { Spacing } from '@/constants/theme';
import { useAuth } from '@/lib/auth';
import { confirm } from '@/lib/confirm';
import { countActions, deleteTrip, getTrip, updateTrip, type Trip } from '@/lib/trips';

/** The trip owner's settings: name, dates, currency, travellers, and deleting the trip. */
export default function TripSettingsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useTranslation();
  const { session } = useAuth();
  const [trip, setTrip] = useState<Trip | null | undefined>(undefined);
  const [eventCount, setEventCount] = useState(0);
  const [name, setName] = useState('');
  const [currency, setCurrency] = useState('');
  const [dateStart, setDateStart] = useState('');
  const [dateEnd, setDateEnd] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([getTrip(id), countActions(id)])
      .then(([found, count]) => {
        setTrip(found);
        setEventCount(count);
        if (found) {
          setName(found.name);
          setCurrency(found.currency);
          setDateStart(found.date_start ?? '');
          setDateEnd(found.date_end ?? '');
        }
      })
      .catch((e: Error) => setError(e.message));
  }, [id]);

  if (trip === undefined && !error) {
    return (
      <Screen inTabs={false}>
        <ActivityIndicator />
      </Screen>
    );
  }
  if (!trip || trip.owner_id !== session?.user.id) {
    return (
      <Screen inTabs={false}>
        <ErrorText message={error ?? t('tripSettings.ownerOnly')} />
      </Screen>
    );
  }
  const current = trip;
  const lockCurrency = eventCount > 0;

  async function save() {
    setError(null);
    if (!name.trim()) return setError(t('tripSettings.nameRequired'));
    const code = currency.trim().toUpperCase();
    if (!/^[A-Z]{3}$/.test(code)) return setError(t('tripSettings.invalidCurrency'));
    if (dateStart && dateEnd && dateEnd < dateStart)
      return setError(t('tripSettings.endBeforeStart'));
    setBusy(true);
    try {
      await updateTrip(current.id, {
        name: name.trim(),
        currency: code,
        date_start: dateStart || null,
        date_end: dateEnd || null,
      });
      router.back();
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }

  async function remove() {
    const ok = await confirm(
      t('tripSettings.deleteTitle', { name: current.name }),
      t('tripSettings.deleteMessage'),
      t('tripSettings.delete'),
      t('action.cancel'),
    );
    if (!ok) return;
    setBusy(true);
    try {
      await deleteTrip(current.id);
      router.dismissTo('/');
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }

  return (
    <Screen inTabs={false}>
      <Stack.Screen options={{ title: t('tripSettings.title') }} />

      <TextField label={t('trips.name')} value={name} onChangeText={setName} />

      <View style={styles.row}>
        <View style={styles.grow}>
          <DateTimeField
            mode="date"
            label={t('tripSettings.start')}
            value={dateStart}
            onChange={setDateStart}
          />
        </View>
        <View style={styles.grow}>
          <DateTimeField
            mode="date"
            label={t('tripSettings.end')}
            value={dateEnd}
            onChange={setDateEnd}
            fallback={dateStart}
          />
        </View>
      </View>

      <TextField
        label={t('trips.currency')}
        value={currency}
        onChangeText={setCurrency}
        autoCapitalize="characters"
        maxLength={3}
        editable={!lockCurrency}
        style={lockCurrency && styles.locked}
      />
      {lockCurrency ? (
        <ThemedText type="small" themeColor="textSecondary">
          {t('tripSettings.currencyLocked')}
        </ThemedText>
      ) : null}

      <ErrorText message={error} />
      <Button title={t('action.save')} onPress={save} busy={busy} />

      <TravellersSettings trip={current} me={session.user.id} />

      <ThemedText type="smallBold" style={cardStyles.section}>
        {t('tripSettings.dangerZone')}
      </ThemedText>
      <Button title={t('tripSettings.delete')} variant="danger" onPress={remove} disabled={busy} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: Spacing.two },
  grow: { flex: 1 },
  locked: { opacity: 0.5 },
});
