import { StyleSheet, Text, View } from 'react-native';

import { FontFamily } from '@/constants/theme';
import { typeGlyph } from '@/domain/action-types';

/**
 * An event type as the original app drew it: a white map-icons glyph in a
 * circle, coloured by payment status (or grey when not chosen).
 */
export function TypeIcon({
  typeKey,
  color,
  size = 40,
}: {
  typeKey: string;
  color: string;
  size?: number;
}) {
  const glyph = typeGlyph(typeKey);
  const isLetter = /^[A-Z?]$/.test(glyph);
  const fontSize = Math.round(size * (isLetter ? 0.62 : 0.6));
  return (
    <View
      style={[
        styles.box,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: color,
        },
      ]}>
      <Text
        allowFontScaling={false}
        style={[
          styles.glyph,
          {
            fontFamily: isLetter ? FontFamily.bold : FontFamily.icons,
            fontSize,
            lineHeight: Math.round(fontSize * 1.15),
          },
        ]}>
        {glyph}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { alignItems: 'center', justifyContent: 'center' },
  glyph: { color: '#fff', textAlign: 'center' },
});
