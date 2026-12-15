import { Link, Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { STATUS_COLORS } from '@/components/budget-view';
import { PlanAction } from '@/components/plan-action';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { TripNav } from '@/components/trip-nav';
import { ErrorText } from '@/components/ui/form';
import { Palette, Spacing } from '@/constants/theme';
import { paymentStatus } from '@/domain/budget';
import { pickerDate } from '@/domain/dates';
import { groupByDay } from '@/domain/plan';
import { listActions, toBudgetActions, type ActionRecord } from '@/lib/actions';
import { useAuth } from '@/lib/auth';
import { getTrip, type Trip } from '@/lib/trips';

/** The trip's Plan tab: its events by day, as in the original app. */
export default function TripScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t, i18n } = useTranslation();
  const { session } = useAuth();
  const [trip, setTrip] = useState<Trip | null>(null);
  const [actions, setActions] = useState<ActionRecord[]>([]);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const tr = await getTrip(id);
      if (!tr) {
        setError(t('trips.notFound'));
        return;
      }
      setTrip(tr);
      setActions(await listActions(id));
    } catch (e) {
      setError((e as Error).message);
    }
  }, [id, t]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  if (!trip) {
    return (
      <Screen inTabs={false}>
        <ErrorText message={error} />
      </Screen>
    );
  }

  const isOwner = trip.owner_id === session?.user.id;
  const budgetActions = toBudgetActions(actions);
  const statusOf = new Map(actions.map((a, i) => [a.id, paymentStatus(budgetActions[i])]));

  return (
    <View style={styles.screen}>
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
      <TripNav tripId={trip.id} active="plan" />
      <Screen inTabs={false}>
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
        <ErrorText message={error} />
      </Screen>
    </View>
  );
}

/** 'Friday, 12 March', the plan's day heading, as in the original. */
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
  screen: { flex: 1 },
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
  addEvent: { paddingVertical: Spacing.two },
  addEventText: { color: Palette.primary },
});
