import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import type { RoutineExerciseTarget } from '@/domain/routine';
import { Button, Stepper } from '@/ui/components';
import { color, font, fontSize, lineHeight, radius, size, space } from '@/ui/theme';

/** The lifter picks between 1 and 8 sets; the data layer accepts more, the sheet does not offer them. */
export const MIN_TARGET_SETS = 1;
export const MAX_TARGET_SETS = 8;
const MIN_REPS = 1;
const MAX_REPS = 99;
const SECONDS_STEP = 5;
const MIN_SECONDS = 5;
const MAX_SECONDS = 3600;

export interface TargetSheetProps {
  /** The target being edited: its exercise, sets and reps range or seconds. */
  target: RoutineExerciseTarget;
  onSave: (next: RoutineExerciseTarget) => void;
  onClose: () => void;
}

/**
 * Bottom sheet to set how many sets an exercise asks for and its reps range
 * (min–max) or its seconds per set. It only builds the new target; where it is
 * kept (this session, a saved routine) is the caller's decision. Nothing is
 * typed: every value moves with a stepper, like the value sheet.
 */
export function TargetSheet({ target, onSave, onClose }: TargetSheetProps) {
  const [sets, setSets] = useState(target.sets);
  const [min, setMin] = useState(target.reps?.min ?? MIN_REPS);
  const [max, setMax] = useState(target.reps?.max ?? MIN_REPS);
  const [seconds, setSeconds] = useState(target.seconds ?? MIN_SECONDS);
  const isTimed = target.seconds !== null;

  const changeMin = (next: number) => {
    setMin(next);
    if (next > max) setMax(next);
  };
  const changeMax = (next: number) => {
    setMax(next);
    if (next < min) setMin(next);
  };

  const save = () => {
    onSave(
      isTimed
        ? { ...target, sets, reps: null, seconds }
        : { ...target, sets, reps: { min, max }, seconds: null },
    );
  };

  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.root} testID="target-sheet">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Cerrar"
          testID="target-sheet-backdrop"
          style={styles.backdrop}
          onPress={onClose}
        />
        <View style={styles.sheet}>
          <View style={styles.grabber} />
          <Text style={styles.title} accessibilityRole="header">
            Objetivo de {target.exerciseName}
          </Text>

          <View style={styles.row}>
            <Text style={styles.label}>Series</Text>
            <Stepper
              value={sets}
              unit="series"
              min={MIN_TARGET_SETS}
              max={MAX_TARGET_SETS}
              onValueChange={setSets}
              testID="target-sheet-sets"
            />
          </View>

          {isTimed ? (
            <View style={styles.row}>
              <Text style={styles.label}>Tiempo por serie</Text>
              <Stepper
                value={seconds}
                unit="s"
                step={SECONDS_STEP}
                min={MIN_SECONDS}
                max={MAX_SECONDS}
                decrementLabel="Disminuir segundos"
                incrementLabel="Aumentar segundos"
                onValueChange={setSeconds}
                testID="target-sheet-seconds"
              />
            </View>
          ) : (
            <>
              <View style={styles.row}>
                <Text style={styles.label}>Mínimo</Text>
                <Stepper
                  value={min}
                  unit="reps"
                  min={MIN_REPS}
                  max={MAX_REPS}
                  decrementLabel="Disminuir repeticiones mínimas"
                  incrementLabel="Aumentar repeticiones mínimas"
                  onValueChange={changeMin}
                  testID="target-sheet-min"
                />
              </View>
              <View style={styles.row}>
                <Text style={styles.label}>Máximo</Text>
                <Stepper
                  value={max}
                  unit="reps"
                  min={MIN_REPS}
                  max={MAX_REPS}
                  decrementLabel="Disminuir repeticiones máximas"
                  incrementLabel="Aumentar repeticiones máximas"
                  onValueChange={changeMax}
                  testID="target-sheet-max"
                />
              </View>
            </>
          )}

          <Button
            label="Guardar objetivo"
            onPress={save}
            variant="primary"
            testID="target-sheet-save"
          />
          <Button
            label="Cancelar"
            onPress={onClose}
            variant="secondary"
            testID="target-sheet-cancel"
          />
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
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.sm,
  },
  label: {
    flex: 1,
    fontFamily: font.bodySemibold,
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
    color: color.ink,
  },
});
