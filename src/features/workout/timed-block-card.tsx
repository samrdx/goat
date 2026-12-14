import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { TimedBlock } from '@/domain/routine';
import type { TimedSet } from '@/domain/types';
import { timedSetLabel } from '@/features/history/session-format';
import { color, font, fontSize, lineHeight, radius, size, space } from '@/ui/theme';
import { blockSlug, blockSummary } from './routine-targets';

export interface TimedBlockCardProps {
  block: TimedBlock;
  /** Timed sets already logged for this block, oldest first. */
  runs: readonly TimedSet[];
  /** A run reached all the block's rounds: it counts for «Completa». */
  finished: boolean;
  onStart: () => void;
}

/**
 * A routine's timed block (HIIT, treadmill sprints) in the workout: what it is,
 * the runs already logged, and the button that opens the interval timer.
 */
export function TimedBlockCard({ block, runs, finished, onStart }: TimedBlockCardProps) {
  const names = block.intervals
    .map((interval) => interval.exerciseName)
    .filter((name, index, all) => all.indexOf(name) === index);
  const slug = blockSlug(block);

  return (
    <View style={styles.card} testID={`workout-block-${slug}`}>
      <View style={styles.header}>
        <Text style={styles.title} accessibilityRole="header">
          {block.name}
        </Text>
        {finished ? (
          <Text style={styles.done} testID={`workout-block-done-${slug}`}>
            Completo
          </Text>
        ) : null}
      </View>
      <Text style={styles.summary}>{blockSummary(block)}</Text>
      <Text style={styles.names}>{names.join(' · ')}</Text>
      {runs.map((run) => (
        <Text key={run.id} style={styles.run} testID={`workout-block-run-${run.id}`}>
          {timedSetLabel(run)}
        </Text>
      ))}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Iniciar temporizador de ${block.name}`}
        testID={`workout-block-start-${slug}`}
        onPress={onStart}
        style={({ pressed }) => [
          finished ? styles.secondary : styles.primary,
          pressed ? (finished ? styles.secondaryPressed : styles.primaryPressed) : null,
        ]}
      >
        <Text style={finished ? styles.secondaryLabel : styles.primaryLabel}>
          {finished ? 'Repetir' : 'Iniciar'}
        </Text>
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.sm,
  },
  title: {
    flex: 1,
    fontFamily: font.display,
    fontSize: fontSize.headline,
    lineHeight: lineHeight.headline,
    color: color.ink,
    textTransform: 'uppercase',
  },
  done: {
    fontFamily: font.bodySemibold,
    fontSize: fontSize.caption,
    lineHeight: lineHeight.caption,
    color: color.inkSecondary,
  },
  summary: {
    fontFamily: font.bodySemibold,
    fontSize: fontSize.callout,
    lineHeight: lineHeight.callout,
    color: color.ink,
    fontVariant: ['tabular-nums'],
  },
  names: {
    fontFamily: font.body,
    fontSize: fontSize.caption,
    lineHeight: lineHeight.caption,
    color: color.inkSecondary,
  },
  run: {
    fontFamily: font.body,
    fontSize: fontSize.callout,
    lineHeight: lineHeight.callout,
    color: color.inkSecondary,
    fontVariant: ['tabular-nums'],
  },
  primary: {
    minHeight: size.touchMin,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.md,
    backgroundColor: color.accent,
  },
  primaryPressed: { backgroundColor: color.accentPressed },
  primaryLabel: { fontFamily: font.bodySemibold, fontSize: fontSize.body, color: color.bg },
  secondary: {
    minHeight: size.touchMin,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.md,
    borderWidth: size.hairline,
    borderColor: color.border,
  },
  secondaryPressed: { backgroundColor: color.surfaceRaised },
  secondaryLabel: { fontFamily: font.bodyMedium, fontSize: fontSize.body, color: color.ink },
});
