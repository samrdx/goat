import { Pressable, StyleSheet, Text, View } from 'react-native';
import { color, font, fontSize, lineHeight, radius, size, space } from '../theme';

import type { SetRowStatus } from './SetRow';

export interface TimedSetRowProps {
  setNumber: number;
  /** What the row shows: the target («45 s») or the time done («0:45»). */
  label: string;
  status: SetRowStatus;
  /** Opens the interval timer; only the active row has a start button. */
  onStart?: () => void;
  /** Pressing the check of a completed row (the parent asks before removing it). */
  onToggleComplete?: () => void;
  testID?: string;
}

/**
 * The row of a timed target (a 45 s plank): the same 64 px strip as `SetRow`,
 * but the value is a time and the action starts the interval timer instead of
 * confirming a weight and reps.
 */
export function TimedSetRow({
  setNumber,
  label,
  status,
  onStart,
  onToggleComplete,
  testID = 'timed-set-row',
}: TimedSetRowProps) {
  const isActive = status === 'active';
  const isCompleted = status === 'completed';

  return (
    <View testID={testID} style={[styles.row, isActive ? styles.rowActive : styles.rowDefault]}>
      <View
        style={[
          styles.indicatorBar,
          isActive ? styles.indicatorBarActive : styles.indicatorBarInactive,
        ]}
      />
      <Text testID={`timed-set-row-number-${setNumber}`} style={styles.setNumberText}>
        {setNumber}
      </Text>
      <Text
        testID={`timed-set-row-label-${setNumber}`}
        style={[styles.dataText, isCompleted ? styles.dataTextCompleted : null]}
      >
        {label}
      </Text>

      {isActive ? (
        <Pressable
          testID={`timed-set-row-start-${setNumber}`}
          accessibilityRole="button"
          accessibilityLabel={`Iniciar cronómetro de la serie ${setNumber}`}
          onPress={() => onStart?.()}
          style={({ pressed }) => [styles.startButton, pressed ? styles.startButtonPressed : null]}
        >
          <Text style={styles.startLabel}>Iniciar</Text>
        </Pressable>
      ) : (
        <Pressable
          testID={`timed-set-row-check-${setNumber}`}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: isCompleted, disabled: !isCompleted }}
          accessibilityLabel={
            isCompleted ? `Serie ${setNumber} completada` : `Serie ${setNumber} pendiente`
          }
          disabled={!isCompleted}
          onPress={() => onToggleComplete?.()}
          style={[styles.checkButton, isCompleted ? styles.checkButtonCompleted : null]}
        >
          {isCompleted ? <Text style={styles.checkIcon}>✓</Text> : null}
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    height: size.setRow,
    minHeight: size.setRow,
    paddingHorizontal: space.md,
    gap: space.xs,
    borderRadius: radius.md,
  },
  rowDefault: { backgroundColor: color.surface },
  rowActive: { backgroundColor: color.surfaceRaised },
  indicatorBar: { width: size.activeBar, alignSelf: 'stretch', borderRadius: radius.pill },
  indicatorBarActive: { backgroundColor: color.accent },
  indicatorBarInactive: { backgroundColor: 'transparent' },
  setNumberText: {
    color: color.inkSecondary,
    fontFamily: font.bodySemibold,
    fontSize: fontSize.callout,
    lineHeight: lineHeight.callout,
    fontVariant: ['tabular-nums'],
    minWidth: size.icon,
    textAlign: 'center',
  },
  dataText: {
    flex: 1,
    color: color.ink,
    fontFamily: font.bodySemibold,
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
    fontVariant: ['tabular-nums'],
  },
  dataTextCompleted: { color: color.inkSecondary },
  startButton: {
    minWidth: size.touchMin,
    minHeight: size.touchMin,
    paddingHorizontal: space.md,
    borderRadius: radius.sm,
    backgroundColor: color.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  startButtonPressed: { backgroundColor: color.accentPressed },
  startLabel: {
    fontFamily: font.bodySemibold,
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
    color: color.bg,
  },
  checkButton: {
    width: size.touchMin,
    height: size.touchMin,
    minWidth: size.touchMin,
    minHeight: size.touchMin,
    borderRadius: radius.sm,
    borderWidth: size.hairline,
    borderColor: color.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkButtonCompleted: { backgroundColor: color.accentSubtle, borderColor: color.accent },
  checkIcon: {
    fontFamily: font.bodySemibold,
    fontSize: size.icon,
    lineHeight: lineHeight.headline,
    color: color.accent,
  },
});
