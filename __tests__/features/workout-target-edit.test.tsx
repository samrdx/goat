import { act, render, screen, userEvent, waitFor, within } from '@testing-library/react-native';
import { Alert, StyleSheet } from 'react-native';

import { DatabaseProvider, type Repositories } from '@/data/provider';
import { createBodyWeightRepository } from '@/data/repositories/body-weight.repository.impl';
import { createExerciseRepository } from '@/data/repositories/exercise.repository.impl';
import { createPrRepository } from '@/data/repositories/pr.repository.impl';
import { createRoutineRepository } from '@/data/repositories/routine.repository.impl';
import { createSessionRepository } from '@/data/repositories/session.repository.impl';
import { createSettingsRepository } from '@/data/repositories/settings.repository.impl';
import { createWeeklyPlanRepository } from '@/data/repositories/weekly-plan.repository.impl';
import { seedExercises } from '@/data/seed/exercises';
import type { SavedRoutine } from '@/domain/routine';
import { applyRoutineToActiveSession, CATALOGUE_ROUTINES } from '@/features/routines/routines-data';
import { WorkoutScreen } from '@/features/workout/workout-screen';
import { size } from '@/ui/theme';
import { createTestDatabase } from '../data/test-db';

const mockReplace = jest.fn();
jest.mock('expo-router', () => {
  const React = require('react');
  const router = {
    push: jest.fn(),
    replace: (...args: unknown[]) => mockReplace(...args),
    back: jest.fn(),
  };
  return {
    router,
    useRouter: () => router,
    useFocusEffect: (cb: () => (() => void) | undefined) => {
      React.useEffect(() => cb(), [cb]);
    },
  };
});

const mockScheduleRest = jest.fn(() => Promise.resolve('rest-1'));
jest.mock('@/features/workout/rest-notifications', () => ({
  cancelRestFinished: jest.fn(() => Promise.resolve()),
  scheduleRestFinished: (...args: unknown[]) => mockScheduleRest(...(args as [])),
  scheduleIntervalFinished: jest.fn(() => Promise.resolve('interval-1')),
}));
jest.mock('@/features/workout/gym-feedback', () => ({
  confirmSetFeedback: jest.fn(() => Promise.resolve()),
  restFinishedFeedback: jest.fn(() => Promise.resolve()),
}));
jest.mock('@/features/workout/interval-feedback', () => ({
  intervalTransitionFeedback: jest.fn(() => Promise.resolve()),
  intervalFinishedFeedback: jest.fn(() => Promise.resolve()),
}));
jest.mock('expo-keep-awake', () => ({ useKeepAwake: jest.fn() }));

let mockTestDb: unknown;
jest.mock('@/data/client', () => ({
  initializeDatabase: jest.fn(() => Promise.resolve({ exercises: 0 })),
  getDatabase: () => ({ db: mockTestDb }),
}));

let sqlite: { close: () => void; exec: (sql: string) => unknown };
let repositories: Repositories;
let user: ReturnType<typeof userEvent.setup>;

function routineOf(id: string) {
  const routine = CATALOGUE_ROUTINES.find((candidate) => candidate.id === id);
  if (!routine) throw new Error(`no catalogue routine ${id}`);
  return routine;
}

/** Starts a session from a routine and renders the real workout screen on it. */
async function openDay(
  routine: Pick<
    SavedRoutine,
    'id' | 'name' | 'subtitle' | 'exerciseNames' | 'level' | 'goal' | 'equipment'
  >,
) {
  const session = await repositories.session.startSession();
  await applyRoutineToActiveSession(repositories, routine, session.id);
  await render(
    <DatabaseProvider>
      <WorkoutScreen sessionId={session.id} />
    </DatabaseProvider>,
  );
  await screen.findByTestId('workout-header');
  return session.id;
}

async function sessionExerciseId(sessionId: string, name: string): Promise<string> {
  const [session, catalogue] = await Promise.all([
    repositories.session.getById(sessionId),
    repositories.exercise.listAll(),
  ]);
  const exercise = catalogue.find((candidate) => candidate.name === name);
  const found = session?.exercises.find((candidate) => candidate.exerciseId === exercise?.id);
  if (!found) throw new Error(`${name} is not in the session`);
  return found.id;
}

