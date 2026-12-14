import { render, screen, userEvent, waitFor, within } from '@testing-library/react-native';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';

import { DatabaseProvider, type Repositories } from '@/data/provider';
import { createBodyWeightRepository } from '@/data/repositories/body-weight.repository.impl';
import { createExerciseRepository } from '@/data/repositories/exercise.repository.impl';
import { createPrRepository } from '@/data/repositories/pr.repository.impl';
import { createRoutineRepository } from '@/data/repositories/routine.repository.impl';
import { createSessionRepository } from '@/data/repositories/session.repository.impl';
import { createSettingsRepository } from '@/data/repositories/settings.repository.impl';
import { createWeeklyPlanRepository } from '@/data/repositories/weekly-plan.repository.impl';
import { seedExercises } from '@/data/seed/exercises';
import { HistoryScreen } from '@/features/history/history-screen';
import { sessionHasWork } from '@/features/history/session-format';
import { SessionDetailScreen } from '@/features/session-detail/session-detail-screen';
import { TodayScreen } from '@/features/today/today-screen';
import { createTestDatabase } from '../data/test-db';

jest.mock('expo-router', () => {
  const React = require('react');
  const router = {
    push: jest.fn(),
    navigate: jest.fn(),
    replace: jest.fn(),
    back: jest.fn(),
    canGoBack: () => true,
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

let sqlite: { close: () => void };
let repositories: Repositories;
let mixedId: string;
let timedOnlyId: string;

async function exerciseId(name: string): Promise<string> {
  const found = (await repositories.exercise.listAll()).find((exercise) => exercise.name === name);
  if (!found) throw new Error(`no exercise ${name}`);
  return found.id;
}

/** A finished session: two weighted sets, a HIIT run on one exercise and a 45 s plank. */
async function finishedMixedSession(): Promise<string> {
  const session = await repositories.session.startSession();
  const bench = await repositories.session.addExerciseToSession(
    session.id,
    await exerciseId('Press banca'),
  );
  const swing = await repositories.session.addExerciseToSession(
    session.id,
    await exerciseId('Kettlebell swing'),
  );
  const plank = await repositories.session.addExerciseToSession(
    session.id,
    await exerciseId('Plancha con peso'),
  );
  await repositories.session.logSet({ sessionExerciseId: bench.id, weightKg: 100, reps: 5 });
  await repositories.session.logSet({ sessionExerciseId: bench.id, weightKg: 100, reps: 5 });
  await repositories.session.logTimedSet({
    sessionExerciseId: swing.id,
    durationSeconds: 480,
    rounds: 4,
    blockName: 'Finisher HIIT',
  });
  await repositories.session.logTimedSet({ sessionExerciseId: plank.id, durationSeconds: 45 });
  await repositories.session.completeSession(session.id);
  return session.id;
}

/** A finished session with only timed work: ten treadmill sprint rounds. */
async function finishedTimedOnlySession(): Promise<string> {
  const session = await repositories.session.startSession();
  const treadmill = await repositories.session.addExerciseToSession(
    session.id,
    await exerciseId('Caminadora'),
  );
  await repositories.session.logTimedSet({
    sessionExerciseId: treadmill.id,
    durationSeconds: 600,
    rounds: 10,
    blockName: 'Finisher caminadora',
  });
  await repositories.session.completeSession(session.id);
  return session.id;
}

describe('timed sets in the session views (S7)', () => {
  beforeEach(async () => {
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
    mixedId = await finishedMixedSession();
    timedOnlyId = await finishedTimedOnlySession();
  });

  afterEach(() => {
    sqlite.close();
  });

  it('counts a session with only timed sets as having work', async () => {
    const timedOnly = await repositories.session.getById(timedOnlyId);
    if (!timedOnly) throw new Error('missing session');

    expect(sessionHasWork(timedOnly)).toBe(true);
    expect(sessionHasWork({ ...timedOnly, exercises: [] })).toBe(false);
  });

  describe('session detail', () => {
    it('lists each timed set under its exercise and counts it as a series', async () => {
      await render(
        <DatabaseProvider>
          <SessionDetailScreen sessionId={mixedId} />
        </DatabaseProvider>,
      );

      expect(await screen.findByText('Finisher HIIT · 4 rondas · 8:00')).toBeOnTheScreen();
      expect(screen.getByText('45 s')).toBeOnTheScreen();
      expect(screen.getByTestId('session-detail-sets')).toHaveTextContent('4 series');
      // Volume stays the weighted sets only: 2 × 100 kg × 5.
      expect(screen.getByTestId('session-detail-volume')).toHaveTextContent('1000 kg');
    });

    it('reviews a session that has only timed work', async () => {
      await render(
        <DatabaseProvider>
          <SessionDetailScreen sessionId={timedOnlyId} />
        </DatabaseProvider>,
      );

      expect(await screen.findByText('Finisher caminadora · 10 rondas · 10:00')).toBeOnTheScreen();
      expect(screen.getByTestId('session-detail-sets')).toHaveTextContent('1 serie');
    });
  });

  describe('history', () => {
    it('lists a timed-only session and shows its timed set when expanded', async () => {
      const user = userEvent.setup();
      await render(
        <SafeAreaInsetsContext.Provider value={{ top: 0, left: 0, right: 0, bottom: 0 }}>
          <DatabaseProvider>
            <HistoryScreen />
          </DatabaseProvider>
        </SafeAreaInsetsContext.Provider>,
      );

      const card = await screen.findByTestId(`history-session-card-${timedOnlyId}`);
      await user.press(card);

      const detail = await screen.findByTestId(`history-session-detail-${timedOnlyId}`);
      expect(
        await within(detail).findByText('Finisher caminadora · 10 rondas · 10:00'),
      ).toBeOnTheScreen();
    });
  });

  describe('Hoy', () => {
    it('lists a timed-only session under Recientes', async () => {
      await render(
        <SafeAreaInsetsContext.Provider value={{ top: 0, left: 0, right: 0, bottom: 0 }}>
          <DatabaseProvider>
            <TodayScreen />
          </DatabaseProvider>
        </SafeAreaInsetsContext.Provider>,
      );

      await waitFor(() =>
        expect(screen.getByTestId(`today-recent-session-${timedOnlyId}`)).toBeOnTheScreen(),
      );
      expect(screen.getByTestId(`today-recent-session-${mixedId}`)).toBeOnTheScreen();
    });
  });
});
