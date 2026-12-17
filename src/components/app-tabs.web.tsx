import {
  Tabs,
  TabList,
  TabTrigger,
  TabSlot,
  TabTriggerSlotProps,
  TabListProps,
} from 'expo-router/ui';
import { Link } from 'expo-router';
import { type ComponentProps, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, View, StyleSheet } from 'react-native';

import { useMyFirstName } from '@/lib/profile';
import { NavPill } from '@/components/trip-nav';
import { FontFamily, NavbarHeight, Palette, Spacing } from '@/constants/theme';

import { ThemedText } from './themed-text';

export default function AppTabs() {
  const { t } = useTranslation();
  const firstName = useMyFirstName();
  return (
    <Tabs>
      <TabSlot style={{ height: '100%' }} />
      <TabList asChild>
        <CustomTabList>
          <TabTrigger name="home" href="/" asChild>
            <TabButton>{t('tabs.trips')}</TabButton>
          </TabTrigger>
          <TabTrigger name="account" href="/account" asChild>
            <TabButton>{firstName ?? t('tabs.account')}</TabButton>
          </TabTrigger>
        </CustomTabList>
      </TabList>
    </Tabs>
  );
}

type TabButtonProps = Omit<TabTriggerSlotProps, 'ref'> &
  Pick<ComponentProps<typeof Pressable>, 'ref'>;

export function TabButton({ children, isFocused, ...props }: TabButtonProps) {
  return <NavPill {...props} label={String(children)} on={!!isFocused} accessibilityRole="tab" />;
}

/** The app's name, a link back to the trips, white under the pointer like the others. */
function Brand() {
  const { t } = useTranslation();
  const [hovered, setHovered] = useState(false);
  return (
    <Link href="/" asChild>
      <Pressable
        style={styles.brand}
        onHoverIn={() => setHovered(true)}
        onHoverOut={() => setHovered(false)}>
        <ThemedText style={[styles.brandText, hovered && styles.brandHover]}>
          {t('app.name')}
        </ThemedText>
      </Pressable>
    </Link>
  );
}

export function CustomTabList(props: TabListProps) {
  return (
    <View {...props} style={styles.tabListContainer}>
      <View style={styles.innerContainer}>
        <Brand />
        {props.children}
      </View>
    </View>
  );
}

/** The original black Bootstrap navbar across the top of the page. */
const styles = StyleSheet.create({
  tabListContainer: {
    position: 'absolute',
    width: '100%',
    height: NavbarHeight,
    backgroundColor: Palette.navbar,
    borderBottomWidth: 1,
    borderBottomColor: '#080808',
    justifyContent: 'center',
    alignItems: 'center',
    flexDirection: 'row',
  },
  innerContainer: {
    paddingHorizontal: Spacing.three,
    flexDirection: 'row',
    alignItems: 'center',
    flexGrow: 1,
    gap: Spacing.one,
    height: '100%',
  },
  brand: { marginRight: 'auto' },
  brandHover: { color: '#ffffff' },
  brandText: {
    color: Palette.navbarText,
    fontFamily: FontFamily.bold,
    fontSize: 22,
  },
});
