import type { ReactNode } from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedView } from '@/components/themed-view';
import { BottomTabInset, MaxContentWidth, Spacing, TopTabInset } from '@/constants/theme';

/** Scrollable page, centred and width-limited on large screens (unless wide). */
export function Screen({
  children,
  inTabs = true,
  wide = false,
}: {
  children: ReactNode;
  inTabs?: boolean;
  /** Use the whole window width, e.g. for days side by side. */
  wide?: boolean;
}) {
  return (
    <ThemedView style={styles.container}>
      <SafeAreaView
        style={[styles.safeArea, wide && styles.wide]}
        edges={inTabs ? ['top', 'left', 'right'] : ['left', 'right']}>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[
            styles.content,
            inTabs && {
              paddingTop: TopTabInset + Spacing.four,
              paddingBottom: BottomTabInset + Spacing.four,
            },
          ]}>
          {children}
        </ScrollView>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, flexDirection: 'row', justifyContent: 'center' },
  safeArea: { flex: 1, maxWidth: MaxContentWidth },
  wide: { maxWidth: '100%' },
  content: { padding: Spacing.four, gap: Spacing.two },
});
