import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { WorkoutSession } from '@/domain/types';
import {
  exerciseCountLabel,
  formatStartTime,
  setCountLabel,
} from '@/features/history/session-format';
import { color, font, fontSize, lineHeight, radius, size, space } from '@/ui/theme';

export interface OpenSessionRowProps {
  session: WorkoutSession;
  /** Screen the row lives on; it namespaces the test ids, e.g. `today`. */
  testIDPrefix: string;
  onOpen: (session: WorkoutSession) => void;
  onOpenMenu: (session: WorkoutSession) => void;
}

/** One open session: tap to resume it, `⋯` for the actions that are not resuming. */
export function OpenSessionRow({ session, testIDPrefix, onOpen, onOpenMenu }: OpenSessionRowProps) {
  const time = formatStartTime(session.startedAt);
  const exercises = exerciseCountLabel(session);
  const sets = setCountLabel(session);
  const title = session.name ?? `Empezó ${time}`;
  const meta = session.name ? `Empezó ${time} · ${exercises} · ${sets}` : `${exercises} · ${sets}`;

  return (
    <View style={styles.row}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={
          session.name
            ? `Entrenamiento en curso ${session.name}, ${exercises}, ${sets}`
            : `Entrenamiento en curso de las ${time}, ${exercises}, ${sets}`
        }
        testID={`${testIDPrefix}-open-session-${session.id}`}
        onPress={() => onOpen(session)}
        style={({ pressed }) => [styles.main, pressed ? styles.pressed : null]}
      >
        <Text style={styles.time} testID={`${testIDPrefix}-open-session-time-${session.id}`}>
          {title}
        </Text>
        <Text style={styles.meta}>{meta}</Text>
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
