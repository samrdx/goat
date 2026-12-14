import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { Alert } from 'react-native';
import type { Exercise, WorkoutSession, WorkoutSet } from '@/domain/types';
import { cancelRestFinished, scheduleRestFinished } from '@/features/workout/rest-notifications';
import { WorkoutScreen } from '@/features/workout/workout-screen';
import { appAlert } from '@/ui/app-alert';
import { color } from '@/ui/theme';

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

const mockConfirmSetFeedback = jest.fn(() => Promise.resolve());
const mockRestFinishedFeedback = jest.fn(() => Promise.resolve());

jest.mock('@/features/workout/gym-feedback', () => ({
  confirmSetFeedback: () => mockConfirmSetFeedback(),
  restFinishedFeedback: () => mockRestFinishedFeedback(),
}));

const mockUseKeepAwake = jest.fn();
jest.mock('expo-keep-awake', () => ({
  useKeepAwake: () => mockUseKeepAwake(),
}));

const mockListAll = jest.fn<Promise<Exercise[]>, []>();
const mockGetActiveSession = jest.fn<Promise<WorkoutSession | null>, []>();
const mockGetById = jest.fn<Promise<WorkoutSession | null>, [string]>();
const mockSetSessionExerciseNote = jest.fn<Promise<void>, [string, string]>();
const mockGetLastSetsForExercise = jest.fn<Promise<WorkoutSet[]>, [string, number]>();
const mockLogSet = jest.fn();
const mockDeleteSet = jest.fn();
const mockUpdateSet = jest.fn();
const mockGetDefaultRestSeconds = jest.fn<Promise<number>, []>();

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
    getById: mockGetById,
    startSession: jest.fn(),
    addExerciseToSession: jest.fn(),
    removeExerciseFromSession: jest.fn(),
    setSessionExerciseNote: mockSetSessionExerciseNote,
    logSet: mockLogSet,
    deleteSet: mockDeleteSet,
    completeSession: jest.fn(),
    listRecentSessions: jest.fn(),
    getLastSetsForExercise: mockGetLastSetsForExercise,
    repeatSession: jest.fn(),
    updateSet: mockUpdateSet,
  },
  pr: {
    listByExercise: jest.fn(),
    listRecent: jest.fn(),
    recomputeForSession: jest.fn(),
  },
  settings: {
    getDefaultRestSeconds: mockGetDefaultRestSeconds,
    setDefaultRestSeconds: jest.fn(),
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
    jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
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
      name: null,
      startedAt: '2026-01-01T10:00:00.000Z',
      finishedAt: null,
      notes: null,
      routineId: null,
      targetOverrides: {},
      exercises: [
        {
          id: 'se-1',
          sessionId: 'session-1',
          exerciseId: 'ex-bench',
          position: 0,
          notes: null,
          timedSets: [],
          sets: [],
        },
      ],
    });
    mockGetDefaultRestSeconds.mockResolvedValue(90);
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
    jest.restoreAllMocks();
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

    mockGetActiveSession.mockResolvedValueOnce({
      id: 'session-1',
      name: null,
      startedAt: '2026-01-01T10:00:00.000Z',
      finishedAt: null,
      notes: null,
      routineId: null,
      targetOverrides: {},
      exercises: [
        {
          id: 'se-1',
          sessionId: 'session-1',
          exerciseId: 'ex-bench',
          position: 0,
          notes: null,
          timedSets: [],
          sets: [
            {
              id: 'logged-set-1',
              sessionExerciseId: 'se-1',
              setNumber: 1,
              weightKg: 80,
              reps: 8,
              rir: null,
              isWarmup: true,
              completedAt: '2026-01-01T10:05:00.000Z',
            },
          ],
        },
      ],
    });

    await fireEvent.press(screen.getByRole('checkbox', { name: 'Completar serie 1' }));

    await waitFor(() => {
      expect(mockLogSet).toHaveBeenCalledWith({
        sessionExerciseId: 'se-1',
        weightKg: 80,
        reps: 8,
        isWarmup: true,
      });
    });
    expect(mockUpdateSet).not.toHaveBeenCalled();

    // Next draft row (set 2) must start with warmup unchecked (Option A)
    const nextDraftWeight = await screen.findByRole('button', { name: 'Peso serie 2: 80 kg' });
    await fireEvent.press(nextDraftWeight);
    expect(
      screen.getByRole('switch', { name: 'Serie de calentamiento', checked: false }),
    ).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Listo' }));
  });

  it('corrects a completed set via ValueSheet calling updateSet with only changed fields, reloads the session, and does not call logSet', async () => {
    const completedSet: WorkoutSet = {
      id: 'set-1',
      sessionExerciseId: 'se-1',
      setNumber: 1,
      weightKg: 100,
      reps: 5,
      rir: null,
      isWarmup: false,
      completedAt: '2026-01-01T10:01:00.000Z',
    };

    mockGetActiveSession.mockResolvedValue({
      id: 'session-1',
      name: null,
      startedAt: '2026-01-01T10:00:00.000Z',
      finishedAt: null,
      notes: null,
      routineId: null,
      targetOverrides: {},
      exercises: [
        {
          id: 'se-1',
          sessionId: 'session-1',
          exerciseId: 'ex-bench',
          position: 0,
          notes: null,
          timedSets: [],
          sets: [completedSet],
        },
      ],
    });

    await render(<WorkoutScreen />);

    const completedWeightButton = await screen.findByRole('button', {
      name: 'Peso serie 1: 100 kg',
    });
    await fireEvent.press(completedWeightButton);

    expect(screen.getByRole('header', { name: 'Peso' })).toBeOnTheScreen();
    expect(
      screen.getByRole('switch', { name: 'Serie de calentamiento', checked: false }),
    ).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole('button', { name: 'Aumentar peso' }));

    const updatedAfterWeight: WorkoutSet = {
      ...completedSet,
      weightKg: 102.5,
    };
    mockUpdateSet.mockResolvedValueOnce(updatedAfterWeight);
    mockGetActiveSession.mockResolvedValue({
      id: 'session-1',
      name: null,
      startedAt: '2026-01-01T10:00:00.000Z',
      finishedAt: null,
      notes: null,
      routineId: null,
      targetOverrides: {},
      exercises: [
        {
          id: 'se-1',
          sessionId: 'session-1',
          exerciseId: 'ex-bench',
          position: 0,
          notes: null,
          timedSets: [],
          sets: [updatedAfterWeight],
        },
      ],
    });

    await fireEvent.press(screen.getByRole('button', { name: 'Listo' }));

    await waitFor(() => {
      expect(mockUpdateSet).toHaveBeenCalledWith('set-1', { weightKg: 102.5 });
    });
    expect(mockLogSet).not.toHaveBeenCalled();

    expect(await screen.findByRole('button', { name: 'Peso serie 1: 102.5 kg' })).toBeOnTheScreen();

    // Also verify editing reps + warmup sends only { reps, isWarmup }
    await fireEvent.press(screen.getByRole('button', { name: 'Repeticiones serie 1: 5 reps' }));
    expect(screen.getByRole('header', { name: 'Repeticiones' })).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole('button', { name: 'Aumentar repeticiones' }));
    await fireEvent.press(
      screen.getByRole('switch', { name: 'Serie de calentamiento', checked: false }),
    );

    const updatedAfterReps: WorkoutSet = {
      ...updatedAfterWeight,
      reps: 6,
      isWarmup: true,
    };
    mockUpdateSet.mockResolvedValueOnce(updatedAfterReps);
    mockGetActiveSession.mockResolvedValue({
      id: 'session-1',
      name: null,
      startedAt: '2026-01-01T10:00:00.000Z',
      finishedAt: null,
      notes: null,
      routineId: null,
      targetOverrides: {},
      exercises: [
        {
          id: 'se-1',
          sessionId: 'session-1',
          exerciseId: 'ex-bench',
          position: 0,
          notes: null,
          timedSets: [],
          sets: [updatedAfterReps],
        },
      ],
    });

    await fireEvent.press(screen.getByRole('button', { name: 'Listo' }));

    await waitFor(() => {
      expect(mockUpdateSet).toHaveBeenCalledWith('set-1', { reps: 6, isWarmup: true });
    });
    expect(
      await screen.findByRole('button', { name: 'Repeticiones serie 1: 6 reps' }),
    ).toBeOnTheScreen();
    expect(mockLogSet).not.toHaveBeenCalled();
  });

  it('closes ValueSheet, keeps previous row values, and does not call deleteSet or logSet when updateSet rejects', async () => {
    const completedSet: WorkoutSet = {
      id: 'set-1',
      sessionExerciseId: 'se-1',
      setNumber: 1,
      weightKg: 100,
      reps: 5,
      rir: null,
      isWarmup: false,
      completedAt: '2026-01-01T10:01:00.000Z',
    };

    mockGetActiveSession.mockResolvedValue({
      id: 'session-1',
      name: null,
      startedAt: '2026-01-01T10:00:00.000Z',
      finishedAt: null,
      notes: null,
      routineId: null,
      targetOverrides: {},
      exercises: [
        {
          id: 'se-1',
          sessionId: 'session-1',
          exerciseId: 'ex-bench',
          position: 0,
          notes: null,
          timedSets: [],
          sets: [completedSet],
        },
      ],
    });
    mockUpdateSet.mockRejectedValueOnce(new Error('DB write failed'));

    await render(<WorkoutScreen />);

    const completedWeightButton = await screen.findByRole('button', {
      name: 'Peso serie 1: 100 kg',
    });
    await fireEvent.press(completedWeightButton);
    await fireEvent.press(screen.getByRole('button', { name: 'Aumentar peso' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Listo' }));

    await waitFor(() => {
      expect(mockUpdateSet).toHaveBeenCalledWith('set-1', { weightKg: 102.5 });
    });

    expect(screen.queryByRole('button', { name: 'Listo' })).not.toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Peso serie 1: 100 kg' })).toBeOnTheScreen();
    expect(mockDeleteSet).not.toHaveBeenCalled();
    expect(mockLogSet).not.toHaveBeenCalled();
  });

  it('renders live elapsed header stats with tabular-nums, navigates via exercise detail button, and supports -15s rest adjustments', async () => {
    jest.setSystemTime(new Date('2026-01-01T10:02:05.000Z'));

    await render(<WorkoutScreen />);

    const headerStats = await screen.findByTestId('workout-header-stats');
    expect(headerStats).toHaveTextContent('02:05 · 0 series');
    expect(headerStats).toHaveStyle({
      color: color.ink,
      fontVariant: ['tabular-nums'],
    });

    const detailButton = screen.getByRole('button', { name: 'Ver historial de Press de banca' });
    expect(detailButton).toHaveProp('testID', 'workout-exercise-detail-ex-bench');
    await fireEvent.press(detailButton);
    expect(mockPush).toHaveBeenCalledWith('/exercise/ex-bench');

    // Confirm a set to start the 90s rest timer
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Completar serie 1' }));

    expect(
      await screen.findByRole('timer', { name: 'Tiempo restante de descanso: 01:30' }),
    ).toBeOnTheScreen();

    // Subtract 15s -> 75s remaining and reschedules notification
    await fireEvent.press(screen.getByRole('button', { name: 'Restar 15 segundos' }));

    await waitFor(() => {
      expect(scheduleRestFinished).toHaveBeenCalledWith(75);
    });
    expect(
      screen.getByRole('timer', { name: 'Tiempo restante de descanso: 01:15' }),
    ).toBeOnTheScreen();
    expect(cancelRestFinished).toHaveBeenCalled();
  });

  it('uses the configured rest duration for the deadline and the notification', async () => {
    mockGetDefaultRestSeconds.mockResolvedValue(120);

    await render(<WorkoutScreen />);

    await screen.findByRole('checkbox', { name: 'Completar serie 1' });
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Completar serie 1' }));

    expect(
      await screen.findByRole('timer', { name: 'Tiempo restante de descanso: 02:00' }),
    ).toBeOnTheScreen();
    await waitFor(() => {
      expect(scheduleRestFinished).toHaveBeenCalledWith(120);
    });
  });

  it('keeps the 90 second default when reading the setting fails', async () => {
    mockGetDefaultRestSeconds.mockRejectedValue(new Error('settings unavailable'));

    await render(<WorkoutScreen />);

    await screen.findByRole('checkbox', { name: 'Completar serie 1' });
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Completar serie 1' }));

    expect(
      await screen.findByRole('timer', { name: 'Tiempo restante de descanso: 01:30' }),
    ).toBeOnTheScreen();
    expect(scheduleRestFinished).toHaveBeenCalledWith(90);
  });

  it('calls confirmSetFeedback once after logSet resolves, works for warmup sets, and does not fire on mount', async () => {
    await render(<WorkoutScreen />);

    expect(mockConfirmSetFeedback).not.toHaveBeenCalled();
    expect(mockRestFinishedFeedback).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByRole('button', { name: 'Peso serie 1: 80 kg' }));
    const warmupSwitch = await screen.findByRole('switch', {
      name: 'Serie de calentamiento',
      checked: false,
    });
    await fireEvent.press(warmupSwitch);
    await fireEvent.press(screen.getByRole('button', { name: 'Listo' }));

    const checkbox = await screen.findByRole('checkbox', { name: 'Completar serie 1' });
    await fireEvent.press(checkbox);

    await waitFor(() => {
      expect(mockLogSet).toHaveBeenCalledWith({
        sessionExerciseId: 'se-1',
        weightKg: 80,
        reps: 8,
        isWarmup: true,
      });
    });
    expect(mockConfirmSetFeedback).toHaveBeenCalledTimes(1);
  });

  it('tells the lifter when logSet rejects, keeps the draft, and starts no rest or haptic', async () => {
    const appAlertSpy = jest.spyOn(appAlert, 'alert');
    mockLogSet.mockRejectedValueOnce(new Error('Write failure'));

    await render(<WorkoutScreen />);

    const checkbox = await screen.findByRole('checkbox', { name: 'Completar serie 1' });
    await fireEvent.press(checkbox);

    await waitFor(() => {
      expect(appAlertSpy).toHaveBeenCalledWith(
        'No se pudo guardar la serie',
        'Volvé a intentarlo.',
      );
    });
    expect(Alert.alert).toHaveBeenCalledWith('No se pudo guardar la serie', 'Volvé a intentarlo.');
    expect(mockConfirmSetFeedback).not.toHaveBeenCalled();
    expect(scheduleRestFinished).not.toHaveBeenCalled();
    // The draft keeps its values, so the lifter can simply press again.
    expect(screen.getByRole('button', { name: 'Peso serie 1: 80 kg' })).toBeOnTheScreen();
    expect(screen.getByText('Ant: 80 kg × 8')).toBeOnTheScreen();
  });

  it('asks for destructive confirmation before removing an exercise from the session', async () => {
    const appAlertSpy = jest.spyOn(appAlert, 'alert');

    await render(<WorkoutScreen />);

    const removeButton = await screen.findByRole('button', { name: 'Quitar Press de banca' });
    await fireEvent.press(removeButton);

    expect(appAlertSpy).toHaveBeenCalledWith(
      'Quitar ejercicio',
      'Se borran las series registradas de Press de banca. Las series ya guardadas en sesiones anteriores no se tocan.',
      expect.arrayContaining([
        expect.objectContaining({ text: 'Cancelar', style: 'cancel' }),
        expect.objectContaining({ text: 'Quitar', style: 'destructive' }),
      ]),
    );
    expect(mockRepositories.session.removeExerciseFromSession).not.toHaveBeenCalled();

    const buttons = appAlertSpy.mock.calls[0]?.[2];
    const destructive = buttons?.find((b) => b.style === 'destructive');
    await act(async () => {
      destructive?.onPress?.();
    });

    expect(mockRepositories.session.removeExerciseFromSession).toHaveBeenCalledWith('se-1');
  });

  it('calls restFinishedFeedback once when rest timer reaches zero from above, never on mount, and not twice for the same rest', async () => {
    jest.setSystemTime(new Date('2026-01-01T10:00:00.000Z'));

    await render(<WorkoutScreen />);

    expect(mockRestFinishedFeedback).not.toHaveBeenCalled();

    const checkbox = await screen.findByRole('checkbox', { name: 'Completar serie 1' });
    await fireEvent.press(checkbox);

    await screen.findByRole('timer', { name: 'Tiempo restante de descanso: 01:30' });
    expect(mockRestFinishedFeedback).not.toHaveBeenCalled();

    // Advance 45s: still resting
    await act(async () => {
      jest.advanceTimersByTime(45000);
    });
    expect(mockRestFinishedFeedback).not.toHaveBeenCalled();

    // Advance remaining 46s: rest finishes
    await act(async () => {
      jest.advanceTimersByTime(46000);
    });
    expect(mockRestFinishedFeedback).toHaveBeenCalledTimes(1);

    // Advance further: should not fire twice
    await act(async () => {
      jest.advanceTimersByTime(10000);
    });
    expect(mockRestFinishedFeedback).toHaveBeenCalledTimes(1);
  });

  it('activates keep-awake while a workout session is active', async () => {
    await render(<WorkoutScreen />);

    await screen.findByRole('header', { name: 'Entrenamiento' });
    expect(mockUseKeepAwake).toHaveBeenCalled();
  });

  it('keeps keep-awake inactive when there is no active session', async () => {
    mockGetActiveSession.mockResolvedValue(null);

    await render(<WorkoutScreen />);

    await screen.findByTestId('workout-no-session');
    expect(mockUseKeepAwake).not.toHaveBeenCalled();
  });
});

