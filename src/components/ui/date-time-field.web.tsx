import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import type { CSSProperties } from 'react';

import type { DateTimeFieldProps } from './date-time-field';

/** On the web, the browser's own date and time inputs do the picking. */
export function DateTimeField({ mode, label, value, onChange }: DateTimeFieldProps) {
  const theme = useTheme();
  return (
    <>
      <ThemedText type="small" themeColor="textSecondary">
        {label}
      </ThemedText>
      <input
        type={mode}
        value={value}
        aria-label={label}
        onChange={(e) => onChange(e.target.value)}
        style={{
          ...inputStyle,
          color: theme.text,
          backgroundColor: theme.backgroundElement,
          colorScheme: 'light dark',
        }}
      />
    </>
  );
}

const inputStyle: CSSProperties = {
  borderRadius: Spacing.two,
  padding: `${Spacing.two + 2}px ${Spacing.three}px`,
  fontSize: 16,
  fontFamily: 'inherit',
  border: 0,
  minHeight: 44,
  boxSizing: 'border-box',
  width: '100%',
};
