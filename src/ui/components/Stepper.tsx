import { Pressable, StyleSheet, Text, View } from 'react-native';
import { REST_STEP_SECONDS } from '@/domain/rest';
import { color, font, fontSize, lineHeight, radius, size, space } from '../theme';

const BORDER_WIDTH = size.hairline;
const DEFAULT_WEIGHT_STEP = 2.5;
const DEFAULT_REPS_STEP = 1;
const DEFAULT_MIN = 0;
const ROUNDING_FACTOR = 100;

export type StepperUnit = 'kg' | 'reps' | 's' | 'series';

export interface StepperProps {
  value: number;
  onValueChange: (next: number) => void;
  unit?: StepperUnit;
  step?: number;
  min?: number;
  max?: number;
  label?: string;
  decrementLabel?: string;
  incrementLabel?: string;
  disabled?: boolean;
  testID?: string;
}

function clampAndRound(next: number, min: number, max?: number): number {
  const rounded = Math.round(next * ROUNDING_FACTOR) / ROUNDING_FACTOR;
  const clampedMin = Math.max(min, rounded);
  if (typeof max === 'number') {
    return Math.min(max, clampedMin);
  }
  return clampedMin;
}

export function Stepper({
  value,
  onValueChange,
  unit = 'kg',
  step,
  min = DEFAULT_MIN,
  max,
  label,
  decrementLabel,
  incrementLabel,
  disabled = false,
  testID = 'stepper',
}: StepperProps) {
  const resolvedStep =
    step ??
    (unit === 'kg'
      ? DEFAULT_WEIGHT_STEP
      : unit === 'reps' || unit === 'series'
        ? DEFAULT_REPS_STEP
        : REST_STEP_SECONDS);
  const resolvedDecrementLabel =
    decrementLabel ??
    (unit === 'kg'
      ? 'Disminuir peso'
      : unit === 'reps'
        ? 'Disminuir repeticiones'
        : unit === 'series'
          ? 'Disminuir series'
          : 'Reducir descanso');
  const resolvedIncrementLabel =
    incrementLabel ??
    (unit === 'kg'
      ? 'Aumentar peso'
      : unit === 'reps'
        ? 'Aumentar repeticiones'
        : unit === 'series'
          ? 'Aumentar series'
          : 'Aumentar descanso');
  const isDisabled = Boolean(disabled);

  const handleDecrement = () => {
    if (isDisabled) {
      return;
    }
    onValueChange(clampAndRound(value - resolvedStep, min, max));
  };

  const handleIncrement = () => {
    if (isDisabled) {
      return;
    }
    onValueChange(clampAndRound(value + resolvedStep, min, max));
  };

  return (
    <View testID={testID} accessible={false} accessibilityLabel={label} style={styles.container}>
      <Pressable
        testID={`${testID}-decrement`}
        accessibilityRole="button"
        accessibilityLabel={resolvedDecrementLabel}
        accessibilityState={{ disabled: isDisabled }}
        disabled={isDisabled}
        onPress={handleDecrement}
        style={({ pressed }) => [
          styles.stepButton,
          pressed && !isDisabled ? styles.stepButtonPressed : null,
          isDisabled ? styles.stepButtonDisabled : null,
        ]}
      >
        <Text style={[styles.stepSign, isDisabled ? styles.stepSignDisabled : null]}>-</Text>
      </Pressable>

      <View style={styles.valueContainer}>
        <Text testID={`${testID}-value`} style={styles.valueText}>
          {value}
        </Text>
        <Text testID={`${testID}-unit`} style={styles.unitText}>
          {unit}
        </Text>
      </View>

      <Pressable
        testID={`${testID}-increment`}
        accessibilityRole="button"
        accessibilityLabel={resolvedIncrementLabel}
        accessibilityState={{ disabled: isDisabled }}
        disabled={isDisabled}
        onPress={handleIncrement}
        style={({ pressed }) => [
          styles.stepButton,
          pressed && !isDisabled ? styles.stepButtonPressed : null,
          isDisabled ? styles.stepButtonDisabled : null,
        ]}
      >
        <Text style={[styles.stepSign, isDisabled ? styles.stepSignDisabled : null]}>+</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
  },
  stepButton: {
    width: size.touchMin,
    height: size.touchMin,
    minWidth: size.touchMin,
    minHeight: size.touchMin,
    backgroundColor: color.surfaceRaised,
    borderRadius: radius.md,
    borderWidth: BORDER_WIDTH,
    borderColor: color.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepButtonPressed: {
    backgroundColor: color.surface,
  },
  stepButtonDisabled: {
    backgroundColor: color.surface,
  },
  stepSign: {
    color: color.ink,
    fontFamily: font.bodySemibold,
    fontSize: size.icon,
    lineHeight: lineHeight.headline,
  },
  stepSignDisabled: {
    color: color.inkMuted,
  },
  valueContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space.xs,
  },
  valueText: {
    color: color.ink,
    fontFamily: font.bodySemibold,
    fontSize: fontSize.headline,
    lineHeight: lineHeight.headline,
    fontVariant: ['tabular-nums'],
  },
  unitText: {
    color: color.inkSecondary,
    fontFamily: font.body,
    fontSize: fontSize.caption,
    lineHeight: lineHeight.caption,
  },
});
