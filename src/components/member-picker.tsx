import { Pressable, StyleSheet, View } from 'react-native';

import { Avatar } from '@/components/avatar';
import { ThemedText } from '@/components/themed-text';
import { FontFamily, Palette, Spacing } from '@/constants/theme';
import type { Member } from '@/lib/trips';

const SIZE = 52;
const RING = 3;

/**
 * Travellers as avatars with their name, to pick who shares an event or who
 * paid. A chosen traveller gets a blue rounded square on white, as on the
 * account page's avatar choice, and a blue name; the others fade.
 */
export function MemberPicker({
  members,
  isSelected,
  onPress,
  multiple = false,
}: {
  members: Member[];
  isSelected: (userId: string) => boolean;
  onPress: (userId: string) => void;
  /** Checkboxes (several can be chosen) rather than radio buttons. */
  multiple?: boolean;
}) {
  return (
    <View style={styles.row}>
      {members.map((m) => {
        const selected = isSelected(m.user_id);
        const name = m.first_name || m.email || '?';
        return (
          <Pressable
            key={m.user_id}
            accessibilityRole={multiple ? 'checkbox' : 'radio'}
            aria-checked={selected}
            accessibilityLabel={name}
            onPress={() => onPress(m.user_id)}
            style={styles.member}>
            <View style={[styles.ring, selected ? styles.ringOn : styles.faded]}>
              <Avatar avatar={m.avatar} name={name} size={SIZE} />
            </View>
            <ThemedText
              type="small"
              numberOfLines={1}
              style={selected ? styles.nameOn : styles.name}>
              {name}
            </ThemedText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.three },
  member: {
    width: SIZE + 2 * (RING + Spacing.one) + Spacing.two,
    alignItems: 'center',
    gap: Spacing.one,
  },
  ring: {
    padding: Spacing.one,
    borderRadius: 12,
    borderWidth: RING,
    borderColor: 'transparent',
  },
  ringOn: { borderColor: Palette.primary, backgroundColor: '#ffffff' },
  faded: { opacity: 0.35 },
  name: { color: Palette.darkgrey, textAlign: 'center' },
  nameOn: { color: Palette.primary, fontFamily: FontFamily.bold, textAlign: 'center' },
});
