import { act, render, screen, userEvent, waitFor, within } from '@testing-library/react-native';
import { Alert } from 'react-native';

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
import { color } from '@/ui/theme';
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

let sqlite: { close: () => void };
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

async function elapse(seconds: number) {
  await act(async () => {
    jest.advanceTimersByTime(seconds * 1000);
  });
}

describe('workout with a routine that has targets (S7)', () => {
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

  describe('prepared target rows', () => {
    it('shows the target in the header and one row per target set, the first one to log', async () => {
      const sessionId = await openDay(routineOf('plan-lv-torso-a'));
      const bench = await sessionExerciseId(sessionId, 'Press banca');

      expect(block(bench).getByTestId(`workout-target-${bench}`)).toHaveTextContent('6–8 reps');
      expect(block(bench).getByTestId(`workout-target-progress-${bench}`)).toHaveTextContent(
        '0/4 series',
      );
      expect(block(bench).getAllByRole('checkbox')).toHaveLength(4);
      expect(block(bench).getByRole('checkbox', { name: 'Completar serie 1' })).toBeEnabled();
      for (const number of [2, 3, 4]) {
        expect(
          block(bench).getByRole('checkbox', { name: `Serie ${number} pendiente` }),
        ).toBeDisabled();
      }
      // The first row is the active one: accent bar, full 64 px row.
      expect(block(bench).getByTestId('set-row-indicator-1')).toHaveStyle({
        backgroundColor: color.accent,
      });
      expect(block(bench).getByTestId('set-row-indicator-2')).not.toHaveStyle({
        backgroundColor: color.accent,
      });
    });

    it('turns each pending row into a logged set, in order, and keeps a row for extra sets', async () => {
      const sessionId = await openDay(routineOf('plan-lv-torso-a'));
      const bench = await sessionExerciseId(sessionId, 'Press banca');

      for (let number = 1; number <= 4; number += 1) {
        await user.press(block(bench).getByRole('checkbox', { name: `Completar serie ${number}` }));
        await waitFor(() =>
          expect(
            block(bench).getByRole('checkbox', { name: `Serie ${number} completada` }),
          ).toBeOnTheScreen(),
        );
      }

      expect(block(bench).getByTestId(`workout-target-progress-${bench}`)).toHaveTextContent(
        '4/4 series',
      );
      expect(block(bench).getByRole('checkbox', { name: 'Completar serie 5' })).toBeEnabled();
      const stored = await repositories.session.getById(sessionId);
      const sets = stored?.exercises.find((exercise) => exercise.id === bench)?.sets ?? [];
      expect(sets.map((set) => set.setNumber)).toEqual([1, 2, 3, 4]);
    });

    it('writes «por pierna» for a per-leg target', async () => {
      const sessionId = await openDay(routineOf('plan-lv-pierna-a'));
      const lunges = await sessionExerciseId(sessionId, 'Zancadas caminando');

      expect(block(lunges).getByTestId(`workout-target-${lunges}`)).toHaveTextContent(
        '10 reps por pierna',
      );
    });

    it('keeps the order of the routine and rows without a target as they were', async () => {
      const sessionId = await openDay(routineOf('plan-lv-torso-a'));
      const bench = await sessionExerciseId(sessionId, 'Press banca');
      await repositories.session.addExerciseToSession(
        sessionId,
        (await repositories.exercise.listAll()).find((exercise) => exercise.name === 'Plancha')
          ?.id ?? '',
      );
      await user.press(block(bench).getByRole('checkbox', { name: 'Completar serie 1' }));

      const plank = await sessionExerciseId(sessionId, 'Plancha');
      await waitFor(() =>
        expect(screen.getByTestId(`workout-exercise-${plank}`)).toBeOnTheScreen(),
      );
      expect(screen.queryByTestId(`workout-target-${plank}`)).toBeNull();
      expect(block(plank).getAllByRole('checkbox')).toHaveLength(1);
    });
  });

  describe('supersets', () => {
    it('groups the two exercises together and alternates whose turn it is', async () => {
      const sessionId = await openDay(routineOf('plan-lv-torso-a'));
      const curl = await sessionExerciseId(sessionId, 'Curl con barra');
      const dips = await sessionExerciseId(sessionId, 'Fondos en paralelas');

      const group = within(screen.getByTestId('workout-superset-superserie-1'));
      expect(group.getByText('Superserie')).toBeOnTheScreen();
      expect(group.getByTestId(`workout-exercise-${curl}`)).toBeOnTheScreen();
      expect(group.getByTestId(`workout-exercise-${dips}`)).toBeOnTheScreen();
      expect(screen.getAllByTestId(/^workout-superset-/)).toHaveLength(1);

      const turn = (id: string) => block(id).getByTestId('set-row-indicator-1');
      expect(turn(curl)).toHaveStyle({ backgroundColor: color.accent });
      expect(turn(dips)).not.toHaveStyle({ backgroundColor: color.accent });

      await user.press(block(curl).getByRole('checkbox', { name: 'Completar serie 1' }));
      await waitFor(() =>
        expect(block(curl).getByRole('checkbox', { name: 'Serie 1 completada' })).toBeOnTheScreen(),
      );
      expect(turn(dips)).toHaveStyle({ backgroundColor: color.accent });
      expect(block(curl).getByTestId('set-row-indicator-2')).not.toHaveStyle({
        backgroundColor: color.accent,
      });

      await user.press(block(dips).getByRole('checkbox', { name: 'Completar serie 1' }));
      await waitFor(() =>
        expect(block(dips).getByRole('checkbox', { name: 'Serie 1 completada' })).toBeOnTheScreen(),
      );
      expect(block(curl).getByTestId('set-row-indicator-2')).toHaveStyle({
        backgroundColor: color.accent,
      });
    });
  });

  describe('alternatives', () => {
    it('swaps the exercise in place, keeps its place and target, and can swap back', async () => {
      const sessionId = await openDay(routineOf('plan-lv-torso-a'));
      const pull = await sessionExerciseId(sessionId, 'Dominadas');

      await user.press(block(pull).getByRole('button', { name: 'Alternativas de Dominadas' }));
      const sheet = within(screen.getByTestId('alternatives-sheet'));
      expect(sheet.getByRole('button', { name: 'Usar Jalón al pecho' })).toBeOnTheScreen();
      await user.press(sheet.getByRole('button', { name: 'Usar Jalón al pecho' }));

      const lat = await waitFor(() => sessionExerciseId(sessionId, 'Jalón al pecho'));
      await waitFor(() => expect(screen.getByTestId(`workout-exercise-${lat}`)).toBeOnTheScreen());
      expect(screen.queryByTestId(`workout-exercise-${pull}`)).toBeNull();
      expect(block(lat).getByTestId(`workout-target-${lat}`)).toHaveTextContent('8–10 reps');
      expect(block(lat).getByText('Alternativa de Dominadas')).toBeOnTheScreen();
      expect(block(lat).getAllByRole('checkbox')).toHaveLength(4);

      // Same place on screen: the second exercise of Torso A, after Press banca.
      const order = screen
        .getAllByTestId(/^workout-exercise-/)
        .map((node) => node.props.testID as string)
        .filter((testID) => !testID.startsWith('workout-exercise-detail-'));
      const bench = await sessionExerciseId(sessionId, 'Press banca');
      expect(order.indexOf(`workout-exercise-${lat}`)).toBe(
        order.indexOf(`workout-exercise-${bench}`) + 1,
      );

      // The original is offered back.
      await user.press(block(lat).getByRole('button', { name: 'Alternativas de Jalón al pecho' }));
      expect(
        within(screen.getByTestId('alternatives-sheet')).getByRole('button', {
          name: 'Usar Dominadas',
        }),
      ).toBeOnTheScreen();
    });

    it('stores the swap: the session holds the alternative and no longer the original', async () => {
      const sessionId = await openDay(routineOf('plan-lv-torso-a'));
      const pull = await sessionExerciseId(sessionId, 'Dominadas');
      await user.press(block(pull).getByRole('button', { name: 'Alternativas de Dominadas' }));
      await user.press(screen.getByRole('button', { name: 'Usar Jalón al pecho' }));

      await waitFor(async () => {
        const stored = await repositories.session.getById(sessionId);
        const names = new Map(
          (await repositories.exercise.listAll()).map((exercise) => [exercise.id, exercise.name]),
        );
        const inSession = stored?.exercises.map((exercise) => names.get(exercise.exerciseId));
        expect(inSession).toContain('Jalón al pecho');
        expect(inSession).not.toContain('Dominadas');
      });
    });

    it('does not offer a swap once the exercise has a logged set, nor on one without alternatives', async () => {
      const sessionId = await openDay(routineOf('plan-lv-torso-a'));
      const bench = await sessionExerciseId(sessionId, 'Press banca');
      const military = await sessionExerciseId(sessionId, 'Press militar con mancuernas');

      expect(block(military).queryByRole('button', { name: /^Alternativas de/ })).toBeNull();
      await user.press(block(bench).getByRole('checkbox', { name: 'Completar serie 1' }));

      await waitFor(() =>
        expect(
          block(bench).getByRole('checkbox', { name: 'Serie 1 completada' }),
        ).toBeOnTheScreen(),
      );
      expect(block(bench).queryByRole('button', { name: /^Alternativas de/ })).toBeNull();
    });
  });

  describe('timed blocks', () => {
    it('shows each block as a card with its summary and keeps its exercises out of the list', async () => {
      const sessionId = await openDay(routineOf('plan-lv-torso-a'));
      const swing = await sessionExerciseId(sessionId, 'Kettlebell swing');

      expect(screen.getByTestId('workout-block-finisher-hiit')).toBeOnTheScreen();
      expect(screen.getByText('4 rondas · 2 ejercicios · 40 s / 20 s')).toBeOnTheScreen();
      expect(screen.getByText('Kettlebell swing · Mountain climbers')).toBeOnTheScreen();
      expect(screen.queryByTestId(`workout-exercise-${swing}`)).toBeNull();
    });

    it('summarizes a circuit of several exercises', async () => {
      await openDay(routineOf('plan-lv-hiit-brazos'));

      expect(screen.getByText('4 rondas · 4 ejercicios · 45 s / 15 s')).toBeOnTheScreen();
    });

    it('runs the timer, logs the whole run as one timed set and shows it on the card', async () => {
      const sessionId = await openDay(routineOf('plan-lv-torso-a'));

      await user.press(
        screen.getByRole('button', { name: 'Iniciar temporizador de Finisher HIIT' }),
      );
      expect(screen.getByTestId('interval-timer')).toBeOnTheScreen();
      expect(screen.getByTestId('interval-timer-current')).toHaveTextContent('Kettlebell swing');

      await elapse(485);

      await waitFor(() => expect(screen.queryByTestId('interval-timer')).toBeNull());
      const stored = await repositories.session.getById(sessionId);
      const timedSets = stored?.exercises.flatMap((exercise) => exercise.timedSets) ?? [];
      expect(timedSets).toHaveLength(1);
      expect(timedSets[0]).toMatchObject({
        blockName: 'Finisher HIIT',
        rounds: 4,
        durationSeconds: 480,
      });
      expect(await screen.findByText('Finisher HIIT · 4 rondas · 8:00')).toBeOnTheScreen();
      expect(screen.getByTestId('workout-header-stats')).toHaveTextContent(/ · 1 series$/);
    });

    it('asks before saving a partial run and keeps nothing if the lifter discards it', async () => {
      const sessionId = await openDay(routineOf('plan-lv-torso-a'));
      await user.press(
        screen.getByRole('button', { name: 'Iniciar temporizador de Finisher HIIT' }),
      );
      await elapse(70);

      await user.press(screen.getByRole('button', { name: 'Cerrar temporizador' }));
      const buttons = ((Alert.alert as jest.Mock).mock.calls.at(-1)?.[2] ?? []) as {
        text: string;
        onPress?: () => void;
      }[];
      await act(async () => {
        buttons.find((button) => button.text === 'Descartar')?.onPress?.();
      });

      expect(screen.queryByTestId('interval-timer')).toBeNull();
      const stored = await repositories.session.getById(sessionId);
      expect(stored?.exercises.flatMap((exercise) => exercise.timedSets)).toEqual([]);
    });

    it('saves a partial run when the lifter says so, without finishing the block', async () => {
      const sessionId = await openDay(routineOf('plan-lv-torso-a'));
      await user.press(
        screen.getByRole('button', { name: 'Iniciar temporizador de Finisher HIIT' }),
      );
      await elapse(70);
      await user.press(screen.getByRole('button', { name: 'Cerrar temporizador' }));
      const buttons = ((Alert.alert as jest.Mock).mock.calls.at(-1)?.[2] ?? []) as {
        text: string;
        onPress?: () => void;
      }[];
      await act(async () => {
        buttons.find((button) => button.text === 'Guardar parcial')?.onPress?.();
      });

      const stored = await repositories.session.getById(sessionId);
      const timedSets = stored?.exercises.flatMap((exercise) => exercise.timedSets) ?? [];
      expect(timedSets).toHaveLength(1);
      expect(timedSets[0]).toMatchObject({
        blockName: 'Finisher HIIT',
        rounds: null,
        durationSeconds: 70,
      });
      expect(await screen.findByText('Finisher HIIT · 1:10')).toBeOnTheScreen();
      // Not finished: the lifter can still run it.
      expect(
        screen.getByRole('button', { name: 'Iniciar temporizador de Finisher HIIT' }),
      ).toBeOnTheScreen();
    });
  });

  describe('timed targets', () => {
    it('shows the target in seconds and runs the timer for each set', async () => {
      const sessionId = await openDay(routineOf('plan-lv-pierna-a'));
      const plank = await sessionExerciseId(sessionId, 'Plancha con peso');

      expect(block(plank).getByTestId(`workout-target-${plank}`)).toHaveTextContent('45 s');
      expect(block(plank).getByTestId('timed-set-row-label-1')).toHaveTextContent('45 s');
      expect(block(plank).queryByRole('checkbox', { name: 'Completar serie 1' })).toBeNull();

      await user.press(
        block(plank).getByRole('button', { name: 'Iniciar cronómetro de la serie 1' }),
      );
      expect(screen.getByRole('header', { name: 'Plancha con peso' })).toBeOnTheScreen();
      await elapse(46);

      await waitFor(() => expect(screen.queryByTestId('interval-timer')).toBeNull());
      const stored = await repositories.session.getById(sessionId);
      const timedSets =
        stored?.exercises.find((exercise) => exercise.id === plank)?.timedSets ?? [];
      expect(timedSets).toHaveLength(1);
      expect(timedSets[0]).toMatchObject({ durationSeconds: 45, blockName: null, rounds: null });
      expect(
        await block(plank).findByRole('checkbox', { name: 'Serie 1 completada' }),
      ).toBeOnTheScreen();
      expect(
        block(plank).getByRole('button', { name: 'Iniciar cronómetro de la serie 2' }),
      ).toBeOnTheScreen();
      expect(block(plank).getByTestId(`workout-target-progress-${plank}`)).toHaveTextContent(
        '1/3 series',
      );
      // The rest between sets starts as it does after any set.
      expect(mockScheduleRest).toHaveBeenCalled();
    });

    it('offers the timer for a seconds target whatever the exercise kind is', async () => {
      const custom: SavedRoutine = {
        id: 'custom-plank',
        name: 'Core',
        subtitle: '',
        // «Plancha» is a strength exercise in the catalogue: the target decides.
        exerciseNames: ['Plancha'],
        level: 'beginner',
        goal: 'general',
        equipment: 'bodyweight',
        createdAt: '2026-12-01T10:00:00.000Z',
        targets: [
          {
            exerciseName: 'Plancha',
            sets: 2,
            reps: null,
            seconds: 30,
            perLeg: false,
            supersetGroup: null,
            alternatives: [],
          },
        ],
      };
      await repositories.routine.save(custom);
      const sessionId = await openDay(custom);
      const plank = await sessionExerciseId(sessionId, 'Plancha');

      expect(
        block(plank).getByRole('button', { name: 'Iniciar cronómetro de la serie 1' }),
      ).toBeOnTheScreen();
    });

    it('removes a logged timed set after asking', async () => {
      const sessionId = await openDay(routineOf('plan-lv-pierna-a'));
      const plank = await sessionExerciseId(sessionId, 'Plancha con peso');
      await repositories.session.logTimedSet({ sessionExerciseId: plank, durationSeconds: 45 });
      await act(async () => {});
      await screen.unmount();
      await render(
        <DatabaseProvider>
          <WorkoutScreen sessionId={sessionId} />
        </DatabaseProvider>,
      );

      await user.press(await block(plank).findByRole('checkbox', { name: 'Serie 1 completada' }));
      expect(Alert.alert).toHaveBeenCalledWith(
        'Quitar serie cronometrada',
        'Se borra el tiempo registrado de esta serie.',
        expect.any(Array),
      );
      const buttons = ((Alert.alert as jest.Mock).mock.calls.at(-1)?.[2] ?? []) as {
        text: string;
        onPress?: () => void;
      }[];
      await act(async () => {
        buttons.find((button) => button.text === 'Quitar')?.onPress?.();
      });

      await waitFor(async () => {
        const stored = await repositories.session.getById(sessionId);
        expect(stored?.exercises.find((exercise) => exercise.id === plank)?.timedSets).toEqual([]);
      });
    });
  });

  describe('finishing', () => {
    it('names what the plan still asks for: target sets and the timed block', async () => {
      const sessionId = await openDay(routineOf('plan-lv-torso-a'));
      const bench = await sessionExerciseId(sessionId, 'Press banca');
      await user.press(block(bench).getByRole('checkbox', { name: 'Completar serie 1' }));
      await waitFor(() =>
        expect(
          block(bench).getByRole('checkbox', { name: 'Serie 1 completada' }),
        ).toBeOnTheScreen(),
      );

      await user.press(screen.getByRole('button', { name: 'Terminar entrenamiento' }));

      await waitFor(() => expect(Alert.alert).toHaveBeenCalled());
      const [title, message] = (Alert.alert as jest.Mock).mock.calls.at(-1) as [string, string];
      expect(title).toBe('Terminar entrenamiento');
      expect(message).toBe(
        [
          'Te falta completar:',
          '· Press banca (faltan 3 series)',
          '· Dominadas (faltan 4 series)',
          '· Press militar con mancuernas (faltan 3 series)',
          '· Remo con barra (faltan 3 series)',
          '· Curl con barra (faltan 3 series)',
          '· Fondos en paralelas (faltan 3 series)',
          '· Finisher HIIT (temporizador)',
        ].join('\n'),
      );
      expect(mockReplace).not.toHaveBeenCalled();
    });

    it('finishes without a question when a timed-only session has its work', async () => {
      const custom: SavedRoutine = {
        id: 'only-run',
        name: 'Solo cinta',
        subtitle: '',
        exerciseNames: ['Caminadora'],
        level: 'beginner',
        goal: 'general',
        equipment: 'gym',
        createdAt: '2026-12-01T10:00:00.000Z',
        timedBlocks: [
          {
            name: 'Cinta',
            rounds: 1,
            restSeconds: 0,
            intervals: [{ exerciseName: 'Caminadora', workSeconds: 60 }],
          },
        ],
      };
      await repositories.routine.save(custom);
      const sessionId = await openDay(custom);
      await user.press(screen.getByRole('button', { name: 'Iniciar temporizador de Cinta' }));
      await elapse(61);
      await waitFor(() => expect(screen.queryByTestId('interval-timer')).toBeNull());

      await user.press(screen.getByRole('button', { name: 'Terminar entrenamiento' }));

      await waitFor(() => expect(mockReplace).toHaveBeenCalledWith('/(tabs)'));
      expect(Alert.alert).not.toHaveBeenCalled();
      const stored = await repositories.session.getById(sessionId);
      expect(stored?.finishedAt).not.toBeNull();
    });
  });
});
