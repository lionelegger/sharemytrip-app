import { Link } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { TypeIcon } from '@/components/type-icon';
import { FontFamily, Palette } from '@/constants/theme';
import { typeCategory } from '@/domain/action-types';
import { lighten } from '@/domain/colors';
import { DAY_MINUTES, spread, type Box, type TimelineEntry } from '@/domain/timeline';
import type { ActionRecord } from '@/lib/actions';

/** Pixels for one hour: a day's line is 24 times this. */
const PX_PER_HOUR = 25;
/** Space above 00:00 and below 24:00, where the line's rounded ends are. */
const PAD = 28;
/** Space between the end of the line and the events without a time. */
const UNTIMED_SPACE = 16;
/** Events without a date are spaced as if two hours apart. */
const UNDATED_STEP = 120;

/** The line's centre, leaving room on its left for times. */
const LINE_X = 80;
const TRACK = 14;
/** White dot marking where a trip starts and ends, and how far the colour reaches past it. */
const DOT = 8;
const CAP = TRACK / 2;
/** Size of an event's round icon; the Add an event button matches it. */
export const ICON = 52;

const TIME_H = 20;
const PLACE_FONT = 15;
const PLACE_LINE = 18;
const NAME_FONT = 22;
const NAME_LINE = 26;
const GAP = 4;

/** Rough line count for text in the condensed font, to reserve its height. */
function lines(text: string, fontSize: number, width: number, max: number): number {
  const perLine = Math.max(1, Math.floor(width / (fontSize * 0.42)));
  return Math.min(max, Math.max(1, Math.ceil(text.length / perLine)));
}

/**
 * A label beside the line. 'line' sits right against the line (a trip's start
 * and end); 'icon' clears the round icon (a name, or the time of a point).
 */
type Label = Box & { node: ReactNode; near: 'line' | 'icon' };

/** Space between the line (or an icon) and the text beside it. */
const TEXT_GAP = 6;
const LINE_EDGE = TRACK / 2 + TEXT_GAP;
const ICON_EDGE = ICON / 2 + TEXT_GAP;

/**
 * One day of the plan, as a vertical 24-hour line. Each event sits on it by
 * its start and end, coloured by payment status, with its icon in the middle;
 * times on the left, places and the name on the right. Labels that would
 * overlap are pushed down just enough to stay readable.
 */
