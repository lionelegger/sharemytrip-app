import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedView } from '@/components/themed-view';
import { BottomTabInset, MaxContentWidth, Spacing, TopTabInset } from '@/constants/theme';

/** Scrollable page, centred and width-limited on large screens (unless wide). */
export function Screen({
  children,
  inTabs = true,
  wide = false,
  top,
}: {
  children: ReactNode;
  inTabs?: boolean;
  /** Use the whole window width, e.g. for days side by side. */
  wide?: boolean;
  /** A bar across the whole width above the content, scrolling with it. */
  top?: ReactNode;
}) {
  return (
    <ThemedView style={styles.container}>
      <SafeAreaView
        style={styles.safeArea}
        edges={inTabs ? ['top', 'left', 'right'] : ['left', 'right']}>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={
            inTabs && {
              paddingTop: TopTabInset,
              paddingBottom: BottomTabInset,
            }
          }>
          {top}
          <View style={[styles.content, !wide && styles.narrow]}>{children}</View>
        </ScrollView>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  safeArea: { flex: 1 },
  content: { padding: Spacing.four, gap: Spacing.two, width: '100%' },
  narrow: { maxWidth: MaxContentWidth, alignSelf: 'center' },
});
