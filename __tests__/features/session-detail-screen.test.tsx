import { act, render, screen, userEvent, waitFor } from '@testing-library/react-native';
import { Alert } from 'react-native';
import type { PersonalRecord, WorkoutSession } from '@/domain/types';
import { formatSessionDate } from '@/features/history/session-format';
import { SessionDetailScreen } from '@/features/session-detail/session-detail-screen';
import { appAlert } from '@/ui/app-alert';
import { size } from '@/ui/theme';

const mockPush = jest.fn();
const mockBack = jest.fn();
const mockReplace = jest.fn();
const mockCanGoBack = jest.fn<boolean, []>();

jest.mock('expo-router', () => ({
  router: {
    push: (...args: unknown[]) => mockPush(...args),
    back: () => mockBack(),
    replace: (...args: unknown[]) => mockReplace(...args),
    canGoBack: () => mockCanGoBack(),
  },
}));

const mockGetById = jest.fn<Promise<WorkoutSession | null>, [string]>();
const mockRepeatSession = jest.fn<Promise<WorkoutSession>, [string]>();
const mockRenameSession = jest.fn<Promise<void>, [string, string]>();
const mockDeleteSession = jest.fn<Promise<{ deleted: boolean }>, [string]>();
const mockListByExercise = jest.fn<Promise<PersonalRecord[]>, [string]>();
const mockListAllExercises = jest.fn();

const mockRepositories = {
  exercise: { listAll: mockListAllExercises },
  session: {
    getById: mockGetById,
    repeatSession: mockRepeatSession,
    renameSession: mockRenameSession,
    deleteSession: mockDeleteSession,
  },
  pr: { listByExercise: mockListByExercise },
};

jest.mock('@/data/provider', () => ({
  useDatabase: () => ({ status: 'ready', error: null, repositories: mockRepositories }),
}));

function set(
  id: string,
  sessionExerciseId: string,
  setNumber: number,
  weightKg: number,
  reps: number,
  completedAt: string,
  isWarmup = false,
) {
  return { id, sessionExerciseId, setNumber, weightKg, reps, rir: null, isWarmup, completedAt };
}

const finished: WorkoutSession = {
  id: 'session-1',
  name: null,
  startedAt: '2026-03-10T10:00:00.000Z',
  finishedAt: '2026-03-10T11:30:00.000Z',
  notes: null,
  routineId: null,
  targetOverrides: {},
  exercises: [
    {
      id: 'se-bench',
      sessionId: 'session-1',
      exerciseId: 'ex-bench',
      position: 0,
      notes: null,
      timedSets: [],
      sets: [
        set('set-warmup', 'se-bench', 1, 60, 5, '2026-03-10T10:05:00.000Z', true),
        set('set-b1', 'se-bench', 2, 100, 5, '2026-03-10T10:10:00.000Z'),
        set('set-b2', 'se-bench', 3, 102.5, 4, '2026-03-10T10:20:00.000Z'),
      ],
    },
    {
      id: 'se-row',
      sessionId: 'session-1',
      exerciseId: 'ex-row',
      position: 1,
      notes: null,
      timedSets: [],
      sets: [set('set-r1', 'se-row', 1, 80, 8, '2026-03-10T10:45:00.000Z')],
    },
  ],
};

function record(id: string, exerciseId: string, setId: string, kind: PersonalRecord['kind']) {
  return { id, exerciseId, kind, value: 1, setId, achievedAt: '2026-03-10T10:20:00.000Z' };
}

