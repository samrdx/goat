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
import { TodayScreen } from '@/features/today/today-screen';
import { WorkoutScreen } from '@/features/workout/workout-screen';
import { createTestDatabase } from '../data/test-db';

/**
 * The whole path behind the week streak, with the real repositories on the
 * in-memory SQLite database: start a workout, apply a routine, log a set on
 * every exercise, finish, and read the day label on Hoy.
 *
 * Only expo-router, the device feedback modules and time are replaced. The
 * workout screen and Hoy are the real screens, wired through the real
 * `DatabaseProvider` (its client module hands over the test database).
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
  scheduleRestFinished: jest.fn(() => Promise.resolve('notif-1')),
}));
jest.mock('@/features/workout/gym-feedback', () => ({
  confirmSetFeedback: jest.fn(() => Promise.resolve()),
  restFinishedFeedback: jest.fn(() => Promise.resolve()),
}));
jest.mock('expo-keep-awake', () => ({ useKeepAwake: jest.fn() }));

let mockTestDb: unknown;
jest.mock('@/data/client', () => ({
  initializeDatabase: jest.fn(() => Promise.resolve({ exercises: 0 })),
  getDatabase: () => ({ db: mockTestDb }),
}));

// Fixed local weekdays of the week Mon 2026-12-07 .. Sun 2026-12-13.
const MONDAY = new Date(2026, 11, 7, 18, 0, 0, 0);
const WEDNESDAY = new Date(2026, 11, 9, 18, 0, 0, 0);

const pushDay = CATALOGUE_ROUTINES.find((routine) => routine.id === 'ppl-beg-push');
if (!pushDay) throw new Error('catalogue day ppl-beg-push is missing');

const savedRoutine: SavedRoutine = {
  id: 'routine-torso',
  name: 'Torso A',
  subtitle: '3 ejercicios',
  exerciseNames: ['Press banca', 'Elevaciones laterales', 'Extensión de tríceps en polea'],
  level: 'intermediate',
  goal: 'hypertrophy',
  equipment: 'gym',
  createdAt: '2026-12-01T10:00:00.000Z',
};

type User = ReturnType<typeof userEvent.setup>;

let sqlite: { close: () => void };
let repositories: Repositories;
let user: User;

function wire(db: Parameters<typeof createSessionRepository>[0]): Repositories {
  return {
    exercise: createExerciseRepository(db),
    session: createSessionRepository(db),
    pr: createPrRepository(db),
    settings: createSettingsRepository(db),
    routine: createRoutineRepository(db),
    bodyWeight: createBodyWeightRepository(db),
    weeklyPlan: createWeeklyPlanRepository(db),
  };
}

async function renderToday() {
  await render(
    <DatabaseProvider>
      <TodayScreen />
    </DatabaseProvider>,
  );
  await screen.findByTestId('streak-bar');
}

/** Goes through the real workout screen: one tap on set 1 of the first \`exercises\` exercises. */
async function logOneSetOnEveryExercise(sessionId: string, exercises: number) {
  await render(
    <DatabaseProvider>
      <WorkoutScreen sessionId={sessionId} />
    </DatabaseProvider>,
  );
  for (let done = 0; done < exercises; done += 1) {
    const pending = await screen.findAllByRole('checkbox', { name: 'Completar serie 1' });
    await user.press(pending[0] as (typeof pending)[number]);
    await waitFor(() => {
      expect(screen.getAllByRole('checkbox', { name: 'Serie 1 completada' })).toHaveLength(
        done + 1,
      );
    });
  }
}

/** Presses «Terminar entrenamiento» on the workout screen. */
async function finishWorkout() {
  await user.press(screen.getByRole('button', { name: 'Terminar entrenamiento' }));
}

/** The finish runs after the tap resolves: wait for it to hand control back to Hoy. */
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

async function openTray() {
  await user.press(await screen.findByTestId('home-start-session'));
  return screen.getByTestId('start-tray');
}