export function DayTimeline({
  entries,
  width,
  colorOf,
  undated = false,
}: {
  entries: TimelineEntry<ActionRecord>[];
  width: number;
  colorOf: (action: ActionRecord) => string;
  /** Events without a date: no hours, just spaced along a short line. */
  undated?: boolean;
}) {
  // Width for estimating line counts: the narrowest a right label can be.
  const rightW = width - LINE_X - ICON_EDGE;
  // A stay (hotel, B&B, camping) is drawn lighter, so trips during it stand out.
  const fillOf = (a: ActionRecord) =>
    typeCategory(a.type_key) === 'lodging' ? lighten(colorOf(a), 0.5) : colorOf(a);
  const minuteY = (m: number) => PAD + (m / 60) * PX_PER_HOUR;
  const fromOf = (e: TimelineEntry<ActionRecord>, i: number) =>
    undated ? (i + 0.5) * UNDATED_STEP : e.from;
  const lineEnd = undated ? minuteY(entries.length * UNDATED_STEP) : minuteY(DAY_MINUTES);
  /** Starts today without a time: drawn after the end of the line, as a point. */
  const untimed = (e: TimelineEntry<ActionRecord>) => !undated && e.startsToday && !e.startTime;
  const isPoint = (e: TimelineEntry<ActionRecord>) => e.point || untimed(e);

  // Icons first: on the line, in the middle of the event's part of the day;
  // events without a time below its end, one under the other.
  const iconBoxes: Box[] = [];
  entries.forEach((e, i) => {
    if (!e.startsToday) return;
    const from = fromOf(e, i);
    const y = untimed(e)
      ? lineEnd + PAD / 2 + UNTIMED_SPACE + ICON / 2
      : e.point
        ? minuteY(from)
        : minuteY((from + e.to) / 2);
    iconBoxes.push({ key: String(i), y, h: ICON });
  });
  const iconTops = spread(iconBoxes, GAP);
  const iconY = (i: number) => iconTops.get(String(i))! + ICON / 2;

  const left: Label[] = [];
  const right: Label[] = [];
  entries.forEach((e, i) => {
    const a = e.item;
    const from = fromOf(e, i);
    const href = { pathname: '/action/[id]', params: { id: a.id } } as const;

    if (e.startsToday) {
      const title = `${a.name}${a.private ? ' 🔒' : ''}`;
      const nameLines = lines(title, NAME_FONT, rightW, 2);
      const place = isPoint(e) && a.start_name ? a.start_name : '';
      const placeLines = place ? lines(place, PLACE_FONT, rightW, 2) : 0;
      right.push({
        key: `name${i}`,
        near: 'icon',
        y: iconY(i),
        h: nameLines * NAME_LINE + placeLines * PLACE_LINE,
        node: (
          <Link href={href} asChild>
            <Pressable accessibilityRole="link">
              <ThemedText style={styles.name} numberOfLines={2}>
                {title}
              </ThemedText>
              {place ? (
                <ThemedText style={styles.place} numberOfLines={2}>
                  {place}
                </ThemedText>
              ) : null}
            </Pressable>
          </Link>
        ),
      });
      if (e.startTime) {
        left.push({
          key: `start${i}`,
          near: isPoint(e) ? 'icon' : 'line',
          y: isPoint(e) ? iconY(i) : minuteY(from),
          h: TIME_H,
          node: <ThemedText style={styles.time}>{e.startTime}</ThemedText>,
        });
      }
      if (!isPoint(e) && a.start_name) {
        right.push({
          key: `from${i}`,
          near: 'line',
          y: minuteY(from),
          h: lines(a.start_name, PLACE_FONT, rightW, 2) * PLACE_LINE,
          node: (
            <ThemedText style={styles.place} numberOfLines={2}>
              {a.start_name}
            </ThemedText>
          ),
        });
      }
    }
    if (e.endsToday && !isPoint(e)) {
      if (e.endTime) {
        left.push({
          key: `end${i}`,
          near: 'line',
          y: minuteY(e.to),
          h: TIME_H,
          node: <ThemedText style={styles.time}>{e.endTime}</ThemedText>,
        });
      }
      if (a.end_name) {
        right.push({
          key: `to${i}`,
          near: 'line',
          y: minuteY(e.to),
          h: lines(a.end_name, PLACE_FONT, rightW, 2) * PLACE_LINE,
          node: (
            <ThemedText style={styles.place} numberOfLines={2}>
              {a.end_name}
            </ThemedText>
          ),
        });
      }
    }
  });

  const leftTops = spread(left, GAP);
  const rightTops = spread(right, GAP);
  const bottoms = [
    ...iconBoxes.map((b) => iconTops.get(b.key)! + b.h),
    ...left.map((l) => leftTops.get(l.key)! + l.h),
    ...right.map((r) => rightTops.get(r.key)! + r.h),
  ];
  const height = Math.max(lineEnd, ...bottoms) + PAD;

  // Text sits against the line, unless an icon is beside it: then it clears it.
  const iconSpans = iconBoxes.map((b) => [iconTops.get(b.key)!, iconTops.get(b.key)! + ICON]);
  const offset = (near: Label['near'], top: number, h: number) =>
    near === 'icon' || iconSpans.some(([a, b]) => top < b && top + h > a) ? ICON_EDGE : LINE_EDGE;

  return (
    <View style={{ width, height }}>
      <View style={[styles.track, { top: PAD / 2, height: lineEnd }]} />
      {entries.map((e, i) => {
        if (undated || isPoint(e)) return null;
        // The coloured span reaches a little past its start and end, so the
        // white dots marking them sit on the colour.
        const top = minuteY(e.from) - (e.startsToday ? CAP : 0);
        const bottom = minuteY(e.to) + (e.endsToday ? CAP : 0);
        return (
          <View key={`span${i}`}>
            <View
              style={[
                styles.span,
                {
                  top,
                  height: bottom - top,
                  borderRadius: TRACK / 2,
                  backgroundColor: fillOf(e.item),
                },
              ]}
            />
            {e.startsToday ? (
              <View style={[styles.dot, { top: minuteY(e.from) - DOT / 2 }]} />
            ) : null}
            {e.endsToday ? <View style={[styles.dot, { top: minuteY(e.to) - DOT / 2 }]} /> : null}
          </View>
        );
      })}
      {entries.map((e, i) =>
        e.startsToday ? (
          // Positioned by a plain wrapper: on iOS a Link may wrap its child,
          // so absolute styles on the Pressable itself can send it off-screen.
          <View key={`icon${i}`} style={[styles.icon, { top: iconTops.get(String(i)) }]}>
            <Link href={{ pathname: '/action/[id]', params: { id: e.item.id } }} asChild>
              <Pressable accessibilityRole="link" accessibilityLabel={e.item.name}>
                <TypeIcon typeKey={e.item.type_key} color={fillOf(e.item)} size={ICON} />
              </Pressable>
            </Link>
          </View>
        ) : null,
      )}
      {left.map((l) => {
        const top = leftTops.get(l.key)!;
        const edge = LINE_X - offset(l.near, top, l.h);
        return (
          <View key={l.key} style={[styles.left, { top, height: l.h, width: edge }]}>
            {l.node}
          </View>
        );
      })}
      {right.map((r) => {
        const top = rightTops.get(r.key)!;
        const x = LINE_X + offset(r.near, top, r.h);
        return (
          <View
            key={r.key}
            style={[styles.right, { top, left: x, width: width - x, minHeight: r.h }]}>
            {r.node}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    position: 'absolute',
    left: LINE_X - TRACK / 2,
    width: TRACK,
    borderRadius: TRACK / 2,
    backgroundColor: '#d8d8d8',
  },
  span: { position: 'absolute', left: LINE_X - TRACK / 2, width: TRACK },
  dot: {
    position: 'absolute',
    left: LINE_X - DOT / 2,
    width: DOT,
    height: DOT,
    borderRadius: DOT / 2,
    backgroundColor: '#ffffff',
  },
  icon: { position: 'absolute', left: LINE_X - ICON / 2, width: ICON, height: ICON },
  left: { position: 'absolute', left: 0, justifyContent: 'center', alignItems: 'flex-end' },
  right: { position: 'absolute', justifyContent: 'center' },
  time: { color: '#333333', fontSize: 16, lineHeight: TIME_H },
  place: { color: '#333333', fontSize: PLACE_FONT, lineHeight: PLACE_LINE },
  name: {
    color: Palette.primary,
    fontFamily: FontFamily.bold,
    fontSize: NAME_FONT,
    lineHeight: NAME_LINE,
  },
});
