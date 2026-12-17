import { SymbolView } from 'expo-symbols';
import { Pressable, StyleSheet, View, type StyleProp, type TextStyle } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { FontFamily, Palette } from '@/constants/theme';
import type { Sort, SortDir } from '@/domain/sort';

/**
 * A small chevron after a column title: a faint up-and-down pair when the
 * column can be sorted, a single darker one for the current direction.
 */
export function SortMark({ dir }: { dir: SortDir | null }) {
  return (
    <SymbolView
      name={
        dir === 'asc'
          ? { ios: 'chevron.up', android: 'keyboard_arrow_up', web: 'keyboard_arrow_up' }
          : dir === 'desc'
            ? { ios: 'chevron.down', android: 'keyboard_arrow_down', web: 'keyboard_arrow_down' }
            : { ios: 'chevron.up.chevron.down', android: 'unfold_more', web: 'unfold_more' }
      }
      size={dir ? 14 : 13}
      tintColor={dir ? Palette.darkgrey : '#c4c4c4'}
    />
  );
}

/**
 * A column title that sorts the table when pressed: ascending, descending,
 * then back to the usual order.
 */
export function SortHeader<K extends string>({
  label,
  column,
  sort,
  onSort,
  style,
  align = 'left',
}: {
  label: string;
  column: K;
  sort: Sort<K>;
  onSort: (column: K) => void;
  /** The column's own style (width, padding). */
  style: StyleProp<TextStyle>;
  align?: 'left' | 'center';
}) {
  const dir = sort?.key === column ? sort.dir : null;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={
        dir === 'asc' ? 'sorted ascending' : dir === 'desc' ? 'sorted descending' : undefined
      }
      onPress={() => onSort(column)}
      style={style as object}>
      <View style={[styles.row, align === 'center' && styles.center]}>
        <ThemedText style={[styles.text, dir && styles.on]}>{label}</ThemedText>
        <SortMark dir={dir} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  center: { justifyContent: 'center' },
  text: { fontFamily: FontFamily.bold, color: Palette.darkgrey },
  on: { color: '#333333' },
});