function lastWorkoutId(): string {
  const path = mockPush.mock.calls.at(-1)?.[0] as string;
  expect(path).toMatch(/^\/workout\//);
  return path.replace('/workout/', '');
}

describe('streak completion flow (S3)', () => {
  beforeEach(async () => {
    jest.useFakeTimers({ doNotFake: ['nextTick', 'queueMicrotask'] });
    jest.setSystemTime(WEDNESDAY);
    jest.clearAllMocks();
    jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
    const created = await createTestDatabase();
    sqlite = created.sqlite;
    await seedExercises(created.db);
    mockTestDb = created.db;
    repositories = wire(created.db);
    user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
    sqlite.close();
  });

  it('marks the day completed after a catalogue day with a set on every exercise', async () => {
    const started = await repositories.session.startSession();
    await applyRoutineToActiveSession(repositories, pushDay, started.id);

    await logOneSetOnEveryExercise(started.id, pushDay.exerciseNames.length);
    await finishWorkout();
    await waitForHoy();
    await screen.unmount();

    await renderToday();
    expect(screen.getByLabelText('Miércoles, fuiste y completaste la rutina')).toBeOnTheScreen();
    expect(screen.getByTestId('streak-bar-count')).toHaveTextContent('1 día esta semana');
  });

  it('marks the day completed after a saved routine started from the Arrancá tray', async () => {
    await repositories.routine.save(savedRoutine);
    await renderToday();

    await openTray();
    await user.press(screen.getByRole('button', { name: 'Rutina guardada' }));
    await user.press(screen.getByRole('button', { name: 'Iniciar Torso A' }));
    await waitFor(() => expect(mockPush).toHaveBeenCalled());
    const sessionId = lastWorkoutId();
    await screen.unmount();

    await logOneSetOnEveryExercise(sessionId, savedRoutine.exerciseNames.length);
    await finishWorkout();
    await waitForHoy();
    await screen.unmount();

    await renderToday();
    expect(screen.getByLabelText('Miércoles, fuiste y completaste la rutina')).toBeOnTheScreen();
    expect(screen.getByTestId('streak-bar-count')).toHaveTextContent('1 día esta semana');
  });

  it('keeps the routine through Repetir último: the repeat completes its own day', async () => {
    // Monday: a catalogue day, finished.
    jest.setSystemTime(MONDAY);
    const source = await repositories.session.startSession();
    await applyRoutineToActiveSession(repositories, pushDay, source.id);
    await logOneSetOnEveryExercise(source.id, pushDay.exerciseNames.length);
    await finishWorkout();
    await waitForHoy();
    await screen.unmount();

    // Wednesday: repeat it from the tray and train every exercise again.
    jest.setSystemTime(WEDNESDAY);
    mockPush.mockClear();
    await renderToday();
    const tray = await openTray();
    await user.press(within(tray).getByRole('button', { name: 'Repetir último' }));
    await waitFor(() => expect(mockPush).toHaveBeenCalled());
    const repeatedId = lastWorkoutId();
    expect(repeatedId).not.toBe(source.id);
    await screen.unmount();

    mockReplace.mockClear();
    await logOneSetOnEveryExercise(repeatedId, pushDay.exerciseNames.length);
    await finishWorkout();
    await waitForHoy();
    await screen.unmount();

    await renderToday();
    expect(screen.getByLabelText('Lunes, fuiste y completaste la rutina')).toBeOnTheScreen();
    expect(screen.getByLabelText('Miércoles, fuiste y completaste la rutina')).toBeOnTheScreen();
    expect(screen.getByTestId('streak-bar-count')).toHaveTextContent('2 días esta semana');
  });

  it('shows only «fuiste» when one routine exercise has no set', async () => {
    const started = await repositories.session.startSession();
    await applyRoutineToActiveSession(repositories, pushDay, started.id);

    await logOneSetOnEveryExercise(started.id, pushDay.exerciseNames.length - 1);
    await finishWorkout();
    // The finish warning names what is missing; the lifter finishes anyway.
    await waitFor(() => expect(Alert.alert).toHaveBeenCalled());
    expect(mockReplace).not.toHaveBeenCalled();
    await finishAnyway();
    await waitForHoy();
    await screen.unmount();

    await renderToday();
    expect(screen.getByLabelText('Miércoles, fuiste')).toBeOnTheScreen();
    expect(screen.queryByLabelText('Miércoles, fuiste y completaste la rutina')).toBeNull();
    expect(screen.getByTestId('streak-bar-count')).toHaveTextContent('1 día esta semana');
  });
});
