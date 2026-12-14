import { Pressable, StyleSheet, Text, View } from 'react-native';
import { color, font, fontSize, lineHeight, radius, size, space } from '../theme';

const BORDER_WIDTH = size.hairline;
const ACTIVE_BAR_WIDTH = size.activeBar;

export type SetRowStatus = 'pending' | 'active' | 'completed';

export interface SetRowProps {
  setNumber: number;
  weightKg: number;
  reps: number;
  status?: SetRowStatus;
  /**
   * A row shown ahead of its turn (the rest of a routine's target sets): it keeps
   * its full size but cannot be pressed and reads as «pendiente».
   */
  disabled?: boolean;
  /**
   * A bodyweight exercise: a 0 kg weight reads «Peso corporal» instead of «0 kg»,
   * so a pull-up never looks like a lift with an empty bar.
   */
  bodyweight?: boolean;
  completed?: boolean;
  active?: boolean;
  onToggleComplete?: () => void;
  onComplete?: () => void;
  onPressWeight?: () => void;
  onPressReps?: () => void;
  testID?: string;
}

function resolveStatus(status?: SetRowStatus, completed?: boolean, active?: boolean): SetRowStatus {
  if (status) {
    return status;
  }
  if (completed) {
    return 'completed';
  }
  if (active) {
    return 'active';
  }
  return 'pending';
}

export function SetRow({
  setNumber,
  weightKg,
  reps,
  status,
  disabled = false,
  bodyweight = false,
  completed,
  active,
  onToggleComplete,
  onComplete,
  onPressWeight,
  onPressReps,
  testID = 'set-row',
}: SetRowProps) {
  const resolvedStatus = resolveStatus(status, completed, active);
  const isActive = resolvedStatus === 'active';
  const isCompleted = resolvedStatus === 'completed';
  const isBodyweightLoad = bodyweight && weightKg === 0;

  // Pressing a value never mutates it: the parent opens the ValueSheet so the
  // correction stays deliberate and the row keeps its single-line layout.

  const handleToggleComplete = () => {
    onToggleComplete?.();
    onComplete?.();
  };

  return (
    <View testID={testID} style={[styles.row, isActive ? styles.rowActive : styles.rowDefault]}>
      <View
        testID={`set-row-indicator-${setNumber}`}
        style={[
          styles.indicatorBar,
          isActive ? styles.indicatorBarActive : styles.indicatorBarInactive,
        ]}
      />

      <Text testID={`set-row-number-${setNumber}`} style={styles.setNumberText}>
        {setNumber}
      </Text>

      <Pressable
        testID={`set-row-weight-${setNumber}`}
        accessibilityRole="button"
        accessibilityLabel={`Peso serie ${setNumber}: ${isBodyweightLoad ? 'peso corporal' : `${weightKg} kg`}`}
        accessibilityState={{ disabled }}
        disabled={disabled}
        onPress={() => onPressWeight?.()}
        style={({ pressed }) => [styles.valueButton, pressed ? styles.valueButtonPressed : null]}
      >
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit={isBodyweightLoad}
          minimumFontScale={0.75}
          style={[styles.dataText, isCompleted ? styles.dataTextCompleted : null]}
        >
          {isBodyweightLoad ? 'Peso corporal' : `${weightKg} kg`}
        </Text>
      </Pressable>

      <Pressable
        testID={`set-row-reps-${setNumber}`}
        accessibilityRole="button"
        accessibilityLabel={`Repeticiones serie ${setNumber}: ${reps} reps`}
        accessibilityState={{ disabled }}
        disabled={disabled}
        onPress={() => onPressReps?.()}
        style={({ pressed }) => [styles.valueButton, pressed ? styles.valueButtonPressed : null]}
      >
        <Text style={[styles.dataText, isCompleted ? styles.dataTextCompleted : null]}>
          {reps} reps
        </Text>
      </Pressable>

      <Pressable
        testID={`set-row-check-${setNumber}`}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: isCompleted, disabled }}
        accessibilityHint={isCompleted && onToggleComplete ? 'Tocá para desmarcarla' : undefined}
        accessibilityLabel={
          isCompleted
            ? `Serie ${setNumber} completada`
            : disabled
              ? `Serie ${setNumber} pendiente`
              : `Completar serie ${setNumber}`
        }
        disabled={disabled}
        onPress={handleToggleComplete}
        style={[
          styles.checkButton,
          isCompleted
            ? styles.checkButtonCompleted
            : isActive
              ? styles.checkButtonActive
              : styles.checkButtonPending,
        ]}
      >
        {isCompleted ? <Text style={styles.checkIcon}>✓</Text> : null}
      </Pressable>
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
  rowDefault: {
    backgroundColor: color.surface,
  },
  rowActive: {
    backgroundColor: color.surfaceRaised,
  },
  indicatorBar: {
    width: ACTIVE_BAR_WIDTH,
    alignSelf: 'stretch',
    borderRadius: radius.pill,
  },
  indicatorBarActive: {
    backgroundColor: color.accent,
  },
  indicatorBarInactive: {
    backgroundColor: 'transparent',
  },
  setNumberText: {
    color: color.inkSecondary,
    fontFamily: font.bodySemibold,
    fontSize: fontSize.callout,
    lineHeight: lineHeight.callout,
    fontVariant: ['tabular-nums'],
    minWidth: size.icon,
    textAlign: 'center',
  },
  valueButton: {
    flex: 1,
    minWidth: size.touchMin,
    minHeight: size.touchMin,
    height: size.touchMin,
    backgroundColor: color.surfaceRaised,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space.xs,
  },
  valueButtonPressed: {
    backgroundColor: color.surface,
  },
  dataText: {
    color: color.ink,
    fontFamily: font.bodySemibold,
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
    fontVariant: ['tabular-nums'],
  },
  dataTextCompleted: {
    color: color.inkSecondary,
  },
  checkButton: {
    width: size.touchMin,
    height: size.touchMin,
    minWidth: size.touchMin,
    minHeight: size.touchMin,
    borderRadius: radius.sm,
    borderWidth: BORDER_WIDTH,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // An unlogged row is an empty box: no check and no accent until the set is stored.
  checkButtonPending: {
    backgroundColor: 'transparent',
    borderColor: color.border,
  },
  checkButtonActive: {
    backgroundColor: 'transparent',
    borderColor: color.inkSecondary,
  },
  checkButtonCompleted: {
    backgroundColor: color.accentSubtle,
    borderColor: color.accent,
  },
  checkIcon: {
    fontFamily: font.bodySemibold,
    fontSize: size.icon,
    lineHeight: lineHeight.headline,
    color: color.accent,
  },
});
