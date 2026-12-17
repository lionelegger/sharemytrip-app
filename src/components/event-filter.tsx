import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { MaxContentWidth, Palette, Spacing } from '@/constants/theme';
import { authStorage } from '@/lib/storage';

/**
 * Whether the Plan, Map and Budget show every event or only those you take
 * part in. One choice for all three, remembered on this device.
 */
export type EventFilter = 'all' | 'mine';

const KEY = 'planFilter';

function saved(): EventFilter {
  return authStorage?.getItem(KEY) === 'mine' ? 'mine' : 'all';
}

export function useEventFilter(): [EventFilter, (value: EventFilter) => void] {
  const [filter, setFilter] = useState<EventFilter>(saved);
  function choose(value: EventFilter) {
    setFilter(value);
    authStorage?.setItem(KEY, value);
  }
  return [filter, choose];
}

/** The events to show: all of them, or those `me` shares. */
export function filterEvents<T extends { participantIds: string[] }>(
  events: T[],
  filter: EventFilter,
  me: string | undefined,
): T[] {
  return filter === 'mine' ? events.filter((e) => !!me && e.participantIds.includes(me)) : events;
}

/** A view a page offers in its bar: its key, label and icon. */
export type ViewOption<V extends string> = {
  key: V;
  label: string;
  icon: SymbolViewProps['name'];
};

/** The view chosen for a page (Plan, Budget), remembered on this device. */
export function useSavedView<V extends string>(
  key: string,
  options: readonly V[],
): [V, (value: V) => void] {
  const [view, setView] = useState<V>(() => {
    const v = authStorage?.getItem(key) as V | null;
    return v && options.includes(v) ? v : options[0];
  });
  function choose(value: V) {
    setView(value);
    authStorage?.setItem(key, value);
  }
  return [view, choose];
}

/**
 * The bar under the trip navigation, scrolling with the page: on the left
 * which events to show, on the right how to show them, if the page offers
 * more than one view.
 */
export function TripSubNav<V extends string>({
  filter,
  onFilter,
  views,
  view,
  onView,
  wide = false,
}: {
  filter: EventFilter;
  onFilter: (value: EventFilter) => void;
  views?: ViewOption<V>[];
  view?: V;
  onView?: (value: V) => void;
  /** Use the whole width, as the Plan does, rather than the content's. */
  wide?: boolean;
}) {
  return (
    <View style={styles.bar}>
      <View style={[styles.inner, !wide && styles.narrow]}>
        <FilterSelect value={filter} onChange={onFilter} />
        {views && view && onView ? (
          <ViewSwitch options={views} value={view} onChange={onView} />
        ) : null}
      </View>
    </View>
  );
}

/** "All events / My events only", as a small drop-down. */
function FilterSelect({
  value,
  onChange,
}: {
  value: EventFilter;
  onChange: (value: EventFilter) => void;
}) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const label = (f: EventFilter) => (f === 'all' ? t('trips.filterAll') : t('trips.filterMine'));
  return (
    <View style={styles.selectWrap}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen(!open)}
        style={styles.select}>
        <ThemedText style={styles.selectText}>{label(value)}</ThemedText>
        <SymbolView
          name={{ ios: 'chevron.down', android: 'expand_more', web: 'expand_more' }}
          size={16}
          tintColor={Palette.darkgrey}
        />
      </Pressable>
      {open ? (
        <View style={styles.menu}>
          {(['all', 'mine'] as const).map((f) => (
            <Pressable
              key={f}
              accessibilityRole="menuitem"
              accessibilityState={{ selected: f === value }}
              onPress={() => {
                onChange(f);
                setOpen(false);
              }}
              style={[styles.option, f === value && styles.optionOn]}>
              <ThemedText style={f === value ? styles.optionTextOn : styles.selectText}>
                {label(f)}
              </ThemedText>
            </Pressable>
          ))}
        </View>
      ) : null}
    </View>
  );
}

/** Buttons side by side, the chosen view in blue; icons only on a phone. */
function ViewSwitch<V extends string>({
  options,
  value,
  onChange,
}: {
  options: ViewOption<V>[];
  value: V;
  onChange: (value: V) => void;
}) {
  const showLabels = useWindowDimensions().width >= 600;
  return (
    <View style={styles.switch} accessibilityRole="tablist">
      {options.map((o, i) => {
        const on = o.key === value;
        return (
          <Pressable
            key={o.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            accessibilityLabel={o.label}
            onPress={() => onChange(o.key)}
            style={[styles.switchButton, i > 0 && styles.switchDivider, on && styles.switchOn]}>
            <SymbolView name={o.icon} size={18} tintColor={on ? '#ffffff' : Palette.primary} />
            {showLabels ? (
              <ThemedText style={on ? styles.switchTextOn : styles.switchText}>
                {o.label}
              </ThemedText>
            ) : null}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: Palette.border,
    zIndex: 1,
  },
  inner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.three,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.two,
    width: '100%',
  },
  narrow: { maxWidth: MaxContentWidth, alignSelf: 'center' },
  selectWrap: { zIndex: 2 },
  select: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    borderWidth: 1,
    borderColor: '#cccccc',
    borderRadius: 6,
    paddingHorizontal: Spacing.three,
    height: 34,
    backgroundColor: '#ffffff',
  },
  selectText: { fontSize: 16, lineHeight: 20, color: '#333333' },
  menu: {
    position: 'absolute',
    top: 38,
    left: 0,
    minWidth: 200,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#cccccc',
    borderRadius: 6,
    paddingVertical: Spacing.one,
    elevation: 4,
    shadowColor: '#000000',
    shadowOpacity: 0.12,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
  },
  option: { paddingHorizontal: Spacing.three, paddingVertical: Spacing.two },
  optionOn: { backgroundColor: Palette.primary },
  optionTextOn: { fontSize: 16, lineHeight: 20, color: '#ffffff' },
  switch: {
    flexDirection: 'row',
    borderWidth: 1,
    borderColor: '#cccccc',
    borderRadius: 6,
    overflow: 'hidden',
    backgroundColor: '#ffffff',
  },
  switchButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
    paddingHorizontal: Spacing.three,
    height: 32,
  },
  switchDivider: { borderLeftWidth: 1, borderLeftColor: '#cccccc' },
  switchOn: { backgroundColor: Palette.primary },
  switchText: { fontSize: 15, lineHeight: 20, color: Palette.primary },
  switchTextOn: { fontSize: 15, lineHeight: 20, color: '#ffffff' },
});
