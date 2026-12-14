import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { type Repositories, useDatabase } from '@/data/provider';
import { normalizeExerciseKey } from '@/domain/exercise-name';
import { DEFAULT_REST_SECONDS } from '@/domain/rest';
import {
  effectiveTargets,
  type RoutineExerciseTarget,
  type SavedRoutine,
  type TimedBlock,
} from '@/domain/routine';
import type { SessionExercise, TimedSet, WorkoutSession, WorkoutSet } from '@/domain/types';
import { formatTimedDuration } from '@/features/history/session-format';
import {
  applyRoutineToActiveSession,
  CATALOGUE_ROUTINES,
  type RoutineTemplate,
} from '@/features/routines/routines-data';
import { RoutinesHub } from '@/features/routines/routines-hub';
import { AppAlertHost, appAlert } from '@/ui/app-alert';
import { Button, Card, RestTimer, SetRow, TimedSetRow, ValueSheet } from '@/ui/components';
import { formatRestSeconds } from '@/ui/components/RestTimer';
import { color, font, fontSize, lineHeight, radius, size, space } from '@/ui/theme';
import { AlternativesSheet } from './alternatives-sheet';
import { ExerciseNoteSheet } from './exercise-note-sheet';
import { confirmSetFeedback, restFinishedFeedback } from './gym-feedback';
import { type IntervalPlan, planForBlock, planForTarget } from './interval-run';
import { type IntervalResult, IntervalTimer } from './interval-timer';
import { useKeepAwake } from './keep-awake';
import { cancelRestFinished, scheduleRestFinished } from './rest-notifications';
import {
  blockExerciseNames,
  changedTargets,
  findFinishedBlockSet,
  formatTarget,
  formatTargetSummary,
  loggedTargetSets,
  matchTargets,
  missingPlanItems,
  sameTargetAsk,
  type TargetMatch,
  targetProgress,
} from './routine-targets';
import { TargetSheet } from './target-sheet';
import { TimedBlockCard } from './timed-block-card';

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

/** The weight a bodyweight exercise starts from when nothing was logged before: none added. */
const DEFAULT_WEIGHT_KG = 20;

function draftFrom(set: WorkoutSet | undefined, bodyweight = false): Draft {
  return {
    weightKg: set?.weightKg ?? (bodyweight ? 0 : DEFAULT_WEIGHT_KG),
    reps: set?.reps ?? 8,
    isWarmup: false,
  };
}

/** «Ant: 20 kg × 8», or «Ant: peso corporal × 12» for a bodyweight set with no added load. */
function formatPrevious(set: WorkoutSet, bodyweight: boolean): string {
  const load = bodyweight && set.weightKg === 0 ? 'peso corporal' : `${set.weightKg} kg`;
  return `Ant: ${load} × ${set.reps}`;
}

/** What the open interval timer is for: a routine's timed block or one timed target set. */
type TimerRequest =
  | { kind: 'block'; block: TimedBlock; plan: IntervalPlan }
  | { kind: 'target'; sessionExerciseId: string; plan: IntervalPlan };

/** What the workout shows for the routine: the exercises in order, supersets folded together. */
type ListEntry =
  | { kind: 'exercise'; exercise: SessionExercise }
  | { kind: 'superset'; group: string; exercises: SessionExercise[] };

interface FoundRoutine {
  routine: SavedRoutine;
  /** It is one of the lifter's saved routines, so changed targets can be stored in it. */
  saved: boolean;
}

/**
 * Looks a routine up among the lifter's saved ones first (their copy, with their
 * edits, wins over the catalogue routine it came from), then in the catalogue;
 * null when unknown. A saved list that cannot be read falls back to the catalogue.
 */
async function findRoutine(
  repositories: Repositories,
  routineId: string | null | undefined,
): Promise<FoundRoutine | null> {
  if (!routineId) return null;
  try {
    const own = (await repositories.routine.list()).find((candidate) => candidate.id === routineId);
    if (own) return { routine: own, saved: true };
  } catch {
    // Unreadable saved routines never keep the lifter from the catalogue ones.
  }
  const fromCatalogue = CATALOGUE_ROUTINES.find((candidate) => candidate.id === routineId);
  return fromCatalogue ? { routine: fromCatalogue, saved: false } : null;
}

