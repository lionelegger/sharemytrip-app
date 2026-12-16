import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Switch,
  TextInput,
  View,
  type TextInputProps,
} from 'react-native';

import { SymbolView, type SymbolViewProps } from 'expo-symbols';

import { ThemedText } from '@/components/themed-text';
import { FontFamily, Palette, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import type { ReactNode } from 'react';

export const Brand = Palette.primary;

/**
 * A field's label, in the text colour, with optional content on its right
 * (e.g. whether a place is on the map).
 */
export function FieldLabel({ label, extra }: { label: string; extra?: ReactNode }) {
  return (
    <View style={styles.labelRow}>
      <ThemedText type="small" style={styles.label}>
        {label}
      </ThemedText>
      {extra}
    </View>
  );
}

/** A label above its control, always the same small distance apart. */
export function Field({
  label,
  extra,
  children,
}: {
  label: string;
  extra?: ReactNode;
  children: ReactNode;
}) {
  return (
    <View style={styles.field}>
      <FieldLabel label={label} extra={extra} />
      {children}
    </View>
  );
}

export function TextField({
  label,
  labelExtra,
  style,
  ...props
}: TextInputProps & { label: string; labelExtra?: ReactNode }) {
  const theme = useTheme();
  return (
    <Field label={label} extra={labelExtra}>
      <TextInput
        placeholderTextColor={theme.textSecondary}
        style={[
          styles.input,
          { color: theme.text, backgroundColor: theme.backgroundElement },
          style,
        ]}
        {...props}
      />
    </Field>
  );
}

type ButtonProps = {
  title: string;
  onPress: () => void;
  busy?: boolean;
  variant?: 'primary' | 'secondary' | 'danger';
  disabled?: boolean;
  /** A symbol before the title, e.g. { ios: 'trash', android: 'delete', web: 'delete' }. */
  icon?: SymbolViewProps['name'];
};

export function Button({ title, onPress, busy, variant = 'primary', disabled, icon }: ButtonProps) {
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
        <View style={styles.buttonContent}>
          {icon ? (
            <SymbolView name={icon} size={18} tintColor={filled ? '#ffffff' : theme.text} />
          ) : null}
          <ThemedText type="smallBold" style={filled && styles.primaryText}>
            {title}
          </ThemedText>
        </View>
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

/** A switch with its label on the right. */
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
      <Switch value={value} onValueChange={onValueChange} accessibilityLabel={label} />
      <ThemedText type="small" style={styles.label}>
        {label}
      </ThemedText>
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
  field: { gap: Spacing.one },
  labelRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  label: { color: '#000000' },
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
    paddingHorizontal: Spacing.three,
    alignItems: 'center',
  },
  buttonContent: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  primaryText: { color: '#fff' },
  // Keeps white buttons and chips visible on white cards.
  outlined: { borderWidth: 1, borderColor: '#cccccc' },
  dimmed: { opacity: 0.6 },
  error: { color: Palette.danger },
});
