import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { Avatar } from '@/components/avatar';
import { ThemedText } from '@/components/themed-text';
import { FontFamily, Palette, Spacing } from '@/constants/theme';
import { pickerDate } from '@/domain/dates';
import type { TripWithMembers } from '@/lib/trips';

/** '23 July - 7 August 2017', as the original card showed trip dates. */
function tripDates(start: string | null, end: string | null, language: string): string {
  if (!start) return '';
  const day = (v: string, year: boolean) =>
    pickerDate('date', v).toLocaleDateString(language, {
      day: 'numeric',
      month: 'long',
      ...(year ? { year: 'numeric' } : {}),
    });
  return end ? `${day(start, false)} - ${day(end, true)}` : day(start, true);
}

/**
 * A trip on the home page: one band in the trip's colour with the name and
 * dates on the left and the other travellers on the right. Tapping it opens
 * the plan; the owner also gets a + to invite people.
 */
export function TripCard({ trip, me }: { trip: TripWithMembers; me: string | undefined }) {
  const { t, i18n } = useTranslation();
  const others = trip.members.filter((m) => m.user_id !== me);
  const isOwner = trip.owner_id === me;
  const dates = tripDates(trip.date_start, trip.date_end, i18n.language);
  // On a phone the travellers go under the name and dates: side by side the
  // name gets squeezed and cut (wrapping alone does not do it on a phone).
  const stacked = useWindowDimensions().width < 600;

  return (
    <Pressable
      accessibilityRole="link"
      onPress={() => router.push({ pathname: '/trip/[id]', params: { id: trip.id } })}
      style={({ pressed }) =>
        StyleSheet.flatten([
          styles.card,
          stacked && styles.stacked,
          { backgroundColor: trip.color ?? Palette.primary },
          pressed && styles.pressed,
        ])
      }>
      <View style={[styles.title, stacked && styles.titleStacked]}>
        <ThemedText style={styles.name}>{trip.name}</ThemedText>
        {dates ? <ThemedText style={styles.dates}>{dates}</ThemedText> : null}
      </View>

      <View style={[styles.people, stacked && styles.peopleStacked]}>
        {others.map((m) => (
          <View key={m.user_id} style={styles.person}>
            <Avatar avatar={m.avatar} name={m.first_name || m.email || '?'} size={AVATAR} />
            <ThemedText style={styles.personName} numberOfLines={1}>
              {m.first_name || m.email}
            </ThemedText>
          </View>
        ))}
        {isOwner ? (
          <Pressable
            style={styles.person}
            accessibilityRole="button"
            accessibilityLabel={t('trips.addRemove')}
            onPress={() =>
              router.push({ pathname: '/trip-settings/[id]', params: { id: trip.id } })
            }>
            <View style={styles.add}>
              <ThemedText style={styles.plus}>+</ThemedText>
            </View>
            <ThemedText style={styles.personName} numberOfLines={1}>
              {t('trips.addRemove')}
            </ThemedText>
          </Pressable>
        ) : null}
      </View>
    </Pressable>
  );
}

const AVATAR = 44;

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.three,
    borderRadius: 4,
    paddingVertical: Spacing.four,
    paddingHorizontal: Spacing.four,
  },
  stacked: { flexDirection: 'column', flexWrap: 'nowrap', alignItems: 'stretch' },
  pressed: { opacity: 0.85 },
  title: { flexGrow: 1, flexShrink: 1, flexBasis: 200, gap: Spacing.one },
  // In a column a basis of 200 would be a height: let the text size it.
  titleStacked: { flexBasis: 'auto', flexGrow: 0 },
  name: { color: '#ffffff', fontFamily: FontFamily.bold, fontSize: 32, lineHeight: 38 },
  dates: { color: 'rgba(255,255,255,0.8)', fontSize: 18, lineHeight: 24 },
  people: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-end',
    alignItems: 'flex-start',
    gap: Spacing.three,
    marginLeft: 'auto',
  },
  peopleStacked: { marginLeft: 0, alignSelf: 'flex-end' },
  person: { alignItems: 'center', gap: 2, width: 64 },
  personName: { color: '#ffffff', fontSize: 13, lineHeight: 18, textAlign: 'center' },
  add: {
    width: AVATAR,
    height: AVATAR,
    borderRadius: AVATAR / 2,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: 'rgba(255,255,255,0.8)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  plus: { color: '#ffffff', fontFamily: FontFamily.bold, fontSize: 26, lineHeight: 30 },
});
