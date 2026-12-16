import { Link } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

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
 * A trip as the original home page showed it: a header in the trip's colour with the name and
 * dates, the other travellers' avatars, and a button to plan the trip.
 */
export function TripCard({ trip, me }: { trip: TripWithMembers; me: string | undefined }) {
  const { t, i18n } = useTranslation();
  const href = { pathname: '/trip/[id]', params: { id: trip.id } } as const;
  const others = trip.members.filter((m) => m.user_id !== me);
  const isOwner = trip.owner_id === me;
  const dates = tripDates(trip.date_start, trip.date_end, i18n.language);

  return (
    <View style={styles.card}>
      <View>
        <Link href={href} asChild>
          <Pressable
            style={StyleSheet.flatten([
              styles.header,
              { backgroundColor: trip.color ?? Palette.primary },
            ])}>
            <ThemedText style={styles.name}>{trip.name}</ThemedText>
            {dates ? <ThemedText style={styles.dates}>{dates}</ThemedText> : null}
          </Pressable>
        </Link>
        {isOwner ? (
          <Link href={{ pathname: '/trip-settings/[id]', params: { id: trip.id } }} asChild>
            <Pressable style={styles.settings} accessibilityRole="button" hitSlop={8}>
              <ThemedText style={styles.settingsText}>⚙︎ {t('tripSettings.title')}</ThemedText>
            </Pressable>
          </Link>
        ) : null}
      </View>

      {others.length > 0 || isOwner ? (
        <View style={styles.people}>
          {others.length > 0 ? (
            <ThemedText themeColor="textSecondary" style={styles.with}>
              {t('trips.with')}
            </ThemedText>
          ) : null}
          {others.map((m) => (
            <View key={m.user_id} style={styles.person}>
              <Avatar avatar={m.avatar} name={m.first_name || m.email || '?'} />
              <ThemedText type="small" numberOfLines={1}>
                {m.first_name || m.email}
              </ThemedText>
            </View>
          ))}
          {isOwner ? (
            <Link href={{ pathname: '/trip-settings/[id]', params: { id: trip.id } }} asChild>
              <Pressable style={styles.person} accessibilityRole="button">
                <View style={styles.add}>
                  <ThemedText style={styles.plus}>+</ThemedText>
                </View>
                <ThemedText type="small">
                  {others.length > 0 ? t('trips.addRemove') : t('trips.addFriends')}
                </ThemedText>
              </Pressable>
            </Link>
          ) : null}
        </View>
      ) : null}

      <View style={styles.footer}>
        <Link href={href} asChild>
          <Pressable style={styles.planButton} accessibilityRole="button">
            <ThemedText style={styles.planText}>{t('trips.plan')}</ThemedText>
          </Pressable>
        </Link>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 4,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Palette.border,
  },
  header: {
    backgroundColor: Palette.primary,
    paddingTop: Spacing.five,
    paddingBottom: Spacing.four,
    paddingHorizontal: Spacing.three,
    alignItems: 'center',
    gap: Spacing.one,
  },
  settings: { position: 'absolute', top: Spacing.two, right: Spacing.three },
  settingsText: { color: 'rgba(255,255,255,0.75)', fontSize: 18 },
  name: {
    color: '#ffffff',
    fontFamily: FontFamily.bold,
    fontSize: 40,
    lineHeight: 46,
    textAlign: 'center',
  },
  dates: { color: 'rgba(255,255,255,0.75)', fontSize: 22, lineHeight: 28 },
  people: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'center',
    gap: Spacing.four,
    paddingVertical: Spacing.four,
    paddingHorizontal: Spacing.three,
  },
  with: { fontSize: 32, lineHeight: 40 },
  person: { alignItems: 'center', gap: Spacing.one, maxWidth: 90 },
  add: {
    width: 64,
    height: 64,
    borderRadius: 32,
    borderWidth: 2,
    borderStyle: 'dotted',
    borderColor: Palette.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  plus: { color: Palette.primary, fontFamily: FontFamily.bold, fontSize: 32, lineHeight: 38 },
  footer: {
    backgroundColor: '#f5f5f5',
    borderTopWidth: 1,
    borderTopColor: Palette.border,
    paddingVertical: Spacing.three,
    alignItems: 'center',
  },
  planButton: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#cccccc',
    borderRadius: 6,
    paddingVertical: Spacing.two + 2,
    paddingHorizontal: Spacing.four,
  },
  planText: { fontSize: 22, lineHeight: 28 },
});
