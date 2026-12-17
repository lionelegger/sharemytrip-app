import { Link } from 'expo-router';
import { type ReactElement, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Platform, Pressable, type PressableProps, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Palette, Spacing } from '@/constants/theme';

type Tab = 'plan' | 'map' | 'budget' | 'settings';

const ROUTES = {
  plan: '/trip/[id]',
  map: '/trip-map/[id]',
  budget: '/trip-budget/[id]',
  settings: '/trip-settings/[id]',
} as const;

/**
 * Plan / Map / Budget as pills on the right of the header, the original trip
 * navigation, plus Settings for the trip's owner. Switching replaces the page.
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
    <View style={navStyles.bar}>
      {(Object.keys(ROUTES) as Tab[])
        .filter((tab) => tab !== 'settings' || settings)
        .map((tab) => {
          const on = tab === active;
          return (
            <Link
              key={tab}
              href={{ pathname: ROUTES[tab], params: { id: tripId } }}
              replace
              asChild
              disabled={on}>
              <NavPill label={t(`tripNav.${tab}`)} on={on} accessibilityRole="tab" />
            </Link>
          );
        })}
    </View>
  );
}

/**
 * One link of a navigation bar: light grey text that turns white under the
 * pointer, on a blue pill for the page you are on.
 */
export function NavPill({
  label,
  on,
  ...props
}: Omit<PressableProps, 'children' | 'style'> & { label: string; on: boolean }) {
  const [hovered, setHovered] = useState(false);
  return (
    <Pressable
      {...props}
      accessibilityState={{ selected: on }}
      hitSlop={4}
      onHoverIn={(e) => {
        setHovered(true);
        props.onHoverIn?.(e);
      }}
      onHoverOut={(e) => {
        setHovered(false);
        props.onHoverOut?.(e);
      }}
      style={on ? navStyles.pillOn : navStyles.pill}>
      <ThemedText style={on || hovered ? navStyles.textOn : navStyles.text}>{label}</ThemedText>
    </Pressable>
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

/** The navigation pills, shared by every bar: grey text, blue when selected. */
export const navStyles = StyleSheet.create({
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
});
