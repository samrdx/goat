import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { SavedRoutine } from '@/domain/routine';
import { color, font, fontSize, lineHeight, radius, size, space } from '@/ui/theme';

const WEEKDAY_NAMES = [
  'Lunes',
  'Martes',
  'Miércoles',
  'Jueves',
  'Viernes',
  'Sábado',
  'Domingo',
] as const;

export interface PlannedRoutineCardProps {
  /** 1 = Monday ... 7 = Sunday. */
  weekday: number;
  routine: Pick<SavedRoutine, 'id' | 'name' | 'subtitle'>;
  onStart: () => void;
}

/**
 * «Toca: <rutina del día>»: the routine the weekly plan proposes for today, with
 * its start button. It is a proposal: the Arrancá tray below stays as it was.
 */
export function PlannedRoutineCard({ weekday, routine, onStart }: PlannedRoutineCardProps) {
  return (
    <View style={styles.card} testID="today-planned-routine">
      <Text style={styles.weekday} testID="today-planned-weekday">
        {WEEKDAY_NAMES[weekday - 1] ?? ''}
      </Text>
      <Text style={styles.title} accessibilityRole="header">
        Toca: {routine.name}
      </Text>
      {routine.subtitle ? <Text style={styles.subtitle}>{routine.subtitle}</Text> : null}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Empezar ${routine.name}`}
        testID="today-planned-start"
        onPress={onStart}
        style={({ pressed }) => [styles.cta, pressed ? styles.ctaPressed : null]}
      >
        <Text style={styles.ctaLabel}>Empezar {routine.name}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: color.surface,
    borderRadius: radius.md,
    borderWidth: size.hairline,
    borderColor: color.border,
    padding: space.md,
    gap: space.xs,
  },
  weekday: {
    fontFamily: font.bodySemibold,
    fontSize: fontSize.caption,
    lineHeight: lineHeight.caption,
    color: color.inkSecondary,
    textTransform: 'uppercase',
  },
  title: {
    fontFamily: font.display,
    fontSize: fontSize.title,
    lineHeight: lineHeight.title,
    color: color.ink,
  },
  subtitle: {
    fontFamily: font.body,
    fontSize: fontSize.callout,
    lineHeight: lineHeight.callout,
    color: color.inkSecondary,
  },
  cta: {
    minHeight: size.touchMin,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: space.xs,
    borderRadius: radius.md,
    backgroundColor: color.accent,
  },
  ctaPressed: { backgroundColor: color.accentPressed },
  ctaLabel: {
    fontFamily: font.bodySemibold,
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
    color: color.bg,
  },
});
