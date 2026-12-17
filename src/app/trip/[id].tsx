import { Link, Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { STATUS_COLORS } from '@/components/budget-view';
import {
  filterEvents,
  TripSubNav,
  useEventFilter,
  useSavedView,
  type ViewOption,
} from '@/components/event-filter';
import { PlanLine } from '@/components/plan-line';
import { PlanList } from '@/components/plan-views';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { TripNav, tripNavHeader } from '@/components/trip-nav';
import { ErrorText } from '@/components/ui/form';
import { FontFamily, Palette, Spacing } from '@/constants/theme';
import { paymentStatus } from '@/domain/budget';
import { timelineDays } from '@/domain/timeline';
import { listActions, toBudgetActions, type ActionRecord } from '@/lib/actions';
import { useAuth } from '@/lib/auth';
import { getTrip, listMembers, type Member, type Trip } from '@/lib/trips';

const PLAN_VIEWS = ['timeline', 'list'] as const;
type PlanView = (typeof PLAN_VIEWS)[number];

function planViewOptions(t: (key: string) => string): ViewOption<PlanView>[] {
  return [
    {
      key: 'timeline',
      label: t('planView.timeline'),
      icon: { ios: 'calendar.day.timeline.left', android: 'view_timeline', web: 'view_timeline' },
    },
    {
      key: 'list',
      label: t('planView.list'),
      icon: { ios: 'list.bullet', android: 'list', web: 'list' },
    },
  ];
}

/** Size of the round Add an activity button, as big as an activity icon. */
const ICON = 52;

/** The trip's Plan tab: its events by day, as in the original app. */
export default function TripScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useTranslation();
  const { width } = useWindowDimensions();
  const { session } = useAuth();
  const [trip, setTrip] = useState<Trip | null>(null);
  const [actions, setActions] = useState<ActionRecord[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [error, setError] = useState<string | null>(null);
  const insets = useSafeAreaInsets();
  const [legendHeight, setLegendHeight] = useState(0);
  const [filter, setFilter] = useEventFilter();
  const [view, setView] = useSavedView('planView', PLAN_VIEWS);

  const load = useCallback(async () => {
    try {
      const tr = await getTrip(id);
      if (!tr) {
        setError(t('trips.notFound'));
        return;
      }
      setTrip(tr);
      const [as, ms] = await Promise.all([listActions(id), listMembers(id)]);
      setActions(as);
      setMembers(ms);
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

  const me = session?.user.id;
  const isOwner = trip.owner_id === me;
  const shown = filterEvents(actions, filter, me);
  const days = timelineDays(shown);
  const budgetActions = toBudgetActions(actions);
  const statusOf = new Map(actions.map((a, i) => [a.id, paymentStatus(budgetActions[i])]));
  const colorOf = (a: ActionRecord) => STATUS_COLORS[statusOf.get(a.id)!];
  // On a wide screen the colour key stays pinned to the bottom; on a phone it
  // waits at the end of the plan, to leave the screen to the days.
  const pinLegend = width >= 768 && actions.length > 0;

  return (
    <View style={styles.screen}>
      <Stack.Screen
        options={{
          title: trip.name,
          ...tripNavHeader(<TripNav tripId={trip.id} active="plan" settings={isOwner} />),
        }}
      />
      <Screen
        inTabs={false}
        wide
        top={
          actions.length > 0 ? (
            <TripSubNav
              wide
              filter={filter}
              onFilter={setFilter}
              views={planViewOptions(t)}
              view={view}
              onView={setView}
            />
          ) : null
        }>
        {actions.length === 0 && (
          <ThemedText themeColor="textSecondary">{t('trips.noActions')}</ThemedText>
        )}
        {actions.length > 0 && shown.length === 0 && (
          <ThemedText themeColor="textSecondary">{t('trips.noneOfMine')}</ThemedText>
        )}
        {view === 'list' && shown.length > 0 ? (
          <PlanList days={days} colorOf={colorOf} members={members} currency={trip.currency} />
        ) : null}
        {view === 'timeline' && shown.length > 0 ? (
          <PlanLine actions={shown} colorOf={colorOf} />
        ) : null}
        <ErrorText message={error} />
        {/* The colour key, at the end of the plan rather than always on screen. */}
        {actions.length > 0 && !pinLegend && <StatusLegend />}
        {/* Room so the floating button never hides the end of the plan. */}
        <View style={styles.fabSpace} />
      </Screen>
      <Link href={{ pathname: '/action/[id]', params: { id: 'new', tripId: trip.id } }} asChild>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('action.addEvent')}
          style={StyleSheet.flatten([
            styles.fab,
            { bottom: (pinLegend ? legendHeight : insets.bottom) + Spacing.three },
          ])}>
          <View style={styles.fabCircle}>
            <ThemedText style={styles.fabPlus}>+</ThemedText>
          </View>
          <ThemedText style={styles.fabLabel}>{t('action.addEvent')}</ThemedText>
        </Pressable>
      </Link>
      {pinLegend && (
        <View onLayout={(e) => setLegendHeight(e.nativeEvent.layout.height)}>
          <StatusLegend pinned />
        </View>
      )}
    </View>
  );
}

/** The colour key: what each payment status colour means. */
function StatusLegend({ pinned = false }: { pinned?: boolean }) {
  const { t } = useTranslation();
  return (
    <View style={pinned ? styles.legendPinned : styles.legend}>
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
  legend: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    columnGap: Spacing.three,
    rowGap: Spacing.one,
    marginTop: Spacing.four,
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.three,
    backgroundColor: '#ffffff',
    borderRadius: 4,
  },
  // A white strip across the bottom of a wide screen.
  legendPinned: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    columnGap: Spacing.three,
    rowGap: Spacing.one,
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.three,
    backgroundColor: '#ffffff',
    borderTopWidth: 1,
    borderTopColor: Palette.border,
  },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: Spacing.one },
  legendPill: { width: 22, height: 12, borderRadius: 6 },
  // Add an event: a round button the size of an event icon, floating at the
  // bottom left above the legend, its label on the right.
  fab: {
    position: 'absolute',
    left: Spacing.four,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  fabCircle: {
    width: ICON,
    height: ICON,
    borderRadius: ICON / 2,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: Palette.primary,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  fabPlus: { color: Palette.primary, fontFamily: FontFamily.bold, fontSize: 32, lineHeight: 36 },
  fabLabel: {
    color: Palette.primary,
    fontFamily: FontFamily.bold,
    fontSize: 20,
    lineHeight: 26,
    // Keeps the label readable over the plan scrolling behind it.
    backgroundColor: 'rgba(238, 238, 238, 0.9)',
    borderRadius: 4,
    paddingHorizontal: Spacing.one,
  },
  fabSpace: { height: ICON + Spacing.four },
});