const block = (id: string) => within(screen.getByTestId(`workout-exercise-${id}`));

const TARGET_BENCH = {
  exerciseName: 'Press banca',
  sets: 2,
  reps: { min: 8, max: 10 },
  seconds: null,
  perLeg: false,
  supersetGroup: null,
  alternatives: [],
};

function savedRoutine(overrides: Partial<SavedRoutine> = {}): SavedRoutine {
  return {
    id: 'mi-torso',
    name: 'Mi torso',
    subtitle: 'Propia',
    exerciseNames: ['Press banca'],
    level: 'intermediate',
    goal: 'hypertrophy',
    equipment: 'gym',
    createdAt: '2026-12-01T10:00:00.000Z',
    targets: [TARGET_BENCH],
    ...overrides,
  };
}

async function reopen(sessionId: string) {
  await screen.unmount();
  await render(
    <DatabaseProvider>
      <WorkoutScreen sessionId={sessionId} />
    </DatabaseProvider>,
  );
  await screen.findByTestId('workout-header');
}

async function logSetDirect(sessionExerciseId: string, weightKg: number, reps: number) {
  await repositories.session.logSet({ sessionExerciseId, weightKg, reps });
}

const sheet = () => within(screen.getByTestId('target-sheet'));

async function editTarget(exerciseId: string, name: string, edit: () => Promise<void>) {
  await user.press(
    block(exerciseId).getByRole('button', { name: new RegExp(`^Editar objetivo de ${name}`) }),
  );
  await edit();
  await user.press(sheet().getByRole('button', { name: 'Guardar objetivo' }));
}

function lastAlertButtons() {
  return ((Alert.alert as jest.Mock).mock.calls.at(-1)?.[2] ?? []) as {
    text: string;
    onPress?: () => void;
  }[];
}

async function pressAlert(text: string) {
  await act(async () => {
    lastAlertButtons()
      .find((button) => button.text === text)
      ?.onPress?.();
  });
}

