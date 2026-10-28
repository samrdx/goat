import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useDatabase } from '@/data/provider';
import type { SessionExercise, WorkoutSession, WorkoutSet } from '@/domain/types';
import { Button, Card, RestTimer, SetRow, ValueSheet } from '@/ui/components';
import { color, font, fontSize, lineHeight, radius, size, space } from '@/ui/theme';
import { cancelRestFinished, scheduleRestFinished } from './rest-notifications';

const DEFAULT_REST_SECONDS = 90;

interface Draft {
  weightKg: number;
  reps: number;
  isWarmup: boolean;
}

type EditingState =
  | {
      kind: 'draft';
      sessionExerciseId: string;
      field: 'weight' | 'reps';
    }
  | {
      kind: 'set';
      set: WorkoutSet;
      field: 'weight' | 'reps';
      value: number;
      isWarmup: boolean;
    };

function draftFrom(set: WorkoutSet | undefined): Draft {
  return { weightKg: set?.weightKg ?? 20, reps: set?.reps ?? 8, isWarmup: false };
}

export function WorkoutScreen() {
  const router = useRouter();
  const { status, repositories } = useDatabase();

  const [session, setSession] = useState<WorkoutSession | null>(null);
  const [lastByExercise, setLastByExercise] = useState<Record<string, WorkoutSet[]>>({});
  const [names, setNames] = useState<Record<string, string>>({});
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  const [editing, setEditing] = useState<EditingState | null>(null);
  const [restUntil, setRestUntil] = useState<number | null>(null);
  const [restNotificationId, setRestNotificationId] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!restUntil) return;
    const timer = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(timer);
  }, [restUntil]);

  const load = useCallback(async () => {
    if (!repositories) return;
    const catalogue = await repositories.exercise.listAll();
    setNames(Object.fromEntries(catalogue.map((exercise) => [exercise.id, exercise.name])));

    const active = await repositories.session.getActiveSession();
    setSession(active);
    if (!active) return;

    const last: Record<string, WorkoutSet[]> = {};
    for (const exercise of active.exercises) {
      last[exercise.exerciseId] = await repositories.session.getLastSetsForExercise(
        exercise.exerciseId,
        1,
      );
    }
    setLastByExercise(last);

    const nextDrafts: Record<string, Draft> = {};
    for (const exercise of active.exercises) {
      const persisted = exercise.sets.at(-1);
      const previous = last[exercise.exerciseId]?.[0];
      nextDrafts[exercise.id] = draftFrom(persisted ?? previous);
    }
    setDrafts((current) => ({ ...nextDrafts, ...current }));
  }, [repositories]);

  // The exercise picker opens as a modal over this screen, so returning does not
  // remount it. Reload on focus or the new exercise never appears.
  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const updateDraft = (sessionExerciseId: string, patch: Partial<Draft>) => {
    setDrafts((current) => {
      const base = current[sessionExerciseId] ?? draftFrom(undefined);
      return { ...current, [sessionExerciseId]: { ...base, ...patch } };
    });
  };

  const confirmSet = async (exercise: SessionExercise) => {
    if (!repositories) return;
    const draft = drafts[exercise.id] ?? draftFrom(undefined);
    await repositories.session.logSet({
      sessionExerciseId: exercise.id,
      weightKg: draft.weightKg,
      reps: draft.reps,
      isWarmup: draft.isWarmup,
    });
    updateDraft(exercise.id, { isWarmup: false });

    // The countdown is derived from a wall-clock deadline, so it stays correct
    // after the app is backgrounded or the JS timer is throttled. The OS
    // notification is scheduled afterwards and never blocks the timer.
    setRestUntil(Date.now() + DEFAULT_REST_SECONDS * 1000);
    setNow(Date.now());

    void (async () => {
      await cancelRestFinished(restNotificationId);
      const id = await scheduleRestFinished(DEFAULT_REST_SECONDS);
      setRestNotificationId(id);
    })();

    await load();
  };

  const stopRest = async (rescheduleForSeconds?: number) => {
    await cancelRestFinished(restNotificationId);
    setRestNotificationId(null);
    if (rescheduleForSeconds && rescheduleForSeconds > 0) {
      setRestUntil(Date.now() + rescheduleForSeconds * 1000);
      setNow(Date.now());
      const id = await scheduleRestFinished(rescheduleForSeconds);
      setRestNotificationId(id);
    } else {
      setRestUntil(null);
    }
  };

  const removeExercise = async (exercise: SessionExercise) => {
    if (!repositories) return;
    await repositories.session.removeExerciseFromSession(exercise.id);
    await load();
  };

  const confirmRemove = (exercise: SessionExercise) => {
    const name = names[exercise.exerciseId] ?? 'este ejercicio';
    Alert.alert(
      'Quitar ejercicio',
      `Se borran las series registradas de ${name}. Las series ya guardadas en sesiones anteriores no se tocan.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Quitar', style: 'destructive', onPress: () => void removeExercise(exercise) },
      ],
    );
  };

  const finish = async () => {
    if (!repositories || !session) return;
    await stopRest();
    await repositories.session.completeSession(session.id);
    await repositories.pr.recomputeForSession(session.id);
    router.replace('/(tabs)');
  };

  const remainingSeconds = useMemo(() => {
    if (!restUntil) return 0;
    return Math.max(0, Math.ceil((restUntil - now) / 1000));
  }, [restUntil, now]);

  const editingValue = editing
    ? editing.kind === 'set'
      ? editing.value
      : (drafts[editing.sessionExerciseId]?.[editing.field === 'weight' ? 'weightKg' : 'reps'] ?? 0)
    : 0;

  const editingWarmup = editing
    ? editing.kind === 'set'
      ? editing.isWarmup
      : (drafts[editing.sessionExerciseId]?.isWarmup ?? false)
    : false;

  const closeEditing = async () => {
    if (!editing) return;
    if (editing.kind === 'draft') {
      setEditing(null);
      return;
    }

    const { set, field, value, isWarmup } = editing;
    setEditing(null);
    if (!repositories) return;

    const patch: { weightKg?: number; reps?: number; isWarmup?: boolean } = {};
    if (field === 'weight' && value !== set.weightKg) {
      patch.weightKg = value;
    }
    if (field === 'reps' && value !== set.reps) {
      patch.reps = value;
    }
    if (isWarmup !== set.isWarmup) {
      patch.isWarmup = isWarmup;
    }
    if (Object.keys(patch).length === 0) return;

    try {
      await repositories.session.updateSet(set.id, patch);
      await load();
    } catch {
      // Leave the row on the previous values and keep the sheet closed when updateSet rejects.
    }
  };

  if (status === 'loading') {
    return (
      <View style={styles.centered}>
        <Text style={styles.muted}>Abriendo la base…</Text>
      </View>
    );
  }

  if (!session) {
    return (
      <View style={styles.centered}>
        <Text style={styles.muted} testID="workout-no-session">
          No hay una sesión activa.
        </Text>
        <Button label="Volver" onPress={() => router.replace('/(tabs)')} variant="secondary" />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.screen} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.content}>
        {session.exercises.length === 0 ? (
          <Card
            title="Sin ejercicios todavía."
            subtitle="Agregá el primero para empezar a registrar series."
            testID="workout-empty"
          />
        ) : null}

        {session.exercises.map((exercise) => {
          const draft = drafts[exercise.id] ?? draftFrom(undefined);
          const previous = lastByExercise[exercise.exerciseId]?.[0];
          const nextSetNumber = exercise.sets.length + 1;

          return (
            <View
              key={exercise.id}
              style={styles.exerciseBlock}
              testID={`workout-exercise-${exercise.id}`}
            >
              <View style={styles.exerciseHeader}>
                <View style={styles.exerciseTitleBlock}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Ver ${names[exercise.exerciseId] ?? exercise.exerciseId}`}
                    testID={`workout-open-exercise-${exercise.id}`}
                    onPress={() => router.push(`/exercise/${exercise.exerciseId}`)}
                    style={({ pressed }) => [
                      styles.exerciseTitleButton,
                      pressed && styles.exerciseTitleButtonPressed,
                    ]}
                  >
                    <Text style={styles.exerciseTitle} numberOfLines={1}>
                      {names[exercise.exerciseId] ?? exercise.exerciseId}
                    </Text>
                  </Pressable>
                  {previous ? (
                    <Text style={styles.previous} testID={`workout-previous-${exercise.id}`}>
                      Ant: {previous.weightKg} kg × {previous.reps}
                    </Text>
                  ) : null}
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Quitar ${names[exercise.exerciseId] ?? 'ejercicio'}`}
                  testID={`workout-remove-${exercise.id}`}
                  onPress={() => confirmRemove(exercise)}
                  style={({ pressed }) => [
                    styles.removeButton,
                    pressed && styles.removeButtonPressed,
                  ]}
                >
                  <Text style={styles.removeIcon}>×</Text>
                </Pressable>
              </View>

              {exercise.sets.map((set) => (
                <SetRow
                  key={set.id}
                  setNumber={set.setNumber}
                  weightKg={set.weightKg}
                  reps={set.reps}
                  status="completed"
                  testID={`set-row-${exercise.id}-${set.setNumber}`}
                  onPressWeight={() =>
                    setEditing({
                      kind: 'set',
                      set,
                      field: 'weight',
                      value: set.weightKg,
                      isWarmup: set.isWarmup,
                    })
                  }
                  onPressReps={() =>
                    setEditing({
                      kind: 'set',
                      set,
                      field: 'reps',
                      value: set.reps,
                      isWarmup: set.isWarmup,
                    })
                  }
                />
              ))}

              <SetRow
                setNumber={nextSetNumber}
                weightKg={draft.weightKg}
                reps={draft.reps}
                status="active"
                testID={`set-row-${exercise.id}-${nextSetNumber}`}
                onPressWeight={() =>
                  setEditing({ kind: 'draft', sessionExerciseId: exercise.id, field: 'weight' })
                }
                onPressReps={() =>
                  setEditing({ kind: 'draft', sessionExerciseId: exercise.id, field: 'reps' })
                }
                onToggleComplete={() => void confirmSet(exercise)}
              />
            </View>
          );
        })}

        <Button
          label="Agregar ejercicio"
          onPress={() => router.push('/exercise-picker')}
          variant="secondary"
          testID="workout-add-exercise"
        />
        <Button
          label="Terminar entrenamiento"
          onPress={() => void finish()}
          variant="primary"
          testID="workout-finish"
        />
      </ScrollView>

      {remainingSeconds > 0 ? (
        <View style={styles.timerBar}>
          <RestTimer
            remainingSeconds={remainingSeconds}
            totalSeconds={DEFAULT_REST_SECONDS}
            onSkip={() => void stopRest()}
            onAdd15={() => void stopRest(remainingSeconds + 15)}
          />
        </View>
      ) : null}

      <ValueSheet
        visible={editing !== null}
        title={editing?.field === 'reps' ? 'Repeticiones' : 'Peso'}
        value={editingValue}
        unit={editing?.field === 'reps' ? 'reps' : 'kg'}
        showWarmup={editing !== null}
        warmup={editingWarmup}
        onWarmupChange={(next) => {
          if (!editing) return;
          if (editing.kind === 'set') {
            setEditing((current) =>
              current?.kind === 'set' ? { ...current, isWarmup: next } : current,
            );
            return;
          }
          updateDraft(editing.sessionExerciseId, { isWarmup: next });
        }}
        onValueChange={(next) => {
          if (!editing) return;
          if (editing.kind === 'set') {
            setEditing((current) =>
              current?.kind === 'set' ? { ...current, value: next } : current,
            );
            return;
          }
          if (editing.field === 'reps') updateDraft(editing.sessionExerciseId, { reps: next });
          else updateDraft(editing.sessionExerciseId, { weightKg: next });
        }}
        onClose={() => void closeEditing()}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.bg },
  content: { padding: space.lg, gap: space.lg, paddingBottom: space.huge },
  centered: {
    flex: 1,
    backgroundColor: color.bg,
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.md,
    padding: space.lg,
  },
  muted: {
    fontFamily: font.body,
    fontSize: fontSize.body,
    color: color.inkSecondary,
  },
  exerciseBlock: { gap: space.xs },
  exerciseHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.sm,
  },
  exerciseTitleBlock: { flex: 1, gap: space.xxs },
  exerciseTitleButton: {
    minHeight: size.touchMin,
    justifyContent: 'center',
    borderRadius: radius.sm,
  },
  exerciseTitleButtonPressed: {
    backgroundColor: color.surfaceRaised,
  },
  removeButton: {
    width: size.touchMin,
    height: size.touchMin,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.md,
  },
  removeButtonPressed: { backgroundColor: color.surfaceRaised },
  removeIcon: {
    fontFamily: font.bodySemibold,
    fontSize: fontSize.headline,
    lineHeight: lineHeight.headline,
    color: color.inkSecondary,
  },
  exerciseTitle: {
    fontFamily: font.display,
    fontSize: fontSize.headline,
    lineHeight: lineHeight.headline,
    color: color.ink,
    textTransform: 'uppercase',
  },
  previous: {
    fontFamily: font.body,
    fontSize: fontSize.caption,
    color: color.inkMuted,
    fontVariant: ['tabular-nums'],
  },
  timerBar: {
    paddingHorizontal: space.lg,
    paddingBottom: space.md,
    backgroundColor: color.bg,
    borderTopWidth: size.hairline,
    borderTopColor: color.border,
    borderRadius: radius.lg,
  },
});
