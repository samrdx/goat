import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useDatabase } from '@/data/provider';
import { normalizeExerciseKey } from '@/domain/exercise-name';
import { DEFAULT_REST_SECONDS } from '@/domain/rest';
import type { SessionExercise, WorkoutSession, WorkoutSet } from '@/domain/types';
import {
  applyRoutineToActiveSession,
  CATALOGUE_ROUTINES,
  type RoutineTemplate,
} from '@/features/routines/routines-data';
import { RoutinesHub } from '@/features/routines/routines-hub';
import { AppAlertHost, appAlert } from '@/ui/app-alert';
import { Button, Card, RestTimer, SetRow, ValueSheet } from '@/ui/components';
import { formatRestSeconds } from '@/ui/components/RestTimer';
import { color, font, fontSize, lineHeight, radius, size, space } from '@/ui/theme';
import { ExerciseNoteSheet } from './exercise-note-sheet';
import { confirmSetFeedback, restFinishedFeedback } from './gym-feedback';
import { useKeepAwake } from './keep-awake';
import { cancelRestFinished, scheduleRestFinished } from './rest-notifications';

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

function WorkoutKeepAwake() {
  useKeepAwake();
  return null;
}

interface WorkoutScreenProps {
  /** The session to work on; the newest open one when absent. */
  sessionId?: string;
}

