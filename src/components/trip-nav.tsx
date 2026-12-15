import { Link } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Palette, Spacing } from '@/constants/theme';

type Tab = 'plan' | 'map' | 'budget';

const ROUTES = {
  plan: '/trip/[id]',
  map: '/trip-map/[id]',
  budget: '/trip-budget/[id]',
} as const;

const ICONS: Record<Tab, string> = { plan: '📅', map: '📍', budget: '🐷' };

/** Plan / Map / Budget, the original trip navigation. Switching replaces the page. */
export function TripNav({ tripId, active }: { tripId: string; active: Tab }) {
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
              style={on ? styles.tabOn : styles.tab}>
              <ThemedText style={on ? styles.textOn : styles.text}>
                {ICONS[tab]} {t(`tripNav.${tab}`)}
              </ThemedText>
            </Pressable>
          </Link>
        );
      })}
    </View>
  );
}

const tab = {
  flex: 1,
  alignItems: 'center',
  paddingVertical: Spacing.two,
} as const;

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', backgroundColor: Palette.navbar },
  tab,
  tabOn: { ...tab, backgroundColor: '#080808' },
  text: { color: Palette.navbarText, fontSize: 18 },
  textOn: { color: '#ffffff', fontSize: 18 },
});
