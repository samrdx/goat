import { render, screen, userEvent, waitFor } from '@testing-library/react-native';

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
import { TodayScreen } from '@/features/today/today-screen';
import { createTestDatabase } from '../data/test-db';

const mockPush = jest.fn();
const mockNavigate = jest.fn();

jest.mock('expo-router', () => {
  const React = require('react');
  const router = {
    push: (...args: unknown[]) => mockPush(...args),
    navigate: (...args: unknown[]) => mockNavigate(...args),
  };
  return {
    router,
    useRouter: () => router,
    useFocusEffect: (cb: () => (() => void) | undefined) => {
      React.useEffect(() => cb(), [cb]);
    },
  };
});

let mockTestDb: unknown;
jest.mock('@/data/client', () => ({
  initializeDatabase: jest.fn(() => Promise.resolve({ exercises: 0 })),
  getDatabase: () => ({ db: mockTestDb }),
}));

// Week Mon 2026-12-07 .. Sun 2026-12-13, local time.
const MONDAY = new Date(2026, 11, 7, 18, 0, 0, 0);
const WEDNESDAY = new Date(2026, 11, 9, 18, 0, 0, 0);
const SATURDAY = new Date(2026, 11, 12, 18, 0, 0, 0);

const PLAN_WEEK = {
  1: 'plan-lv-torso-a',
  2: 'plan-lv-pierna-a',
  3: 'plan-lv-hiit-brazos',
  4: 'plan-lv-torso-b',
  5: 'plan-lv-pierna-b',
} as const;

let sqlite: { close: () => void };
let repositories: Repositories;
let user: ReturnType<typeof userEvent.setup>;

async function planWeek(plan: Record<number, string> = PLAN_WEEK) {
  for (const [weekday, routineId] of Object.entries(plan)) {
    await repositories.weeklyPlan.set(Number(weekday), routineId);
  }
}

async function renderToday(now: Date) {
  jest.setSystemTime(now);
  await render(
    <DatabaseProvider>
      <TodayScreen />
    </DatabaseProvider>,
  );
  await screen.findByTestId('home-database-status');
  await waitFor(() => expect(screen.getByText('Base local lista')).toBeOnTheScreen());
}

describe('Hoy proposes the routine of the weekday (S3, S7)', () => {
  beforeEach(async () => {
    jest.useFakeTimers({ doNotFake: ['nextTick', 'queueMicrotask'] });
    jest.clearAllMocks();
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
    sqlite.close();
  });

  it('shows «Toca: Torso A» on Lunes with a start button', async () => {
    await planWeek();
    await renderToday(MONDAY);

    expect(await screen.findByText('Toca: Torso A')).toBeOnTheScreen();
    expect(screen.getByText('Empuje y Espalda')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Empezar Torso A' })).toBeOnTheScreen();
  });

  it('proposes another routine on another weekday', async () => {
    await planWeek();
    await renderToday(WEDNESDAY);

    expect(await screen.findByText('Toca: HIIT y brazos')).toBeOnTheScreen();
  });

  it('starts the routine of the day: a session with its exercises and its routine id', async () => {
    await planWeek();
    await renderToday(MONDAY);

    await user.press(await screen.findByRole('button', { name: 'Empezar Torso A' }));

    await waitFor(() => expect(mockPush).toHaveBeenCalled());
    const path = (mockPush.mock.calls.at(-1) ?? [''])[0] as string;
    const sessionId = path.replace('/workout/', '');
    const session = await repositories.session.getById(sessionId);
    expect(session?.routineId).toBe('plan-lv-torso-a');
    expect(session?.exercises).toHaveLength(8);
  });

  it('shows nothing on a weekday without a routine', async () => {
    await planWeek();
    await renderToday(SATURDAY);
    await screen.findByTestId('streak-bar');

    expect(screen.queryByText(/^Toca:/)).toBeNull();
  });

  it('shows nothing without a weekly plan', async () => {
    await renderToday(MONDAY);
    await screen.findByTestId('streak-bar');

    expect(screen.queryByText(/^Toca:/)).toBeNull();
  });

  it('shows nothing when the planned routine does not exist', async () => {
    await planWeek({ 1: 'deleted-routine' });
    await renderToday(MONDAY);
    await screen.findByTestId('streak-bar');

    expect(screen.queryByText(/^Toca:/)).toBeNull();
  });

  it('proposes a saved routine too', async () => {
    const saved: SavedRoutine = {
      id: 'mine',
      name: 'Rutina del lunes',
      subtitle: '1 ejercicio',
      exerciseNames: ['Press banca'],
      level: 'intermediate',
      goal: 'hypertrophy',
      equipment: 'gym',
      createdAt: '2026-12-01T10:00:00.000Z',
    };
    await repositories.routine.save(saved);
    await planWeek({ 1: 'mine' });
    await renderToday(MONDAY);

    expect(await screen.findByText('Toca: Rutina del lunes')).toBeOnTheScreen();
  });

  it('keeps the Arrancá tray: the plan is a proposal, not a lock', async () => {
    await planWeek();
    await renderToday(MONDAY);
    await screen.findByText('Toca: Torso A');

    await user.press(screen.getByTestId('home-start-session'));

    expect(screen.getByTestId('start-tray')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Explorar programas' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Rutina guardada' })).toBeOnTheScreen();
  });
});
