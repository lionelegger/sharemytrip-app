import { router, type Href } from 'expo-router';
import { Pressable, StyleSheet } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { FontFamily, Spacing } from '@/constants/theme';

/**
 * A back button for screens opened without history (a web link, an app reload),
 * where the navigator has no back arrow of its own to show.
 */
export function HeaderBack({ href, label }: { href: Href; label: string }) {
  return (
    <Pressable
      accessibilityRole="button"
      hitSlop={8}
      onPress={() => router.replace(href)}
      style={styles.button}>
      <ThemedText style={styles.text}>‹ {label}</ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { paddingHorizontal: Spacing.two },
  text: { color: '#ffffff', fontFamily: FontFamily.light, fontSize: 18 },
});
