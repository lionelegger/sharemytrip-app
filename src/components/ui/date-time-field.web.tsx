import { ThemedText } from '@/components/themed-text';
import { FontFamily, Spacing } from '@/constants/theme';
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
        }}
      />
    </>
  );
}

const inputStyle: CSSProperties = {
  borderRadius: Spacing.one,
  padding: `${Spacing.two + 2}px ${Spacing.three}px`,
  fontSize: 18,
  fontFamily: FontFamily.light,
  border: '1px solid #cccccc',
  minHeight: 44,
  boxSizing: 'border-box',
  width: '100%',
};
