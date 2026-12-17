import { router, Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { SymbolView } from 'expo-symbols';
import lightSymbol from 'expo-symbols/androidWeights/light';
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
import { Button, Chip, ChipRow, ErrorText, FieldLabel, TextField } from '@/components/ui/form';
import { Palette, Spacing } from '@/constants/theme';
import { goesSomewhere, PAYMENT_METHODS, typeCategory } from '@/domain/action-types';
import { splitEvenly } from '@/domain/budget';
import { amountToInput, joinDateTime, parseAmount, splitDateTime } from '@/domain/money';
import { formatMoney } from '@/i18n';
import { fetchRate } from '@/lib/rates';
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
    // A new event is shared by everybody by default.
    participantIds: action?.participantIds ?? members.map((m) => m.user_id),
  };
}

/** The row to save, or the message saying why the form can't be saved yet. */
function toInput(form: Form, trip: Trip): { input: ActionInput } | { error: string } {
  if (!form.name.trim()) return { error: 'action.nameRequired' };
  const price = form.price.trim() === '' ? null : parseAmount(form.price);
  if (form.price.trim() !== '' && price === null) return { error: 'action.invalidPrice' };
  const currency = form.currency.trim().toUpperCase() || trip.currency;
  const rate = currency !== trip.currency ? Number(form.rate.replace(',', '.')) : 1;
  if (!(rate > 0)) return { error: 'action.invalidRate' };
  return {
    input: {
      trip_id: trip.id,
      type_key: form.typeKey,
      name: form.name.trim(),
      company: form.company.trim() || null,
      reservation: form.reservation.trim() || null,
      note: form.note.trim() || null,
      price,
      currency,
      rate_to_trip: rate,
      start_name: form.startName.trim() || null,
      start_at: joinDateTime(form.startDate, form.startTime),
      start_lat: form.startCoords?.lat ?? null,
      start_lng: form.startCoords?.lng ?? null,
      end_name: form.endName.trim() || null,
      end_at: joinDateTime(form.endDate, form.endTime),
      end_lat: form.endCoords?.lat ?? null,
      end_lng: form.endCoords?.lng ?? null,
    },
  };
}

/** How long typing must pause before the event is saved. */
const SAVE_DELAY = 700;

