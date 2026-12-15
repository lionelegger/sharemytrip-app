import { router, Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { cardStyles } from '@/components/budget-view';
import { HeaderBack } from '@/components/header-back';
import { Screen } from '@/components/screen';
import { TypePicker } from '@/components/type-picker';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { DateTimeField } from '@/components/ui/date-time-field';
import { MemberPicker } from '@/components/member-picker';
import { PlaceField, type Coords } from '@/components/ui/place-field';
import { RateField } from '@/components/ui/rate-field';
import { Button, Chip, ChipRow, ErrorText, TextField, ToggleRow } from '@/components/ui/form';
import { FontFamily, Palette, Spacing } from '@/constants/theme';
import { PAYMENT_METHODS } from '@/domain/action-types';
import { splitEvenly } from '@/domain/budget';
import { amountToInput, joinDateTime, parseAmount, splitDateTime } from '@/domain/money';
import { formatMoney } from '@/i18n';
import {
  addPayment,
  createAction,
  deleteAction,
  deletePayment,
  getAction,
  updateAction,
  type ActionInput,
  type ActionRecord,
} from '@/lib/actions';
import { useAuth } from '@/lib/auth';
import { getTrip, listMembers, type Member, type Trip } from '@/lib/trips';

type Form = {
  typeKey: string;
  name: string;
  price: string;
  currency: string;
  rate: string;
  startName: string;
  startCoords: Coords;
  startDate: string;
  startTime: string;
  endName: string;
  endCoords: Coords;
  endDate: string;
  endTime: string;
  company: string;
  reservation: string;
  note: string;
  private: boolean;
  participantIds: string[];
};

function coordsOf(lat: number | null | undefined, lng: number | null | undefined): Coords {
  return lat != null && lng != null ? { lat, lng } : null;
}

function formFrom(action: ActionRecord | null, trip: Trip, members: Member[]): Form {
  const start = splitDateTime(action?.start_at ?? null);
  const end = splitDateTime(action?.end_at ?? null);
  return {
    typeKey: action?.type_key ?? 'plane',
    name: action?.name ?? '',
    price: amountToInput(action?.price ?? null),
    currency: action?.currency ?? trip.currency,
    rate: String(action?.rate_to_trip ?? 1),
    startName: action?.start_name ?? '',
    startCoords: coordsOf(action?.start_lat, action?.start_lng),
    startDate: start.date,
    startTime: start.time,
    endName: action?.end_name ?? '',
    endCoords: coordsOf(action?.end_lat, action?.end_lng),
    endDate: end.date,
    endTime: end.time,
    company: action?.company ?? '',
    reservation: action?.reservation ?? '',
    note: action?.note ?? '',
    private: action?.private ?? false,
    // A new event is shared by everybody by default.
    participantIds: action?.participantIds ?? members.map((m) => m.user_id),
  };
}

export default function ActionScreen() {
  const { id, tripId } = useLocalSearchParams<{ id: string; tripId?: string }>();
  const isNew = id === 'new';
  const { t } = useTranslation();
  const { session } = useAuth();
  const me = session?.user.id ?? '';

  const [trip, setTrip] = useState<Trip | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [action, setAction] = useState<ActionRecord | null>(null);
  const [form, setForm] = useState<Form | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const existing = isNew ? null : await getAction(id);
      const tid = existing?.trip_id ?? tripId;
      if (!tid || (!isNew && !existing)) {
        setError(t('trips.notFound'));
        return;
      }
      const [tr, ms] = await Promise.all([getTrip(tid), listMembers(tid)]);
      if (!tr) {
        setError(t('trips.notFound'));
        return;
      }
      setTrip(tr);
      setMembers(ms);
      setAction(existing);
      setForm((f) => f ?? formFrom(existing, tr, ms));
    } catch (e) {
      setError((e as Error).message);
    }
  }, [id, isNew, tripId, t]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  if (!form || !trip) {
    return (
      <Screen inTabs={false}>
        <ErrorText message={error} />
      </Screen>
    );
  }

  const set = <K extends keyof Form>(key: K, value: Form[K]) =>
    setForm((f) => (f ? { ...f, [key]: value } : f));
  const toggleParticipant = (userId: string) =>
    set(
      'participantIds',
      form.participantIds.includes(userId)
        ? form.participantIds.filter((u) => u !== userId)
        : [...form.participantIds, userId],
    );
  const nameOf = (userId: string) => {
    const m = members.find((x) => x.user_id === userId);
    return m?.first_name || m?.email || '?';
  };
  const foreign = form.currency.toUpperCase() !== trip.currency;

  async function save() {
    if (!form || !trip) return;
    setError(null);
    if (!form.name.trim()) return setError(t('action.nameRequired'));
    const price = form.price.trim() === '' ? null : parseAmount(form.price);
    if (form.price.trim() !== '' && price === null) return setError(t('action.invalidPrice'));
    const rate = foreign ? Number(form.rate.replace(',', '.')) : 1;
    if (!(rate > 0)) return setError(t('action.invalidRate'));

    const input: ActionInput = {
      trip_id: trip.id,
      type_key: form.typeKey,
      name: form.name.trim(),
      company: form.company.trim() || null,
      reservation: form.reservation.trim() || null,
      note: form.note.trim() || null,
      price,
      currency: form.currency.trim().toUpperCase() || trip.currency,
      rate_to_trip: rate,
      start_name: form.startName.trim() || null,
      start_at: joinDateTime(form.startDate, form.startTime),
      start_lat: form.startCoords?.lat ?? null,
      start_lng: form.startCoords?.lng ?? null,
      end_name: form.endName.trim() || null,
      end_at: joinDateTime(form.endDate, form.endTime),
      end_lat: form.endCoords?.lat ?? null,
      end_lng: form.endCoords?.lng ?? null,
      private: form.private,
    };
    setBusy(true);
    try {
      if (isNew) {
        await createAction(input, me, form.participantIds);
      } else if (action) {
        await updateAction(action.id, input, action.participantIds, form.participantIds);
      }
      backToTrip(trip.id);
    } catch (e) {
      setError((e as Error).message);
    }
    setBusy(false);
  }

  async function remove() {
    if (!action) return;
    setBusy(true);
    try {
      await deleteAction(action.id);
      backToTrip(action.trip_id);
    } catch (e) {
      const message = (e as Error).message;
      setError(message === 'not_allowed' ? t('action.onlyOwnerDeletes') : message);
    }
    setBusy(false);
  }

  return (
    <Screen inTabs={false}>
      <Stack.Screen
        options={{
          title: t(isNew ? 'action.newTitle' : 'action.editTitle'),
          headerLeft: router.canGoBack()
            ? undefined
            : () => (
                <HeaderBack
                  href={{ pathname: '/trip/[id]', params: { id: trip.id } }}
                  label={trip.name}
                />
              ),
        }}
      />
      <ThemedText type="small" themeColor="textSecondary">
        {trip.name}
      </ThemedText>

      <ThemedText type="smallBold" style={cardStyles.section}>
        {t('action.type')}
      </ThemedText>
      <TypePicker value={form.typeKey} onChange={(key) => set('typeKey', key)} />

      <TextField
        label={t('action.name')}
        placeholder={t('action.namePlaceholder')}
        value={form.name}
        onChangeText={(v) => set('name', v)}
      />
      <View style={styles.row}>
        <View style={styles.grow}>
          <TextField
            label={t('action.price')}
            placeholder={t('action.pricePlaceholder')}
            value={form.price}
            onChangeText={(v) => set('price', v)}
            keyboardType="decimal-pad"
          />
        </View>
        <View style={styles.narrow}>
          <TextField
            label={t('action.currency')}
            value={form.currency}
            onChangeText={(v) => set('currency', v.toUpperCase())}
            autoCapitalize="characters"
            maxLength={3}
          />
        </View>
      </View>
      {foreign && (
        <RateField
          from={form.currency.toUpperCase()}
          to={trip.currency}
          startDate={form.startDate}
          value={form.rate}
          onChange={(v) => set('rate', v)}
          manual={action !== null && action.rate_to_trip !== 1}
        />
      )}

      <ThemedText type="smallBold" style={cardStyles.section}>
        {t('action.participants')}
      </ThemedText>
      <MemberPicker
        members={members}
        isSelected={(u) => form.participantIds.includes(u)}
        onPress={toggleParticipant}
        multiple
      />
      <ToggleRow
        label={t('action.private')}
        value={form.private}
        onValueChange={(v) => set('private', v)}
      />

      <ThemedText type="smallBold" style={cardStyles.section}>
        {t('action.departure')}
      </ThemedText>
      <PlaceField
        label={t('action.place')}
        name={form.startName}
        coords={form.startCoords}
        onChange={(name, coords) =>
          setForm((f) => f && { ...f, startName: name, startCoords: coords })
        }
      />
      <View style={styles.row}>
        <View style={styles.grow}>
          <DateTimeField
            mode="date"
            label={t('action.date')}
            value={form.startDate}
            onChange={(v) => set('startDate', v)}
          />
        </View>
        <View style={styles.grow}>
          <DateTimeField
            mode="time"
            label={t('action.time')}
            value={form.startTime}
            onChange={(v) => set('startTime', v)}
          />
        </View>
      </View>

      <ThemedText type="smallBold" style={cardStyles.section}>
        {t('action.arrival')}
      </ThemedText>
      <PlaceField
        label={t('action.place')}
        name={form.endName}
        coords={form.endCoords}
        onChange={(name, coords) => setForm((f) => f && { ...f, endName: name, endCoords: coords })}
      />
      <View style={styles.row}>
        <View style={styles.grow}>
          <DateTimeField
            mode="date"
            label={t('action.date')}
            value={form.endDate}
            onChange={(v) => set('endDate', v)}
            fallback={form.startDate}
          />
        </View>
        <View style={styles.grow}>
          <DateTimeField
            mode="time"
            label={t('action.time')}
            value={form.endTime}
            onChange={(v) => set('endTime', v)}
            fallback={form.startTime}
          />
        </View>
      </View>

      <TextField
        label={t('action.company')}
        value={form.company}
        onChangeText={(v) => set('company', v)}
      />
      <TextField
        label={t('action.reservation')}
        value={form.reservation}
        onChangeText={(v) => set('reservation', v)}
      />
      <TextField
        label={t('action.note')}
        value={form.note}
        onChangeText={(v) => set('note', v)}
        multiline
        style={styles.note}
      />

      <ErrorText message={error} />
      <View style={styles.actions}>
        <View style={styles.grow}>
          <Button title={t('action.save')} onPress={save} busy={busy} />
        </View>
        {action && action.owner_id === me ? (
          <Pressable
            accessibilityRole="button"
            onPress={remove}
            disabled={busy}
            hitSlop={8}
            style={styles.deleteLink}>
            <ThemedText style={styles.deleteText}>{t('action.delete')}</ThemedText>
          </Pressable>
        ) : null}
      </View>

      {action ? (
        <Payments action={action} members={members} me={me} nameOf={nameOf} onChange={load} />
      ) : (
        <ThemedText type="small" themeColor="textSecondary" style={cardStyles.section}>
          {t('action.saveFirst')}
        </ThemedText>
      )}
    </Screen>
  );
}

