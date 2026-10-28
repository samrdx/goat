import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import type { Exercise, WorkoutSession, WorkoutSet } from '@/domain/types';
import { WorkoutScreen } from '@/features/workout/workout-screen';

const mockPush = jest.fn();
const mockReplace = jest.fn();
const mockBack = jest.fn();
const mockRouter = {
  push: mockPush,
  replace: mockReplace,
  back: mockBack,
};

jest.mock('expo-router', () => {
  const React = require('react');
  return {
    useRouter: () => mockRouter,
    useFocusEffect: (cb: () => void) => {
      React.useEffect(() => {
        return cb();
      }, [cb]);
    },
  };
});

jest.mock('@/features/workout/rest-notifications', () => ({
  cancelRestFinished: jest.fn(() => Promise.resolve()),
  scheduleRestFinished: jest.fn(() => Promise.resolve('notif-1')),
}));

const mockListAll = jest.fn<Promise<Exercise[]>, []>();
const mockGetActiveSession = jest.fn<Promise<WorkoutSession | null>, []>();
const mockGetLastSetsForExercise = jest.fn<Promise<WorkoutSet[]>, [string, number]>();
const mockLogSet = jest.fn();

const mockRepositories = {
  exercise: {
    listAll: mockListAll,
    searchByQuery: jest.fn(),
    listByMuscle: jest.fn(),
    getById: jest.fn(),
    createCustom: jest.fn(),
  },
  session: {
    getActiveSession: mockGetActiveSession,
    startSession: jest.fn(),
    addExerciseToSession: jest.fn(),
    removeExerciseFromSession: jest.fn(),
    logSet: mockLogSet,
    deleteSet: jest.fn(),
    completeSession: jest.fn(),
    listRecentSessions: jest.fn(),
    getLastSetsForExercise: mockGetLastSetsForExercise,
  },
  pr: {
    listByExercise: jest.fn(),
    listRecent: jest.fn(),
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

describe('WorkoutScreen', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.clearAllMocks();
    mockListAll.mockResolvedValue([
      {
        id: 'ex-bench',
        name: 'Press de banca',
        primaryMuscle: 'chest',
        equipment: 'barbell',
        isCustom: false,
        createdAt: '2026-01-01T00:00:00.000Z',
      },
    ]);
    mockGetActiveSession.mockResolvedValue({
      id: 'session-1',
      startedAt: '2026-01-01T10:00:00.000Z',
      finishedAt: null,
      notes: null,
      exercises: [
        {
          id: 'se-1',
          sessionId: 'session-1',
          exerciseId: 'ex-bench',
          position: 0,
          notes: null,
          sets: [],
        },
      ],
    });
    mockGetLastSetsForExercise.mockResolvedValue([
      {
        id: 'prev-set-1',
        sessionExerciseId: 'se-0',
        setNumber: 1,
        weightKg: 80,
        reps: 8,
        rir: null,
        isWarmup: false,
        completedAt: '2025-12-30T10:00:00.000Z',
      },
    ]);
    mockLogSet.mockResolvedValue({
      id: 'logged-set-1',
      sessionExerciseId: 'se-1',
      setNumber: 1,
      weightKg: 80,
      reps: 8,
      rir: null,
      isWarmup: true,
      completedAt: '2026-01-01T10:05:00.000Z',
    });
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('renders exercise link button keeping Ant line and passes isWarmup to logSet when toggled in ValueSheet', async () => {
    await render(<WorkoutScreen />);

    const openExerciseButton = await screen.findByRole('button', {
      name: 'Ver Press de banca',
    });
    expect(openExerciseButton).toHaveProp('testID', 'workout-open-exercise-se-1');
    expect(screen.getByText('Ant: 80 kg × 8')).toBeOnTheScreen();

    await fireEvent.press(openExerciseButton);
    expect(mockPush).toHaveBeenCalledWith('/exercise/ex-bench');

    await fireEvent.press(screen.getByRole('button', { name: 'Peso serie 1: 80 kg' }));

    const warmupSwitch = await screen.findByRole('switch', {
      name: 'Serie de calentamiento',
      checked: false,
    });
    await fireEvent.press(warmupSwitch);
    await fireEvent.press(screen.getByRole('button', { name: 'Listo' }));

    await fireEvent.press(screen.getByRole('checkbox', { name: 'Completar serie 1' }));

    await waitFor(() => {
      expect(mockLogSet).toHaveBeenCalledWith({
        sessionExerciseId: 'se-1',
        weightKg: 80,
        reps: 8,
        isWarmup: true,
      });
    });
  });
});