describe('WorkoutScreen exercise note', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.clearAllMocks();
    jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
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
    mockGetLastSetsForExercise.mockResolvedValue([]);
    mockGetDefaultRestSeconds.mockResolvedValue(90);
    mockGetActiveSession.mockResolvedValue({
      id: 'session-1',
      name: null,
      startedAt: '2026-01-01T10:00:00.000Z',
      finishedAt: null,
      notes: null,
      routineId: null,
      targetOverrides: {},
      exercises: [
        {
          id: 'se-1',
          sessionId: 'session-1',
          exerciseId: 'ex-bench',
          position: 0,
          notes: null,
          timedSets: [],
          sets: [],
        },
      ],
    });
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('pins an existing note under the exercise header', async () => {
    mockGetActiveSession.mockResolvedValue({
      id: 'session-1',
      name: null,
      startedAt: '2026-01-01T10:00:00.000Z',
      finishedAt: null,
      notes: null,
      routineId: null,
      targetOverrides: {},
      exercises: [
        {
          id: 'se-1',
          sessionId: 'session-1',
          exerciseId: 'ex-bench',
          position: 0,
          notes: 'Bajar despacio',
          timedSets: [],
          sets: [],
        },
      ],
    });

    await render(<WorkoutScreen />);

    expect(await screen.findByTestId('workout-note-se-1')).toHaveTextContent(
      'Nota: Bajar despacio',
    );
  });

  it('saves a note through the repository from the header button', async () => {
    await render(<WorkoutScreen />);

    const noteButton = await screen.findByTestId('workout-note-button-se-1');
    expect(noteButton).toHaveAccessibleName('Nota de Press de banca');

    await fireEvent.press(noteButton);
    expect(await screen.findByTestId('exercise-note-sheet')).toBeOnTheScreen();

    const noteInput = screen.getByLabelText('Nota del ejercicio');
    await fireEvent.changeText(noteInput, 'Agarrar más ancho');
    expect(noteInput).toHaveProp('value', 'Agarrar más ancho');
    await fireEvent.press(screen.getByRole('button', { name: 'Guardar nota' }));

    await waitFor(() =>
      expect(mockSetSessionExerciseNote).toHaveBeenCalledWith('se-1', 'Agarrar más ancho'),
    );
  });

  it('never reaches the repository when cancelled', async () => {
    await render(<WorkoutScreen />);

    await fireEvent.press(await screen.findByTestId('workout-note-button-se-1'));
    await fireEvent.press(screen.getByRole('button', { name: 'Cancelar' }));

    expect(mockSetSessionExerciseNote).not.toHaveBeenCalled();
  });
});

