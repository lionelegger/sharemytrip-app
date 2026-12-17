import { router, Stack, useLocalSearchParams } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import lightSymbol from 'expo-symbols/androidWeights/light';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { ColorPicker, TRIP_COLORS } from '@/components/color-picker';
import { Screen } from '@/components/screen';
import { TravellersSettings } from '@/components/travellers-settings';
import { TripNav, tripNavHeader } from '@/components/trip-nav';
import { ThemedText } from '@/components/themed-text';
import { DateTimeField } from '@/components/ui/date-time-field';
import { Button, ErrorText, Field, TextField } from '@/components/ui/form';
import { Palette, Spacing } from '@/constants/theme';
import { useAuth } from '@/lib/auth';
import { confirm } from '@/lib/confirm';
import {
  countActions,
  createTrip,
  deleteTrip,
  getTrip,
  updateTrip,
  type Trip,
  type TripChanges,
} from '@/lib/trips';

/**
 * The trip owner's settings: name, dates, currency, colour, travellers, and
 * deleting the trip. Changes save themselves a moment after typing stops.
 * With the id 'new', the same form creates a trip.
 */
export default function TripSettingsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const isNew = id === 'new';
  const { t } = useTranslation();
  const { session } = useAuth();
  const [trip, setTrip] = useState<Trip | null | undefined>(undefined);
  const [eventCount, setEventCount] = useState(0);
  const [name, setName] = useState('');
  const [currency, setCurrency] = useState(isNew ? 'EUR' : '');
  const [dateStart, setDateStart] = useState('');
  const [dateEnd, setDateEnd] = useState('');
  const [color, setColor] = useState<string>(TRIP_COLORS[0]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved' | 'failed'>('idle');

  // Autosave bookkeeping: what was last saved (as JSON), the latest valid
  // changes, the pending timer, and the save in flight.
  const savedJson = useRef<string | null>(null);
  const latest = useRef<TripChanges | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const queue = useRef<Promise<void>>(Promise.resolve());
  const deleted = useRef(false);

  useEffect(() => {
    if (isNew) return;
    Promise.all([getTrip(id), countActions(id)])
      .then(([found, count]) => {
        setTrip(found);
        setEventCount(count);
        if (found) {
          setName(found.name);
          setCurrency(found.currency);
          setDateStart(found.date_start ?? '');
          setDateEnd(found.date_end ?? '');
          setColor(found.color ?? TRIP_COLORS[0]);
          savedJson.current = JSON.stringify({
            name: found.name,
            currency: found.currency,
            date_start: found.date_start,
            date_end: found.date_end,
            color: found.color ?? TRIP_COLORS[0],
          });
        }
      })
      .catch((e: Error) => setError(e.message));
  }, [id, isNew]);

  /** The form's values, or null after showing why they can't be saved. */
  function checked(): TripChanges | null {
    setError(null);
    const code = currency.trim().toUpperCase();
    if (!name.trim()) setError(t('tripSettings.nameRequired'));
    else if (!/^[A-Z]{3}$/.test(code)) setError(t('tripSettings.invalidCurrency'));
    else if (dateStart && dateEnd && dateEnd < dateStart)
      setError(t('tripSettings.endBeforeStart'));
    else
      return {
        name: name.trim(),
        currency: code,
        date_start: dateStart || null,
        date_end: dateEnd || null,
        color,
      };
    return null;
  }

  const saveNow = useCallback(() => {
    queue.current = queue.current.then(async () => {
      const changes = latest.current;
      if (!changes || deleted.current) return;
      const json = JSON.stringify(changes);
      if (json === savedJson.current) return;
      setSaveState('saving');
      try {
        await updateTrip(id, changes);
        savedJson.current = json;
        setSaveState('saved');
      } catch (e) {
        setError((e as Error).message);
        setSaveState('failed');
      }
    });
    return queue.current;
  }, [id]);

  // Save a moment after each valid change to an existing trip.
  useEffect(() => {
    if (isNew || savedJson.current === null) return;
    const changes = checked();
    if (!changes) return;
    latest.current = changes;
    if (JSON.stringify(changes) === savedJson.current) return;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      timer.current = null;
      saveNow();
    }, 700);
    // checked() reads the same state listed here.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [name, currency, dateStart, dateEnd, color, isNew, saveNow]);

  // Leaving the page saves what is still waiting.
  useEffect(
    () => () => {
      if (timer.current) {
        clearTimeout(timer.current);
        saveNow();
      }
    },
    [saveNow],
  );

  async function create() {
    const fields = checked();
    if (!fields || !session) return;
    setBusy(true);
    try {
      const created = await createTrip({
        name: fields.name,
        currency: fields.currency,
        ownerId: session.user.id,
        dateStart: fields.date_start,
        dateEnd: fields.date_end,
        color: fields.color,
      });
      router.replace({ pathname: '/trip/[id]', params: { id: created.id } });
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }

  if (isNew) {
    return (
      <Screen inTabs={false}>
        <Stack.Screen options={{ title: t('trips.newTrip') }} />
        <TripForm
          name={name}
          setName={setName}
          dateStart={dateStart}
          setDateStart={setDateStart}
          dateEnd={dateEnd}
          setDateEnd={setDateEnd}
          currency={currency}
          setCurrency={setCurrency}
          lockCurrency={false}
          color={color}
          setColor={setColor}
        />
        <ErrorText message={error} />
        <Button title={t('trips.create')} onPress={create} busy={busy} />
      </Screen>
    );
  }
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

  async function remove() {
    const ok = await confirm(
      t('tripSettings.deleteTitle', { name: current.name }),
      t('tripSettings.deleteMessage'),
      t('tripSettings.delete'),
      t('action.cancel'),
    );
    if (!ok) return;
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    deleted.current = true;
    setBusy(true);
    try {
      await deleteTrip(current.id);
      router.dismissTo('/');
    } catch (e) {
      setError((e as Error).message);
      deleted.current = false;
      setBusy(false);
    }
  }

  return (
    <Screen inTabs={false}>
      <Stack.Screen
        options={{
          title: current.name,
          ...tripNavHeader(<TripNav tripId={current.id} active="settings" settings />),
        }}
      />
      {saveState !== 'idle' ? (
        <ThemedText type="small" themeColor="textSecondary" style={styles.saveState}>
          {t(`action.${saveState}`)}
        </ThemedText>
      ) : null}

      <TripForm
        name={name}
        setName={setName}
        dateStart={dateStart}
        setDateStart={setDateStart}
        dateEnd={dateEnd}
        setDateEnd={setDateEnd}
        currency={currency}
        setCurrency={setCurrency}
        lockCurrency={lockCurrency}
        color={color}
        setColor={setColor}
      />

      <ErrorText message={error} />

      <TravellersSettings trip={current} me={session.user.id} />

      {/* Deleting is rare and final: a quiet link at the very end, confirmed first. */}
      <Pressable
        accessibilityRole="button"
        onPress={remove}
        disabled={busy}
        style={({ pressed }) => [styles.delete, (pressed || busy) && styles.dimmed]}>
        <SymbolView
          name={{ ios: 'trash', android: 'delete', web: 'delete' }}
          weight={{ ios: 'light', android: lightSymbol }}
          size={16}
          tintColor={Palette.danger}
        />
        <ThemedText type="small" style={styles.deleteText}>
          {t('tripSettings.delete')}
        </ThemedText>
      </Pressable>
    </Screen>
  );
}

/** Name, dates and currency: the same fields to create a trip or change it. */
function TripForm(props: {
  name: string;
  setName: (v: string) => void;
  dateStart: string;
  setDateStart: (v: string) => void;
  dateEnd: string;
  setDateEnd: (v: string) => void;
  currency: string;
  setCurrency: (v: string) => void;
  lockCurrency: boolean;
  color: string;
  setColor: (v: string) => void;
}) {
  const { t } = useTranslation();
  return (
    <>
      <TextField
        label={t('trips.name')}
        placeholder={t('trips.namePlaceholder')}
        value={props.name}
        onChangeText={props.setName}
      />
      <View style={styles.row}>
        <View style={styles.grow}>
          <DateTimeField
            mode="date"
            label={t('tripSettings.start')}
            value={props.dateStart}
            onChange={props.setDateStart}
          />
        </View>
        <View style={styles.grow}>
          <DateTimeField
            mode="date"
            label={t('tripSettings.end')}
            value={props.dateEnd}
            onChange={props.setDateEnd}
            fallback={props.dateStart}
          />
        </View>
      </View>
      <TextField
        label={t('trips.currency')}
        value={props.currency}
        onChangeText={(v) => props.setCurrency(v.toUpperCase())}
        autoCapitalize="characters"
        maxLength={3}
        editable={!props.lockCurrency}
        style={props.lockCurrency && styles.locked}
      />
      {props.lockCurrency ? (
        <ThemedText type="small" themeColor="textSecondary">
          {t('tripSettings.currencyLocked')}
        </ThemedText>
      ) : null}
      <Field label={t('tripSettings.color')}>
        <ColorPicker
          value={props.color}
          onChange={props.setColor}
          label={(n) => t('tripSettings.colorNumber', { number: n })}
        />
      </Field>
    </>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: Spacing.two },
  grow: { flex: 1 },
  locked: { opacity: 0.5 },
  // Where the header showed it before the trip navigation took its place.
  delete: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: Spacing.one,
    marginTop: Spacing.five,
    paddingVertical: Spacing.one,
  },
  deleteText: { color: Palette.danger },
  dimmed: { opacity: 0.6 },
  saveState: { alignSelf: 'flex-end', marginBottom: -Spacing.three },
});
