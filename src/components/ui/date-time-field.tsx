import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Modal, Platform, Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Brand } from '@/components/ui/form';
import { Spacing } from '@/constants/theme';
import { formatDateValue, pickerDate, toDateValue, toTimeValue } from '@/domain/dates';
import { useTheme } from '@/hooks/use-theme';

export type DateTimeFieldProps = {
  mode: 'date' | 'time';
  label: string;
  /** 'YYYY-MM-DD' for a date, 'HH:MM' for a time, '' when not set. */
  value: string;
  onChange: (value: string) => void;
  /** Where the picker opens when the field is empty (e.g. the departure date). */
  fallback?: string;
};

/** A tappable field that opens the phone's own date or time picker. */
export function DateTimeField({ mode, label, value, onChange, fallback }: DateTimeFieldProps) {
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const [draft, setDraft] = useState<Date | null>(null);

  const toValue = (d: Date) => (mode === 'date' ? toDateValue(d) : toTimeValue(d));
  const shown = mode === 'date' ? formatDateValue(value, i18n.language) : value;

  function open() {
    const start = pickerDate(mode, value, fallback);
    if (Platform.OS === 'android') {
      DateTimePickerAndroid.open({
        mode,
        value: start,
        is24Hour: true,
        onValueChange: (_e, d) => onChange(toValue(d)),
      });
    } else {
      setDraft(start);
    }
  }

  function done() {
    if (draft) onChange(toValue(draft));
    setDraft(null);
  }

  return (
    <>
      <ThemedText type="small" themeColor="textSecondary">
        {label}
      </ThemedText>
      <View style={[styles.field, { backgroundColor: theme.backgroundElement }]}>
        <Pressable accessibilityRole="button" onPress={open} style={styles.grow}>
          <ThemedText themeColor={shown ? 'text' : 'textSecondary'} numberOfLines={1}>
            {shown || t(mode === 'date' ? 'action.chooseDate' : 'action.chooseTime')}
          </ThemedText>
        </Pressable>
        {value ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('action.clear')}
            hitSlop={8}
            onPress={() => onChange('')}>
            <ThemedText themeColor="textSecondary">✕</ThemedText>
          </Pressable>
        ) : null}
      </View>

      {Platform.OS === 'ios' && (
        <Modal transparent animationType="slide" visible={draft !== null} onRequestClose={done}>
          <Pressable style={styles.backdrop} onPress={() => setDraft(null)} />
          <View style={[styles.sheet, { backgroundColor: theme.background }]}>
            <View style={styles.sheetBar}>
              <Pressable hitSlop={8} onPress={() => setDraft(null)}>
                <ThemedText themeColor="textSecondary">{t('action.cancel')}</ThemedText>
              </Pressable>
              <Pressable hitSlop={8} onPress={done}>
                <ThemedText type="smallBold" style={styles.done}>
                  {t('action.done')}
                </ThemedText>
              </Pressable>
            </View>
            {draft && (
              <DateTimePicker
                mode={mode}
                value={draft}
                display={mode === 'date' ? 'inline' : 'spinner'}
                locale={i18n.language}
                accentColor={Brand}
                onValueChange={(_e, d) => setDraft(d)}
              />
            )}
          </View>
        </Modal>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    borderRadius: Spacing.one,
    borderWidth: 1,
    borderColor: '#cccccc',
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two + 2,
  },
  grow: { flex: 1 },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.3)' },
  sheet: {
    paddingBottom: Spacing.five,
    paddingHorizontal: Spacing.three,
    borderTopLeftRadius: Spacing.three,
    borderTopRightRadius: Spacing.three,
  },
  sheetBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: Spacing.three,
  },
  done: { color: Brand },
});