describe('WorkoutScreen with a session id (S7)', () => {
  const secondSession: WorkoutSession = {
    id: 'session-2',
    name: null,
    startedAt: '2026-01-01T09:00:00.000Z',
    finishedAt: null,
    notes: null,
    routineId: null,
    targetOverrides: {},
    exercises: [
      {
        id: 'se-2',
        sessionId: 'session-2',
        exerciseId: 'ex-squat',
        position: 1,
        notes: null,
        timedSets: [],
        sets: [],
      },
    ],
  };

  beforeEach(() => {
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
      {
        id: 'ex-squat',
        name: 'Sentadilla',
        primaryMuscle: 'quads',
        equipment: 'barbell',
        isCustom: false,
        createdAt: '2026-01-01T00:00:00.000Z',
      },
    ]);
    mockGetActiveSession.mockResolvedValue({
      id: 'session-1',
      name: null,
      startedAt: '2026-01-01T10:00:00.000Z',
      finishedAt: null,
      notes: null,
      routineId: null,
      targetOverrides: {},
      exercises: [
        {
          id: 'se-1',
          sessionId: 'session-1',
          exerciseId: 'ex-bench',
          position: 1,
          notes: null,
          timedSets: [],
          sets: [],
        },
      ],
    });
    mockGetDefaultRestSeconds.mockResolvedValue(90);
    mockGetLastSetsForExercise.mockResolvedValue([]);
  });

  it('opens the session of its id, not the newest open one', async () => {
    mockGetById.mockResolvedValue(secondSession);

    await render(<WorkoutScreen sessionId="session-2" />);

    expect(await screen.findByRole('button', { name: 'Ver Sentadilla' })).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Ver Press de banca' })).toBeNull();
    expect(mockGetById).toHaveBeenCalledWith('session-2');
    expect(mockGetActiveSession).not.toHaveBeenCalled();
  });

  it('opens the exercise picker for that same session', async () => {
    mockGetById.mockResolvedValue(secondSession);

    await render(<WorkoutScreen sessionId="session-2" />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Agregar ejercicio' }));

    expect(mockPush).toHaveBeenCalledWith('/exercise-picker?sessionId=session-2');
  });

  it('shows the empty state for a finished session', async () => {
    mockGetById.mockResolvedValue({ ...secondSession, finishedAt: '2026-01-01T10:00:00.000Z' });

    await render(<WorkoutScreen sessionId="session-2" />);

    expect(await screen.findByTestId('workout-no-session')).toBeOnTheScreen();
    expect(mockGetActiveSession).not.toHaveBeenCalled();
  });

  it('shows the empty state for an unknown id', async () => {
    mockGetById.mockResolvedValue(null);

    await render(<WorkoutScreen sessionId="session-missing" />);

    expect(await screen.findByTestId('workout-no-session')).toBeOnTheScreen();
  });
});
