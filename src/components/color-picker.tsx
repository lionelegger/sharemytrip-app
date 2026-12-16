import { Pressable, StyleSheet, View } from 'react-native';

import { Palette, Spacing } from '@/constants/theme';

/**
 * The colours a trip can have. The first is the original blue; none is a
 * payment status colour, so a trip never looks "paid" or "unpaid".
 */
export const TRIP_COLORS = ['#337ab7', '#16817a', '#6f42c1', '#c2457a', '#34495e'] as const;

const SIZE = 36;
const RING = 3;

/** Round swatches to pick a colour; the chosen one gets a dark ring. */
export function ColorPicker({
  value,
  onChange,
  label,
}: {
  value: string;
  onChange: (color: string) => void;
  /** Read out for each swatch, e.g. "Colour 2". */
  label: (index: number) => string;
}) {
  return (
    <View style={styles.row} accessibilityRole="radiogroup">
      {TRIP_COLORS.map((color, i) => {
        const selected = value === color;
        return (
          <Pressable
            key={color}
            accessibilityRole="radio"
            aria-checked={selected}
            accessibilityLabel={label(i + 1)}
            onPress={() => onChange(color)}
            style={[styles.ring, selected && styles.ringOn]}>
            <View style={[styles.swatch, { backgroundColor: color }]} />
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  ring: {
    padding: 2,
    borderRadius: (SIZE + 2 * RING + 4) / 2,
    borderWidth: RING,
    borderColor: 'transparent',
  },
  ringOn: { borderColor: Palette.navbar },
  swatch: { width: SIZE, height: SIZE, borderRadius: SIZE / 2 },
});
