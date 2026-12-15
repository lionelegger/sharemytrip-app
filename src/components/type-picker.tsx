import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { TypeIcon } from '@/components/type-icon';
import { Palette, Spacing } from '@/constants/theme';
import { ACTION_TYPES, CATEGORIES, type Category } from '@/domain/action-types';

/**
 * The original type chooser: category tabs, then the category's icons with
 * their name below. The chosen one takes `activeColor`, the others are grey.
 */
export function TypePicker({
  value,
  onChange,
  activeColor = Palette.primary,
}: {
  value: string;
  onChange: (key: string) => void;
  activeColor?: string;
}) {
  const { t } = useTranslation();
  const [category, setCategory] = useState<Category>(
    ACTION_TYPES.find((ty) => ty.key === value)?.category ?? 'travel',
  );

  return (
    <View style={styles.wrap}>
      <View style={styles.tabs}>
        {CATEGORIES.map((c, i) => {
          const on = c === category;
          return (
            <Pressable
              key={c}
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
              onPress={() => setCategory(c)}
              style={[
                styles.tab,
                i === 0 && styles.tabFirst,
                i === CATEGORIES.length - 1 && styles.tabLast,
                on && styles.tabOn,
              ]}>
              <ThemedText type={on ? 'smallBold' : 'small'}>{t(`categories.${c}`)}</ThemedText>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.grid}>
        {ACTION_TYPES.filter((ty) => ty.category === category).map((ty) => {
          const on = ty.key === value;
          return (
            <Pressable
              key={ty.key}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              onPress={() => onChange(ty.key)}
              style={styles.button}>
              <TypeIcon typeKey={ty.key} color={on ? activeColor : Palette.lightgrey} size={44} />
              <ThemedText
                type="small"
                themeColor={on ? 'text' : 'textSecondary'}
                style={styles.name}
                numberOfLines={1}>
                {t(`types.${ty.key}`)}
              </ThemedText>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: Spacing.three, alignItems: 'center' },
  tabs: { flexDirection: 'row' },
  tab: {
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.one + 2,
    borderWidth: 1,
    borderLeftWidth: 0,
    borderColor: '#cccccc',
    backgroundColor: '#ffffff',
  },
  tabFirst: { borderLeftWidth: 1, borderTopLeftRadius: 4, borderBottomLeftRadius: 4 },
  tabLast: { borderTopRightRadius: 4, borderBottomRightRadius: 4 },
  tabOn: { backgroundColor: Palette.border },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: Spacing.two },
  button: { width: 64, alignItems: 'center', gap: Spacing.one },
  name: { fontSize: 14, lineHeight: 17, textAlign: 'center' },
});
