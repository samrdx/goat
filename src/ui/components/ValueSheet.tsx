import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { color, font, fontSize, lineHeight, radius, size, space } from '../theme';
import { Button } from './Button';
import { Stepper, type StepperUnit } from './Stepper';

export interface ValueSheetProps {
  visible: boolean;
  title: string;
  value: number;
  unit: StepperUnit;
  onValueChange: (next: number) => void;
  onClose: () => void;
  showWarmup?: boolean;
  warmup?: boolean;
  onWarmupChange?: (next: boolean) => void;
  testID?: string;
}

/** Microloading steps a lifter can pick while correcting a weight. */
const WEIGHT_STEPS = [2.5, 1, 0.5] as const;
const STEP_LABELS: Record<(typeof WEIGHT_STEPS)[number], string> = {
  2.5: 'Paso 2,5 kg',
  1: 'Paso 1 kg',
  0.5: 'Paso 0,5 kg',
};
const STEP_TEST_IDS: Record<(typeof WEIGHT_STEPS)[number], string> = {
  2.5: 'value-sheet-step-2-5',
  1: 'value-sheet-step-1',
  0.5: 'value-sheet-step-0-5',
};

/**
 * Bottom sheet for correcting a value that was already logged.
 *
 * It exists because `SetRow` has no room for inline minus/plus controls at
 * 411dp, and correcting must never require the keyboard.
 */
export function ValueSheet({
  visible,
  title,
  value,
  unit,
  onValueChange,
  onClose,
  showWarmup = false,
  warmup = false,
  onWarmupChange,
  testID = 'value-sheet',
}: ValueSheetProps) {
  const isWarmup = Boolean(warmup);
  const [weightStep, setWeightStep] = useState<(typeof WEIGHT_STEPS)[number]>(2.5);
  const isWeight = unit === 'kg';

  const handleToggleWarmup = () => {
    onWarmupChange?.(!isWarmup);
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.root} testID={testID}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Cerrar"
          testID="value-sheet-backdrop"
          style={styles.backdrop}
          onPress={onClose}
        />
        <View style={styles.sheet}>
          <View style={styles.grabber} />
          <Text style={styles.title} accessibilityRole="header">
            {title}
          </Text>
          <Stepper
            value={value}
            unit={unit}
            onValueChange={onValueChange}
            step={isWeight ? weightStep : undefined}
            testID="value-sheet-stepper"
          />
          {isWeight ? (
            <View style={styles.stepRow} testID="value-sheet-steps">
              {WEIGHT_STEPS.map((step) => {
                const selected = weightStep === step;
                return (
                  <Pressable
                    key={step}
                    accessibilityRole="radio"
                    accessibilityLabel={STEP_LABELS[step]}
                    accessibilityState={{ selected }}
                    testID={STEP_TEST_IDS[step]}
                    onPress={() => setWeightStep(step)}
                    style={({ pressed }) => [
                      styles.stepOption,
                      selected ? styles.stepOptionSelected : null,
                      pressed ? styles.stepOptionPressed : null,
                    ]}
                  >
                    <Text
                      style={[
                        styles.stepOptionText,
                        selected ? styles.stepOptionTextSelected : null,
                      ]}
                    >
                      {STEP_LABELS[step].replace('Paso ', '')}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          ) : null}
          {showWarmup ? (
            <Pressable
              accessibilityRole="switch"
              accessibilityLabel="Serie de calentamiento"
              accessibilityState={{ checked: isWarmup }}
              testID="value-sheet-warmup"
              onPress={handleToggleWarmup}
              style={({ pressed }) => [
                styles.warmupRow,
                isWarmup ? styles.warmupRowActive : null,
                pressed ? styles.warmupRowPressed : null,
              ]}
            >
              <View style={styles.warmupTextCopy}>
                <Text style={styles.warmupLabel}>Serie de calentamiento</Text>
                <Text style={styles.warmupCaption}>No cuenta para récords ni volumen</Text>
              </View>
              <View style={[styles.switchTrack, isWarmup ? styles.switchTrackActive : null]}>
                <View style={[styles.switchThumb, isWarmup ? styles.switchThumbActive : null]} />
              </View>
            </Pressable>
          ) : null}
          <Button label="Listo" onPress={onClose} variant="primary" testID="value-sheet-done" />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { flex: 1, backgroundColor: color.bg, opacity: 0.85 },
  sheet: {
    backgroundColor: color.surfaceRaised,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    borderTopWidth: size.hairline,
    borderColor: color.border,
    padding: space.lg,
    paddingBottom: space.xxl,
    gap: space.md,
  },
  grabber: {
    alignSelf: 'center',
    width: space.xxxl,
    height: space.xxs,
    borderRadius: radius.pill,
    backgroundColor: color.border,
  },
  title: {
    fontFamily: font.display,
    fontSize: fontSize.headline,
    lineHeight: lineHeight.headline,
    color: color.ink,
    textTransform: 'uppercase',
  },
  warmupRow: {
    minHeight: size.touchMin,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: space.md,
    paddingVertical: space.xs,
    borderRadius: radius.md,
    borderWidth: size.hairline,
    borderColor: color.border,
    backgroundColor: color.surface,
    gap: space.sm,
  },
  warmupRowActive: {
    borderColor: color.accent,
    backgroundColor: color.accentSubtle,
  },
  warmupRowPressed: {
    backgroundColor: color.surfaceRaised,
  },
  warmupTextCopy: {
    flex: 1,
    gap: space.xxs,
  },
  warmupLabel: {
    fontFamily: font.bodySemibold,
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
    color: color.ink,
  },
  warmupCaption: {
    fontFamily: font.body,
    fontSize: fontSize.caption,
    lineHeight: lineHeight.caption,
    color: color.inkSecondary,
  },
  switchTrack: {
    width: space.xxxl,
    height: space.xl,
    borderRadius: radius.pill,
    borderWidth: size.hairline,
    borderColor: color.border,
    backgroundColor: color.bg,
    padding: space.xxs,
    justifyContent: 'center',
  },
  switchTrackActive: {
    borderColor: color.accent,
    backgroundColor: color.surfaceRaised,
    alignItems: 'flex-end',
  },
  switchThumb: {
    width: space.md,
    height: space.md,
    borderRadius: radius.pill,
    backgroundColor: color.inkMuted,
  },
  switchThumbActive: {
    backgroundColor: color.accent,
  },
  stepRow: { flexDirection: 'row', gap: space.xs },
  stepOption: {
    flex: 1,
    minHeight: size.touchMin,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.md,
    borderWidth: size.hairline,
    borderColor: color.border,
  },
  stepOptionSelected: { borderColor: color.accent, backgroundColor: color.surfaceRaised },
  stepOptionPressed: { backgroundColor: color.surface },
  stepOptionText: {
    fontFamily: font.body,
    fontSize: fontSize.body,
    color: color.ink,
    fontVariant: ['tabular-nums'],
  },
  stepOptionTextSelected: { color: color.accent, fontFamily: font.bodySemibold },
});
