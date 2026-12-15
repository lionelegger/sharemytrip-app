import { Image, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { AVATARS } from '@/constants/avatars';
import { FontFamily, Palette } from '@/constants/theme';

/** A traveller's avatar from the original set, or their initial until they pick one. */
export function Avatar({
  avatar,
  name,
  size = 64,
}: {
  avatar: number | null;
  name: string;
  size?: number;
}) {
  const source = avatar ? AVATARS[avatar] : undefined;
  if (source) {
    return (
      <Image source={source} style={{ width: size, height: size }} accessibilityLabel={name} />
    );
  }
  return (
    <View
      accessibilityLabel={name}
      style={[styles.initial, { width: size, height: size, borderRadius: size / 2 }]}>
      <ThemedText style={[styles.letter, { fontSize: size * 0.45, lineHeight: size * 0.55 }]}>
        {(name.trim()[0] ?? '?').toUpperCase()}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  initial: { backgroundColor: Palette.lightgrey, alignItems: 'center', justifyContent: 'center' },
  letter: { color: '#ffffff', fontFamily: FontFamily.bold },
});