function Payments({
  action,
  members,
  me,
  nameOf,
  onChange,
}: {
  action: ActionRecord;
  members: Member[];
  me: string;
  nameOf: (id: string) => string;
  onChange: () => void;
}) {
  const { t } = useTranslation();
  const currency = action.currency ?? 'EUR';
  const money = (n: number) => formatMoney(n, currency);
  const [payer, setPayer] = useState(me);
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState<string>('credit_card');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // What I still owe on this event, in its own currency.
  const myShare =
    action.price === null ? 0 : (splitEvenly(action.price, action.participantIds).get(me) ?? 0);
  const myPaid = action.payments.filter((p) => p.user_id === me).reduce((s, p) => s + p.amount, 0);
  const myRemaining = myShare - myPaid;

  async function pay(userId: string, cents: number) {
    setBusy(true);
    setError(null);
    try {
      await addPayment({
        actionId: action.id,
        userId,
        amount: cents,
        methodKey: method,
        currency: action.currency,
        rateToTrip: action.rate_to_trip,
      });
      setAmount('');
      onChange();
    } catch (e) {
      setError((e as Error).message);
    }
    setBusy(false);
  }

  async function addTyped() {
    const cents = parseAmount(amount);
    if (cents === null || cents === 0) return setError(t('action.invalidPrice'));
    await pay(payer, cents);
  }

  async function remove(id: string) {
    setBusy(true);
    try {
      await deletePayment(id);
      onChange();
    } catch (e) {
      setError((e as Error).message);
    }
    setBusy(false);
  }

  return (
    <ThemedView type="backgroundElement" style={styles.paymentsCard}>
      <ThemedText type="smallBold" style={styles.cardTitle}>
        {t('action.payments')}
      </ThemedText>
      <View>
        {action.payments.length === 0 && (
          <ThemedText type="small" themeColor="textSecondary">
            {t('action.noPayments')}
          </ThemedText>
        )}
        {action.payments.map((p) => (
          <View key={p.id} style={[cardStyles.row, styles.paymentRow]}>
            <ThemedText style={styles.grow}>
              {nameOf(p.user_id)}
              {p.method_key ? ` · ${t(`methods.${p.method_key}`)}` : ''}
            </ThemedText>
            <ThemedText type="small">{money(p.amount)}</ThemedText>
            <Chip label={t('action.remove')} selected={false} onPress={() => remove(p.id)} />
          </View>
        ))}
      </View>

      {myShare > 0 && (
        <ThemedText type="small" themeColor="textSecondary">
          {t('action.myShare', { amount: money(myShare) })}
        </ThemedText>
      )}
      {myRemaining > 0 && (
        <Button
          title={t('action.iPaidMyPart', { amount: money(myRemaining) })}
          onPress={() => pay(me, myRemaining)}
          busy={busy}
        />
      )}

      <ThemedText type="smallBold" style={styles.subsection}>
        {t('action.addPayment')}
      </ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        {t('action.paidBy')}
      </ThemedText>
      <MemberPicker members={members} isSelected={(u) => u === payer} onPress={setPayer} />
      <ThemedText type="small" themeColor="textSecondary">
        {t('action.method')}
      </ThemedText>
      <ChipRow>
        {PAYMENT_METHODS.map((key) => (
          <Chip
            key={key}
            label={t(`methods.${key}`)}
            selected={method === key}
            onPress={() => setMethod(key)}
          />
        ))}
      </ChipRow>
      <TextField
        label={`${t('action.amount')} (${currency})`}
        value={amount}
        onChangeText={setAmount}
        keyboardType="decimal-pad"
      />
      <ErrorText message={error} />
      <Button title={t('action.addPayment')} onPress={addTyped} busy={busy} variant="secondary" />
    </ThemedView>
  );
}

/** Back to the trip page, even when this page was opened directly (e.g. a web link). */
function backToTrip(tripId: string) {
  if (router.canGoBack()) router.back();
  else router.replace({ pathname: '/trip/[id]', params: { id: tripId } });
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: Spacing.two },
  grow: { flex: 1 },
  narrow: { width: 90 },
  note: { minHeight: 80, textAlignVertical: 'top' },
  subsection: { marginTop: Spacing.two },
  actions: { flexDirection: 'row', alignItems: 'center', gap: Spacing.four },
  deleteLink: { paddingVertical: Spacing.two },
  deleteText: { color: Palette.danger, fontFamily: FontFamily.bold },
  paymentsCard: {
    borderRadius: 4,
    padding: Spacing.three,
    gap: Spacing.two,
    marginTop: Spacing.four,
  },
  cardTitle: { fontSize: 20, lineHeight: 26 },
  paymentRow: {
    paddingVertical: Spacing.two,
    borderBottomWidth: 1,
    borderBottomColor: Palette.border,
  },
});
