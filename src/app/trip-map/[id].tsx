import { router, Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { STATUS_COLORS } from '@/components/budget-view';
import { ThemedText } from '@/components/themed-text';
import { TripMap } from '@/components/trip-map';
import { TripNav } from '@/components/trip-nav';
import { ErrorText } from '@/components/ui/form';
import { Spacing } from '@/constants/theme';
import { typeGlyph } from '@/domain/action-types';
import { paymentStatus } from '@/domain/budget';
import { listActions, toBudgetActions, type ActionRecord } from '@/lib/actions';
import { mapHtml, type MapItem } from '@/lib/map-html';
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
    const budget = toBudgetActions(actions);
    return actions
      .map((a, i) => {
        const glyph = typeGlyph(a.type_key);
        return {
          id: a.id,
          name: a.name,
          glyph,
          isLetter: /^[A-Z?]$/.test(glyph),
          color: STATUS_COLORS[paymentStatus(budget[i])],
          start: point(a.start_lat, a.start_lng, a.start_name),
          end: point(a.end_lat, a.end_lng, a.end_name),
        };
      })
      .filter((item) => item.start || item.end);
  }, [actions]);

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

  const missing = actions.length - items.length;
  return (
    <View style={styles.screen}>
      <Stack.Screen
        options={{
          title: trip.name,
          headerRight: () => <TripNav tripId={trip.id} active="map" />,
        }}
      />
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