type SaveState = 'idle' | 'saving' | 'saved' | 'failed';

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
  const [saveState, setSaveState] = useState<SaveState>('idle');

  // Autosave bookkeeping, kept out of render: what was last saved (as JSON),
  // the event's id once it exists, its saved participants, the latest form,
  // the pending timer, and the save in flight (saves run one at a time).
  const savedJson = useRef<string | null>(null);
  const savedId = useRef<string | null>(isNew ? null : id);
  const savedParticipants = useRef<string[]>([]);
  const latest = useRef<{ form: Form; trip: Trip } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const queue = useRef<Promise<void>>(Promise.resolve());
  const deleted = useRef(false);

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
      setForm((f) => {
        if (f) return f;
        const initial = formFrom(existing, tr, ms);
        // An existing event starts out saved; a new one once it has a name.
        if (existing) {
          savedJson.current = JSON.stringify(initial);
          savedParticipants.current = existing.participantIds;
        }
        return initial;
      });
    } catch (e) {
      setError((e as Error).message);
    }
  }, [id, isNew, tripId, t]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const saveNow = useCallback(() => {
    queue.current = queue.current.then(async () => {
      const current = latest.current;
      if (!current || deleted.current) return;
      const json = JSON.stringify(current.form);
      if (json === savedJson.current) return;
      const result = toInput(current.form, current.trip);
      if ('error' in result) {
        // A new event without a name simply isn't created yet.
        setError(savedId.current || current.form.name ? t(result.error) : null);
        setSaveState('idle');
        return;
      }
      setError(null);
      setSaveState('saving');
      try {
        const participants = current.form.participantIds;
        if (savedId.current) {
          await updateAction(
            savedId.current,
            result.input,
            savedParticipants.current,
            participants,
          );
        } else {
          savedId.current = await createAction(result.input, me, participants);
          // From now on this page edits the event it created.
          router.setParams({ id: savedId.current });
        }
        savedJson.current = json;
        savedParticipants.current = participants;
        setSaveState('saved');
        const fresh = await getAction(savedId.current);
        if (fresh) setAction(fresh);
      } catch (e) {
        setError((e as Error).message);
        setSaveState('failed');
      }
    });
    return queue.current;
  }, [me, t]);

  // Save a moment after each change.
  useEffect(() => {
    if (!form || !trip) return;
    latest.current = { form, trip };
    if (JSON.stringify(form) === savedJson.current) return;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      timer.current = null;
      saveNow();
    }, SAVE_DELAY);
  }, [form, trip, saveNow]);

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

  // How the price is split, in words.
  const sharers = members.filter((m) => form.participantIds.includes(m.user_id));
  const cents = form.price.trim() === '' ? null : parseAmount(form.price);
  const category = typeCategory(form.typeKey);
  const travel = goesSomewhere(form.typeKey);
  // Payments only make sense once there is a price, but stay visible while
  // some exist, so they can still be removed.
  const showPayments = (cents ?? 0) > 0 || (action?.payments.length ?? 0) > 0;
  const money = (n: number) => {
    try {
      return formatMoney(n, form.currency.toUpperCase());
    } catch {
      return formatMoney(n, trip.currency); // While the currency is being typed.
    }
  };
  const splitSummary =
    sharers.length === 0
      ? t('action.splitNobody')
      : cents === null || cents === 0
        ? t('action.splitNoPrice', { count: sharers.length })
        : t('action.splitSummary', {
            count: sharers.length,
            total: money(cents),
            each: money(Math.round(cents / sharers.length)),
          });

  async function remove() {
    if (!action) return;
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    deleted.current = true;
    setBusy(true);
    try {
      await deleteAction(action.id);
      backToTrip(action.trip_id);
    } catch (e) {
      const message = (e as Error).message;
      setError(message === 'not_allowed' ? t('action.onlyOwnerDeletes') : message);
      deleted.current = false;
    }
    setBusy(false);
  }

  return (
    <Screen inTabs={false}>
      <Stack.Screen
        options={{
          title: t(isNew ? 'action.newTitle' : 'action.editTitle'),
          headerRight: () =>
            saveState === 'idle' ? null : (
              <ThemedText type="small" style={styles.saveState}>
                {t(`action.${saveState}`)}
              </ThemedText>
            ),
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
      <TypePicker value={form.typeKey} onChange={(key) => set('typeKey', key)} />

      <TextField
        label={t('action.name')}
        placeholder={t(`action.byCategory.${category}.namePlaceholder`)}
        value={form.name}
        onChangeText={(v) => set('name', v)}
      />

      {/* A trip goes from one place to another; anything else has one place.
          An end place kept from an earlier type stays saved, just not shown. */}
      {travel ? null : (
        <PlaceField
          label={t('action.place')}
          name={form.startName}
          coords={form.startCoords}
          onChange={(name, coords) =>
            setForm((f) => f && { ...f, startName: name, startCoords: coords })
          }
        />
      )}

      <ThemedText type="smallBold" style={cardStyles.section}>
        {t(`action.byCategory.${category}.start`)}
      </ThemedText>
      {travel ? (
        <PlaceField
          label={t('action.place')}
          name={form.startName}
          coords={form.startCoords}
          onChange={(name, coords) =>
            setForm((f) => f && { ...f, startName: name, startCoords: coords })
          }
        />
      ) : null}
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
        {t(`action.byCategory.${category}.end`)}
      </ThemedText>
      {travel ? (
        <PlaceField
          label={t('action.place')}
          name={form.endName}
          coords={form.endCoords}
          onChange={(name, coords) =>
            setForm((f) => f && { ...f, endName: name, endCoords: coords })
          }
        />
      ) : null}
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

      <ThemedText type="smallBold" style={cardStyles.section}>
        {t('action.additionalInfo')}
      </ThemedText>
      <TextField
        label={t(`action.byCategory.${category}.company`)}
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

      {/* The money: what the event costs and how it is split (grey, top), then
          who paid what (white, below). */}
      <ThemedView type="backgroundElement" style={styles.moneyCard}>
        <View style={styles.costPart}>
          <ThemedText type="smallBold" style={styles.cardTitle}>
            {t('action.expense')}
          </ThemedText>
          <View style={styles.columns}>
            <View style={styles.cost}>
              <View style={styles.row}>
                <View style={styles.price}>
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
            </View>
            <View style={styles.split}>
              <FieldLabel label={t('action.participants')} />
              <MemberPicker
                members={members}
                isSelected={(u) => form.participantIds.includes(u)}
                onPress={toggleParticipant}
                multiple
              />
              <ThemedText type="small" themeColor="textSecondary">
                {splitSummary}
              </ThemedText>
            </View>
          </View>
        </View>
        {showPayments && (
          <View style={styles.paymentsPart}>
            <ThemedText type="smallBold" style={styles.cardTitle}>
              {t('action.payments')}
            </ThemedText>
            {action ? (
              <Payments
                action={action}
                tripCurrency={trip.currency}
                members={members}
                me={me}
                nameOf={nameOf}
                onChange={load}
              />
            ) : (
              <ThemedText type="small" themeColor="textSecondary">
                {t('action.saveFirst')}
              </ThemedText>
            )}
          </View>
        )}
      </ThemedView>

      {action && action.owner_id === me ? (
        <View style={styles.delete}>
          <Button
            title={t('action.delete')}
            onPress={remove}
            busy={busy}
            variant="danger"
            icon={{ ios: 'trash', android: 'delete', web: 'delete' }}
          />
        </View>
      ) : null}
    </Screen>
  );
}

function Payments({
  action,
  tripCurrency,
  members,
  me,
  nameOf,
  onChange,
}: {
  action: ActionRecord;
  tripCurrency: string;
  members: Member[];
  me: string;
  nameOf: (id: string) => string;
  onChange: () => void;
}) {
  const { t } = useTranslation();
  const currency = action.currency ?? tripCurrency;
  const money = (n: number, cur = currency) => {
    try {
      return formatMoney(n, cur);
    } catch {
      return formatMoney(n, currency);
    }
  };
  const [payer, setPayer] = useState(me);
  const [amount, setAmount] = useState('');
  const [payCurrency, setPayCurrency] = useState(currency);
  const [method, setMethod] = useState<string>('credit_card');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // What I still owe on this event, in its own currency.
  const myShare =
    action.price === null ? 0 : (splitEvenly(action.price, action.participantIds).get(me) ?? 0);
  // Payments can be in another currency: count them in the event's.
  const myPaid = action.payments
    .filter((p) => p.user_id === me)
    .reduce((s, p) => s + Math.round((p.amount * p.rate_to_trip) / action.rate_to_trip), 0);
  const myRemaining = myShare - myPaid;

  /** The rate from a payment's currency to the trip's, or null if none is known. */
  async function rateFor(cur: string): Promise<number | null> {
    if (cur === currency) return action.rate_to_trip;
    if (cur === tripCurrency) return 1;
    return (await fetchRate(cur, tripCurrency, 'latest'))?.rate ?? null;
  }

  async function pay(userId: string, cents: number, cur = currency) {
    setBusy(true);
    setError(null);
    try {
      const rate = await rateFor(cur);
      if (rate === null) {
        setError(t('action.noPaymentRate', { currency: cur }));
        setBusy(false);
        return;
      }
      await addPayment({
        actionId: action.id,
        userId,
        amount: cents,
        methodKey: method,
        currency: cur,
        rateToTrip: rate,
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
    const cur = payCurrency.trim().toUpperCase();
    if (!/^[A-Z]{3}$/.test(cur)) return setError(t('action.invalidCurrency'));
    await pay(payer, cents, cur);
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
    <>
      {/* Two columns on a wide screen, as in Expense; one under the other on a phone. */}
      <View style={styles.columns}>
        <View style={styles.cost}>
          <View style={styles.payRow}>
            <View style={styles.price}>
              <TextField
                label={t('action.amount')}
                value={amount}
                onChangeText={setAmount}
                keyboardType="decimal-pad"
              />
            </View>
            <View style={styles.narrow}>
              <TextField
                label={t('action.currency')}
                value={payCurrency}
                onChangeText={(v) => setPayCurrency(v.toUpperCase())}
                autoCapitalize="characters"
                maxLength={3}
              />
            </View>
          </View>
        </View>
        <View style={styles.split}>
          <FieldLabel label={t('action.paidBy')} />
          <MemberPicker members={members} isSelected={(u) => u === payer} onPress={setPayer} />
        </View>
      </View>
      <FieldLabel label={t('action.method')} />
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
      <ErrorText message={error} />
      {/* The form's own button, then the shortcut for your remaining share. */}
      <View style={styles.payButtons}>
        <View style={styles.payButton}>
          <Button title={t('action.addPayment')} onPress={addTyped} busy={busy} />
        </View>
        {myRemaining > 0 && (
          <View style={styles.payButton}>
            <Button
              title={t('action.iPaidMyPart', { amount: money(myRemaining) })}
              onPress={() => pay(me, myRemaining)}
              busy={busy}
              variant="secondary"
            />
          </View>
        )}
      </View>

      <View style={styles.paymentList}>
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
            <ThemedText type="small">{money(p.amount, p.currency ?? currency)}</ThemedText>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('action.remove')}
              onPress={() => remove(p.id)}
              disabled={busy}
              hitSlop={10}
              style={({ pressed }) => [styles.trash, pressed && styles.pressed]}>
              <SymbolView
                name={{ ios: 'trash', android: 'delete', web: 'delete' }}
                size={20}
                weight={{ ios: 'light', android: lightSymbol }}
                tintColor={Palette.primary}
              />
            </Pressable>
          </View>
        ))}
        {myShare > 0 && (
          <ThemedText type="small" themeColor="textSecondary" style={styles.myShare}>
            {t('action.myShare', { amount: money(myShare) })}
          </ThemedText>
        )}
      </View>
    </>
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
  price: { width: 160 },
  // Price or amount (160) and currency (90) on the left, the people on the
  // right; the right column moves below when it has less than 280 px.
  columns: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: Spacing.four,
    rowGap: Spacing.three,
  },
  cost: { width: 160 + Spacing.two + 90, gap: Spacing.two },
  split: { flexGrow: 1, flexBasis: 280, gap: Spacing.two },
  payRow: { flexDirection: 'row', gap: Spacing.two },
  // Side by side; the shortcut drops below when its label doesn't fit.
  payButtons: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  payButton: { flexGrow: 1, flexBasis: 180 },
  trash: { paddingLeft: Spacing.two },
  pressed: { opacity: 0.5 },
  saveState: { color: Palette.navbarText, paddingHorizontal: Spacing.two },
  note: { minHeight: 80, textAlignVertical: 'top' },
  delete: { marginTop: Spacing.five },
  moneyCard: { borderRadius: 4, overflow: 'hidden', marginTop: Spacing.four },
  // A shade darker than the page, so the cost stands out from the payments.
  costPart: { backgroundColor: '#e2e2e2', padding: Spacing.three, gap: Spacing.two },
  paymentsPart: { padding: Spacing.three, gap: Spacing.two },
  paymentList: { marginTop: Spacing.three, borderTopWidth: 1, borderTopColor: Palette.border },
  myShare: { paddingTop: Spacing.two },
  cardTitle: { fontSize: 20, lineHeight: 26 },
  paymentRow: {
    paddingVertical: Spacing.two,
    borderBottomWidth: 1,
    borderBottomColor: Palette.border,
  },
});