export function WorkoutScreen({ sessionId }: WorkoutScreenProps = {}) {
  const router = useRouter();
  const { status, repositories } = useDatabase();

  const [session, setSession] = useState<WorkoutSession | null>(null);
  const [lastByExercise, setLastByExercise] = useState<Record<string, WorkoutSet[]>>({});
  const [names, setNames] = useState<Record<string, string>>({});
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  const [editing, setEditing] = useState<EditingState | null>(null);
  const [notingFor, setNotingFor] = useState<SessionExercise | null>(null);
  const [restUntil, setRestUntil] = useState<number | null>(null);
  const [restSeconds, setRestSeconds] = useState<number>(DEFAULT_REST_SECONDS);
  const [restTotalSeconds, setRestTotalSeconds] = useState<number>(DEFAULT_REST_SECONDS);
  const [restNotificationId, setRestNotificationId] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [showRoutinesPanel, setShowRoutinesPanel] = useState(false);

  useEffect(() => {
    if (!session) return;
    const intervalMs = restUntil ? 500 : 1000;
    const timer = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(timer);
  }, [session, restUntil]);

  // The default rest lives in the `settings` table so it survives restarts. A
  // failed read keeps the 90 second default instead of blocking the workout.
  useEffect(() => {
    if (!repositories) return;
    let cancelled = false;

    repositories.settings
      .getDefaultRestSeconds()
      .then((seconds) => {
        if (!cancelled) setRestSeconds(seconds);
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [repositories]);

  const load = useCallback(async () => {
    if (!repositories) return;
    const catalogue = await repositories.exercise.listAll();
    setNames(Object.fromEntries(catalogue.map((exercise) => [exercise.id, exercise.name])));

    // Several sessions may be open, so the id decides which one; a finished
    // session is reviewed elsewhere, never worked on here.
    const loaded = sessionId
      ? await repositories.session.getById(sessionId)
      : await repositories.session.getActiveSession();
    const active = loaded && loaded.finishedAt === null ? loaded : null;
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
  }, [repositories, sessionId]);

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
    try {
      await repositories.session.logSet({
        sessionExerciseId: exercise.id,
        weightKg: draft.weightKg,
        reps: draft.reps,
        isWarmup: draft.isWarmup,
      });
      void confirmSetFeedback();
    } catch {
      // The set was not stored: say so instead of leaving the row looking saved.
      appAlert.alert('No se pudo guardar la serie', 'Volvé a intentarlo.');
      return;
    }
    updateDraft(exercise.id, { isWarmup: false });

    // The countdown is derived from a wall-clock deadline, so it stays correct
    // after the app is backgrounded or the JS timer is throttled. The OS
    // notification is scheduled afterwards and never blocks the timer.
    setRestTotalSeconds(restSeconds);
    setRestUntil(Date.now() + restSeconds * 1000);
    setNow(Date.now());

    void (async () => {
      await cancelRestFinished(restNotificationId);
      const id = await scheduleRestFinished(restSeconds);
      setRestNotificationId(id);
    })();

    await load();
  };

  const stopRest = async (rescheduleForSeconds?: number) => {
    await cancelRestFinished(restNotificationId);
    setRestNotificationId(null);
    if (rescheduleForSeconds && rescheduleForSeconds > 0) {
      setRestTotalSeconds((prev) => Math.max(prev, rescheduleForSeconds));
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

  const saveExerciseNote = async (note: string) => {
    const target = notingFor;
    setNotingFor(null);
    if (!target || !repositories) return;
    try {
      await repositories.session.setSessionExerciseNote(target.id, note);
    } catch {
      appAlert.alert('No se pudo guardar la nota', 'Volvé a intentarlo.');
    }
    await load();
  };

  const confirmRemove = (exercise: SessionExercise) => {
    const name = names[exercise.exerciseId] ?? 'este ejercicio';
    appAlert.alert(
      'Quitar ejercicio',
      `Se borran las series registradas de ${name}. Las series ya guardadas en sesiones anteriores no se tocan.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Quitar', style: 'destructive', onPress: () => void removeExercise(exercise) },
      ],
    );
  };

  /**
   * Names of the session routine's exercises that have no logged set, in routine
   * order. Empty when the session has no routine, the routine no longer exists or
   * cannot be read: a lookup failure must never keep the lifter from finishing.
   */
  const routineExercisesWithoutSets = async (current: WorkoutSession): Promise<string[]> => {
    if (!repositories || current.routineId === null) return [];
    try {
      const saved = await repositories.routine.list();
      const routine = [...CATALOGUE_ROUTINES, ...saved].find(
        (candidate) => candidate.id === current.routineId,
      );
      if (!routine) return [];
      const trained = new Set<string>();
      for (const exercise of current.exercises) {
        const name = names[exercise.exerciseId];
        if (exercise.sets.length > 0 && name !== undefined) {
          trained.add(normalizeExerciseKey(name));
        }
      }
      return routine.exerciseNames.filter((name) => !trained.has(normalizeExerciseKey(name)));
    } catch {
      return [];
    }
  };

  const requestFinish = async () => {
    if (!session) return;
    const hasSets = session.exercises.some((exercise) => exercise.sets.length > 0);
    const missing = hasSets ? await routineExercisesWithoutSets(session) : [];
    if (hasSets && missing.length === 0) {
      await finish();
      return;
    }
    appAlert.alert(
      'Terminar entrenamiento',
      hasSets
        ? `Te faltan series en:\n${missing.map((name) => `· ${name}`).join('\n')}`
        : 'Esta sesión no tiene series: no va a aparecer en Historial ni en la racha',
      [
        { text: 'Volver a registrar', style: 'cancel' },
        { text: 'Terminar igual', onPress: () => void finish() },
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

  const startRoutine = async (routine: RoutineTemplate) => {
    if (!repositories) return;
    const result = await applyRoutineToActiveSession(repositories, routine, session?.id);
    setShowRoutinesPanel(false);
    await load();

    if (result.skipped.length > 0) {
      appAlert.alert(
        'Rutina aplicada parcialmente',
        `No están en tu catálogo: ${result.skipped.join(', ')}`,
      );
    }
  };

  const remainingSeconds = useMemo(() => {
    if (!restUntil) return 0;
    return Math.max(0, Math.ceil((restUntil - now) / 1000));
  }, [restUntil, now]);

  const hadActiveRestRef = useRef(false);
  const restFeedbackFiredRef = useRef<number | null>(null);

  useEffect(() => {
    if (!restUntil) {
      hadActiveRestRef.current = false;
      return;
    }
    if (remainingSeconds > 0) {
      hadActiveRestRef.current = true;
      return;
    }
    if (hadActiveRestRef.current && restFeedbackFiredRef.current !== restUntil) {
      restFeedbackFiredRef.current = restUntil;
      hadActiveRestRef.current = false;
      void restFinishedFeedback();
    }
  }, [remainingSeconds, restUntil]);

  const elapsedSeconds = useMemo(() => {
    if (!session) return 0;
    const startedMs = new Date(session.startedAt).getTime();
    if (Number.isNaN(startedMs)) return 0;
    return Math.max(0, Math.floor((now - startedMs) / 1000));
  }, [session, now]);

  const completedSetsCount = useMemo(() => {
    if (!session) return 0;
    return session.exercises.reduce((sum, exercise) => sum + exercise.sets.length, 0);
  }, [session]);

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
      <WorkoutKeepAwake />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.headerBlock} testID="workout-header">
          <Text style={styles.headerTitle} accessibilityRole="header">
            Entrenamiento
          </Text>
          <Text
            style={styles.headerStats}
            testID="workout-header-stats"
            accessibilityLabel={`Duración ${formatRestSeconds(elapsedSeconds)}, ${completedSetsCount} series`}
          >
            {formatRestSeconds(elapsedSeconds)} · {completedSetsCount} series
          </Text>
        </View>

        {session.exercises.length === 0 ? (
          <Card
            title="Sin ejercicios todavía."
            subtitle="Agregá el primero para empezar a registrar series."
            testID="workout-empty"
          />
        ) : null}

        {session.exercises.length === 0 || showRoutinesPanel ? (
          <RoutinesHub
            availableExerciseNames={Object.values(names)}
            onStartRoutine={(routine) => void startRoutine(routine)}
          />
        ) : null}

        {session.exercises.map((exercise) => {
          const draft = drafts[exercise.id] ?? draftFrom(undefined);
          const previous = lastByExercise[exercise.exerciseId]?.[0];
          const nextSetNumber = exercise.sets.length + 1;
          const exerciseName = names[exercise.exerciseId] ?? exercise.exerciseId;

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
                    accessibilityLabel={`Ver ${exerciseName}`}
                    testID={`workout-open-exercise-${exercise.id}`}
                    onPress={() => router.push(`/exercise/${exercise.exerciseId}`)}
                    style={({ pressed }) => [
                      styles.exerciseTitleButton,
                      pressed && styles.exerciseTitleButtonPressed,
                    ]}
                  >
                    <Text style={styles.exerciseTitle} numberOfLines={1}>
                      {exerciseName}
                    </Text>
                  </Pressable>
                  {previous ? (
                    <Text style={styles.previous} testID={`workout-previous-${exercise.id}`}>
                      Ant: {previous.weightKg} kg × {previous.reps}
                    </Text>
                  ) : null}
                  {exercise.notes ? (
                    <Text
                      style={styles.pinnedNote}
                      testID={`workout-note-${exercise.id}`}
                      numberOfLines={2}
                    >
                      Nota: {exercise.notes}
                    </Text>
                  ) : null}
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Nota de ${exerciseName}`}
                  testID={`workout-note-button-${exercise.id}`}
                  onPress={() => setNotingFor(exercise)}
                  style={({ pressed }) => [styles.noteButton, pressed && styles.noteButtonPressed]}
                >
                  <Text style={styles.noteIcon}>✎</Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Ver historial de ${exerciseName}`}
                  testID={`workout-exercise-detail-${exercise.exerciseId}`}
                  onPress={() => router.push(`/exercise/${exercise.exerciseId}`)}
                  style={({ pressed }) => [
                    styles.detailButton,
                    pressed && styles.detailButtonPressed,
                  ]}
                >
                  <Text style={styles.detailIcon}>i</Text>
                </Pressable>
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
          onPress={() => router.push(`/exercise-picker?sessionId=${session.id}`)}
          variant="secondary"
          testID="workout-add-exercise"
        />
        <Button
          label="Explorar rutinas"
          accessibilityLabel="Mostrar u ocultar panel de rutinas"
          onPress={() => setShowRoutinesPanel((prev) => !prev)}
          variant="secondary"
          testID="workout-open-routines"
        />
        <Button
          label="Terminar entrenamiento"
          onPress={() => void requestFinish()}
          variant="primary"
          testID="workout-finish"
        />
      </ScrollView>

      {remainingSeconds > 0 ? (
        <View style={styles.timerBar}>
          <RestTimer
            remainingSeconds={remainingSeconds}
            totalSeconds={restTotalSeconds}
            onSkip={() => void stopRest()}
            onSubtract15={() => void stopRest(Math.max(0, remainingSeconds - 15))}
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
      <AppAlertHost />
      {notingFor ? (
        <ExerciseNoteSheet
          exerciseName={names[notingFor.exerciseId] ?? notingFor.exerciseId}
          note={notingFor.notes}
          onSave={(note) => void saveExerciseNote(note)}
          onClose={() => setNotingFor(null)}
        />
      ) : null}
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
  headerBlock: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: space.sm,
  },
  headerTitle: {
    fontFamily: font.display,
    fontSize: fontSize.title,
    lineHeight: lineHeight.title,
    color: color.ink,
    textTransform: 'uppercase',
  },
  headerStats: {
    fontFamily: font.bodySemibold,
    fontSize: fontSize.callout,
    lineHeight: lineHeight.callout,
    color: color.ink,
    fontVariant: ['tabular-nums'],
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
  detailButton: {
    minWidth: size.touchMin,
    minHeight: size.touchMin,
    width: size.touchMin,
    height: size.touchMin,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.md,
  },
  noteButton: {
    minWidth: size.touchMin,
    minHeight: size.touchMin,
    width: size.touchMin,
    height: size.touchMin,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.md,
  },
  noteButtonPressed: { backgroundColor: color.surfaceRaised },
  noteIcon: {
    fontFamily: font.display,
    fontSize: fontSize.headline,
    color: color.inkSecondary,
  },
  pinnedNote: {
    fontFamily: font.body,
    fontSize: fontSize.caption,
    lineHeight: lineHeight.caption,
    color: color.inkSecondary,
  },
  detailButtonPressed: { backgroundColor: color.surfaceRaised },
  detailIcon: {
    fontFamily: font.bodySemibold,
    fontSize: fontSize.callout,
    lineHeight: lineHeight.callout,
    color: color.inkSecondary,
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
