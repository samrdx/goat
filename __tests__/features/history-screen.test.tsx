import { fireEvent, render, screen } from '@testing-library/react-native';
import type { Exercise, PersonalRecord, WorkoutSession } from '@/domain/types';
import { HistoryScreen } from '@/features/history/history-screen';
import { color, size } from '@/ui/theme';

jest.mock('expo-router', () => {
  const React = require('react');
  return {
    useFocusEffect: (cb: () => undefined | (() => void)) => {
      React.useEffect(() => cb(), [cb]);
    },
  };
});

const mockListRecentSessions = jest.fn<Promise<WorkoutSession[]>, [number]>();
const mockListRecentPrs = jest.fn<Promise<PersonalRecord[]>, [number]>();
const mockListAllExercises = jest.fn<Promise<Exercise[]>, []>();

const mockRepositories = {
  exercise: {
    listAll: mockListAllExercises,
    searchByQuery: jest.fn(),
    listByMuscle: jest.fn(),
    getById: jest.fn(),
    createCustom: jest.fn(),
  },
  session: {
    getActiveSession: jest.fn(),
    startSession: jest.fn(),
    addExerciseToSession: jest.fn(),
    removeExerciseFromSession: jest.fn(),
    logSet: jest.fn(),
    deleteSet: jest.fn(),
    completeSession: jest.fn(),
    listRecentSessions: mockListRecentSessions,
    getLastSetsForExercise: jest.fn(),
    repeatSession: jest.fn(),
    updateSet: jest.fn(),
  },
  pr: {
    listByExercise: jest.fn(),
    listRecent: mockListRecentPrs,
    recomputeForSession: jest.fn(),
  },
};

const mockDbState = {
  status: 'ready' as const,
  error: null,
  repositories: mockRepositories,
};

jest.mock('@/data/provider', () => ({
  useDatabase: () => mockDbState,
}));

