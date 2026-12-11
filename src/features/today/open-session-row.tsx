import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { WorkoutSession } from '@/domain/types';
import {
  exerciseCountLabel,
  formatElapsedSince,
  formatElapsedSinceAccessible,
  formatStartedLabel,
  formatStartTime,
  setCountLabel,
} from '@/features/history/session-format';
import { color, font, fontSize, lineHeight, radius, size, space } from '@/ui/theme';
import { useMinuteClock } from './use-minute-clock';

export interface OpenSessionRowProps {
  session: WorkoutSession;
  /** Screen the row lives on; it namespaces the test ids, e.g. `today`. */
  testIDPrefix: string;
  onOpen: (session: WorkoutSession) => void;
  onOpenMenu: (session: WorkoutSession) => void;
}

/** One open session: tap to resume it, `⋯` for the actions that are not resuming. */
export function OpenSessionRow({ session, testIDPrefix, onOpen, onOpenMenu }: OpenSessionRowProps) {
  const nowMs = useMinuteClock(session.startedAt);
  const time = formatStartTime(session.startedAt);
  const started = formatStartedLabel(session.startedAt, nowMs);
  const startedAccessible = started.charAt(0).toLowerCase() + started.slice(1);
  const elapsed = formatElapsedSince(session.startedAt, nowMs);
  const elapsedAccessible = formatElapsedSinceAccessible(session.startedAt, nowMs);
  const exercises = exerciseCountLabel(session);
  const sets = setCountLabel(session);
  const title = session.name ?? 'Entrenamiento';
  const elapsedLine = `${started} · ${elapsed}`;
  const countsLine = `${exercises} · ${sets}`;

  return (
    <View style={styles.row}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={
          session.name
            ? `Entrenamiento en curso ${session.name}, ${startedAccessible}, ${elapsedAccessible}, ${exercises}, ${sets}`
            : `Entrenamiento en curso, ${startedAccessible}, ${elapsedAccessible}, ${exercises}, ${sets}`
        }
        testID={`${testIDPrefix}-open-session-${session.id}`}
        onPress={() => onOpen(session)}
        style={({ pressed }) => [styles.main, pressed ? styles.pressed : null]}
      >
        <Text
          style={styles.time}
          numberOfLines={1}
          testID={`${testIDPrefix}-open-session-time-${session.id}`}
        >
          {title}
        </Text>
        <Text
          style={styles.elapsed}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.85}
          testID={`${testIDPrefix}-open-session-elapsed-${session.id}`}
        >
          {elapsedLine}
        </Text>
        <Text style={styles.meta}>{countsLine}</Text>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Opciones del entrenamiento de las ${time}`}
        testID={`${testIDPrefix}-open-session-menu-${session.id}`}
        onPress={() => onOpenMenu(session)}
        style={({ pressed }) => [styles.menu, pressed ? styles.pressed : null]}
      >
        <Text style={styles.menuGlyph}>⋯</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: color.surface,
    borderRadius: radius.md,
    borderWidth: size.hairline,
    borderColor: color.border,
  },
  main: {
    flex: 1,
    minHeight: size.touchMin,
    justifyContent: 'center',
    paddingVertical: space.sm,
    paddingLeft: space.md,
    gap: space.xxs,
  },
  pressed: { backgroundColor: color.surfaceRaised },
  time: {
    fontFamily: font.bodySemibold,
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
    color: color.ink,
    fontVariant: ['tabular-nums'],
  },
  elapsed: {
    fontFamily: font.bodyMedium,
    fontSize: fontSize.caption,
    lineHeight: lineHeight.caption,
    color: color.ink,
    fontVariant: ['tabular-nums'],
  },
  meta: {
    fontFamily: font.body,
    fontSize: fontSize.caption,
    lineHeight: lineHeight.caption,
    color: color.inkSecondary,
    fontVariant: ['tabular-nums'],
  },
  menu: {
    width: size.touchMin,
    height: size.touchMin,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuGlyph: {
    fontFamily: font.bodySemibold,
    fontSize: fontSize.headline,
    lineHeight: lineHeight.headline,
    color: color.ink,
  },
});
