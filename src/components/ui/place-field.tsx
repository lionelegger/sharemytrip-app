import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { TextField } from '@/components/ui/form';
import { Palette, Spacing } from '@/constants/theme';
import { searchPlaces, type Place } from '@/lib/places';

export type Coords = { lat: number; lng: number } | null;

/**
 * A place name with optional map coordinates. Typing suggests places from
 * OpenStreetMap; picking one fills the name and puts it on the map. Editing
 * the name by hand afterwards takes it off the map again.
 */
export function PlaceField({
  label,
  name,
  coords,
  onChange,
}: {
  label: string;
  name: string;
  coords: Coords;
  onChange: (name: string, coords: Coords) => void;
}) {
  const { t, i18n } = useTranslation();
  const [query, setQuery] = useState<string | null>(null);
  const [results, setResults] = useState<Place[]>([]);
  const [loading, setLoading] = useState(false);

  // Search only after the user stops typing for a moment.
  useEffect(() => {
    if (query === null || query.trim().length < 3) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      setLoading(true);
      searchPlaces(query, i18n.language, controller.signal)
        .then(setResults)
        .catch(() => setResults([]))
        .finally(() => setLoading(false));
    }, 450);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, i18n.language]);

  function type(text: string) {
    onChange(text, null);
    setQuery(text);
    if (text.trim().length < 3) setResults([]);
  }

  function pick(place: Place) {
    onChange(place.label, { lat: place.lat, lng: place.lng });
    setQuery(null);
    setResults([]);
  }

  return (
    <View>
      <View style={styles.labelRow}>
        <View style={styles.grow}>
          <TextField label={label} value={name} onChangeText={type} />
        </View>
      </View>
      <View style={styles.status}>
        {loading ? <ActivityIndicator size="small" /> : null}
        <ThemedText type="small" themeColor="textSecondary">
          {coords ? `📍 ${t('place.onMap')}` : name ? t('place.notOnMap') : ''}
        </ThemedText>
      </View>
      {query !== null && results.length > 0 ? (
        <View style={styles.list}>
          {results.map((p) => (
            <Pressable
              key={`${p.lat},${p.lng},${p.label}`}
              accessibilityRole="button"
              onPress={() => pick(p)}
              style={styles.item}>
              <ThemedText type="small">📍 {p.label}</ThemedText>
            </Pressable>
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  labelRow: { flexDirection: 'row' },
  grow: { flex: 1 },
  status: { flexDirection: 'row', alignItems: 'center', gap: Spacing.one, minHeight: 20 },
  list: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#cccccc',
    borderRadius: Spacing.one,
    marginTop: Spacing.one,
  },
  item: {
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.three,
    borderBottomWidth: 1,
    borderBottomColor: Palette.border,
  },
});
