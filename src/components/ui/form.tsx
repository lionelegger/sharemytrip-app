import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Switch,
  TextInput,
  View,
  type TextInputProps,
} from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { FontFamily, Palette, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import type { ReactNode } from 'react';

export const Brand = Palette.primary;

export function TextField({ label, style, ...props }: TextInputProps & { label: string }) {
  const theme = useTheme();
  return (
    <>
      <ThemedText type="small" themeColor="textSecondary">
        {label}
      </ThemedText>
      <TextInput
        placeholderTextColor={theme.textSecondary}
        style={[
          styles.input,
          { color: theme.text, backgroundColor: theme.backgroundElement },
          style,
        ]}
        {...props}
      />
    </>
  );
}

type ButtonProps = {
  title: string;
  onPress: () => void;
  busy?: boolean;
  variant?: 'primary' | 'secondary' | 'danger';
  disabled?: boolean;
};

export function Button({ title, onPress, busy, variant = 'primary', disabled }: ButtonProps) {
  const theme = useTheme();
  const filled = variant !== 'secondary';
  const background =
    variant === 'primary' ? Brand : variant === 'danger' ? Palette.danger : theme.backgroundElement;
  return (
    <Pressable
      accessibilityRole="button"
      disabled={busy || disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: background },
        !filled && styles.outlined,
        (pressed || disabled) && styles.dimmed,
      ]}>
      {busy ? (
        <ActivityIndicator color={filled ? '#fff' : theme.text} />
      ) : (
        <ThemedText type="smallBold" style={filled && styles.primaryText}>
          {title}
        </ThemedText>
      )}
    </Pressable>
  );
}

export function ErrorText({ message }: { message: string | null }) {
  if (!message) return null;
  return <ThemedText style={styles.error}>{message}</ThemedText>;
}

/** A selectable pill, for picking a type, a person or a method. */
export function Chip({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[
        styles.chip,
        { backgroundColor: selected ? Brand : theme.backgroundElement },
        !selected && styles.outlined,
      ]}>
      <ThemedText type="small" style={selected && styles.primaryText}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

export function ChipRow({ children }: { children: ReactNode }) {
  return <View style={styles.chipRow}>{children}</View>;
}

export function ToggleRow({
  label,
  value,
  onValueChange,
}: {
  label: string;
  value: boolean;
  onValueChange: (v: boolean) => void;
}) {
  return (
    <View style={styles.toggleRow}>
      <ThemedText type="small" style={styles.grow}>
        {label}
      </ThemedText>
      <Switch value={value} onValueChange={onValueChange} />
    </View>
  );
}

const styles = StyleSheet.create({
  chip: { borderRadius: 999, paddingHorizontal: Spacing.three, paddingVertical: Spacing.one + 2 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingVertical: Spacing.one,
  },
  grow: { flex: 1 },
  input: {
    borderRadius: Spacing.one,
    borderWidth: 1,
    borderColor: '#cccccc',
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two + 2,
    fontSize: 18,
    fontFamily: FontFamily.light,
  },
  button: {
    borderRadius: Spacing.one,
    paddingVertical: Spacing.two + 4,
    alignItems: 'center',
  },
  primaryText: { color: '#fff' },
  // Keeps white buttons and chips visible on white cards.
  outlined: { borderWidth: 1, borderColor: '#cccccc' },
  dimmed: { opacity: 0.6 },
  error: { color: Palette.danger },
});
