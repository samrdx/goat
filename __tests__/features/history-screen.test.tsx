import { fireEvent, render, screen, userEvent, waitFor } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';
import type { Exercise, PersonalRecord, WorkoutSession } from '@/domain/types';
import { HistoryScreen } from '@/features/history/history-screen';
import { floatingBarMetrics } from '@/ui/floating-bar';
import { color, size } from '@/ui/theme';

const mockPush = jest.fn();

jest.mock('expo-router', () => {
  const React = require('react');
  return {
    router: { push: (...args: unknown[]) => mockPush(...args) },
    useFocusEffect: (cb: () => undefined | (() => void)) => {
      React.useEffect(() => cb(), [cb]);
    },
  };
});

const mockListRecentSessions = jest.fn<Promise<WorkoutSession[]>, [number]>();
const mockListFinishedSessions = jest.fn<Promise<WorkoutSession[]>, [number]>();
const mockListOpenSessions = jest.fn<Promise<WorkoutSession[]>, [number]>();
const mockCountOpenSessions = jest.fn<Promise<number>, []>();
const mockDeleteSession = jest.fn<Promise<{ deleted: boolean }>, [string]>();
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
    getById: jest.fn(),
    listOpenSessions: mockListOpenSessions,
    countOpenSessions: mockCountOpenSessions,
    deleteSession: mockDeleteSession,
    closeAbandonedSessions: jest.fn(),
    startSession: jest.fn(),
    addExerciseToSession: jest.fn(),
    removeExerciseFromSession: jest.fn(),
    logSet: jest.fn(),
    deleteSet: jest.fn(),
    completeSession: jest.fn(),
    listRecentSessions: mockListRecentSessions,
    listFinishedSessions: mockListFinishedSessions,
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
    mockListOpenSessions.mockResolvedValue([]);
    mockListFinishedSessions.mockImplementation(async (limit: number) => {
      const rows = await mockListRecentSessions(limit);
      return rows.filter((row) => row.finishedAt !== null).slice(0, limit);
    });
    mockDeleteSession.mockResolvedValue({ deleted: true });
    // Default count: whatever the test made listOpenSessions return, read
    // without registering a call, so call-count assertions stay exact.
    mockCountOpenSessions.mockImplementation(async () => {
      const list = mockListOpenSessions.getMockImplementation();
      return list ? (await list(Number.MAX_SAFE_INTEGER)).length : 0;
    });
  });

  it('pads the content above the floating tab bar', async () => {
    mockListRecentSessions.mockResolvedValue([]);

    await render(
      <SafeAreaInsetsContext.Provider value={{ top: 0, left: 0, right: 0, bottom: 34 }}>
        <HistoryScreen />
      </SafeAreaInsetsContext.Provider>,
    );

    await screen.findByTestId('history-empty-state');
    const content = StyleSheet.flatten(
      screen.getByTestId('history-scroll').props.contentContainerStyle,
    );
    expect(content.paddingBottom).toBeGreaterThanOrEqual(floatingBarMetrics(34).contentInset);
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
        name: null,
        startedAt: '2026-03-10T10:00:00.000Z',
        finishedAt: '2026-03-10T10:45:00.000Z',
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
      name: /Sesión del .+, 1 ejercicio, 3 series, 1000 kg/,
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

  it('titles the entry with the session name when it has one', async () => {
    mockListFinishedSessions.mockResolvedValue([
      {
        id: 'session-named',
        name: 'Día de pecho',
        startedAt: '2026-03-10T10:00:00.000Z',
        finishedAt: '2026-03-10T11:00:00.000Z',
        notes: null,
        routineId: null,
        targetOverrides: {},
        exercises: [
          {
            id: 'se-named',
            sessionId: 'session-named',
            exerciseId: 'ex-1',
            position: 1,
            notes: null,
            timedSets: [],
            sets: [
              {
                id: 'set-named',
                sessionExerciseId: 'se-named',
                setNumber: 1,
                weightKg: 100,
                reps: 5,
                rir: null,
                isWarmup: false,
                completedAt: '2026-03-10T10:05:00.000Z',
              },
            ],
          },
        ],
      },
    ]);

    await render(<HistoryScreen />);

    const namedCard = await screen.findByTestId('history-session-card-session-named');
    expect(namedCard).toBeOnTheScreen();
    expect(screen.getByText('Día de pecho')).toBeOnTheScreen();
    expect(screen.queryByText(/^Sesión del \d/)).toBeNull();
    expect(namedCard).toHaveAccessibleName('Día de pecho, 1 ejercicio, 1 serie, 500 kg');
  });

  it('opens the full detail from the expanded panel', async () => {
    const user = userEvent.setup();
    await render(<HistoryScreen />);

    const card = await screen.findByRole('button', {
      name: /Sesión del .+, 1 ejercicio, 3 series, 1000 kg/,
    });
    await user.press(card);

    expect(await screen.findByTestId('history-session-detail-session-1')).toBeOnTheScreen();
    const detailButton = await screen.findByRole('button', { name: 'Ver detalle completo' });
    expect(detailButton).toHaveStyle({ minHeight: size.touchMin });

    await user.press(detailButton);

    expect(mockPush).toHaveBeenCalledWith('/session/session-1');
  });

  it('measures duration to the last logged set, not to the moment the session was closed', async () => {
    mockListRecentSessions.mockResolvedValue([
      {
        id: 'session-ghost',
        name: null,
        startedAt: '2026-03-10T10:00:00.000Z',
        // Closed four days later: the old rule reported 96 hours of training.
        finishedAt: '2026-03-14T10:00:00.000Z',
        notes: null,
        routineId: null,
        targetOverrides: {},
        exercises: [
          {
            id: 'se-1',
            sessionId: 'session-ghost',
            exerciseId: 'ex-bench',
            position: 0,
            notes: null,
            timedSets: [],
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
        name: null,
        startedAt: '2026-03-10T10:00:00.000Z',
        finishedAt: '2026-03-10T10:00:20.000Z',
        notes: null,
        routineId: null,
        targetOverrides: {},
        exercises: [
          {
            id: 'se-1',
            sessionId: 'session-short',
            exerciseId: 'ex-bench',
            position: 0,
            notes: null,
            timedSets: [],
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
        name: null,
        startedAt: '2026-03-10T10:00:00.000Z',
        finishedAt: '2026-03-10T10:01:00.000Z',
        notes: null,
        routineId: null,
        targetOverrides: {},
        exercises: [],
      },
    ]);

    await render(<HistoryScreen />);

    expect(await screen.findByTestId('history-empty-state')).toBeOnTheScreen();
    expect(screen.queryByTestId('history-session-card-session-empty')).not.toBeOnTheScreen();
  });
  describe('records', () => {
    function record(id: string, kind: PersonalRecord['kind'], value: number): PersonalRecord {
      return {
        id,
        exerciseId: 'ex-bench',
        kind,
        value,
        setId: `${id}-set`,
        achievedAt: '2026-03-10T10:10:00.000Z',
      };
    }

    it('opens the exercise detail when a record row is pressed', async () => {
      mockListRecentSessions.mockResolvedValue([]);
      mockListRecentPrs.mockResolvedValue([
        record('pr-weight', 'max_weight', 20),
        record('pr-1rm', 'best_1rm_estimate', 23.3),
        record('pr-reps', 'max_reps_at_weight', 12),
      ]);
      const user = userEvent.setup();

      await render(<HistoryScreen />);

      const row = await screen.findByRole('button', { name: 'Ver Press de banca, récord 20 kg' });
      expect(row).toHaveProp('testID', 'history-record-pr-weight');
      expect(row).toHaveStyle({ minHeight: size.touchMin });
      expect(
        screen.getByRole('button', { name: 'Ver Press de banca, récord 23.3 kg est.' }),
      ).toHaveProp('testID', 'history-record-pr-1rm');
      expect(screen.getByRole('button', { name: 'Ver Press de banca, récord 12 reps' })).toHaveProp(
        'testID',
        'history-record-pr-reps',
      );
      expect(mockPush).not.toHaveBeenCalled();

      await user.press(row);

      expect(mockPush).toHaveBeenCalledTimes(1);
      expect(mockPush).toHaveBeenCalledWith('/exercise/ex-bench');
    });
  });

  describe('open sessions', () => {
    function openSession(id: string, startedAt: string, setCount = 3): WorkoutSession {
      return {
        id,
        name: null,
        startedAt,
        finishedAt: null,
        notes: null,
        routineId: null,
        targetOverrides: {},
        exercises: [
          {
            id: `${id}-se`,
            sessionId: id,
            exerciseId: 'ex-bench',
            position: 0,
            notes: null,
            timedSets: [],
            sets: Array.from({ length: setCount }, (_, index) => ({
              id: `${id}-set-${index}`,
              sessionExerciseId: `${id}-se`,
              setNumber: index + 1,
              weightKg: 100,
              reps: 5,
              rir: null,
              isWarmup: false,
              completedAt: startedAt,
            })),
          },
        ],
      };
    }

    const finished: WorkoutSession = {
      id: 'session-done',
      name: null,
      startedAt: '2026-03-10T10:00:00.000Z',
      finishedAt: '2026-03-10T10:45:00.000Z',
      notes: null,
      routineId: null,
      targetOverrides: {},
      exercises: [
        {
          id: 'se-done',
          sessionId: 'session-done',
          exerciseId: 'ex-bench',
          position: 0,
          notes: null,
          timedSets: [],
          sets: [
            {
              id: 'set-done',
              sessionExerciseId: 'se-done',
              setNumber: 1,
              weightKg: 100,
              reps: 5,
              rir: null,
              isWarmup: false,
              completedAt: '2026-03-10T10:10:00.000Z',
            },
          ],
        },
      ],
    };

    it('lists the open sessions before the finished ones', async () => {
      mockListOpenSessions.mockResolvedValue([
        openSession('open-b', '2026-03-12T10:00:00.000Z'),
        openSession('open-a', '2026-03-11T10:00:00.000Z'),
      ]);
      mockListRecentSessions.mockResolvedValue([
        openSession('open-b', '2026-03-12T10:00:00.000Z'),
        openSession('open-a', '2026-03-11T10:00:00.000Z'),
        finished,
      ]);

      await render(<HistoryScreen />);

      await screen.findByTestId('history-open-sessions');
      const order = screen
        .getAllByTestId(/^history-open-session-(?!menu|time|elapsed)|^history-session-card-/)
        .map((node) => node.props.testID);
      expect(order).toEqual([
        'history-open-session-open-b',
        'history-open-session-open-a',
        'history-session-card-session-done',
      ]);
      expect(screen.getByRole('header', { name: 'En curso' })).toBeOnTheScreen();
    });

    it('does not list an open session twice nor count it as finished', async () => {
      mockListOpenSessions.mockResolvedValue([openSession('open-1', '2026-03-12T10:00:00.000Z')]);
      mockListRecentSessions.mockResolvedValue([
        openSession('open-1', '2026-03-12T10:00:00.000Z'),
        finished,
      ]);

      await render(<HistoryScreen />);

      await screen.findByTestId('history-open-sessions');
      expect(screen.getAllByTestId('history-open-session-open-1')).toHaveLength(1);
      expect(screen.queryByTestId('history-session-card-open-1')).toBeNull();
      expect(screen.getByTestId('history-summary')).toBeOnTheScreen();
      expect(screen.getByText('1')).toBeOnTheScreen();
    });

    it('shows every open session, not only the first five', async () => {
      const many = Array.from({ length: 7 }, (_, index) =>
        openSession(`open-${index + 1}`, `2026-03-1${index + 1}T10:00:00.000Z`),
      );
      mockListOpenSessions.mockResolvedValue(many);
      mockListRecentSessions.mockResolvedValue(many);

      await render(<HistoryScreen />);

      await screen.findByTestId('history-open-sessions');
      expect(screen.getAllByTestId(/^history-open-session-open-\d$/)).toHaveLength(7);
    });

    it('resumes the tapped open session by id', async () => {
      mockListOpenSessions.mockResolvedValue([
        openSession('open-b', '2026-03-12T10:00:00.000Z'),
        openSession('open-a', '2026-03-11T10:00:00.000Z', 1),
      ]);
      mockListRecentSessions.mockResolvedValue([]);
      const user = userEvent.setup();

      await render(<HistoryScreen />);

      expect(await screen.findByText('1 ejercicio · 1 serie')).toBeOnTheScreen();
      expect(screen.getByTestId('history-open-session-time-open-a')).toHaveTextContent(
        'Entrenamiento',
      );
      expect(screen.getByTestId('history-open-session-elapsed-open-a')).toHaveTextContent(
        /^Empezó .*\d{2}:\d{2} · lleva /,
      );
      expect(screen.getByTestId('history-open-session-elapsed-open-a')).toHaveStyle({
        fontVariant: ['tabular-nums'],
      });
      await user.press(screen.getByTestId('history-open-session-open-a'));

      expect(mockPush).toHaveBeenCalledWith('/workout/open-a');
    });

    it('is not an empty history while a session is open', async () => {
      mockListOpenSessions.mockResolvedValue([openSession('open-1', '2026-03-12T10:00:00.000Z')]);
      mockListRecentSessions.mockResolvedValue([openSession('open-1', '2026-03-12T10:00:00.000Z')]);

      await render(<HistoryScreen />);

      await screen.findByTestId('history-open-sessions');
      expect(screen.queryByTestId('history-empty-state')).toBeNull();
    });

    it('reads the finished sessions it shows, whatever is open', async () => {
      mockListOpenSessions.mockResolvedValue([
        openSession('open-1', '2026-03-12T10:00:00.000Z'),
        openSession('open-2', '2026-03-11T10:00:00.000Z'),
      ]);
      mockListFinishedSessions.mockResolvedValue([]);

      await render(<HistoryScreen />);

      await screen.findByTestId('history-open-sessions');
      expect(mockListFinishedSessions).toHaveBeenCalledWith(20);
      expect(mockListRecentSessions).not.toHaveBeenCalled();
    });

    it('deletes an open session only after the confirmation and reloads', async () => {
      mockListOpenSessions
        .mockResolvedValueOnce([openSession('open-1', '2026-03-12T10:00:00.000Z')])
        .mockResolvedValue([]);
      mockListRecentSessions.mockResolvedValue([]);
      const user = userEvent.setup();

      await render(<HistoryScreen />);

      await user.press(await screen.findByTestId('history-open-session-menu-open-1'));
      await user.press(screen.getByRole('button', { name: 'Eliminar entrenamiento' }));
      expect(
        screen.getByText('Se borra 1 ejercicio y 3 series. No se puede deshacer.'),
      ).toBeOnTheScreen();
      expect(mockDeleteSession).not.toHaveBeenCalled();

      await user.press(screen.getByRole('button', { name: 'Confirmar eliminación' }));

      expect(mockDeleteSession).toHaveBeenCalledWith('open-1');
      await waitFor(() => {
        expect(screen.queryByTestId('history-open-session-open-1')).toBeNull();
      });
      expect(screen.queryByTestId('history-open-sessions')).toBeNull();
    });
  });

  it('lists every open session, asking for exactly the count (S6)', async () => {
    mockCountOpenSessions.mockResolvedValue(130);
    mockListRecentSessions.mockResolvedValue([]);
    await render(<HistoryScreen />);

    await waitFor(() => {
      expect(mockListOpenSessions).toHaveBeenCalledWith(130);
    });
    expect(mockListOpenSessions).not.toHaveBeenCalledWith(100);
  });
});