describe('HistoryScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockListAllExercises.mockResolvedValue([
      {
        id: 'ex-bench',
        name: 'Press de banca',
        primaryMuscle: 'chest',
        equipment: 'barbell',
        isCustom: false,
        createdAt: '2026-01-01T00:00:00.000Z',
      },
    ]);
    mockListRecentPrs.mockResolvedValue([]);
  });

  it('renders empty state when there are no finished sessions', async () => {
    mockListRecentSessions.mockResolvedValue([]);

    await render(<HistoryScreen />);

    expect(await screen.findByText('Sin sesiones todavía.')).toBeOnTheScreen();
    expect(screen.getByTestId('history-empty-state')).toBeOnTheScreen();
  });

  it('renders session cards with tabular-nums and expands on press to show total volume and logged sets', async () => {
    mockListRecentSessions.mockResolvedValue([
      {
        id: 'session-1',
        startedAt: '2026-03-10T10:00:00.000Z',
        finishedAt: '2026-03-10T10:45:00.000Z',
        notes: null,
        exercises: [
          {
            id: 'se-1',
            sessionId: 'session-1',
            exerciseId: 'ex-bench',
            position: 0,
            notes: null,
            sets: [
              {
                id: 'set-warmup',
                sessionExerciseId: 'se-1',
                setNumber: 1,
                weightKg: 60,
                reps: 5,
                rir: null,
                isWarmup: true,
                completedAt: '2026-03-10T10:05:00.000Z',
              },
              {
                id: 'set-work-1',
                sessionExerciseId: 'se-1',
                setNumber: 2,
                weightKg: 100,
                reps: 5,
                rir: null,
                isWarmup: false,
                completedAt: '2026-03-10T10:10:00.000Z',
              },
              {
                id: 'set-work-2',
                sessionExerciseId: 'se-1',
                setNumber: 3,
                weightKg: 100,
                reps: 5,
                rir: null,
                isWarmup: false,
                completedAt: '2026-03-10T10:15:00.000Z',
              },
            ],
          },
        ],
      },
    ]);

    await render(<HistoryScreen />);

    // Working volume excludes warmup set: (100 * 5) + (100 * 5) = 1000 kg
    const totalVolumeSummary = await screen.findByText('1000');
    expect(totalVolumeSummary).toHaveStyle({
      color: color.ink,
      fontVariant: ['tabular-nums'],
    });

    const sessionCardButton = screen.getByRole('button', {
      name: /1 ejercicios, 3 series, 1000 kg/,
    });
    expect(sessionCardButton).toHaveProp('testID', 'history-session-card-session-1');
    expect(sessionCardButton).toHaveStyle({
      minHeight: size.touchMin,
    });

    expect(screen.queryByTestId('history-session-detail-session-1')).not.toBeOnTheScreen();

    await fireEvent.press(sessionCardButton);

    expect(await screen.findByTestId('history-session-detail-session-1')).toBeOnTheScreen();

    const detailVolume = screen.getByText('Volumen total: 1000 kg');
    expect(detailVolume).toHaveStyle({
      color: color.ink,
      fontVariant: ['tabular-nums'],
    });

    expect(screen.getByText('Press de banca')).toBeOnTheScreen();
    const warmupSetText = screen.getByText('60 kg × 5');
    expect(warmupSetText).toHaveStyle({
      color: color.ink,
      fontVariant: ['tabular-nums'],
    });
    expect(screen.getAllByText('100 kg × 5')).toHaveLength(2);

    // Tapping again collapses the breakdown
    await fireEvent.press(sessionCardButton);
    expect(screen.queryByTestId('history-session-detail-session-1')).not.toBeOnTheScreen();
  });

  it('measures duration to the last logged set, not to the moment the session was closed', async () => {
    mockListRecentSessions.mockResolvedValue([
      {
        id: 'session-ghost',
        startedAt: '2026-03-10T10:00:00.000Z',
        // Closed four days later: the old rule reported 96 hours of training.
        finishedAt: '2026-03-14T10:00:00.000Z',
        notes: null,
        exercises: [
          {
            id: 'se-1',
            sessionId: 'session-ghost',
            exerciseId: 'ex-bench',
            position: 0,
            notes: null,
            sets: [
              {
                id: 'set-1',
                sessionExerciseId: 'se-1',
                setNumber: 1,
                weightKg: 100,
                reps: 5,
                rir: null,
                isWarmup: false,
                completedAt: '2026-03-10T10:15:00.000Z',
              },
            ],
          },
        ],
      },
    ]);

    await render(<HistoryScreen />);

    expect(await screen.findByText('15 min')).toBeOnTheScreen();
    expect(screen.queryByText('96 h 0 min')).not.toBeOnTheScreen();
  });

  it('reads a session shorter than a minute as <1 min instead of 0 min', async () => {
    mockListRecentSessions.mockResolvedValue([
      {
        id: 'session-short',
        startedAt: '2026-03-10T10:00:00.000Z',
        finishedAt: '2026-03-10T10:00:20.000Z',
        notes: null,
        exercises: [
          {
            id: 'se-1',
            sessionId: 'session-short',
            exerciseId: 'ex-bench',
            position: 0,
            notes: null,
            sets: [
              {
                id: 'set-1',
                sessionExerciseId: 'se-1',
                setNumber: 1,
                weightKg: 100,
                reps: 1,
                rir: null,
                isWarmup: false,
                completedAt: '2026-03-10T10:00:20.000Z',
              },
            ],
          },
        ],
      },
    ]);

    await render(<HistoryScreen />);

    expect(await screen.findByText('<1 min')).toBeOnTheScreen();
    expect(screen.queryByText('0 min')).not.toBeOnTheScreen();
  });

  it('leaves a finished session with no logged set out of the history', async () => {
    mockListRecentSessions.mockResolvedValue([
      {
        id: 'session-empty',
        startedAt: '2026-03-10T10:00:00.000Z',
        finishedAt: '2026-03-10T10:01:00.000Z',
        notes: null,
        exercises: [],
      },
    ]);

    await render(<HistoryScreen />);

    expect(await screen.findByTestId('history-empty-state')).toBeOnTheScreen();
    expect(screen.queryByTestId('history-session-card-session-empty')).not.toBeOnTheScreen();
  });
});
