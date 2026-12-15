import { Link } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { TypeIcon } from '@/components/type-icon';
import { FontFamily, Palette, Spacing } from '@/constants/theme';
import { pickerDate } from '@/domain/dates';
import { planShape } from '@/domain/plan';
import type { ActionRecord } from '@/lib/actions';

/**
 * One event on the trip plan, drawn as in the original app: the type icon,
 * departure and arrival times, a line between two dots in the status colour
 * (cut by the arrival day when it ends another day), places, and the name.
 */
export function PlanAction({ action, color }: { action: ActionRecord; color: string }) {
  const { i18n } = useTranslation();
  const shape = planShape(action);
  const endDay = shape.endDay
    ? pickerDate('date', shape.endDay).toLocaleDateString(i18n.language, {
        day: 'numeric',
        month: 'short',
      })
    : '';
  const title = `${action.name}${action.private ? ' 🔒' : ''}`;

  return (
    <Link href={{ pathname: '/action/[id]', params: { id: action.id } }} asChild>
      <Pressable
        accessibilityRole="button"
        style={StyleSheet.flatten([styles.action, shape.singlePoint && styles.point])}>
        <View style={styles.center}>
          <TypeIcon typeKey={action.type_key} color={color} size={44} />
        </View>

        {shape.singlePoint ? (
          <View style={styles.center}>
            {shape.startTime ? (
              <ThemedText style={styles.time}>{shape.startTime}</ThemedText>
            ) : null}
            <View style={[styles.dot, { borderColor: color }]} />
            {action.start_name ? (
              <ThemedText type="small" themeColor="textSecondary" style={styles.centerText}>
                {action.start_name}
              </ThemedText>
            ) : null}
          </View>
        ) : (
          <>
            <View style={styles.between}>
              <ThemedText style={styles.time}>{shape.startTime}</ThemedText>
              <ThemedText style={styles.time}>{shape.endTime}</ThemedText>
            </View>
            <View style={styles.track}>
              <View style={[styles.dot, { borderColor: color }]} />
              <View style={[styles.line, { backgroundColor: color }]} />
              {endDay ? (
                <>
                  <View style={[styles.cut, { borderColor: color }]}>
                    <ThemedText type="small" style={[styles.cutText, { color }]}>
                      {endDay}
                    </ThemedText>
                  </View>
                  <View style={[styles.line, styles.shortLine, { backgroundColor: color }]} />
                </>
              ) : null}
              <View style={[styles.dot, { borderColor: color }]} />
            </View>
            <View style={styles.between}>
              <ThemedText type="small" themeColor="textSecondary" style={styles.place}>
                {action.start_name ?? ''}
              </ThemedText>
              <ThemedText
                type="small"
                themeColor="textSecondary"
                style={[styles.place, styles.placeEnd]}>
                {action.end_name ?? ''}
              </ThemedText>
            </View>
          </>
        )}

        <ThemedText style={styles.name}>{title}</ThemedText>
      </Pressable>
    </Link>
  );
}

const DOT = 14;

const styles = StyleSheet.create({
  action: {
    width: 260,
    maxWidth: '100%',
    paddingVertical: Spacing.three,
    paddingHorizontal: Spacing.two,
    gap: Spacing.one,
  },
  point: { width: 160 },
  center: { alignItems: 'center', gap: Spacing.one },
  centerText: { textAlign: 'center' },
  between: { flexDirection: 'row', justifyContent: 'space-between', gap: Spacing.two },
  time: { color: Palette.darkgrey, fontSize: 18, lineHeight: 22 },
  track: { flexDirection: 'row', alignItems: 'center' },
  dot: {
    width: DOT,
    height: DOT,
    borderRadius: DOT / 2,
    borderWidth: 2,
    backgroundColor: '#ffffff',
  },
  line: { flex: 1, height: 2 },
  shortLine: { flex: 0, width: 12 },
  cut: {
    borderLeftWidth: 2,
    borderRightWidth: 2,
    paddingHorizontal: Spacing.one,
    height: 18,
    justifyContent: 'center',
  },
  cutText: { fontSize: 14, lineHeight: 16 },
  place: { flex: 1, fontSize: 15, lineHeight: 18 },
  placeEnd: { textAlign: 'right' },
  name: {
    color: Palette.primary,
    fontFamily: FontFamily.bold,
    fontSize: 18,
    lineHeight: 22,
    textAlign: 'center',
    marginTop: Spacing.one,
  },
});