describe('editable targets, unchecking and the exercise header (S9, S10, S12)', () => {
  beforeEach(async () => {
    jest.useFakeTimers({ doNotFake: ['nextTick', 'queueMicrotask'] });
    jest.setSystemTime(new Date(2026, 11, 7, 18, 0, 0, 0));
    jest.clearAllMocks();
    jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
    const created = await createTestDatabase();
    sqlite = created.sqlite;
    await seedExercises(created.db);
    mockTestDb = created.db;
    repositories = {
      exercise: createExerciseRepository(created.db),
      session: createSessionRepository(created.db),
      pr: createPrRepository(created.db),
      settings: createSettingsRepository(created.db),
      routine: createRoutineRepository(created.db),
      bodyWeight: createBodyWeightRepository(created.db),
      weeklyPlan: createWeeklyPlanRepository(created.db),
    };
    user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
    sqlite.close();
  });

  describe('editing a target during the workout', () => {
    it('changes the series: the counter and the rows follow, and the override is stored', async () => {
      const sessionId = await openDay(routineOf('plan-lv-torso-a'));
      const bench = await sessionExerciseId(sessionId, 'Press banca');
      expect(block(bench).getAllByRole('checkbox')).toHaveLength(4);

      await editTarget(bench, 'Press banca', async () => {
        await user.press(sheet().getByRole('button', { name: 'Disminuir series' }));
      });

      await waitFor(() => expect(block(bench).getAllByRole('checkbox')).toHaveLength(3));
      expect(block(bench).getByTestId(`workout-target-progress-${bench}`)).toHaveTextContent(
        '0/3 series',
      );
      expect(screen.queryByTestId('target-sheet')).toBeNull();
      const stored = await repositories.session.getById(sessionId);
      expect(stored?.targetOverrides['Press banca']).toMatchObject({
        sets: 3,
        reps: { min: 6, max: 8 },
      });
    });

    it('changes only the shown reps range when the reps are edited', async () => {
      const sessionId = await openDay(routineOf('plan-lv-torso-a'));
      const bench = await sessionExerciseId(sessionId, 'Press banca');

      await editTarget(bench, 'Press banca', async () => {
        for (let tap = 0; tap < 4; tap += 1) {
          await user.press(sheet().getByRole('button', { name: 'Aumentar repeticiones máximas' }));
        }
      });

      await waitFor(() =>
        expect(block(bench).getByTestId(`workout-target-${bench}`)).toHaveTextContent('6–12 reps'),
      );
      expect(block(bench).getAllByRole('checkbox')).toHaveLength(4);
      expect(block(bench).getByTestId(`workout-target-progress-${bench}`)).toHaveTextContent(
        '0/4 series',
      );
    });

    it('edits seconds for a timed target and the rows keep the new time', async () => {
      const sessionId = await openDay(routineOf('plan-lv-pierna-a'));
      const plank = await sessionExerciseId(sessionId, 'Plancha con peso');

      await editTarget(plank, 'Plancha con peso', async () => {
        await user.press(sheet().getByRole('button', { name: 'Aumentar segundos' }));
        await user.press(sheet().getByRole('button', { name: 'Disminuir series' }));
      });

      await waitFor(() =>
        expect(block(plank).getByTestId(`workout-target-${plank}`)).toHaveTextContent('50 s'),
      );
      expect(block(plank).getByTestId('timed-set-row-label-1')).toHaveTextContent('50 s');
      expect(block(plank).getByTestId(`workout-target-progress-${plank}`)).toHaveTextContent(
        '0/2 series',
      );
    });

    it('drops the override when the target goes back to what the routine says', async () => {
      const sessionId = await openDay(routineOf('plan-lv-torso-a'));
      const bench = await sessionExerciseId(sessionId, 'Press banca');
      await editTarget(bench, 'Press banca', async () => {
        await user.press(sheet().getByRole('button', { name: 'Disminuir series' }));
      });
      await waitFor(() => expect(block(bench).getAllByRole('checkbox')).toHaveLength(3));

      await editTarget(bench, 'Press banca', async () => {
        await user.press(sheet().getByRole('button', { name: 'Aumentar series' }));
      });

      await waitFor(() => expect(block(bench).getAllByRole('checkbox')).toHaveLength(4));
      const stored = await repositories.session.getById(sessionId);
      expect(stored?.targetOverrides).toEqual({});
    });

    it('cancelling the sheet changes nothing', async () => {
      const sessionId = await openDay(routineOf('plan-lv-torso-a'));
      const bench = await sessionExerciseId(sessionId, 'Press banca');

      await user.press(
        block(bench).getByRole('button', { name: /^Editar objetivo de Press banca/ }),
      );
      await user.press(sheet().getByRole('button', { name: 'Disminuir series' }));
      await user.press(sheet().getByRole('button', { name: 'Cancelar' }));

      expect(screen.queryByTestId('target-sheet')).toBeNull();
      expect(block(bench).getAllByRole('checkbox')).toHaveLength(4);
      const stored = await repositories.session.getById(sessionId);
      expect(stored?.targetOverrides).toEqual({});
    });

    it('does not offer a target edit on an exercise the routine has no target for', async () => {
      const sessionId = await openDay(routineOf('plan-lv-torso-a'));
      const session = await repositories.session.getById(sessionId);
      const catalogue = await repositories.exercise.listAll();
      const extra = catalogue.find((exercise) => exercise.name === 'Press cerrado');
      if (!extra) throw new Error('no extra exercise');
      const added = await repositories.session.addExerciseToSession(session?.id ?? '', extra.id);
      await reopen(sessionId);

      expect(block(added.id).queryByRole('button', { name: /^Editar objetivo de/ })).toBeNull();
    });

    it('measures the finish warning against the edited target', async () => {
      const sessionId = await openDay(routineOf('plan-lv-torso-a'));
      const bench = await sessionExerciseId(sessionId, 'Press banca');
      await editTarget(bench, 'Press banca', async () => {
        await user.press(sheet().getByRole('button', { name: 'Disminuir series' }));
      });
      await user.press(block(bench).getByRole('checkbox', { name: 'Completar serie 1' }));
      await waitFor(() =>
        expect(
          block(bench).getByRole('checkbox', { name: 'Serie 1 completada' }),
        ).toBeOnTheScreen(),
      );

      await user.press(screen.getByRole('button', { name: 'Terminar entrenamiento' }));

      await waitFor(() => expect(Alert.alert).toHaveBeenCalled());
      const message = (Alert.alert as jest.Mock).mock.calls.at(-1)?.[1] as string;
      expect(message).toContain('· Press banca (faltan 2 series)');
    });
  });

  describe('unchecking a logged set', () => {
    it('returns the set to pending with its weight and reps, and the counters follow', async () => {
      const sessionId = await openDay(routineOf('plan-lv-torso-a'));
      const bench = await sessionExerciseId(sessionId, 'Press banca');
      await logSetDirect(bench, 60, 7);
      await logSetDirect(bench, 62.5, 6);
      await reopen(sessionId);
      expect(block(bench).getByTestId(`workout-target-progress-${bench}`)).toHaveTextContent(
        '2/4 series',
      );

      await user.press(block(bench).getByRole('checkbox', { name: 'Serie 2 completada' }));

      await waitFor(() =>
        expect(block(bench).getByRole('checkbox', { name: 'Completar serie 2' })).toBeOnTheScreen(),
      );
      expect(block(bench).getByRole('button', { name: 'Peso serie 2: 62.5 kg' })).toBeOnTheScreen();
      expect(
        block(bench).getByRole('button', { name: 'Repeticiones serie 2: 6 reps' }),
      ).toBeOnTheScreen();
      expect(block(bench).getByTestId(`workout-target-progress-${bench}`)).toHaveTextContent(
        '1/4 series',
      );
      expect(screen.getByTestId('workout-header-stats')).toHaveTextContent(/ · 1 series$/);
      const stored = await repositories.session.getById(sessionId);
      expect(stored?.exercises.find((exercise) => exercise.id === bench)?.sets).toHaveLength(1);
      // Unchecking is not a rest: no timer starts.
      expect(mockScheduleRest).not.toHaveBeenCalled();
    });

    it('logs the set again in one tap with the kept values', async () => {
      const sessionId = await openDay(routineOf('plan-lv-torso-a'));
      const bench = await sessionExerciseId(sessionId, 'Press banca');
      await logSetDirect(bench, 62.5, 6);
      await reopen(sessionId);
      await user.press(block(bench).getByRole('checkbox', { name: 'Serie 1 completada' }));
      await waitFor(() =>
        expect(block(bench).getByRole('checkbox', { name: 'Completar serie 1' })).toBeOnTheScreen(),
      );

      await user.press(block(bench).getByRole('checkbox', { name: 'Completar serie 1' }));

      await waitFor(async () => {
        const stored = await repositories.session.getById(sessionId);
        const sets = stored?.exercises.find((exercise) => exercise.id === bench)?.sets ?? [];
        expect(sets).toHaveLength(1);
        expect(sets[0]).toMatchObject({ weightKg: 62.5, reps: 6 });
      });
    });

    it('keeps the warm-up flag of the set it returns to pending', async () => {
      const sessionId = await openDay(routineOf('plan-lv-torso-a'));
      const bench = await sessionExerciseId(sessionId, 'Press banca');
      await repositories.session.logSet({
        sessionExerciseId: bench,
        weightKg: 40,
        reps: 10,
        isWarmup: true,
      });
      await reopen(sessionId);

      await user.press(block(bench).getByRole('checkbox', { name: 'Serie 1 completada' }));
      await waitFor(() =>
        expect(block(bench).getByRole('checkbox', { name: 'Completar serie 1' })).toBeOnTheScreen(),
      );
      await user.press(block(bench).getByRole('checkbox', { name: 'Completar serie 1' }));

      await waitFor(async () => {
        const stored = await repositories.session.getById(sessionId);
        const sets = stored?.exercises.find((exercise) => exercise.id === bench)?.sets ?? [];
        expect(sets[0]).toMatchObject({ weightKg: 40, reps: 10, isWarmup: true });
      });
    });

    it('lists the unchecked set again in the finish warning', async () => {
      const sessionId = await openDay(routineOf('plan-lv-torso-a'));
      const bench = await sessionExerciseId(sessionId, 'Press banca');
      await logSetDirect(bench, 60, 7);
      await logSetDirect(bench, 60, 7);
      await reopen(sessionId);
      await user.press(block(bench).getByRole('checkbox', { name: 'Serie 2 completada' }));
      await waitFor(() =>
        expect(block(bench).getByRole('checkbox', { name: 'Completar serie 2' })).toBeOnTheScreen(),
      );

      await user.press(screen.getByRole('button', { name: 'Terminar entrenamiento' }));

      await waitFor(() => expect(Alert.alert).toHaveBeenCalled());
      const message = (Alert.alert as jest.Mock).mock.calls.at(-1)?.[1] as string;
      expect(message).toContain('· Press banca (faltan 3 series)');
    });
  });

  describe('asking to save changed targets when finishing', () => {
    async function finishableDay() {
      const routine = savedRoutine();
      await repositories.routine.save(routine);
      const sessionId = await openDay(routine);
      const bench = await sessionExerciseId(sessionId, 'Press banca');
      await editTarget(bench, 'Press banca', async () => {
        await user.press(sheet().getByRole('button', { name: 'Disminuir series' }));
        for (let tap = 0; tap < 2; tap += 1) {
          await user.press(sheet().getByRole('button', { name: 'Aumentar repeticiones máximas' }));
        }
      });
      await waitFor(() => expect(block(bench).getAllByRole('checkbox')).toHaveLength(1));
      await user.press(block(bench).getByRole('checkbox', { name: 'Completar serie 1' }));
      await waitFor(() =>
        expect(
          block(bench).getByRole('checkbox', { name: 'Serie 1 completada' }),
        ).toBeOnTheScreen(),
      );
      (Alert.alert as jest.Mock).mockClear();
      return sessionId;
    }

    it('names each changed target and offers «Guardar en <rutina>» or «Sólo hoy»', async () => {
      await finishableDay();

      await user.press(screen.getByRole('button', { name: 'Terminar entrenamiento' }));

      await waitFor(() => expect(Alert.alert).toHaveBeenCalledTimes(1));
      const [title, message] = (Alert.alert as jest.Mock).mock.calls.at(-1) as [string, string];
      expect(title).toBe('Terminar entrenamiento');
      expect(message).toBe('Cambiaste objetivos:\n· Press banca: 1 × 8–12');
      expect(lastAlertButtons().map((button) => button.text)).toEqual([
        'Volver a registrar',
        'Sólo hoy',
        'Guardar en Mi torso',
      ]);
      expect(mockReplace).not.toHaveBeenCalled();
    });

    it('«Guardar en <rutina>» stores the new targets in the saved routine and finishes', async () => {
      const sessionId = await finishableDay();
      await user.press(screen.getByRole('button', { name: 'Terminar entrenamiento' }));
      await waitFor(() => expect(Alert.alert).toHaveBeenCalled());

      await pressAlert('Guardar en Mi torso');

      await waitFor(() => expect(mockReplace).toHaveBeenCalledWith('/(tabs)'));
      const [stored] = await repositories.routine.list();
      expect(stored?.id).toBe('mi-torso');
      expect(stored?.targets?.[0]).toMatchObject({
        exerciseName: 'Press banca',
        sets: 1,
        reps: { min: 8, max: 12 },
      });
      expect((await repositories.session.getById(sessionId))?.finishedAt).not.toBeNull();
    });

    it('«Sólo hoy» finishes and leaves the saved routine as it was', async () => {
      const sessionId = await finishableDay();
      await user.press(screen.getByRole('button', { name: 'Terminar entrenamiento' }));
      await waitFor(() => expect(Alert.alert).toHaveBeenCalled());

      await pressAlert('Sólo hoy');

      await waitFor(() => expect(mockReplace).toHaveBeenCalledWith('/(tabs)'));
      const [stored] = await repositories.routine.list();
      expect(stored?.targets).toEqual([TARGET_BENCH]);
      expect((await repositories.session.getById(sessionId))?.finishedAt).not.toBeNull();
    });

    it('keeps the session open when saving into the routine fails', async () => {
      const sessionId = await finishableDay();
      // The write fails inside the database itself, whatever repository the screen uses.
      sqlite.exec(
        "CREATE TRIGGER no_routine_updates BEFORE UPDATE ON saved_routines BEGIN SELECT RAISE(ABORT, 'locked'); END",
      );
      await user.press(screen.getByRole('button', { name: 'Terminar entrenamiento' }));
      await waitFor(() => expect(Alert.alert).toHaveBeenCalled());

      await pressAlert('Guardar en Mi torso');

      await waitFor(() =>
        expect(Alert.alert).toHaveBeenLastCalledWith(
          'No se pudo guardar en Mi torso',
          'Volvé a intentarlo.',
        ),
      );
      expect(mockReplace).not.toHaveBeenCalled();
      expect((await repositories.session.getById(sessionId))?.finishedAt).toBeNull();
    });

    it('does not ask for a catalogue routine, which cannot be overwritten', async () => {
      const sessionId = await openDay(routineOf('plan-lv-torso-a'));
      const bench = await sessionExerciseId(sessionId, 'Press banca');
      await editTarget(bench, 'Press banca', async () => {
        await user.press(sheet().getByRole('button', { name: 'Disminuir series' }));
      });
      await waitFor(() => expect(block(bench).getAllByRole('checkbox')).toHaveLength(3));
      await user.press(block(bench).getByRole('checkbox', { name: 'Completar serie 1' }));
      await waitFor(() =>
        expect(
          block(bench).getByRole('checkbox', { name: 'Serie 1 completada' }),
        ).toBeOnTheScreen(),
      );
      await user.press(screen.getByRole('button', { name: 'Terminar entrenamiento' }));
      await waitFor(() => expect(Alert.alert).toHaveBeenCalledTimes(1));

      await pressAlert('Terminar igual');

      await waitFor(() => expect(mockReplace).toHaveBeenCalledWith('/(tabs)'));
      expect(Alert.alert).toHaveBeenCalledTimes(1);
    });

    it('does not ask when no target changed', async () => {
      const routine = savedRoutine();
      await repositories.routine.save(routine);
      const sessionId = await openDay(routine);
      const bench = await sessionExerciseId(sessionId, 'Press banca');
      await logSetDirect(bench, 60, 8);
      await logSetDirect(bench, 60, 8);
      await reopen(sessionId);

      await user.press(screen.getByRole('button', { name: 'Terminar entrenamiento' }));

      await waitFor(() => expect(mockReplace).toHaveBeenCalledWith('/(tabs)'));
      expect(Alert.alert).not.toHaveBeenCalled();
    });
  });

  describe('bodyweight exercises', () => {
    it('does not prefill 20 kg: it shows «Peso corporal» and stores 0 kg', async () => {
      const routine = savedRoutine({
        exerciseNames: ['Dominadas', 'Press banca'],
        targets: [
          { ...TARGET_BENCH, exerciseName: 'Dominadas', sets: 3, reps: { min: 8, max: 10 } },
          TARGET_BENCH,
        ],
      });
      await repositories.routine.save(routine);
      const sessionId = await openDay(routine);
      const pull = await sessionExerciseId(sessionId, 'Dominadas');
      const bench = await sessionExerciseId(sessionId, 'Press banca');

      expect(
        block(pull).getByRole('button', { name: 'Peso serie 1: peso corporal' }),
      ).toBeOnTheScreen();
      expect(block(pull).getByTestId('set-row-weight-1')).toHaveTextContent('Peso corporal');
      expect(block(bench).getByRole('button', { name: 'Peso serie 1: 20 kg' })).toBeOnTheScreen();

      await user.press(block(pull).getByRole('checkbox', { name: 'Completar serie 1' }));
      await waitFor(async () => {
        const stored = await repositories.session.getById(sessionId);
        const sets = stored?.exercises.find((exercise) => exercise.id === pull)?.sets ?? [];
        expect(sets[0]).toMatchObject({ weightKg: 0, reps: 8 });
      });
      expect(
        await block(pull).findByRole('button', { name: 'Peso serie 1: peso corporal' }),
      ).toBeOnTheScreen();
    });

    it('prefills the last logged value when there is one', async () => {
      const first = await repositories.session.startSession();
      const catalogue = await repositories.exercise.listAll();
      const dips = catalogue.find((exercise) => exercise.name === 'Fondos en paralelas');
      if (!dips) throw new Error('no dips');
      const added = await repositories.session.addExerciseToSession(first.id, dips.id);
      await repositories.session.logSet({ sessionExerciseId: added.id, weightKg: 10, reps: 9 });
      await repositories.session.completeSession(first.id);
      const routine = savedRoutine({
        exerciseNames: ['Fondos en paralelas'],
        targets: [{ ...TARGET_BENCH, exerciseName: 'Fondos en paralelas' }],
      });
      await repositories.routine.save(routine);

      const sessionId = await openDay(routine);
      const today = await sessionExerciseId(sessionId, 'Fondos en paralelas');

      expect(block(today).getByRole('button', { name: 'Peso serie 1: 10 kg' })).toBeOnTheScreen();
      expect(block(today).getByTestId(`workout-previous-${today}`)).toHaveTextContent(
        'Ant: 10 kg × 9',
      );
    });

    it('says «peso corporal» in the last-time reference when it was 0 kg', async () => {
      const first = await repositories.session.startSession();
      const catalogue = await repositories.exercise.listAll();
      const pull = catalogue.find((exercise) => exercise.name === 'Dominadas');
      if (!pull) throw new Error('no pull-ups');
      const added = await repositories.session.addExerciseToSession(first.id, pull.id);
      await repositories.session.logSet({ sessionExerciseId: added.id, weightKg: 0, reps: 12 });
      await repositories.session.completeSession(first.id);
      const routine = savedRoutine({
        exerciseNames: ['Dominadas'],
        targets: [{ ...TARGET_BENCH, exerciseName: 'Dominadas' }],
      });
      await repositories.routine.save(routine);

      const sessionId = await openDay(routine);
      const today = await sessionExerciseId(sessionId, 'Dominadas');

      expect(block(today).getByTestId(`workout-previous-${today}`)).toHaveTextContent(
        'Ant: peso corporal × 12',
      );
    });
  });

  describe('exercise header (S12)', () => {
    it('shows name, target, progress and last time, with its actions at 56 dp', async () => {
      const first = await repositories.session.startSession();
      const catalogue = await repositories.exercise.listAll();
      const press = catalogue.find((exercise) => exercise.name === 'Press banca');
      if (!press) throw new Error('no press');
      const added = await repositories.session.addExerciseToSession(first.id, press.id);
      await repositories.session.logSet({ sessionExerciseId: added.id, weightKg: 20, reps: 8 });
      await repositories.session.completeSession(first.id);

      const sessionId = await openDay(routineOf('plan-lv-torso-a'));
      const bench = await sessionExerciseId(sessionId, 'Press banca');
      const header = block(bench);

      expect(header.getByRole('button', { name: 'Ver Press banca' })).toBeOnTheScreen();
      expect(header.getByTestId(`workout-target-${bench}`)).toHaveTextContent('6–8 reps');
      expect(header.getByTestId(`workout-target-progress-${bench}`)).toHaveTextContent(
        '0/4 series',
      );
      expect(header.getByTestId(`workout-previous-${bench}`)).toHaveTextContent('Ant: 20 kg × 8');
      const editTargetButton = header.getByRole('button', {
        name: 'Editar objetivo de Press banca: 6–8 reps',
      });
      const buttons = [
        editTargetButton,
        header.getByRole('button', { name: 'Nota de Press banca' }),
        header.getByRole('button', { name: 'Ver historial de Press banca' }),
        header.getByRole('button', { name: 'Quitar Press banca' }),
      ];
      for (const [position, button] of buttons.entries()) {
        expect({ position, minHeight: StyleSheet.flatten(button.props.style)?.minHeight }).toEqual({
          position,
          minHeight: size.touchMin,
        });
      }
    });

    it('describes progress in words: pending, met and with extra sets', async () => {
      const sessionId = await openDay(routineOf('plan-lv-torso-a'));
      const bench = await sessionExerciseId(sessionId, 'Press banca');
      const progress = () => block(bench).getByTestId(`workout-target-progress-${bench}`);

      expect(progress()).toHaveAccessibleName('0 de 4 series');
      await logSetDirect(bench, 60, 8);
      await reopen(sessionId);
      expect(progress()).toHaveTextContent('1/4 series');
      expect(progress()).toHaveAccessibleName('1 de 4 series');

      for (let count = 0; count < 3; count += 1) await logSetDirect(bench, 60, 8);
      await reopen(sessionId);
      expect(progress()).toHaveTextContent('4/4 series');
      expect(progress()).toHaveAccessibleName('4 de 4 series completadas');

      await logSetDirect(bench, 60, 8);
      await reopen(sessionId);
      expect(progress()).toHaveTextContent('4/4 · +1');
      expect(progress()).not.toHaveTextContent('5/4');
      expect(progress()).toHaveAccessibleName('4 de 4 series completadas, 1 extra');
    });
  });
});