describe('SessionDetailScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockCanGoBack.mockReturnValue(true);
    mockGetById.mockResolvedValue(finished);
    mockListAllExercises.mockResolvedValue([
      { id: 'ex-bench', name: 'Press de banca' },
      { id: 'ex-row', name: 'Remo con barra' },
    ]);
    mockListByExercise.mockImplementation(async (exerciseId) =>
      exerciseId === 'ex-bench'
        ? [
            record('pr-1', 'ex-bench', 'set-b2', 'max_weight'),
            record('pr-2', 'ex-bench', 'set-b2', 'best_1rm_estimate'),
          ]
        : [],
    );
    mockRepeatSession.mockResolvedValue({ ...finished, id: 'session-new', finishedAt: null });
    jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('loads the session by id and shows date, real duration, sets and volume', async () => {
    await render(<SessionDetailScreen sessionId="session-1" />);

    expect(await screen.findByTestId('session-detail-date')).toHaveTextContent(
      formatSessionDate(finished.startedAt),
    );
    expect(mockGetById).toHaveBeenCalledWith('session-1');
    // Last logged set at 10:45, not the 11:30 the session was closed.
    expect(screen.getByTestId('session-detail-duration')).toHaveTextContent('45 min');
    expect(screen.getByTestId('session-detail-sets')).toHaveTextContent('4 series');
    // 100*5 + 102.5*4 + 80*8 = 1550; the warmup is not volume.
    expect(screen.getByTestId('session-detail-volume')).toHaveTextContent('1550 kg');
    expect(screen.getByTestId('session-detail-volume')).toHaveStyle({
      fontVariant: ['tabular-nums'],
    });
  });

  it('renders every set of every exercise as peso × reps', async () => {
    await render(<SessionDetailScreen sessionId="session-1" />);

    expect(await screen.findByText('Press de banca')).toBeOnTheScreen();
    expect(screen.getByText('Remo con barra')).toBeOnTheScreen();
    const expected: Array<[string, string]> = [
      ['set-warmup', '60 kg × 5'],
      ['set-b1', '100 kg × 5'],
      ['set-b2', '102.5 kg × 4'],
      ['set-r1', '80 kg × 8'],
    ];
    for (const [id, text] of expected) {
      const row = screen.getByTestId(`session-detail-set-${id}`);
      expect(row).toHaveTextContent(text);
    }
    expect(screen.getByText('60 kg × 5')).toHaveStyle({ fontVariant: ['tabular-nums'] });
  });

  it('marks only the sets that hold a personal record, once per set', async () => {
    await render(<SessionDetailScreen sessionId="session-1" />);

    await screen.findByText('Press de banca');
    expect(screen.getByTestId('session-detail-pr-set-b2')).toBeOnTheScreen();
    expect(screen.getAllByTestId(/^session-detail-pr-/)).toHaveLength(1);
    expect(mockListByExercise).toHaveBeenCalledWith('ex-bench');
    expect(mockListByExercise).toHaveBeenCalledWith('ex-row');
  });

  it('keeps editing behind the actions sheet: direct buttons stay read-only', async () => {
    await render(<SessionDetailScreen sessionId="session-1" />);

    await screen.findByText('Press de banca');
    const buttons = screen.getAllByRole('button');
    expect(buttons.map((button) => button.props.accessibilityLabel)).toEqual([
      'Repetir entrenamiento',
      'Más acciones del entrenamiento',
    ]);
    expect(screen.queryAllByRole('adjustable')).toHaveLength(0);
    expect(screen.queryByTestId(/stepper|value-sheet|delete|edit/)).toBeNull();
    // A set row is plain text, not something to press.
    expect(screen.getByTestId('session-detail-set-set-b1').props.onPress).toBeUndefined();
  });

  it('repeats the session and opens the new one in the workout screen', async () => {
    const user = userEvent.setup();
    await render(<SessionDetailScreen sessionId="session-1" />);

    const repeat = await screen.findByRole('button', { name: 'Repetir entrenamiento' });
    expect(repeat).toHaveProp('testID', 'session-detail-repeat');
    expect(repeat).toHaveStyle({ minHeight: size.touchMin });
    await user.press(repeat);

    expect(mockRepeatSession).toHaveBeenCalledWith('session-1');
    await waitFor(() => {
      expect(mockPush).toHaveBeenCalledWith('/workout/session-new');
    });
  });

  it('tells the lifter when repeating fails, stays on the detail and lets them retry', async () => {
    const appAlertSpy = jest.spyOn(appAlert, 'alert');
    mockRepeatSession.mockRejectedValueOnce(new Error('boom'));
    const user = userEvent.setup();
    await render(<SessionDetailScreen sessionId="session-1" />);

    await user.press(await screen.findByRole('button', { name: 'Repetir entrenamiento' }));

    await waitFor(() => {
      expect(appAlertSpy).toHaveBeenCalledWith(
        'No se pudo repetir el entrenamiento',
        'Volvé a intentarlo.',
      );
    });
    expect(appAlertSpy).toHaveBeenCalledTimes(1);
    expect(mockPush).not.toHaveBeenCalled();
    const again = screen.getByRole('button', { name: 'Repetir entrenamiento' });
    expect(again).toBeEnabled();

    await user.press(again);

    expect(mockRepeatSession).toHaveBeenCalledTimes(2);
    await waitFor(() => {
      expect(mockPush).toHaveBeenCalledWith('/workout/session-new');
    });
    expect(appAlertSpy).toHaveBeenCalledTimes(1);
  });

  it('repeats a single session when Repetir is pressed twice in the same frame', async () => {
    let resolveRepeat: (value: WorkoutSession) => void = () => undefined;
    mockRepeatSession.mockReturnValue(
      new Promise<WorkoutSession>((resolve) => {
        resolveRepeat = resolve;
      }),
    );
    await render(<SessionDetailScreen sessionId="session-1" />);
    const repeat = await screen.findByRole('button', { name: 'Repetir entrenamiento' });

    // Both presses land before React re-renders: only a ref can tell them apart.
    await act(async () => {
      repeat.props.onClick({});
      repeat.props.onClick({});
    });
    resolveRepeat({ ...finished, id: 'session-new', finishedAt: null });

    await waitFor(() => {
      expect(mockPush).toHaveBeenCalledWith('/workout/session-new');
    });
    expect(mockRepeatSession).toHaveBeenCalledTimes(1);
    expect(mockPush).toHaveBeenCalledTimes(1);
  });

  it('shows an empty state with a way back for an unknown id', async () => {
    mockGetById.mockResolvedValue(null);
    const user = userEvent.setup();
    await render(<SessionDetailScreen sessionId="nope" />);

    expect(await screen.findByTestId('session-detail-empty')).toBeOnTheScreen();
    expect(screen.getByText('No encontramos este entrenamiento')).toBeOnTheScreen();
    expect(screen.getByText('Puede que se haya borrado.')).toBeOnTheScreen();
    expect(screen.queryByTestId('session-detail-repeat')).toBeNull();

    const back = screen.getByRole('button', { name: 'Volver' });
    expect(back).toHaveProp('testID', 'session-detail-back');
    expect(back).toHaveStyle({ minHeight: size.touchMin });
    await user.press(back);
    expect(mockBack).toHaveBeenCalledTimes(1);
  });

  it('goes to Hoy from the empty state when there is nothing to go back to', async () => {
    mockGetById.mockResolvedValue(null);
    mockCanGoBack.mockReturnValue(false);
    const user = userEvent.setup();
    await render(<SessionDetailScreen sessionId="nope" />);

    await user.press(await screen.findByRole('button', { name: 'Volver' }));

    expect(mockBack).not.toHaveBeenCalled();
    expect(mockReplace).toHaveBeenCalledWith('/');
  });

  it('shows the empty state instead of a detail for an open session', async () => {
    mockGetById.mockResolvedValue({ ...finished, finishedAt: null });
    await render(<SessionDetailScreen sessionId="session-1" />);

    expect(await screen.findByTestId('session-detail-empty')).toBeOnTheScreen();
    expect(screen.getByText('Este entrenamiento sigue en curso')).toBeOnTheScreen();
    expect(
      screen.getByText('Retomalo desde Inicio o Historial; acá se revisan los terminados.'),
    ).toBeOnTheScreen();
    expect(screen.queryByTestId('session-detail-repeat')).toBeNull();
    expect(screen.queryByTestId('session-detail-volume')).toBeNull();
  });

  it('tells a failed read apart from an unknown id and keeps the way back', async () => {
    mockGetById.mockRejectedValue(new Error('db'));
    const user = userEvent.setup();
    await render(<SessionDetailScreen sessionId="session-1" />);

    expect(await screen.findByTestId('session-detail-empty')).toBeOnTheScreen();
    expect(screen.getByText('No pudimos abrir este entrenamiento')).toBeOnTheScreen();
    expect(screen.getByText('Volvé a intentarlo más tarde.')).toBeOnTheScreen();
    expect(screen.queryByText('No encontramos este entrenamiento')).toBeNull();
    expect(screen.queryByText('Puede que se haya borrado.')).toBeNull();

    await user.press(screen.getByRole('button', { name: 'Volver' }));
    expect(mockBack).toHaveBeenCalledTimes(1);
  });

  it('titles the session with its name when it has one', async () => {
    mockGetById.mockResolvedValue({ ...finished, name: 'Día de pecho' });
    await render(<SessionDetailScreen sessionId="session-1" />);

    expect(await screen.findByText('Día de pecho')).toBeOnTheScreen();
    expect(screen.getByText(formatSessionDate(finished.startedAt))).toBeOnTheScreen();
  });

  it('renames from the actions sheet and refreshes the title', async () => {
    const user = userEvent.setup();
    await render(<SessionDetailScreen sessionId="session-1" />);

    await user.press(await screen.findByRole('button', { name: 'Más acciones del entrenamiento' }));
    await user.press(screen.getByRole('button', { name: 'Renombrar entrenamiento' }));

    const input = screen.getByLabelText('Nombre del entrenamiento');
    await user.clear(input);
    await user.type(input, 'Día de pierna');
    await user.press(screen.getByRole('button', { name: 'Guardar nombre' }));

    await waitFor(() =>
      expect(mockRenameSession).toHaveBeenCalledWith('session-1', 'Día de pierna'),
    );
    expect(await screen.findByText('Día de pierna')).toBeOnTheScreen();
  });

  it('deletes from the actions sheet and goes back', async () => {
    const user = userEvent.setup();
    await render(<SessionDetailScreen sessionId="session-1" />);

    await user.press(await screen.findByRole('button', { name: 'Más acciones del entrenamiento' }));
    await user.press(screen.getByRole('button', { name: 'Eliminar entrenamiento' }));

    expect(mockDeleteSession).not.toHaveBeenCalled();
    await user.press(screen.getByRole('button', { name: 'Confirmar eliminación' }));

    await waitFor(() => expect(mockDeleteSession).toHaveBeenCalledWith('session-1'));
    await waitFor(() => expect(mockBack).toHaveBeenCalledTimes(1));
  });
});
