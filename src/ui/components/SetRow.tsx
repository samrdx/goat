import { Pressable, StyleSheet, Text, View } from 'react-native';
import { color, font, fontSize, lineHeight, radius, size, space } from '../theme';

const BORDER_WIDTH = size.hairline;
const ACTIVE_BAR_WIDTH = size.activeBar;
const DEFAULT_WEIGHT_STEP = 2.5;
const DEFAULT_REPS_STEP = 1;
const ROUNDING_FACTOR = 100;

export type SetRowStatus = 'pending' | 'active' | 'completed';

export interface SetRowProps {
  setNumber: number;
  weightKg: number;
  reps: number;
  status?: SetRowStatus;
  completed?: boolean;
  active?: boolean;
  onToggleComplete?: () => void;
  onComplete?: () => void;
  onWeightChange?: (nextWeightKg: number) => void;
  onRepsChange?: (nextReps: number) => void;
  onPressWeight?: () => void;
  onPressReps?: () => void;
  weightStep?: number;
  repsStep?: number;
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
  completed,
  active,
  onToggleComplete,
  onComplete,
  onWeightChange,
  onRepsChange,
  onPressWeight,
  onPressReps,
  weightStep = DEFAULT_WEIGHT_STEP,
  repsStep = DEFAULT_REPS_STEP,
  testID = 'set-row',
}: SetRowProps) {
  const resolvedStatus = resolveStatus(status, completed, active);
  const isActive = resolvedStatus === 'active';
  const isCompleted = resolvedStatus === 'completed';

  const handlePressWeight = () => {
    onPressWeight?.();
    if (onWeightChange) {
      const nextWeight = Math.round((weightKg + weightStep) * ROUNDING_FACTOR) / ROUNDING_FACTOR;
      onWeightChange(nextWeight);
    }
  };

  const handlePressReps = () => {
    onPressReps?.();
    if (onRepsChange) {
      onRepsChange(reps + repsStep);
    }
  };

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
        accessibilityLabel={`Peso serie ${setNumber}: ${weightKg} kg`}
        onPress={handlePressWeight}
        style={({ pressed }) => [styles.valueButton, pressed ? styles.valueButtonPressed : null]}
      >
        <Text style={[styles.dataText, isCompleted ? styles.dataTextCompleted : null]}>
          {weightKg} kg
        </Text>
      </Pressable>

      <Pressable
        testID={`set-row-reps-${setNumber}`}
        accessibilityRole="button"
        accessibilityLabel={`Repeticiones serie ${setNumber}: ${reps} reps`}
        onPress={handlePressReps}
        style={({ pressed }) => [styles.valueButton, pressed ? styles.valueButtonPressed : null]}
      >
        <Text style={[styles.dataText, isCompleted ? styles.dataTextCompleted : null]}>
          {reps} reps
        </Text>
      </Pressable>

      <Pressable
        testID={`set-row-check-${setNumber}`}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: isCompleted }}
        accessibilityLabel={
          isCompleted ? `Serie ${setNumber} completada` : `Completar serie ${setNumber}`
        }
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
        <Text
          style={[
            styles.checkIcon,
            isCompleted
              ? styles.checkIconCompleted
              : isActive
                ? styles.checkIconActive
                : styles.checkIconPending,
          ]}
        >
          ✓
        </Text>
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
  checkButtonPending: {
    backgroundColor: 'transparent',
    borderColor: color.border,
  },
  checkButtonActive: {
    backgroundColor: 'transparent',
    borderColor: color.accent,
  },
  checkButtonCompleted: {
    backgroundColor: color.accentSubtle,
    borderColor: color.accent,
  },
  checkIcon: {
    fontFamily: font.bodySemibold,
    fontSize: size.icon,
    lineHeight: lineHeight.headline,
  },
  checkIconPending: {
    color: color.inkSecondary,
  },
  checkIconActive: {
    color: color.ink,
  },
  checkIconCompleted: {
    color: color.accent,
  },
});
