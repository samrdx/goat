import { render, screen, userEvent } from '@testing-library/react-native';
import type { WorkoutSession } from '@/domain/types';
import TodayScreen from '../../app/(tabs)/index';

const mockPush = jest.fn();

jest.mock('expo-router', () => {
  const React = require('react');
  return {
    router: { push: (...args: unknown[]) => mockPush(...args) },
    useFocusEffect: (cb: () => (() => void) | undefined) => {
      React.useEffect(() => cb(), [cb]);
    },
  };
});

const mockGetActiveSession = jest.fn<Promise<WorkoutSession | null>, []>();
const mockListRecentSessions = jest.fn<Promise<WorkoutSession[]>, [number]>();
const mockStartSession = jest.fn<Promise<WorkoutSession>, []>();
const mockRepeatSession = jest.fn<Promise<WorkoutSession>, [string]>();

const finishedSession: WorkoutSession = {
  id: 'ses-finished',
  startedAt: '2026-10-20T10:00:00.000Z',
  finishedAt: '2026-10-20T11:00:00.000Z',
  notes: null,
  exercises: [],
};

const mockRepositories = {
  exercise: {
    listAll: jest.fn(),
    searchByQuery: jest.fn(),
    listByMuscle: jest.fn(),
    getById: jest.fn(),
    createCustom: jest.fn(),
  },
  session: {
    getActiveSession: mockGetActiveSession,
    startSession: mockStartSession,
    addExerciseToSession: jest.fn(),
    removeExerciseFromSession: jest.fn(),
    logSet: jest.fn(),
    deleteSet: jest.fn(),
    completeSession: jest.fn(),
    listRecentSessions: mockListRecentSessions,
    getLastSetsForExercise: jest.fn(),
    repeatSession: mockRepeatSession,
    updateSet: jest.fn(),
  },
  pr: {
    listByExercise: jest.fn(),
    listRecent: jest.fn(),
    recomputeForSession: jest.fn(),
  },
};

jest.mock('@/data/provider', () => ({
  useDatabase: () => ({
    status: 'ready',
    error: null,
    repositories: mockRepositories,
  }),
}));

function session(id: string, finishedAt: string | null): WorkoutSession {
  return {
    id,
    startedAt: '2026-10-24T10:00:00.000Z',
    finishedAt,
    notes: null,
    exercises: [],
  };
}

describe('TodayScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockGetActiveSession.mockResolvedValue(null);
    mockListRecentSessions.mockResolvedValue([]);
    mockStartSession.mockResolvedValue(session('ses-new', null));
    mockRepeatSession.mockResolvedValue(session('ses-repeat', null));
  });

  it('starts a session from Empezar when nothing is active', async () => {
    const user = userEvent.setup();
    await render(<TodayScreen />);

    await user.press(await screen.findByRole('button', { name: 'Empezar entrenamiento' }));

    expect(mockStartSession).toHaveBeenCalledTimes(1);
    expect(mockPush).toHaveBeenCalledWith('/workout/ses-new');
    expect(screen.queryByRole('button', { name: 'Repetir último' })).toBeNull();
  });

  it('repeats the latest finished session and does not start a second active one', async () => {
    mockListRecentSessions.mockResolvedValue([finishedSession]);
    const user = userEvent.setup();
    await render(<TodayScreen />);

    await user.press(await screen.findByRole('button', { name: 'Repetir último' }));

    expect(mockRepeatSession).toHaveBeenCalledWith('ses-finished');
    expect(mockStartSession).not.toHaveBeenCalled();
    expect(mockPush).toHaveBeenCalledWith('/workout/ses-repeat');
    expect(screen.getByRole('button', { name: 'Empezar entrenamiento' })).toBeOnTheScreen();
  });

  it('hides repeat while an active session can be continued', async () => {
    mockGetActiveSession.mockResolvedValue(session('ses-open', null));
    mockListRecentSessions.mockResolvedValue([finishedSession]);
    await render(<TodayScreen />);

    expect(
      await screen.findByRole('button', { name: 'Continuar entrenamiento' }),
    ).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Repetir último' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Empezar entrenamiento' })).toBeNull();
  });
});
