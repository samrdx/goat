import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { Alert } from 'react-native';
import type { SavedRoutine } from '@/domain/routine';
import type { Exercise, WorkoutSession, WorkoutSet } from '@/domain/types';
import { WorkoutScreen } from '@/features/workout/workout-screen';
import { appAlert } from '@/ui/app-alert';

const mockReplace = jest.fn();
const mockRouter = { push: jest.fn(), replace: mockReplace, back: jest.fn() };

jest.mock('expo-router', () => {
  const React = require('react');
  return {
    useRouter: () => mockRouter,
    useFocusEffect: (cb: () => void) => {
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

const mockListAll = jest.fn<Promise<Exercise[]>, []>();
const mockGetActiveSession = jest.fn<Promise<WorkoutSession | null>, []>();
const mockCompleteSession = jest.fn<Promise<void>, [string]>();
const mockRecompute = jest.fn<Promise<void>, [string]>();
const mockListRoutines = jest.fn<Promise<SavedRoutine[]>, []>();

const mockRepositories = {
  exercise: { listAll: mockListAll },
  session: {
    getActiveSession: mockGetActiveSession,
    getById: jest.fn(),
    completeSession: mockCompleteSession,
    getLastSetsForExercise: jest.fn(() => Promise.resolve([])),
    logSet: jest.fn(),
  },
  routine: { list: mockListRoutines },
  pr: { recomputeForSession: mockRecompute },
  settings: { getDefaultRestSeconds: jest.fn(() => Promise.resolve(90)) },
};

jest.mock('@/data/provider', () => ({
  useDatabase: () => ({ status: 'ready', error: null, repositories: mockRepositories }),
}));

const exercise = (id: string, name: string): Exercise => ({
  id,
  name,
  primaryMuscle: 'quads',
  equipment: 'barbell',
  isCustom: false,
  createdAt: '2026-01-01T00:00:00.000Z',
});

const loggedSet = (sessionExerciseId: string): WorkoutSet => ({
  id: `set-${sessionExerciseId}`,
  sessionExerciseId,
  setNumber: 1,
  weightKg: 60,
  reps: 8,
  rir: null,
  isWarmup: false,
  completedAt: '2026-01-01T10:05:00.000Z',
});

/** One exercise per id, in order; `logged` lists the ids that have a set. */
function sessionWith(
  exerciseIds: string[],
  logged: string[],
  routineId: string | null,
): WorkoutSession {
  return {
    id: 'session-1',
    name: null,
    startedAt: '2026-01-01T10:00:00.000Z',
    finishedAt: null,
    notes: null,
    routineId,
    targetOverrides: {},
    exercises: exerciseIds.map((exerciseId, position) => ({
      id: `se-${exerciseId}`,
      sessionId: 'session-1',
      exerciseId,
      position,
      notes: null,
      timedSets: [],
      sets: logged.includes(exerciseId) ? [loggedSet(`se-${exerciseId}`)] : [],
    })),
  };
}

const savedRoutine: SavedRoutine = {
  id: 'routine-1',
  name: 'Mi rutina',
  subtitle: '',
  exerciseNames: ['Press banca', 'Sentadilla trasera', 'Remo con barra'],
  level: 'beginner',
  goal: 'general',
  equipment: 'gym',
  createdAt: '2026-01-01T00:00:00.000Z',
};

const ZERO_SETS_MESSAGE =
  'Esta sesión no tiene series: no va a aparecer en Historial ni en la racha';

function lastAlertButtons(spy: jest.SpyInstance) {
  const call = spy.mock.calls.at(-1);
  return (call?.[2] ?? []) as { text: string; style?: string; onPress?: () => void }[];
}

describe('WorkoutScreen finish warning (S4)', () => {
  let alertSpy: jest.SpyInstance;

  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
    alertSpy = jest.spyOn(appAlert, 'alert');
    mockListAll.mockResolvedValue([
      exercise('ex-bench', 'Press de banca'),
      exercise('ex-squat', 'Sentadilla trasera'),
      exercise('ex-row', 'Remo con barra'),
    ]);
    mockListRoutines.mockResolvedValue([savedRoutine]);
    mockCompleteSession.mockResolvedValue(undefined);
    mockRecompute.mockResolvedValue(undefined);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  async function pressFinish() {
    await fireEvent.press(await screen.findByRole('button', { name: 'Terminar entrenamiento' }));
  }

  it('warns that a session with no sets will not show up, and finishes only on "Terminar igual"', async () => {
    mockGetActiveSession.mockResolvedValue(sessionWith(['ex-bench'], [], null));
    await render(<WorkoutScreen />);
    await pressFinish();

    await waitFor(() => expect(alertSpy).toHaveBeenCalledTimes(1));
    expect(alertSpy).toHaveBeenCalledWith(
      'Terminar entrenamiento',
      ZERO_SETS_MESSAGE,
      expect.any(Array),
    );
    const buttons = lastAlertButtons(alertSpy);
    expect(buttons.map((b) => b.text)).toEqual(['Volver a registrar', 'Terminar igual']);
    expect(mockCompleteSession).not.toHaveBeenCalled();
    expect(mockReplace).not.toHaveBeenCalled();

    // "Volver a registrar" keeps the session open on this screen.
    await act(async () => {
      buttons.find((b) => b.text === 'Volver a registrar')?.onPress?.();
    });
    expect(mockCompleteSession).not.toHaveBeenCalled();
    expect(mockReplace).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Terminar entrenamiento' })).toBeOnTheScreen();

    await act(async () => {
      buttons.find((b) => b.text === 'Terminar igual')?.onPress?.();
    });
    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith('/(tabs)'));
    expect(mockCompleteSession).toHaveBeenCalledWith('session-1');
    expect(mockRecompute).toHaveBeenCalledWith('session-1');
  });

  it('lists the routine exercises without a logged set, in routine order, including ones not in the session', async () => {
    // Press banca has a set; Sentadilla is in the session without one; Remo was never added.
    mockGetActiveSession.mockResolvedValue(
      sessionWith(['ex-bench', 'ex-squat'], ['ex-bench'], 'routine-1'),
    );
    await render(<WorkoutScreen />);
    await pressFinish();

    await waitFor(() => expect(alertSpy).toHaveBeenCalledTimes(1));
    expect(alertSpy).toHaveBeenCalledWith(
      'Terminar entrenamiento',
      'Te faltan series en:\n· Sentadilla trasera\n· Remo con barra',
      expect.any(Array),
    );
    const buttons = lastAlertButtons(alertSpy);
    expect(buttons.map((b) => b.text)).toEqual(['Volver a registrar', 'Terminar igual']);
    expect(mockCompleteSession).not.toHaveBeenCalled();

    await act(async () => {
      buttons.find((b) => b.text === 'Volver a registrar')?.onPress?.();
    });
    expect(mockCompleteSession).not.toHaveBeenCalled();
    expect(mockReplace).not.toHaveBeenCalled();

    await act(async () => {
      buttons.find((b) => b.text === 'Terminar igual')?.onPress?.();
    });
    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith('/(tabs)'));
    expect(mockCompleteSession).toHaveBeenCalledWith('session-1');
  });

  it('matches routine and catalogue names loosely and finds catalogue routines too', async () => {
    // `ppl-beg-push` is a catalogue template: "Press banca" matches the catalogue "Press de banca".
    mockListRoutines.mockResolvedValue([]);
    mockGetActiveSession.mockResolvedValue(sessionWith(['ex-bench'], ['ex-bench'], 'ppl-beg-push'));
    await render(<WorkoutScreen />);
    await pressFinish();

    await waitFor(() => expect(alertSpy).toHaveBeenCalledTimes(1));
    expect(alertSpy.mock.calls[0]?.[1]).toBe(
      'Te faltan series en:\n· Press inclinado con mancuernas\n· Elevaciones laterales\n· Extensión de tríceps en polea',
    );
    expect(alertSpy.mock.calls[0]?.[1]).not.toContain('· Press banca');
  });

  it('finishes straight away, with no alert, when every routine exercise has a set', async () => {
    mockGetActiveSession.mockResolvedValue(
      sessionWith(
        ['ex-bench', 'ex-squat', 'ex-row'],
        ['ex-bench', 'ex-squat', 'ex-row'],
        'routine-1',
      ),
    );
    await render(<WorkoutScreen />);
    await pressFinish();

    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith('/(tabs)'));
    expect(alertSpy).not.toHaveBeenCalled();
    expect(mockCompleteSession).toHaveBeenCalledWith('session-1');
  });

  it('finishes straight away when there is no routine and at least one set exists', async () => {
    mockGetActiveSession.mockResolvedValue(
      sessionWith(['ex-bench', 'ex-squat'], ['ex-bench'], null),
    );
    await render(<WorkoutScreen />);
    await pressFinish();

    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith('/(tabs)'));
    expect(alertSpy).not.toHaveBeenCalled();
    expect(mockListRoutines).not.toHaveBeenCalled();
  });

  it('finishes as before when the routine no longer exists or cannot be read', async () => {
    mockGetActiveSession.mockResolvedValue(
      sessionWith(['ex-bench'], ['ex-bench'], 'deleted-routine'),
    );
    await render(<WorkoutScreen />);
    await pressFinish();
    await waitFor(() => expect(mockReplace).toHaveBeenCalledTimes(1));
    expect(alertSpy).not.toHaveBeenCalled();

    mockListRoutines.mockRejectedValue(new Error('db closed'));
    await pressFinish();
    await waitFor(() => expect(mockReplace).toHaveBeenCalledTimes(2));
    expect(alertSpy).not.toHaveBeenCalled();
  });
});