/** The routine with the session's own targets in place of the ones it was started with. */
function withSessionTargets(routine: SavedRoutine, session: WorkoutSession): SavedRoutine {
  if (!routine.targets) return routine;
  return { ...routine, targets: effectiveTargets(routine.targets, session.targetOverrides ?? {}) };
}

/** Set numbers of the target rows shown after the next one: `next + 1` ... `next + count`. */
function aheadNumbers(next: number, count: number): number[] {
  return Array.from({ length: count }, (_, offset) => next + 1 + offset);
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
  const [routine, setRoutine] = useState<SavedRoutine | null>(null);
  const [routineSaved, setRoutineSaved] = useState(false);
  const [bodyweightIds, setBodyweightIds] = useState<ReadonlySet<string>>(new Set());
  const [editingTarget, setEditingTarget] = useState<RoutineExerciseTarget | null>(null);
  const [timer, setTimer] = useState<TimerRequest | null>(null);
  const [swapping, setSwapping] = useState<{
    exercise: SessionExercise;
    options: string[];
  } | null>(null);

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
    const bodyweight = new Set(
      catalogue
        .filter((exercise) => exercise.equipment === 'bodyweight')
        .map((exercise) => exercise.id),
    );
    setBodyweightIds(bodyweight);

    // Several sessions may be open, so the id decides which one; a finished
    // session is reviewed elsewhere, never worked on here.
    const loaded = sessionId
      ? await repositories.session.getById(sessionId)
      : await repositories.session.getActiveSession();
    const active = loaded && loaded.finishedAt === null ? loaded : null;
    setSession(active);
    if (!active) return;
    const found = await findRoutine(repositories, active.routineId);
    setRoutine(found?.routine ?? null);
    setRoutineSaved(found?.saved ?? false);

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
      nextDrafts[exercise.id] = draftFrom(
        persisted ?? previous,
        bodyweight.has(exercise.exerciseId),
      );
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

  const isBodyweight = (exerciseId: string) => bodyweightIds.has(exerciseId);

  /** The draft of a session exercise, before the lifter touched it: nothing added for bodyweight. */
  const draftOf = (exercise: SessionExercise): Draft =>
    drafts[exercise.id] ?? draftFrom(undefined, isBodyweight(exercise.exerciseId));

  const updateDraft = (sessionExerciseId: string, patch: Partial<Draft>) => {
    setDrafts((current) => {
      const owner = session?.exercises.find((exercise) => exercise.id === sessionExerciseId);
      const base =
        current[sessionExerciseId] ??
        draftFrom(undefined, owner !== undefined && isBodyweight(owner.exerciseId));
      return { ...current, [sessionExerciseId]: { ...base, ...patch } };
    });
  };

  const confirmSet = async (exercise: SessionExercise) => {
    if (!repositories) return;
    const draft = draftOf(exercise);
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
    startRest();
    await load();
  };

  /** Unchecks a logged set: it is deleted and the row goes back to pending with the same weight and reps. */
  const uncheckSet = async (exercise: SessionExercise, set: WorkoutSet) => {
    if (!repositories) return;
    try {
      await repositories.session.deleteSet(set.id);
    } catch {
      appAlert.alert('No se pudo desmarcar la serie', 'Volvé a intentarlo.');
      return;
    }
    updateDraft(exercise.id, {
      weightKg: set.weightKg,
      reps: set.reps,
      isWarmup: set.isWarmup,
    });
    await load();
  };

  const startRest = () => {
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
   * What the session's routine still asks for. A routine with targets or timed
   * blocks lists each target's missing sets and each unfinished block; one without
   * lists the exercises that have no logged set, in routine order. Empty when the
   * session has no routine, the routine no longer exists or cannot be read: a
   * lookup failure must never keep the lifter from finishing.
   */
  const unfinishedRoutineItems = async (
    current: WorkoutSession,
  ): Promise<{ heading: string; items: string[] }> => {
    const nothing = { heading: '', items: [] };
    if (!repositories || current.routineId === null) return nothing;
    try {
      const stored =
        routine?.id === current.routineId
          ? routine
          : ((await findRoutine(repositories, current.routineId))?.routine ?? null);
      if (!stored) return nothing;
      // What the lifter chose for this session wins over what the routine says.
      const found = withSessionTargets(stored, current);
      if (found.targets?.length || found.timedBlocks?.length) {
        return { heading: 'Te falta completar:', items: missingPlanItems(found, current, names) };
      }
      const trained = new Set<string>();
      for (const exercise of current.exercises) {
        const name = names[exercise.exerciseId];
        if (exercise.sets.length > 0 && name !== undefined) {
          trained.add(normalizeExerciseKey(name));
        }
      }
      return {
        heading: 'Te faltan series en:',
        items: found.exerciseNames.filter((name) => !trained.has(normalizeExerciseKey(name))),
      };
    } catch {
      return nothing;
    }
  };

  const requestFinish = async () => {
    if (!session) return;
    const hasSets = session.exercises.some(
      (exercise) => exercise.sets.length > 0 || exercise.timedSets.length > 0,
    );
    const unfinished = hasSets ? await unfinishedRoutineItems(session) : { heading: '', items: [] };
    if (hasSets && unfinished.items.length === 0) {
      await confirmFinish();
      return;
    }
    appAlert.alert(
      'Terminar entrenamiento',
      hasSets
        ? `${unfinished.heading}\n${unfinished.items.map((name) => `· ${name}`).join('\n')}`
        : 'Esta sesión no tiene series: no va a aparecer en Historial ni en la racha',
      [
        { text: 'Volver a registrar', style: 'cancel' },
        { text: 'Terminar igual', onPress: () => void confirmFinish() },
      ],
    );
  };

  /**
   * Before closing: when the lifter changed targets of a saved routine during the
   * session, asks whether they stay in the routine or were only for today. A
   * catalogue routine cannot be overwritten, so it never asks.
   */
  const confirmFinish = async () => {
    if (!session) return;
    const overrides = session.targetOverrides ?? {};
    const changed =
      routineSaved && routine?.targets && routine.id === session.routineId
        ? changedTargets(routine.targets, overrides)
        : [];
    if (!routine || changed.length === 0) {
      await finish();
      return;
    }
    appAlert.alert(
      'Terminar entrenamiento',
      `Cambiaste objetivos:\n${changed
        .map((target) => `· ${target.exerciseName}: ${formatTargetSummary(target)}`)
        .join('\n')}`,
      [
        { text: 'Volver a registrar', style: 'cancel' },
        { text: 'Sólo hoy', onPress: () => void finish() },
        { text: `Guardar en ${routine.name}`, onPress: () => void saveTargetsAndFinish(routine) },
      ],
    );
  };

  const saveTargetsAndFinish = async (stored: SavedRoutine) => {
    if (!repositories || !session) return;
    try {
      await repositories.routine.save(withSessionTargets(stored, session));
    } catch {
      // Nothing was stored: stay in the workout so the lifter can try again.
      appAlert.alert(`No se pudo guardar en ${stored.name}`, 'Volvé a intentarlo.');
      return;
    }
    await finish();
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
    return session.exercises.reduce(
      (sum, exercise) => sum + exercise.sets.length + exercise.timedSets.length,
      0,
    );
  }, [session]);

  /**
   * What the routine adds to the list: which exercise fills which target, the
   * exercises in routine order with the timed blocks' own ones left out (the
   * block card runs them), and supersets folded into one entry.
   */
  const plan = useMemo(() => {
    const exercises = session?.exercises ?? [];
    const targets = effectiveTargets(routine?.targets ?? [], session?.targetOverrides ?? {});
    const blocks = routine?.timedBlocks ?? [];
    const matches =
      targets.length > 0 ? matchTargets(targets, exercises, names) : new Map<string, TargetMatch>();
    const blockNames = blockExerciseNames(blocks);
    const visible = exercises.filter(
      (exercise) =>
        matches.has(exercise.id) ||
        exercise.sets.length > 0 ||
        !blockNames.has(normalizeExerciseKey(names[exercise.exerciseId] ?? '')),
    );
    const ordered =
      matches.size === 0
        ? visible
        : visible
            .map((exercise, position) => ({
              exercise,
              rank: matches.get(exercise.id)?.index ?? targets.length + position,
            }))
            .sort((first, second) => first.rank - second.rank)
            .map((item) => item.exercise);

    const entries: ListEntry[] = [];
    const folded = new Set<string>();
    for (const exercise of ordered) {
      const group = matches.get(exercise.id)?.target.supersetGroup ?? null;
      if (group === null) {
        entries.push({ kind: 'exercise', exercise });
      } else if (!folded.has(group)) {
        folded.add(group);
        entries.push({
          kind: 'superset',
          group,
          exercises: ordered.filter(
            (member) => matches.get(member.id)?.target.supersetGroup === group,
          ),
        });
      }
    }
    return { matches, blocks, entries };
  }, [session, routine, names]);

  /** Keeps the lifter's new target for this session; going back to the routine's own drops the override. */
  const saveTargetEdit = async (next: RoutineExerciseTarget) => {
    setEditingTarget(null);
    if (!repositories || !session) return;
    const key = normalizeExerciseKey(next.exerciseName);
    const original = routine?.targets?.find(
      (target) => normalizeExerciseKey(target.exerciseName) === key,
    );
    try {
      await repositories.session.setTargetOverride(
        session.id,
        next.exerciseName,
        original && sameTargetAsk(original, next) ? null : next,
      );
    } catch {
      appAlert.alert('No se pudo guardar el objetivo', 'Volvé a intentarlo.');
    }
    await load();
  };

  const openAlternatives = (exercise: SessionExercise, match: TargetMatch) => {
    const current = normalizeExerciseKey(names[exercise.exerciseId] ?? '');
    const options = [match.target.exerciseName, ...match.target.alternatives].filter(
      (name) => normalizeExerciseKey(name) !== current,
    );
    setSwapping({ exercise, options });
  };

  /** Catalogue id of an exercise written in a routine, or undefined when it is not there. */
  const catalogueIdOf = (name: string): string | undefined => {
    const key = normalizeExerciseKey(name);
    return Object.entries(names).find(
      ([, candidate]) => normalizeExerciseKey(candidate) === key,
    )?.[0];
  };

  const swapExercise = async (name: string) => {
    const pending = swapping;
    setSwapping(null);
    if (!pending || !repositories || !session) return;
    const exerciseId = catalogueIdOf(name);
    if (exerciseId === undefined) {
      appAlert.alert('No se pudo cambiar el ejercicio', `${name} no está en tu catálogo.`);
      return;
    }
    try {
      // The swap happens in place: the alternative takes the original's place in the
      // routine order and counts for the same target.
      if (!session.exercises.some((exercise) => exercise.exerciseId === exerciseId)) {
        await repositories.session.addExerciseToSession(session.id, exerciseId);
      }
      await repositories.session.removeExerciseFromSession(pending.exercise.id);
    } catch {
      appAlert.alert('No se pudo cambiar el ejercicio', 'Volvé a intentarlo.');
    }
    await load();
  };

  /** The session exercise that holds a block's timed sets, added when the lifter removed it. */
  const hostExerciseFor = async (block: TimedBlock): Promise<string> => {
    if (!repositories || !session) throw new Error('no session');
    for (const interval of block.intervals) {
      const key = normalizeExerciseKey(interval.exerciseName);
      const found = session.exercises.find(
        (exercise) => normalizeExerciseKey(names[exercise.exerciseId] ?? '') === key,
      );
      if (found) return found.id;
    }
    const first = block.intervals[0]?.exerciseName ?? '';
    const exerciseId = catalogueIdOf(first);
    if (exerciseId === undefined) throw new Error(`${first} is not in the catalogue`);
    const added = await repositories.session.addExerciseToSession(session.id, exerciseId);
    return added.id;
  };

  const saveTimerResult = async (request: TimerRequest, result: IntervalResult) => {
    setTimer(null);
    if (!repositories || !session) return;
    const durationSeconds = Math.max(1, result.durationSeconds);
    try {
      if (request.kind === 'block') {
        await repositories.session.logTimedSet({
          sessionExerciseId: await hostExerciseFor(request.block),
          durationSeconds,
          rounds: result.rounds >= 1 ? result.rounds : null,
          blockName: request.block.name,
        });
      } else {
        await repositories.session.logTimedSet({
          sessionExerciseId: request.sessionExerciseId,
          durationSeconds,
          rounds: null,
          blockName: null,
        });
        startRest();
      }
    } catch {
      appAlert.alert('No se pudo guardar el temporizador', 'Volvé a intentarlo.');
    }
    await load();
  };

  const removeTimedSet = async (set: TimedSet) => {
    if (!repositories) return;
    try {
      await repositories.session.removeTimedSet(set.id);
    } catch {
      appAlert.alert('No se pudo quitar la serie', 'Volvé a intentarlo.');
    }
    await load();
  };

  const confirmRemoveTimedSet = (set: TimedSet) => {
    appAlert.alert('Quitar serie cronometrada', 'Se borra el tiempo registrado de esta serie.', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Quitar', style: 'destructive', onPress: () => void removeTimedSet(set) },
    ]);
  };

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

  const renderExercise = (exercise: SessionExercise, isTurn: boolean) => {
    const match = plan.matches.get(exercise.id);
    const bodyweight = isBodyweight(exercise.exerciseId);
    const draft = draftOf(exercise);
    const previous = lastByExercise[exercise.exerciseId]?.[0];
    const nextSetNumber = exercise.sets.length + 1;
    const exerciseName = names[exercise.exerciseId] ?? exercise.exerciseId;
    const timedSeconds = match?.target.seconds ?? null;
    const logged = loggedTargetSets(exercise);
    const progress = match ? targetProgress(logged, match.target.sets) : null;
    // Rows still to come after the next one, shown ahead of their turn.
    const ahead = match ? Math.max(0, match.target.sets - logged - 1) : 0;
    const canSwap =
      match !== undefined &&
      match.target.alternatives.length > 0 &&
      exercise.sets.length === 0 &&
      exercise.timedSets.length === 0;
    const nextTimedNumber = (exercise.timedSets.at(-1)?.setNumber ?? 0) + 1;

    return (
      <View
        key={exercise.id}
        style={styles.exerciseBlock}
        testID={`workout-exercise-${exercise.id}`}
      >
        <View style={styles.exerciseHeader}>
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
            <Text style={styles.exerciseTitle} numberOfLines={2}>
              {exerciseName}
            </Text>
          </Pressable>

          {match && progress ? (
            <View style={styles.targetRow}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Editar objetivo de ${exerciseName}: ${formatTarget(match.target)}`}
                testID={`workout-edit-target-${exercise.id}`}
                onPress={() => setEditingTarget(match.target)}
                style={({ pressed }) => [
                  styles.targetButton,
                  pressed && styles.targetButtonPressed,
                ]}
              >
                <Text
                  style={styles.targetText}
                  numberOfLines={2}
                  testID={`workout-target-${exercise.id}`}
                >
                  {formatTarget(match.target)}
                </Text>
                <Text style={styles.targetEditHint}>Cambiar</Text>
              </Pressable>
              <View style={[styles.progressPill, progress.met ? styles.progressPillMet : null]}>
                {progress.met ? <Text style={styles.progressCheck}>✓</Text> : null}
                <Text
                  style={styles.progressText}
                  accessibilityLabel={progress.accessibilityLabel}
                  testID={`workout-target-progress-${exercise.id}`}
                >
                  {progress.text}
                </Text>
              </View>
            </View>
          ) : null}

          {match?.viaAlternative ? (
            <Text style={styles.pinnedNote}>Alternativa de {match.target.exerciseName}</Text>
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
          {canSwap && match ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Alternativas de ${exerciseName}`}
              testID={`workout-alternatives-${exercise.id}`}
              onPress={() => openAlternatives(exercise, match)}
              style={({ pressed }) => [
                styles.alternativesButton,
                pressed && styles.exerciseTitleButtonPressed,
              ]}
            >
              <Text style={styles.alternativesLabel}>Alternativas ›</Text>
            </Pressable>
          ) : null}

          <View style={styles.headerActions}>
            <View style={styles.previousBlock}>
              {previous && timedSeconds === null ? (
                <Text style={styles.previous} testID={`workout-previous-${exercise.id}`}>
                  {formatPrevious(previous, bodyweight)}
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
              style={({ pressed }) => [styles.detailButton, pressed && styles.detailButtonPressed]}
            >
              <Text style={styles.detailIcon}>i</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Quitar ${names[exercise.exerciseId] ?? 'ejercicio'}`}
              testID={`workout-remove-${exercise.id}`}
              onPress={() => confirmRemove(exercise)}
              style={({ pressed }) => [styles.removeButton, pressed && styles.removeButtonPressed]}
            >
              <Text style={styles.removeIcon}>×</Text>
            </Pressable>
          </View>
        </View>

        {timedSeconds !== null ? (
          <>
            {exercise.timedSets.map((set) => (
              <TimedSetRow
                key={set.id}
                setNumber={set.setNumber}
                label={formatTimedDuration(set.durationSeconds)}
                status="completed"
                testID={`timed-set-row-${exercise.id}-${set.setNumber}`}
                onToggleComplete={() => confirmRemoveTimedSet(set)}
              />
            ))}
            <TimedSetRow
              setNumber={nextTimedNumber}
              label={`${timedSeconds} s`}
              status="active"
              testID={`timed-set-row-${exercise.id}-${nextTimedNumber}`}
              onStart={() =>
                setTimer({
                  kind: 'target',
                  sessionExerciseId: exercise.id,
                  plan: planForTarget(exerciseName, timedSeconds),
                })
              }
            />
            {aheadNumbers(nextTimedNumber, ahead).map((number) => (
              <TimedSetRow
                key={`ahead-${number}`}
                setNumber={number}
                label={`${timedSeconds} s`}
                status="pending"
                testID={`timed-set-row-${exercise.id}-${number}`}
              />
            ))}
          </>
        ) : (
          <>
            {exercise.sets.map((set, index) => (
              <SetRow
                key={set.id}
                // Numbered by position: unchecking a middle set leaves a gap in the stored numbers.
                setNumber={index + 1}
                weightKg={set.weightKg}
                reps={set.reps}
                bodyweight={bodyweight}
                status="completed"
                testID={`set-row-${exercise.id}-${index + 1}`}
                onToggleComplete={() => void uncheckSet(exercise, set)}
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
              bodyweight={bodyweight}
              status={isTurn ? 'active' : 'pending'}
              testID={`set-row-${exercise.id}-${nextSetNumber}`}
              onPressWeight={() =>
                setEditing({ kind: 'draft', sessionExerciseId: exercise.id, field: 'weight' })
              }
              onPressReps={() =>
                setEditing({ kind: 'draft', sessionExerciseId: exercise.id, field: 'reps' })
              }
              onToggleComplete={() => void confirmSet(exercise)}
            />

            {aheadNumbers(nextSetNumber, ahead).map((number) => (
              <SetRow
                key={`ahead-${number}`}
                setNumber={number}
                weightKg={draft.weightKg}
                reps={draft.reps}
                bodyweight={bodyweight}
                status="pending"
                disabled
                testID={`set-row-${exercise.id}-${number}`}
              />
            ))}
          </>
        )}
      </View>
    );
  };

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

        {plan.entries.map((entry) => {
          if (entry.kind === 'exercise') {
            return renderExercise(entry.exercise, true);
          }
          // A superset takes turns: the exercise with the fewest sets logged goes next.
          const open = entry.exercises.filter(
            (member) => loggedTargetSets(member) < (plan.matches.get(member.id)?.target.sets ?? 0),
          );
          const fewest = Math.min(...open.map(loggedTargetSets));
          const turnId = open.find((member) => loggedTargetSets(member) === fewest)?.id ?? null;
          return (
            <View
              key={`superset-${entry.group}`}
              style={styles.superset}
              testID={`workout-superset-${entry.group}`}
            >
              <Text style={styles.supersetLabel}>Superserie</Text>
              {entry.exercises.map((member) =>
                renderExercise(member, turnId === null || turnId === member.id),
              )}
            </View>
          );
        })}

        {plan.blocks.map((block) => {
          const key = normalizeExerciseKey(block.name);
          const runs = session.exercises
            .flatMap((exercise) => exercise.timedSets)
            .filter((set) => set.blockName !== null && normalizeExerciseKey(set.blockName) === key);
          return (
            <TimedBlockCard
              key={block.name}
              block={block}
              runs={runs}
              finished={findFinishedBlockSet(block, session.exercises) !== null}
              onStart={() => setTimer({ kind: 'block', block, plan: planForBlock(block) })}
            />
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
      {editingTarget ? (
        <TargetSheet
          target={editingTarget}
          onSave={(next) => void saveTargetEdit(next)}
          onClose={() => setEditingTarget(null)}
        />
      ) : null}
      {swapping ? (
        <AlternativesSheet
          exerciseName={names[swapping.exercise.exerciseId] ?? swapping.exercise.exerciseId}
          options={swapping.options}
          onSelect={(name) => void swapExercise(name)}
          onClose={() => setSwapping(null)}
        />
      ) : null}
      {timer ? (
        <IntervalTimer
          plan={timer.plan}
          onFinish={(result) => void saveTimerResult(timer, result)}
          onDiscard={() => setTimer(null)}
        />
      ) : null}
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
  superset: {
    gap: space.xs,
    padding: space.xs,
    borderRadius: radius.md,
    borderWidth: size.hairline,
    borderColor: color.border,
  },
  supersetLabel: {
    fontFamily: font.bodySemibold,
    fontSize: fontSize.caption,
    lineHeight: lineHeight.caption,
    color: color.inkSecondary,
    textTransform: 'uppercase',
  },
  targetRow: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  targetButton: {
    flex: 1,
    minHeight: size.touchMin,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.xs,
    paddingHorizontal: space.md,
    borderRadius: radius.md,
    borderWidth: size.hairline,
    borderColor: color.border,
    backgroundColor: color.surfaceRaised,
  },
  targetButtonPressed: { backgroundColor: color.surface },
  targetEditHint: {
    fontFamily: font.bodyMedium,
    fontSize: fontSize.caption,
    lineHeight: lineHeight.caption,
    color: color.inkSecondary,
  },
  progressPill: {
    minHeight: size.touchMin,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.xxs,
    paddingHorizontal: space.sm,
    borderRadius: radius.md,
    borderWidth: size.hairline,
    borderColor: color.border,
    backgroundColor: color.surface,
  },
  progressPillMet: { borderColor: color.accent, backgroundColor: color.accentSubtle },
  progressText: {
    fontFamily: font.bodySemibold,
    fontSize: fontSize.callout,
    lineHeight: lineHeight.callout,
    color: color.ink,
    fontVariant: ['tabular-nums'],
  },
  progressCheck: {
    fontFamily: font.bodySemibold,
    fontSize: fontSize.callout,
    lineHeight: lineHeight.callout,
    color: color.accent,
  },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: space.xxs },
  previousBlock: { flex: 1 },
  targetText: {
    fontFamily: font.bodySemibold,
    fontSize: fontSize.callout,
    lineHeight: lineHeight.callout,
    color: color.ink,
    fontVariant: ['tabular-nums'],
  },
  alternativesButton: {
    minHeight: size.touchMin,
    justifyContent: 'center',
    borderRadius: radius.sm,
  },
  alternativesLabel: {
    fontFamily: font.bodyMedium,
    fontSize: fontSize.callout,
    lineHeight: lineHeight.callout,
    color: color.inkSecondary,
  },
  exerciseHeader: { gap: space.xxs },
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
    minWidth: size.touchMin,
    minHeight: size.touchMin,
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
    lineHeight: lineHeight.caption,
    color: color.inkSecondary,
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
