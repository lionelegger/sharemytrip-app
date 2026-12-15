import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { TextField } from '@/components/ui/form';
import { Palette, Spacing } from '@/constants/theme';
import { toDateValue } from '@/domain/dates';
import { rateDay, rateToInput } from '@/domain/rates';
import { fetchRate } from '@/lib/rates';

type Status =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'auto'; date: string }
  | { kind: 'unsupported' }
  | { kind: 'error' };

/**
 * The rate from the event's currency to the trip's. It fills itself with the
 * European Central Bank rate of the event's day (or the latest one) until the
 * user types their own, e.g. the rate their bank actually charged.
 */
export function RateField({
  from,
  to,
  startDate,
  value,
  onChange,
  manual: initiallyManual,
}: {
  from: string;
  to: string;
  startDate: string;
  value: string;
  onChange: (rate: string) => void;
  /** True when the rate was typed by hand: it is then kept until refreshed. */
  manual: boolean;
}) {
  const { t, i18n } = useTranslation();
  const [manual, setManual] = useState(initiallyManual);
  const [status, setStatus] = useState<Status>({ kind: 'idle' });
  const [refresh, setRefresh] = useState(0);
  const day = rateDay(startDate, toDateValue(new Date()));

  useEffect(() => {
    if (manual || !/^[A-Z]{3}$/.test(from)) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      setStatus({ kind: 'loading' });
      fetchRate(from, to, day, controller.signal)
        .then((r) => {
          if (!r) return setStatus({ kind: 'unsupported' });
          onChange(rateToInput(r.rate));
          setStatus({ kind: 'auto', date: r.date });
        })
        .catch((e: Error) => {
          if (e.name !== 'AbortError') setStatus({ kind: 'error' });
        });
    }, 300);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
    // onChange is a new function on every render of the form; the inputs that
    // matter are the currencies, the day, manual mode and explicit refreshes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [from, to, day, manual, refresh]);

  function type(text: string) {
    setManual(true);
    setStatus({ kind: 'idle' });
    onChange(text);
  }

  function applyEcbRate() {
    setManual(false);
    setRefresh((n) => n + 1);
  }

  const dateLabel =
    status.kind === 'auto'
      ? new Date(`${status.date}T12:00:00`).toLocaleDateString(i18n.language, {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
        })
      : '';

  return (
    <View>
      <TextField
        label={t('action.rate', { currency: to })}
        placeholder={t('action.rateHint', { from, to })}
        value={value}
        onChangeText={type}
        keyboardType="decimal-pad"
      />
      <View style={styles.status}>
        {status.kind === 'loading' ? <ActivityIndicator size="small" /> : null}
        <ThemedText type="small" themeColor="textSecondary" style={styles.grow}>
          {status.kind === 'auto'
            ? t('rates.auto', { date: dateLabel })
            : status.kind === 'unsupported'
              ? t('rates.unsupported', { currency: from })
              : status.kind === 'error'
                ? t('rates.error')
                : manual
                  ? t('rates.manual')
                  : ''}
        </ThemedText>
        {manual && status.kind !== 'loading' ? (
          <Pressable accessibilityRole="button" hitSlop={8} onPress={applyEcbRate}>
            <ThemedText type="small" style={styles.link}>
              {t('rates.useEcb')}
            </ThemedText>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  status: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, minHeight: 22 },
  grow: { flex: 1 },
  link: { color: Palette.primary },
});
