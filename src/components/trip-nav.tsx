import { Link } from 'expo-router';
import type { ReactElement } from 'react';
import { useTranslation } from 'react-i18next';
import { Platform, Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Palette, Spacing } from '@/constants/theme';

type Tab = 'plan' | 'map' | 'budget';

const ROUTES = {
  plan: '/trip/[id]',
  map: '/trip-map/[id]',
  budget: '/trip-budget/[id]',
} as const;

/**
 * Plan / Map / Budget as pills on the right of the header, the original trip
 * navigation. Switching replaces the page. The owner also gets ⚙︎ for settings.
 */
export function TripNav({
  tripId,
  active,
  settings = false,
}: {
  tripId: string;
  active: Tab;
  settings?: boolean;
}) {
  const { t } = useTranslation();
  return (
    <View style={styles.bar}>
      {(Object.keys(ROUTES) as Tab[]).map((tab) => {
        const on = tab === active;
        return (
          <Link
            key={tab}
            href={{ pathname: ROUTES[tab], params: { id: tripId } }}
            replace
            asChild
            disabled={on}>
            <Pressable
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
              hitSlop={4}
              style={on ? styles.pillOn : styles.pill}>
              <ThemedText style={on ? styles.textOn : styles.text}>
                {t(`tripNav.${tab}`)}
              </ThemedText>
            </Pressable>
          </Link>
        );
      })}
      {settings && (
        <Link href={{ pathname: '/trip-settings/[id]', params: { id: tripId } }} asChild>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('tripSettings.title')}
            hitSlop={8}
            style={styles.settings}>
            <ThemedText style={styles.gear}>⚙︎</ThemedText>
          </Pressable>
        </Link>
      )}
    </View>
  );
}

/**
 * Header options that show the nav on the right. On iOS 26 the header puts
 * right items on a light "glass" bubble, where the grey of the unselected
 * pills almost vanishes; the pills ask for no bubble, so they sit on the dark
 * bar as designed.
 */
export function tripNavHeader(nav: ReactElement) {
  return Platform.OS === 'ios'
    ? {
        unstable_headerRightItems: () => [
          { type: 'custom' as const, element: nav, hidesSharedBackground: true },
        ],
      }
    : { headerRight: () => nav };
}

const pill = {
  borderRadius: 999,
  paddingHorizontal: Spacing.two + 2,
  paddingVertical: 2,
} as const;

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
    // Native headers already inset headerRight; the web one does not.
    paddingRight: Platform.OS === 'web' ? Spacing.three : 0,
  },
  pill,
  pillOn: { ...pill, backgroundColor: Palette.primary },
  text: { color: Palette.navbarText, fontSize: 17, lineHeight: 24 },
  textOn: { color: '#ffffff', fontSize: 17, lineHeight: 24 },
  settings: { paddingLeft: Spacing.two },
  gear: { color: '#ffffff', fontSize: 20, lineHeight: 24 },
});
