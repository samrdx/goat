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
import { ExploreScreen } from '@/features/routines/explore-screen';
import { TodayScreen } from '@/features/today/today-screen';
import { WorkoutScreen } from '@/features/workout/workout-screen';
import { createTestDatabase } from '../data/test-db';

/**
 * A whole Monday of «Mi plan L–V» through the real screens, with the real
 * repositories on the in-memory database (S8): set the plan in Explorar, start
 * «Toca: Torso A» from Hoy, log the strength work (an alternative, a superset),
 * run the HIIT finisher with the interval timer, finish, and read the day on Hoy.
 *
 * Only expo-router, the device feedback modules and time are replaced.
 */

const mockPush = jest.fn();
const mockNavigate = jest.fn();
const mockReplace = jest.fn();

jest.mock('expo-router', () => {
  const React = require('react');
  const router = {
    push: (...args: unknown[]) => mockPush(...args),
    navigate: (...args: unknown[]) => mockNavigate(...args),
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

jest.mock('@/features/workout/rest-notifications', () => ({
  cancelRestFinished: jest.fn(() => Promise.resolve()),
  scheduleRestFinished: jest.fn(() => Promise.resolve('rest-1')),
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

// Week Mon 2026-12-07 .. Sun 2026-12-13, local time.
const MONDAY = new Date(2026, 11, 7, 18, 0, 0, 0);

let sqlite: { close: () => void };
let repositories: Repositories;
let user: ReturnType<typeof userEvent.setup>;

const provider = (child: React.ReactNode) => <DatabaseProvider>{child}</DatabaseProvider>;

async function exerciseIdByName(name: string): Promise<string> {
  const found = (await repositories.exercise.listAll()).find((exercise) => exercise.name === name);
  if (!found) throw new Error(`no exercise ${name}`);
  return found.id;
}

async function sessionExerciseId(sessionId: string, name: string): Promise<string> {
  const id = await exerciseIdByName(name);
  const session = await repositories.session.getById(sessionId);
  const found = session?.exercises.find((exercise) => exercise.exerciseId === id);
  if (!found) throw new Error(`${name} is not in the session`);
  return found.id;
}

/** Sets the plan the way the lifter does: Explorar → program → «Usar como plan semanal». */
async function setPlanFromExplorar() {
  await render(provider(<ExploreScreen />));
  await user.press(await screen.findByRole('button', { name: 'Explorar rutinas' }));
  await user.press(await screen.findByTestId('explore-program-card-mi-plan-lv'));
  await user.press(screen.getByRole('button', { name: 'Usar Mi plan L–V como plan semanal' }));
  expect(await screen.findByText('Plan semanal activo')).toBeOnTheScreen();
  await screen.unmount();
}

/** Hoy proposes the day's routine; starts it and returns the session id. */
async function startTodaysRoutine(): Promise<string> {
  await render(provider(<TodayScreen />));
  expect(await screen.findByText('Toca: Torso A')).toBeOnTheScreen();
  await user.press(screen.getByRole('button', { name: 'Empezar Torso A' }));
  await waitFor(() => expect(mockPush).toHaveBeenCalled());
  await screen.unmount();
  const path = mockPush.mock.calls.at(-1)?.[0] as string;
  expect(path).toMatch(/^\/workout\//);
  return path.replace('/workout/', '');
}

const exerciseBlock = (id: string) => within(screen.getByTestId(`workout-exercise-${id}`));

/** Logs `count` sets by pressing the active row of an exercise, one after another. */
async function logSets(id: string, count: number, from = 1) {
  for (let number = from; number < from + count; number += 1) {
    await user.press(
      exerciseBlock(id).getByRole('checkbox', { name: `Completar serie ${number}` }),
    );
    await waitFor(() =>
      expect(
        exerciseBlock(id).getByRole('checkbox', { name: `Serie ${number} completada` }),
      ).toBeOnTheScreen(),
    );
  }
}

async function runHiitFinisher() {
  await user.press(screen.getByRole('button', { name: 'Iniciar temporizador de Finisher HIIT' }));
  expect(screen.getByTestId('interval-timer-round')).toHaveTextContent('Ronda 1/4 · TRABAJO');
  await act(async () => {
    jest.advanceTimersByTime(485 * 1000);
  });
  await waitFor(() => expect(screen.queryByTestId('interval-timer')).toBeNull());
  expect(await screen.findByText('Finisher HIIT · 4 rondas · 8:00')).toBeOnTheScreen();
}

async function waitForHoy() {
  await act(async () => {
    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith('/(tabs)'));
  });
}

async function finishAnyway() {
  const call = (Alert.alert as jest.Mock).mock.calls.at(-1);
  const buttons = (call?.[2] ?? []) as { text: string; onPress?: () => void }[];
  const anyway = buttons.find((button) => button.text === 'Terminar igual');
  if (!anyway?.onPress) throw new Error('no «Terminar igual» in the finish warning');
  await act(async () => {
    anyway.onPress?.();
  });
}

/** The strength work of Monday, optionally leaving the last curl set undone. */
async function trainMonday(sessionId: string, { curlSets }: { curlSets: number }) {
  const bench = await sessionExerciseId(sessionId, 'Press banca');
  const pull = await sessionExerciseId(sessionId, 'Dominadas');
  const military = await sessionExerciseId(sessionId, 'Press militar con mancuernas');
  const row = await sessionExerciseId(sessionId, 'Remo con barra');
  const curl = await sessionExerciseId(sessionId, 'Curl con barra');
  const dips = await sessionExerciseId(sessionId, 'Fondos en paralelas');

  await logSets(bench, 4);
  await logSets(military, 3);
  await logSets(row, 3);

  // The lifter pulls with the lat pulldown today: the alternative counts for Dominadas.
  await user.press(exerciseBlock(pull).getByRole('button', { name: 'Alternativas de Dominadas' }));
  await user.press(screen.getByRole('button', { name: 'Usar Jalón al pecho' }));
  const lat = await waitFor(() => sessionExerciseId(sessionId, 'Jalón al pecho'));
  await waitFor(() => expect(screen.getByTestId(`workout-exercise-${lat}`)).toBeOnTheScreen());
  await logSets(lat, 4);

  // The superset alternates: curl, dips, curl, dips, ...
  for (let number = 1; number <= 3; number += 1) {
    if (number <= curlSets) await logSets(curl, 1, number);
    await logSets(dips, 1, number);
  }
}

describe('weekly plan flow: a Monday on the real screens (S6, S8)', () => {
  beforeEach(async () => {
    jest.useFakeTimers({ doNotFake: ['nextTick', 'queueMicrotask'] });
    jest.setSystemTime(MONDAY);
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

  it('plans the week in Explorar and reaches «Completa» after every target set and the HIIT finisher', async () => {
    await setPlanFromExplorar();
    // The plan points at the lifter's own copies of the five days, not the catalogue.
    const planned = await repositories.weeklyPlan.get();
    const saved = await repositories.routine.list();
    const nameOf = (id: string | undefined) => saved.find((routine) => routine.id === id)?.name;
    expect([1, 2, 3, 4, 5].map((day) => nameOf(planned[day as 1 | 2 | 3 | 4 | 5]))).toEqual([
      'Torso A',
      'Pierna A',
      'HIIT y brazos',
      'Torso B',
      'Pierna B',
    ]);
    expect(planned[6]).toBeUndefined();
    expect(planned[7]).toBeUndefined();
    const sessionId = await startTodaysRoutine();
    expect((await repositories.session.getById(sessionId))?.routineId).toBe(planned[1]);

    await render(provider(<WorkoutScreen sessionId={sessionId} />));
    await screen.findByTestId('workout-header');
    await trainMonday(sessionId, { curlSets: 3 });
    await runHiitFinisher();
    await user.press(screen.getByRole('button', { name: 'Terminar entrenamiento' }));
    await waitForHoy();
    // Nothing was missing: no warning stood in the way.
    expect(Alert.alert).not.toHaveBeenCalled();
    await screen.unmount();

    await render(provider(<TodayScreen />));
    await screen.findByTestId('streak-bar');
    expect(screen.getByLabelText('Lunes, fuiste y completaste la rutina')).toBeOnTheScreen();
    expect(screen.getByTestId('streak-bar-count')).toHaveTextContent('1 día esta semana');
  });

  it('stays «fuiste» when one target set is missing', async () => {
    await repositories.weeklyPlan.set(1, 'plan-lv-torso-a');
    const sessionId = await startTodaysRoutine();

    await render(provider(<WorkoutScreen sessionId={sessionId} />));
    await screen.findByTestId('workout-header');
    await trainMonday(sessionId, { curlSets: 2 });
    await runHiitFinisher();
    await user.press(screen.getByRole('button', { name: 'Terminar entrenamiento' }));

    await waitFor(() => expect(Alert.alert).toHaveBeenCalled());
    expect((Alert.alert as jest.Mock).mock.calls.at(-1)?.[1]).toBe(
      'Te falta completar:\n· Curl con barra (falta 1 serie)',
    );
    expect(mockReplace).not.toHaveBeenCalled();
    await finishAnyway();
    await waitForHoy();
    await screen.unmount();

    await render(provider(<TodayScreen />));
    await screen.findByTestId('streak-bar');
    expect(screen.getByLabelText('Lunes, fuiste')).toBeOnTheScreen();
    expect(screen.queryByLabelText('Lunes, fuiste y completaste la rutina')).toBeNull();
    expect(screen.getByTestId('streak-bar-count')).toHaveTextContent('1 día esta semana');
  });

  it('stays «fuiste» when every set is done but the HIIT finisher was not run', async () => {
    await repositories.weeklyPlan.set(1, 'plan-lv-torso-a');
    const sessionId = await startTodaysRoutine();

    await render(provider(<WorkoutScreen sessionId={sessionId} />));
    await screen.findByTestId('workout-header');
    await trainMonday(sessionId, { curlSets: 3 });
    await user.press(screen.getByRole('button', { name: 'Terminar entrenamiento' }));

    await waitFor(() => expect(Alert.alert).toHaveBeenCalled());
    expect((Alert.alert as jest.Mock).mock.calls.at(-1)?.[1]).toBe(
      'Te falta completar:\n· Finisher HIIT (temporizador)',
    );
    await finishAnyway();
    await waitForHoy();
    await screen.unmount();

    await render(provider(<TodayScreen />));
    await screen.findByTestId('streak-bar');
    expect(screen.getByLabelText('Lunes, fuiste')).toBeOnTheScreen();
  });
});
