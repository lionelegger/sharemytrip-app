import { router, Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { STATUS_COLORS } from '@/components/budget-view';
import { filterEvents, TripSubNav, useEventFilter } from '@/components/event-filter';
import { ThemedText } from '@/components/themed-text';
import { TripMap } from '@/components/trip-map';
import { TripNav, tripNavHeader } from '@/components/trip-nav';
import { ErrorText } from '@/components/ui/form';
import { Spacing } from '@/constants/theme';
import { typeGlyph, goesSomewhere } from '@/domain/action-types';
import { paymentStatus } from '@/domain/budget';
import { listActions, toBudgetActions, type ActionRecord } from '@/lib/actions';
import { mapHtml, type MapItem } from '@/lib/map-html';
import { useAuth } from '@/lib/auth';
import { getTrip, type Trip } from '@/lib/trips';

function point(lat: number | null, lng: number | null, name: string | null) {
  return lat != null && lng != null ? { lat, lng, name: name ?? '' } : null;
}

/** The trip's places on an OpenStreetMap map, as the original Map tab. */
export default function TripMapScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useTranslation();
  const [trip, setTrip] = useState<Trip | null | undefined>(undefined);
  const [actions, setActions] = useState<ActionRecord[]>([]);
  const [error, setError] = useState<string | null>(null);
  const { session } = useAuth();
  const me = session?.user.id;
  const [filter, setFilter] = useEventFilter();
  const shown = useMemo(() => filterEvents(actions, filter, me), [actions, filter, me]);

  useFocusEffect(
    useCallback(() => {
      Promise.all([getTrip(id), listActions(id)])
        .then(([found, list]) => {
          setTrip(found);
          setActions(list);
        })
        .catch((e: Error) => setError(e.message));
    }, [id]),
  );

  const items = useMemo<MapItem[]>(() => {
    const budget = toBudgetActions(shown);
    return shown
      .map((a, i) => {
        const glyph = typeGlyph(a.type_key);
        const start = point(a.start_lat, a.start_lng, a.start_name);
        const end = point(a.end_lat, a.end_lng, a.end_name);
        // Only a trip draws a line; anything else is one marker at its place.
        const travel = goesSomewhere(a.type_key);
        return {
          id: a.id,
          name: a.name,
          glyph,
          isLetter: /^[A-Z?]$/.test(glyph),
          color: STATUS_COLORS[paymentStatus(budget[i])],
          start: travel ? start : (start ?? end),
          end: travel ? end : null,
        };
      })
      .filter((item) => item.start || item.end);
  }, [shown]);

  const html = useMemo(() => mapHtml(items, { open: t('map.open') }), [items, t]);
  const openAction = useCallback(
    (actionId: string) => router.push({ pathname: '/action/[id]', params: { id: actionId } }),
    [],
  );

  if (trip === undefined && !error) {
    return <ActivityIndicator style={styles.loading} />;
  }
  if (!trip) {
    return (
      <View style={styles.message}>
        <ErrorText message={error ?? t('trips.notFound')} />
      </View>
    );
  }

  const missing = shown.length - items.length;
  return (
    <View style={styles.screen}>
      <Stack.Screen
        options={{
          title: trip.name,
          ...tripNavHeader(
            <TripNav tripId={trip.id} active="map" settings={trip.owner_id === me} />,
          ),
        }}
      />
      {actions.length > 0 ? <TripSubNav filter={filter} onFilter={setFilter} wide /> : null}
      {items.length === 0 ? (
        <View style={styles.message}>
          <ThemedText themeColor="textSecondary" style={styles.center}>
            {t('map.empty')}
          </ThemedText>
        </View>
      ) : (
        <TripMap html={html} onOpen={openAction} />
      )}
      {missing > 0 && items.length > 0 ? (
        <ThemedText type="small" themeColor="textSecondary" style={styles.note}>
          {t('map.missing', { count: missing })}
        </ThemedText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  loading: { marginTop: Spacing.six },
  message: { flex: 1, padding: Spacing.four, justifyContent: 'center' },
  center: { textAlign: 'center' },
  note: { textAlign: 'center', padding: Spacing.two },
});
