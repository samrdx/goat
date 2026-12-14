import { act, render, screen, userEvent, waitFor, within } from '@testing-library/react-native';
import { Alert, StyleSheet } from 'react-native';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';
import type { SavedRoutine } from '@/domain/routine';
import type { Exercise, WorkoutSession } from '@/domain/types';
import { floatingBarMetrics } from '@/ui/floating-bar';
import { color, size, space } from '@/ui/theme';
import TodayScreen from '../../app/(tabs)/index';

const mockPush = jest.fn();
const mockNavigate = jest.fn();

jest.mock('expo-router', () => {
  const React = require('react');
  return {
    router: {
      push: (...args: unknown[]) => mockPush(...args),
      navigate: (...args: unknown[]) => mockNavigate(...args),
    },
    useFocusEffect: (cb: () => (() => void) | undefined) => {
      React.useEffect(() => cb(), [cb]);
    },
  };
});

const mockListOpenSessions = jest.fn<Promise<WorkoutSession[]>, [number]>();
const mockCountOpenSessions = jest.fn<Promise<number>, []>();
const mockListRecentSessions = jest.fn<Promise<WorkoutSession[]>, [number]>();
const mockListFinishedSessions = jest.fn<Promise<WorkoutSession[]>, [number]>();
const mockListSessionsStartedBetween = jest.fn<Promise<WorkoutSession[]>, [string, string]>();
const mockListRoutines = jest.fn<Promise<SavedRoutine[]>, []>();
const mockListAllExercises = jest.fn<Promise<Exercise[]>, []>();
const mockStartSession = jest.fn<Promise<WorkoutSession>, []>();
const mockRepeatSession = jest.fn<Promise<WorkoutSession>, [string]>();
const mockDeleteSession = jest.fn<Promise<{ deleted: boolean }>, [string]>();
const mockRenameSession = jest.fn<Promise<void>, [string, string]>();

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
    renameSession: mockRenameSession,
    startSession: mockStartSession,
    addExerciseToSession: jest.fn(),
    removeExerciseFromSession: jest.fn(),
    logSet: jest.fn(),
    deleteSet: jest.fn(),
    completeSession: jest.fn(),
    listRecentSessions: mockListRecentSessions,
    listFinishedSessions: mockListFinishedSessions,
    listSessionsStartedBetween: mockListSessionsStartedBetween,
    setRoutine: jest.fn(),
    getLastSetsForExercise: jest.fn(),
    repeatSession: mockRepeatSession,
    updateSet: jest.fn(),
    closeAbandonedSessions: jest.fn(),
  },
  routine: {
    list: mockListRoutines,
    save: jest.fn(),
    remove: jest.fn(),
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

interface SessionShape {
  name?: string;
  startedAt?: string;
  finishedAt?: string | null;
  routineId?: string | null;
  /** One entry per exercise: the working sets `[weightKg, reps]` of that exercise. */
  exercises?: [number, number][][];
}

function session(id: string, shape: SessionShape = {}): WorkoutSession {
  const startedAt = shape.startedAt ?? '2026-10-24T10:00:00.000Z';
  return {
    id,
    name: shape.name ?? null,
    startedAt,
    finishedAt: shape.finishedAt ?? null,
    notes: null,
    routineId: shape.routineId ?? null,
    targetOverrides: {},
    exercises: (shape.exercises ?? []).map((sets, exerciseIndex) => ({
      id: `${id}-se-${exerciseIndex}`,
      sessionId: id,
      exerciseId: `ex-${exerciseIndex}`,
      position: exerciseIndex,
      notes: null,
      timedSets: [],
      sets: sets.map(([weightKg, reps], setIndex) => ({
        id: `${id}-set-${exerciseIndex}-${setIndex}`,
        sessionExerciseId: `${id}-se-${exerciseIndex}`,
        setNumber: setIndex + 1,
        weightKg,
        reps,
        rir: null,
        isWarmup: false,
        completedAt: new Date(Date.parse(startedAt) + (setIndex + 1) * 5 * 60_000).toISOString(),
      })),
    })),
  };
}

/** Two exercises, three sets, 1600 kg of volume. */
const threeSets: [number, number][][] = [
  [
    [100, 5],
    [100, 5],
  ],
  [[60, 10]],
];

function openSessions(count: number): WorkoutSession[] {
  return Array.from({ length: count }, (_, index) =>
    session(`open-${index + 1}`, { exercises: threeSets }),
  );
}

type User = ReturnType<typeof userEvent.setup>;

/** Hoy's wide button opens the «Arrancá» tray; the tray then offers every way to start. */
async function openTray(user: User) {
  await user.press(await screen.findByTestId('home-start-session'));
  return screen.getByTestId('start-tray');
}

describe('TodayScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockListOpenSessions.mockResolvedValue([]);
    mockListRecentSessions.mockResolvedValue([]);
    mockListSessionsStartedBetween.mockResolvedValue([]);
    mockListRoutines.mockResolvedValue([]);
    mockListAllExercises.mockResolvedValue([]);
    mockListFinishedSessions.mockImplementation(async (limit: number) => {
      const rows = await mockListRecentSessions(limit);
      return rows.filter((row) => row.finishedAt !== null).slice(0, limit);
    });
    // Default count: whatever the test made listOpenSessions return, read
    // without registering a call, so call-count assertions stay exact.
    mockCountOpenSessions.mockImplementation(async () => {
      const list = mockListOpenSessions.getMockImplementation();
      return list ? (await list(Number.MAX_SAFE_INTEGER)).length : 0;
    });
    mockStartSession.mockResolvedValue(session('ses-new'));
    mockRepeatSession.mockResolvedValue(session('ses-repeat'));
    mockDeleteSession.mockResolvedValue({ deleted: true });
    jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('primary action', () => {
    it('starts a new session from Empezar when nothing is open', async () => {
      const user = userEvent.setup();
      await render(<TodayScreen />);

      await openTray(user);
      await user.press(screen.getByRole('button', { name: 'Empezar entrenamiento' }));

      expect(mockStartSession).toHaveBeenCalledTimes(1);
      expect(mockPush).toHaveBeenCalledWith('/workout/ses-new');
    });

    it('keeps Empezar as the only primary action while sessions are open', async () => {
      mockListOpenSessions.mockResolvedValue(openSessions(2));
      const user = userEvent.setup();
      await render(<TodayScreen />);

      await screen.findByTestId('today-open-sessions');
      expect(screen.queryByRole('button', { name: 'Continuar entrenamiento' })).toBeNull();

      await openTray(user);
      await user.press(screen.getByRole('button', { name: 'Empezar entrenamiento' }));

      expect(mockStartSession).toHaveBeenCalledTimes(1);
      expect(mockPush).toHaveBeenCalledWith('/workout/ses-new');
    });
  });

  describe('En curso', () => {
    it('does not exist when no session is open', async () => {
      await render(<TodayScreen />);

      await screen.findByRole('button', { name: 'Empezar entrenamiento' });
      expect(screen.queryByTestId('today-open-sessions')).toBeNull();
      expect(screen.queryByText('En curso')).toBeNull();
    });

    it('lists each open session with its title, start + elapsed, exercise count and set count', async () => {
      mockListOpenSessions.mockResolvedValue([
        session('open-b', { exercises: threeSets }),
        session('open-a', { exercises: [[[80, 8]]] }),
      ]);
      await render(<TodayScreen />);

      expect(await screen.findByRole('header', { name: 'En curso' })).toBeOnTheScreen();

      const rowB = screen.getByTestId('today-open-session-open-b');
      expect(within(rowB).getByTestId('today-open-session-time-open-b')).toHaveTextContent(
        'Entrenamiento',
      );
      expect(within(rowB).getByTestId('today-open-session-elapsed-open-b')).toHaveTextContent(
        /^Empezó .*\d{2}:\d{2} · lleva /,
      );
      expect(within(rowB).getByText('2 ejercicios · 3 series')).toBeOnTheScreen();

      const rowA = screen.getByTestId('today-open-session-open-a');
      expect(within(rowA).getByText('1 ejercicio · 1 serie')).toBeOnTheScreen();
    });

    it('renders its numbers with tabular-nums', async () => {
      mockListOpenSessions.mockResolvedValue([session('open-1', { exercises: threeSets })]);
      await render(<TodayScreen />);

      expect(await screen.findByText('2 ejercicios · 3 series')).toHaveStyle({
        fontVariant: ['tabular-nums'],
      });
      expect(screen.getByTestId('today-open-session-time-open-1')).toHaveStyle({
        fontVariant: ['tabular-nums'],
      });
      expect(screen.getByTestId('today-open-session-elapsed-open-1')).toHaveStyle({
        fontVariant: ['tabular-nums'],
      });
    });

    it('opens the tapped session by id', async () => {
      mockListOpenSessions.mockResolvedValue(openSessions(2));
      const user = userEvent.setup();
      await render(<TodayScreen />);

      await user.press(await screen.findByTestId('today-open-session-open-2'));

      expect(mockPush).toHaveBeenCalledTimes(1);
      expect(mockPush).toHaveBeenCalledWith('/workout/open-2');
    });

    it('shows five open sessions without a Ver todas row', async () => {
      mockListOpenSessions.mockResolvedValue(openSessions(5));
      await render(<TodayScreen />);

      await screen.findByTestId('today-open-sessions');
      expect(screen.getAllByTestId(/^today-open-session-open-\d$/)).toHaveLength(5);
      expect(screen.queryByTestId('today-open-sessions-all')).toBeNull();
    });

    it('counts every open session for Ver todas and reads only the five it shows (S6)', async () => {
      mockCountOpenSessions.mockResolvedValue(130);
      mockListOpenSessions.mockResolvedValue(openSessions(5));
      await render(<TodayScreen />);

      expect(await screen.findByRole('button', { name: 'Ver todas (130)' })).toBeOnTheScreen();
      expect(mockListOpenSessions).toHaveBeenCalledWith(5);
      expect(mockListOpenSessions).not.toHaveBeenCalledWith(100);
    });

    it('caps the block at five rows and leads to Historial with the real total', async () => {
      mockListOpenSessions.mockResolvedValue(openSessions(7));
      const user = userEvent.setup();
      await render(<TodayScreen />);

      await screen.findByTestId('today-open-sessions');
      expect(screen.getAllByTestId(/^today-open-session-open-\d$/)).toHaveLength(5);
      expect(screen.queryByTestId('today-open-session-open-6')).toBeNull();

      await user.press(screen.getByRole('button', { name: 'Ver todas (7)' }));

      expect(mockNavigate).toHaveBeenCalledWith('/history');
      expect(mockStartSession).not.toHaveBeenCalled();
    });
  });

  describe('deleting an open session', () => {
    it('gives every row a 56dp ⋯ control', async () => {
      mockListOpenSessions.mockResolvedValue(openSessions(1));
      await render(<TodayScreen />);

      const menu = await screen.findByTestId('today-open-session-menu-open-1');
      expect(menu).toHaveStyle({ width: size.touchMin, height: size.touchMin });
      expect(menu).toHaveAccessibleName(/^Opciones del entrenamiento de las \d{2}:\d{2}$/);
    });

    it('asks first and only deletes after the confirmation, with the real numbers', async () => {
      mockListOpenSessions.mockResolvedValue([session('open-1', { exercises: threeSets })]);
      const user = userEvent.setup();
      await render(<TodayScreen />);

      await user.press(await screen.findByTestId('today-open-session-menu-open-1'));
      await user.press(screen.getByRole('button', { name: 'Eliminar entrenamiento' }));

      expect(
        screen.getByText('Se borran 2 ejercicios y 3 series. No se puede deshacer.'),
      ).toBeOnTheScreen();
      expect(mockDeleteSession).not.toHaveBeenCalled();

      await user.press(screen.getByRole('button', { name: 'Confirmar eliminación' }));

      expect(mockDeleteSession).toHaveBeenCalledTimes(1);
      expect(mockDeleteSession).toHaveBeenCalledWith('open-1');
    });

    it('reloads both lists after deleting', async () => {
      mockListOpenSessions
        .mockResolvedValueOnce(openSessions(2))
        .mockResolvedValue([session('open-2', { exercises: threeSets })]);
      const user = userEvent.setup();
      await render(<TodayScreen />);

      await user.press(await screen.findByTestId('today-open-session-menu-open-1'));
      await user.press(screen.getByRole('button', { name: 'Eliminar entrenamiento' }));
      await user.press(screen.getByRole('button', { name: 'Confirmar eliminación' }));

      await waitFor(() => {
        expect(screen.queryByTestId('today-open-session-open-1')).toBeNull();
      });
      expect(screen.getByTestId('today-open-session-open-2')).toBeOnTheScreen();
      expect(mockListOpenSessions).toHaveBeenCalledTimes(2);
      expect(mockListRecentSessions).toHaveBeenCalledTimes(2);
      expect(screen.queryByRole('button', { name: 'Confirmar eliminación' })).toBeNull();
    });

    it('deletes nothing when the lifter cancels the confirmation', async () => {
      mockListOpenSessions.mockResolvedValue(openSessions(1));
      const user = userEvent.setup();
      await render(<TodayScreen />);

      await user.press(await screen.findByTestId('today-open-session-menu-open-1'));
      await user.press(screen.getByRole('button', { name: 'Eliminar entrenamiento' }));
      await user.press(screen.getByRole('button', { name: 'Cancelar' }));

      expect(mockDeleteSession).not.toHaveBeenCalled();
      expect(screen.queryByRole('button', { name: 'Confirmar eliminación' })).toBeNull();
      expect(screen.getByTestId('today-open-session-open-1')).toBeOnTheScreen();
    });

    it('deletes nothing when the sheet is closed from its backdrop', async () => {
      mockListOpenSessions.mockResolvedValue(openSessions(1));
      const user = userEvent.setup();
      await render(<TodayScreen />);

      await user.press(await screen.findByTestId('today-open-session-menu-open-1'));
      await user.press(screen.getByTestId('delete-session-sheet-backdrop'));

      expect(mockDeleteSession).not.toHaveBeenCalled();
      expect(screen.queryByRole('button', { name: 'Eliminar entrenamiento' })).toBeNull();
    });

    it('deletes the session of the tapped row, not another open one', async () => {
      mockListOpenSessions.mockResolvedValue(openSessions(3));
      const user = userEvent.setup();
      await render(<TodayScreen />);

      await user.press(await screen.findByTestId('today-open-session-menu-open-3'));
      await user.press(screen.getByRole('button', { name: 'Eliminar entrenamiento' }));
      await user.press(screen.getByRole('button', { name: 'Confirmar eliminación' }));

      expect(mockDeleteSession).toHaveBeenCalledWith('open-3');
      expect(mockDeleteSession).toHaveBeenCalledTimes(1);
    });
  });

  describe('renaming an open session', () => {
    it('shows the name on the row when the session has one', async () => {
      mockListOpenSessions.mockResolvedValue([
        session('open-1', { name: 'Día de pecho', exercises: threeSets }),
      ]);
      await render(<TodayScreen />);

      expect(await screen.findByText('Día de pecho')).toBeOnTheScreen();
      expect(screen.queryByText('Entrenamiento')).toBeNull();
      expect(screen.getByTestId('today-open-session-elapsed-open-1')).toHaveTextContent(
        /^Empezó .*\d{2}:\d{2} · lleva /,
      );
    });

    it('renames through the repository from the row menu', async () => {
      mockListOpenSessions.mockResolvedValue([session('open-1', { exercises: threeSets })]);
      const user = userEvent.setup();
      await render(<TodayScreen />);

      await user.press(await screen.findByTestId('today-open-session-menu-open-1'));
      await user.press(screen.getByRole('button', { name: 'Renombrar entrenamiento' }));

      const input = screen.getByLabelText('Nombre del entrenamiento');
      expect(input).toHaveProp('value', '');

      await user.type(input, 'Pierna y empuje');
      await user.press(screen.getByRole('button', { name: 'Guardar nombre' }));

      await waitFor(() =>
        expect(mockRenameSession).toHaveBeenCalledWith('open-1', 'Pierna y empuje'),
      );
    });

    it('pre-fills an existing name in the dialog', async () => {
      mockListOpenSessions.mockResolvedValue([
        session('open-1', { name: 'Día de pecho', exercises: threeSets }),
      ]);
      const user = userEvent.setup();
      await render(<TodayScreen />);

      await user.press(await screen.findByTestId('today-open-session-menu-open-1'));
      await user.press(screen.getByRole('button', { name: 'Renombrar entrenamiento' }));

      // The name titles both the row and the sheet; the input pre-fills from it.
      expect(screen.getAllByText('Día de pecho')).toHaveLength(2);
      expect(screen.getByLabelText('Nombre del entrenamiento')).toHaveProp('value', 'Día de pecho');
    });

    it('cancel never reaches the repository', async () => {
      mockListOpenSessions.mockResolvedValue([session('open-1', { exercises: threeSets })]);
      const user = userEvent.setup();
      await render(<TodayScreen />);

      await user.press(await screen.findByTestId('today-open-session-menu-open-1'));
      await user.press(screen.getByRole('button', { name: 'Renombrar entrenamiento' }));
      await user.press(screen.getByRole('button', { name: 'Cancelar' }));

      expect(mockRenameSession).not.toHaveBeenCalled();
    });
  });

  describe('failures and double presses', () => {
    async function confirmDeleteOf(id: string) {
      const user = userEvent.setup();
      await user.press(await screen.findByTestId(`today-open-session-menu-${id}`));
      await user.press(screen.getByRole('button', { name: 'Eliminar entrenamiento' }));
      await user.press(screen.getByRole('button', { name: 'Confirmar eliminación' }));
    }

    it('tells the lifter when deleting fails and still reloads the lists', async () => {
      mockListOpenSessions.mockResolvedValue(openSessions(1));
      mockDeleteSession.mockRejectedValue(new Error('db'));
      await render(<TodayScreen />);

      await confirmDeleteOf('open-1');

      await waitFor(() => {
        expect(Alert.alert).toHaveBeenCalledWith(
          'No se pudo eliminar el entrenamiento',
          'Volvé a intentarlo.',
        );
      });
      expect(Alert.alert).toHaveBeenCalledTimes(1);
      await waitFor(() => {
        expect(mockListOpenSessions).toHaveBeenCalledTimes(2);
      });
      expect(screen.getByTestId('today-open-session-open-1')).toBeOnTheScreen();
    });

    it('shows no alert when deleting succeeds', async () => {
      mockListOpenSessions.mockResolvedValue(openSessions(1));
      await render(<TodayScreen />);

      await confirmDeleteOf('open-1');

      await waitFor(() => {
        expect(mockListOpenSessions).toHaveBeenCalledTimes(2);
      });
      expect(Alert.alert).not.toHaveBeenCalled();
    });

    it('starts a single session when Empezar is pressed twice in the same frame', async () => {
      let resolveStart: (value: WorkoutSession) => void = () => undefined;
      mockStartSession.mockReturnValue(
        new Promise<WorkoutSession>((resolve) => {
          resolveStart = resolve;
        }),
      );
      await render(<TodayScreen />);
      await openTray(userEvent.setup());
      const start = screen.getByRole('button', { name: 'Empezar entrenamiento' });

      // Both presses land before React re-renders: only a ref can tell them apart.
      await act(async () => {
        start.props.onClick({});
        start.props.onClick({});
      });
      resolveStart(session('ses-new'));

      await waitFor(() => {
        expect(mockPush).toHaveBeenCalledWith('/workout/ses-new');
      });
      expect(mockStartSession).toHaveBeenCalledTimes(1);
      expect(mockPush).toHaveBeenCalledTimes(1);
    });
  });

  describe('Recientes', () => {
    const recents = [
      session('fin-1', {
        startedAt: '2026-10-20T10:00:00.000Z',
        finishedAt: '2026-10-20T11:30:00.000Z',
        exercises: threeSets,
      }),
      session('fin-2', {
        startedAt: '2026-10-18T10:00:00.000Z',
        finishedAt: '2026-10-18T11:00:00.000Z',
        exercises: [[[50, 10]]],
      }),
    ];

    it('lists finished sessions with date, duration, sets and volume', async () => {
      mockListRecentSessions.mockResolvedValue(recents);
      await render(<TodayScreen />);

      expect(await screen.findByRole('header', { name: 'Recientes' })).toBeOnTheScreen();

      const row = screen.getByTestId('today-recent-session-fin-1');
      // 3 sets 5 min apart: the last one lands 10 min after the start.
      expect(within(row).getByText('10 min')).toBeOnTheScreen();
      expect(within(row).getByText('3 series · 1600 kg')).toBeOnTheScreen();
      expect(within(row).getByTestId('today-recent-session-date-fin-1')).toBeOnTheScreen();
      expect(within(row).getByText('3 series · 1600 kg')).toHaveStyle({
        fontVariant: ['tabular-nums'],
      });
      expect(
        within(screen.getByTestId('today-recent-session-fin-2')).getByText('1 serie · 500 kg'),
      ).toBeOnTheScreen();
    });

    it('opens the detail of the tapped session', async () => {
      mockListRecentSessions.mockResolvedValue(recents);
      const user = userEvent.setup();
      await render(<TodayScreen />);

      await user.press(await screen.findByTestId('today-recent-session-fin-2'));

      expect(mockPush).toHaveBeenCalledTimes(1);
      expect(mockPush).toHaveBeenCalledWith('/session/fin-2');
    });

    describe('renaming a finished session from Recientes (S5)', () => {
      const named = session('fin-3', {
        name: 'Pierna completa',
        startedAt: '2026-10-17T10:00:00.000Z',
        finishedAt: '2026-10-17T11:00:00.000Z',
        exercises: threeSets,
      });

      it('gives each recent row a 56dp ⋯ control with a Spanish label', async () => {
        mockListRecentSessions.mockResolvedValue([...recents, named]);
        await render(<TodayScreen />);

        const menu = await screen.findByTestId('today-recent-session-menu-fin-1');
        expect(menu).toHaveStyle({ width: size.touchMin, height: size.touchMin });
        expect(menu).toHaveAccessibleName(/^Opciones de Sesión del /);
        expect(screen.getByTestId('today-recent-session-menu-fin-3')).toHaveAccessibleName(
          'Opciones de Pierna completa',
        );
      });

      it('renames through the repository and Recientes shows the new name', async () => {
        mockListRecentSessions
          .mockResolvedValueOnce(recents)
          .mockResolvedValue([
            recents[0] as WorkoutSession,
            { ...(recents[1] as WorkoutSession), name: 'Pierna y empuje' },
          ]);
        const user = userEvent.setup();
        await render(<TodayScreen />);

        await user.press(await screen.findByTestId('today-recent-session-menu-fin-2'));
        await user.press(screen.getByRole('button', { name: 'Renombrar entrenamiento' }));
        const input = screen.getByLabelText('Nombre del entrenamiento');
        expect(input).toHaveProp('value', '');
        await user.type(input, 'Pierna y empuje');
        await user.press(screen.getByRole('button', { name: 'Guardar nombre' }));

        await waitFor(() => {
          expect(mockRenameSession).toHaveBeenCalledWith('fin-2', 'Pierna y empuje');
        });
        expect(mockRenameSession).toHaveBeenCalledTimes(1);
        await waitFor(() => {
          expect(screen.getByTestId('today-recent-session-date-fin-2')).toHaveTextContent(
            'Pierna y empuje',
          );
        });
        expect(screen.queryByTestId('delete-session-sheet')).toBeNull();
        expect(mockPush).not.toHaveBeenCalled();
      });

      it('pre-fills an existing name and leaves other rows alone', async () => {
        mockListRecentSessions.mockResolvedValue([...recents, named]);
        const user = userEvent.setup();
        await render(<TodayScreen />);

        await user.press(await screen.findByTestId('today-recent-session-menu-fin-3'));
        await user.press(screen.getByRole('button', { name: 'Renombrar entrenamiento' }));
        const input = screen.getByLabelText('Nombre del entrenamiento');
        expect(input).toHaveProp('value', 'Pierna completa');
        await user.clear(input);
        await user.press(screen.getByRole('button', { name: 'Guardar nombre' }));

        // The repository trims and clears a blank name back to the date fallback.
        await waitFor(() => {
          expect(mockRenameSession).toHaveBeenCalledWith('fin-3', '');
        });
        expect(mockRenameSession).toHaveBeenCalledTimes(1);
      });

      it('renames nothing when the lifter cancels', async () => {
        mockListRecentSessions.mockResolvedValue(recents);
        const user = userEvent.setup();
        await render(<TodayScreen />);

        await user.press(await screen.findByTestId('today-recent-session-menu-fin-1'));
        await user.press(screen.getByRole('button', { name: 'Renombrar entrenamiento' }));
        await user.type(screen.getByLabelText('Nombre del entrenamiento'), 'Otro');
        await user.press(screen.getByRole('button', { name: 'Cancelar' }));

        expect(mockRenameSession).not.toHaveBeenCalled();
        expect(screen.queryByTestId('delete-session-sheet')).toBeNull();
      });

      it('tells the lifter when the rename fails', async () => {
        mockListRecentSessions.mockResolvedValue(recents);
        mockRenameSession.mockRejectedValueOnce(new Error('db closed'));
        const user = userEvent.setup();
        await render(<TodayScreen />);

        await user.press(await screen.findByTestId('today-recent-session-menu-fin-1'));
        await user.press(screen.getByRole('button', { name: 'Renombrar entrenamiento' }));
        await user.type(screen.getByLabelText('Nombre del entrenamiento'), 'Otro');
        await user.press(screen.getByRole('button', { name: 'Guardar nombre' }));

        await waitFor(() => {
          expect(Alert.alert).toHaveBeenCalledWith(
            'No se pudo renombrar el entrenamiento',
            'Volvé a intentarlo.',
          );
        });
      });
    });

    it('shows only the five newest finished sessions, skipping the open ones', async () => {
      mockListOpenSessions.mockResolvedValue([session('open-1', { exercises: threeSets })]);
      mockListRecentSessions.mockResolvedValue([
        session('open-1', { exercises: threeSets }),
        ...Array.from({ length: 7 }, (_, index) =>
          session(`fin-${index + 1}`, {
            startedAt: `2026-10-${20 - index}T10:00:00.000Z`,
            finishedAt: `2026-10-${20 - index}T11:00:00.000Z`,
            exercises: threeSets,
          }),
        ),
      ]);
      await render(<TodayScreen />);

      await screen.findByTestId('today-recent-sessions');
      expect(screen.getAllByTestId(/^today-recent-session-fin-\d$/)).toHaveLength(5);
      expect(screen.queryByTestId('today-recent-session-fin-6')).toBeNull();
      expect(screen.queryByTestId('today-recent-session-open-1')).toBeNull();
    });

    it('reads the five finished sessions it shows, whatever is open', async () => {
      mockListOpenSessions.mockResolvedValue(openSessions(3));
      mockListFinishedSessions.mockResolvedValue([]);
      await render(<TodayScreen />);

      await screen.findByTestId('today-open-sessions');
      expect(mockListFinishedSessions).toHaveBeenCalledWith(5);
      expect(mockListRecentSessions).not.toHaveBeenCalled();
    });

    it('does not exist when nothing has been finished', async () => {
      mockListOpenSessions.mockResolvedValue(openSessions(1));
      await render(<TodayScreen />);

      await screen.findByTestId('today-open-sessions');
      expect(screen.queryByTestId('today-recent-sessions')).toBeNull();
    });
  });

  describe('empty state', () => {
    it('shows Todavía no hay series only when there is no session at all', async () => {
      await render(<TodayScreen />);

      expect(await screen.findByTestId('home-empty-state')).toBeOnTheScreen();
      expect(screen.getByText('Todavía no hay series.')).toBeOnTheScreen();
    });

    it('does not show it before the lists have loaded', async () => {
      mockListOpenSessions.mockReturnValue(new Promise(() => undefined));
      await render(<TodayScreen />);

      expect(screen.getByRole('button', { name: 'Empezar entrenamiento' })).toBeOnTheScreen();
      expect(screen.queryByTestId('home-empty-state')).toBeNull();
    });

    it('does not lie when only an open session exists', async () => {
      mockListOpenSessions.mockResolvedValue(openSessions(1));
      await render(<TodayScreen />);

      await screen.findByTestId('today-open-sessions');
      expect(screen.queryByTestId('home-empty-state')).toBeNull();
    });

    it('does not lie when only finished sessions exist', async () => {
      mockListRecentSessions.mockResolvedValue([
        session('fin-1', {
          finishedAt: '2026-10-24T11:00:00.000Z',
          exercises: threeSets,
        }),
      ]);
      await render(<TodayScreen />);

      await screen.findByTestId('today-recent-sessions');
      expect(screen.queryByTestId('home-empty-state')).toBeNull();
    });
  });

  describe('Repetir último', () => {
    const finished = session('ses-finished', {
      startedAt: '2026-10-20T10:00:00.000Z',
      finishedAt: '2026-10-20T11:00:00.000Z',
      exercises: threeSets,
    });

    it('repeats the latest finished session and does not start a new one', async () => {
      mockListRecentSessions.mockResolvedValue([finished]);
      const user = userEvent.setup();
      await render(<TodayScreen />);

      await screen.findByTestId('today-recent-sessions');
      await openTray(user);
      await user.press(screen.getByRole('button', { name: 'Repetir último' }));

      expect(mockRepeatSession).toHaveBeenCalledWith('ses-finished');
      expect(mockStartSession).not.toHaveBeenCalled();
      expect(mockPush).toHaveBeenCalledWith('/workout/ses-repeat');
    });

    it('is offered while other sessions are open, as long as one has finished', async () => {
      mockListOpenSessions.mockResolvedValue(openSessions(1));
      mockListRecentSessions.mockResolvedValue([finished]);
      const user = userEvent.setup();
      await render(<TodayScreen />);

      await screen.findByTestId('today-recent-sessions');
      await openTray(user);
      await user.press(screen.getByRole('button', { name: 'Repetir último' }));

      expect(mockRepeatSession).toHaveBeenCalledWith('ses-finished');
      expect(mockPush).toHaveBeenCalledWith('/workout/ses-repeat');
    });

    it('is hidden when nothing has been finished', async () => {
      await render(<TodayScreen />);

      await openTray(userEvent.setup());
      expect(screen.queryByRole('button', { name: 'Repetir último' })).toBeNull();
    });
  });

  describe('finished reads and Repetir último hardening (S1, S2)', () => {
    const finished = session('ses-finished', {
      startedAt: '2026-10-20T10:00:00.000Z',
      finishedAt: '2026-10-20T11:00:00.000Z',
      exercises: threeSets,
    });

    it('reads finished sessions only, never widening the recent list by open ones', async () => {
      mockListOpenSessions.mockResolvedValue(openSessions(3));
      mockListFinishedSessions.mockResolvedValue([finished]);
      await render(<TodayScreen />);

      await screen.findByTestId('today-open-sessions');

      expect(mockListFinishedSessions).toHaveBeenCalledWith(5);
      expect(mockListRecentSessions).not.toHaveBeenCalled();
    });

    it('repeats the newest session that Recientes shows, never an empty one above it (S6)', async () => {
      const empty = session('ses-empty', {
        startedAt: '2026-10-22T10:00:00.000Z',
        finishedAt: '2026-10-22T10:01:00.000Z',
      });
      mockListFinishedSessions.mockResolvedValue([empty, finished]);
      const user = userEvent.setup();
      await render(<TodayScreen />);

      const recent = await screen.findByTestId('today-recent-sessions');
      expect(within(recent).queryByTestId('today-recent-session-ses-empty')).toBeNull();
      const tray = await openTray(user);
      await user.press(within(tray).getByRole('button', { name: /Repetir último/ }));

      expect(mockRepeatSession).toHaveBeenCalledTimes(1);
      expect(mockRepeatSession).toHaveBeenCalledWith('ses-finished');
    });

    it('offers no Repetir último when Recientes has nothing to show (S6)', async () => {
      mockListFinishedSessions.mockResolvedValue([
        session('ses-empty', {
          startedAt: '2026-10-22T10:00:00.000Z',
          finishedAt: '2026-10-22T10:01:00.000Z',
        }),
      ]);
      const user = userEvent.setup();
      await render(<TodayScreen />);
      const tray = await openTray(user);
      expect(within(tray).queryByRole('button', { name: /Repetir último/ })).toBeNull();
      expect(screen.queryByTestId('today-recent-sessions')).toBeNull();
    });

    it('starts one session when Repetir último is pressed twice in the same frame', async () => {
      mockListFinishedSessions.mockResolvedValue([finished]);
      await render(<TodayScreen />);

      await screen.findByTestId('today-recent-sessions');
      await openTray(userEvent.setup());
      const button = screen.getByRole('button', { name: 'Repetir último' });
      await act(async () => {
        button.props.onClick();
        button.props.onClick();
      });

      await waitFor(() => {
        expect(mockRepeatSession).toHaveBeenCalledTimes(1);
      });
      expect(mockPush).toHaveBeenCalledTimes(1);
    });

    it('tells the lifter when Repetir último fails and leaves the button usable', async () => {
      mockListFinishedSessions.mockResolvedValue([finished]);
      mockRepeatSession.mockRejectedValueOnce(new Error('db closed'));
      await render(<TodayScreen />);

      const user = userEvent.setup();
      await screen.findByTestId('today-recent-sessions');
      await openTray(user);
      await user.press(screen.getByRole('button', { name: 'Repetir último' }));

      await waitFor(() => {
        expect(Alert.alert).toHaveBeenCalledWith(
          'No se pudo repetir el entrenamiento',
          'Volvé a intentarlo.',
        );
      });
      expect(mockPush).not.toHaveBeenCalled();

      // A failed repeat closes the tray; opening it again offers the same action.
      await openTray(user);
      await user.press(screen.getByRole('button', { name: 'Repetir último' }));
      await waitFor(() => {
        expect(mockRepeatSession).toHaveBeenCalledTimes(2);
      });
    });
  });

  describe('week streak bar (S7)', () => {
    it('loads the current local week and renders StreakBar including catalogue-template completion', async () => {
      // Fixed local Wednesday 2026-12-09 18:00 -> week Mon Dec 7..Sun Dec 13.
      jest.useFakeTimers();
      jest.setSystemTime(new Date(2026, 11, 9, 18, 0, 0, 0));

      try {
        // Catalogue template `ppl-beg-push` has four exercises.
        mockListAllExercises.mockResolvedValue([
          {
            id: 'ex-0',
            name: 'Press banca',
            primaryMuscle: 'chest',
            equipment: 'barbell',
            isCustom: false,
            createdAt: '2026-01-01T00:00:00.000Z',
          },
          {
            id: 'ex-1',
            name: 'Press inclinado con mancuernas',
            primaryMuscle: 'chest',
            equipment: 'dumbbell',
            isCustom: false,
            createdAt: '2026-01-01T00:00:00.000Z',
          },
          {
            id: 'ex-2',
            name: 'Elevaciones laterales',
            primaryMuscle: 'shoulders',
            equipment: 'dumbbell',
            isCustom: false,
            createdAt: '2026-01-01T00:00:00.000Z',
          },
          {
            id: 'ex-3',
            name: 'Extensión de tríceps en polea',
            primaryMuscle: 'triceps',
            equipment: 'cable',
            isCustom: false,
            createdAt: '2026-01-01T00:00:00.000Z',
          },
        ]);
        mockListSessionsStartedBetween.mockResolvedValue([
          // Monday: completed catalogue routine `ppl-beg-push`
          session('mon', {
            startedAt: new Date(2026, 11, 7, 19, 0, 0, 0).toISOString(),
            finishedAt: new Date(2026, 11, 7, 20, 0, 0, 0).toISOString(),
            routineId: 'ppl-beg-push',
            exercises: [[[80, 8]], [[30, 10]], [[12, 12]], [[25, 12]]],
          }),
          // Wednesday (today): attended without routine
          session('wed', {
            startedAt: new Date(2026, 11, 9, 17, 0, 0, 0).toISOString(),
            exercises: [[[80, 8]]],
          }),
        ]);

        await render(<TodayScreen />);

        expect(await screen.findByTestId('streak-bar')).toBeOnTheScreen();
        expect(mockListSessionsStartedBetween).toHaveBeenCalledWith(
          new Date(2026, 11, 7, 0, 0, 0, 0).toISOString(),
          new Date(2026, 11, 14, 0, 0, 0, 0).toISOString(),
        );
        expect(screen.getByTestId('streak-bar-count')).toHaveTextContent('2 días esta semana');
        expect(screen.getByLabelText('Lunes, fuiste y completaste la rutina')).toBeOnTheScreen();
        expect(screen.getByLabelText('Martes, no fuiste')).toBeOnTheScreen();
        expect(screen.getByLabelText('Miércoles, fuiste')).toBeOnTheScreen();
        expect(screen.getByLabelText('Jueves, todavía no')).toBeOnTheScreen();
      } finally {
        jest.useRealTimers();
      }
    });
  });

  describe('week streak isolation', () => {
    for (const which of ['between', 'routines', 'exercises'] as const) {
      it(`keeps En curso and hides only the bar when the streak ${which} query rejects`, async () => {
        mockListOpenSessions.mockResolvedValue(openSessions(2));
        if (which === 'between') mockListSessionsStartedBetween.mockRejectedValue(new Error('x'));
        if (which === 'routines') mockListRoutines.mockRejectedValue(new Error('x'));
        if (which === 'exercises') mockListAllExercises.mockRejectedValue(new Error('x'));
        await render(<TodayScreen />);
        expect(await screen.findByTestId('today-open-sessions')).toBeOnTheScreen();
        expect(screen.queryByTestId('streak-bar')).toBeNull();
        expect(screen.queryByTestId('home-empty-state')).toBeNull();
      });
    }
  });

  describe('Empezar entrenamiento button and the Arrancá tray (S5)', () => {
    const finished = session('ses-finished', {
      name: 'Pierna completa',
      startedAt: '2026-10-20T10:00:00.000Z',
      finishedAt: '2026-10-20T11:00:00.000Z',
      exercises: threeSets,
    });
    const saved = (id: string, name: string, exerciseNames: string[]): SavedRoutine => ({
      id,
      name,
      subtitle: `${exerciseNames.length} ejercicios`,
      exerciseNames,
      level: 'intermediate',
      goal: 'hypertrophy',
      equipment: 'gym',
      createdAt: '2026-12-01T10:00:00.000Z',
    });

    it('puts a wide lime button above the tab bar, not at the top of the content', async () => {
      await render(
        <SafeAreaInsetsContext.Provider value={{ top: 0, left: 0, right: 0, bottom: 34 }}>
          <TodayScreen />
        </SafeAreaInsetsContext.Provider>,
      );

      const cta = await screen.findByRole('button', { name: 'Empezar entrenamiento' });
      expect(cta).toHaveStyle({
        position: 'absolute',
        left: space.md,
        right: space.md,
        bottom: floatingBarMetrics(34).barTop + space.sm,
        minHeight: size.touchMin,
        backgroundColor: color.accent,
      });
      expect(
        within(screen.getByTestId('today-scroll')).queryByTestId('home-start-session'),
      ).toBeNull();
    });

    it('keeps the content above the button and the bar', async () => {
      await render(
        <SafeAreaInsetsContext.Provider value={{ top: 0, left: 0, right: 0, bottom: 34 }}>
          <TodayScreen />
        </SafeAreaInsetsContext.Provider>,
      );

      await screen.findByTestId('home-start-session');
      const content = StyleSheet.flatten(
        screen.getByTestId('today-scroll').props.contentContainerStyle,
      );
      expect(content.paddingBottom).toBeGreaterThanOrEqual(
        floatingBarMetrics(34).barTop + space.sm + size.touchMin,
      );
    });

    it('opens the tray from the button: Arrancá, with the button giving way to the tray one', async () => {
      const user = userEvent.setup();
      await render(<TodayScreen />);

      expect(screen.queryByTestId('start-tray')).toBeNull();
      await openTray(user);

      expect(screen.getByRole('header', { name: 'Arrancá' })).toBeOnTheScreen();
      expect(screen.getByRole('button', { name: 'Explorar programas' })).toBeOnTheScreen();
      expect(screen.getByRole('button', { name: 'Rutina guardada' })).toBeOnTheScreen();
      expect(screen.getAllByRole('button', { name: 'Empezar entrenamiento' })).toHaveLength(1);
      expect(screen.getByTestId('start-tray-start')).toBeOnTheScreen();
      expect(mockStartSession).not.toHaveBeenCalled();
    });

    it('closes from the scrim and from Cerrar without starting anything', async () => {
      const user = userEvent.setup();
      await render(<TodayScreen />);

      await openTray(user);
      await user.press(screen.getByRole('button', { name: 'Cerrar' }));
      expect(screen.queryByTestId('start-tray')).toBeNull();

      await openTray(user);
      // The modal tray hides the scrim from screen readers on purpose: Cerrar is their way out.
      await user.press(screen.getByTestId('start-tray-scrim', { includeHiddenElements: true }));
      expect(screen.queryByTestId('start-tray')).toBeNull();
      expect(screen.getByTestId('home-start-session')).toBeOnTheScreen();
      expect(mockStartSession).not.toHaveBeenCalled();
      expect(mockPush).not.toHaveBeenCalled();
    });

    it('keeps every tray action at 56dp or more', async () => {
      mockListRecentSessions.mockResolvedValue([finished]);
      const user = userEvent.setup();
      await render(<TodayScreen />);

      await screen.findByTestId('today-recent-sessions');
      await openTray(user);
      for (const name of [
        'Repetir último',
        'Rutina guardada',
        'Explorar programas',
        'Empezar entrenamiento',
        'Cerrar',
      ]) {
        const style = StyleSheet.flatten(screen.getByRole('button', { name }).props.style);
        expect(style.minHeight).toBeGreaterThanOrEqual(size.touchMin);
      }
    });

    it('starts an empty session from Empezar entrenamiento inside the tray', async () => {
      const user = userEvent.setup();
      await render(<TodayScreen />);

      await openTray(user);
      await user.press(screen.getByTestId('start-tray-start'));

      expect(mockStartSession).toHaveBeenCalledTimes(1);
      expect(mockPush).toHaveBeenCalledWith('/workout/ses-new');
    });

    it('describes the last session on Repetir último and repeats it', async () => {
      mockListRecentSessions.mockResolvedValue([finished]);
      const user = userEvent.setup();
      await render(<TodayScreen />);

      await screen.findByTestId('today-recent-sessions');
      await openTray(user);

      expect(screen.getByTestId('start-tray-repeat-meta')).toHaveTextContent(
        /^Pierna completa · hace \d+ días?$/,
      );
      await user.press(screen.getByRole('button', { name: 'Repetir último' }));

      expect(mockRepeatSession).toHaveBeenCalledWith('ses-finished');
      expect(mockPush).toHaveBeenCalledWith('/workout/ses-repeat');
    });

    it('lists the saved routine names on Rutina guardada and starts the chosen one', async () => {
      mockListRoutines.mockResolvedValue([
        saved('r-torso', 'Torso A', ['Press banca']),
        saved('r-full', 'Full Body A', ['Sentadilla trasera']),
        saved('r-leg', 'Pierna B', ['Prensa 45']),
      ]);
      mockListAllExercises.mockResolvedValue([{ id: 'ex-bench', name: 'Press banca' } as Exercise]);
      const user = userEvent.setup();
      await render(<TodayScreen />);

      await openTray(user);
      await waitFor(() => {
        expect(screen.getByTestId('start-tray-saved-meta')).toHaveTextContent(
          'Torso A · Full Body A · +1',
        );
      });
      await user.press(screen.getByRole('button', { name: 'Rutina guardada' }));

      expect(screen.getByRole('header', { name: 'Rutina guardada' })).toBeOnTheScreen();
      expect(screen.getByRole('button', { name: 'Iniciar Full Body A' })).toBeOnTheScreen();
      expect(screen.getByRole('button', { name: 'Iniciar Pierna B' })).toBeOnTheScreen();
      await user.press(screen.getByRole('button', { name: 'Iniciar Torso A' }));

      await waitFor(() => {
        expect(mockPush).toHaveBeenCalledWith('/workout/ses-new');
      });
      expect(mockStartSession).toHaveBeenCalledTimes(1);
      expect(mockRepositories.session.addExerciseToSession).toHaveBeenCalledWith(
        'ses-new',
        'ex-bench',
      );
      expect(mockRepositories.session.setRoutine).toHaveBeenCalledWith('ses-new', 'r-torso');
    });

    it('goes back from the saved routines to the tray options', async () => {
      mockListRoutines.mockResolvedValue([saved('r-torso', 'Torso A', ['Press banca'])]);
      const user = userEvent.setup();
      await render(<TodayScreen />);

      await openTray(user);
      await user.press(screen.getByRole('button', { name: 'Rutina guardada' }));
      await user.press(screen.getByRole('button', { name: 'Volver' }));

      expect(screen.getByRole('header', { name: 'Arrancá' })).toBeOnTheScreen();
      expect(screen.getByTestId('start-tray-start')).toBeOnTheScreen();
    });

    it('sends Rutina guardada to Explorar when there is none, instead of an empty list', async () => {
      const user = userEvent.setup();
      await render(<TodayScreen />);

      await openTray(user);
      expect(screen.getByTestId('start-tray-saved-meta')).toHaveTextContent(
        'Todavía no guardaste ninguna',
      );
      await user.press(screen.getByRole('button', { name: 'Rutina guardada' }));

      expect(mockNavigate).toHaveBeenCalledWith('/explore');
      expect(screen.queryByTestId('start-tray')).toBeNull();
    });

    it('opens the Explorar tab from Explorar programas', async () => {
      const user = userEvent.setup();
      await render(<TodayScreen />);

      await openTray(user);
      expect(screen.getByText('Elegí un reparto del catálogo')).toBeOnTheScreen();
      await user.press(screen.getByRole('button', { name: 'Explorar programas' }));

      expect(mockNavigate).toHaveBeenCalledWith('/explore');
      expect(screen.queryByTestId('start-tray')).toBeNull();
      expect(mockStartSession).not.toHaveBeenCalled();
    });
  });
});
