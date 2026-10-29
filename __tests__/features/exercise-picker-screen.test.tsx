import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import type { Exercise, WorkoutSession } from '@/domain/types';
import { ExercisePickerScreen } from '@/features/exercises/exercise-picker-screen';

const mockBack = jest.fn();
const mockRouter = {
  back: mockBack,
  push: jest.fn(),
  replace: jest.fn(),
};

jest.mock('expo-router', () => ({
  useRouter: () => mockRouter,
}));

const mockListAll = jest.fn<Promise<Exercise[]>, []>();
const mockCreateCustom = jest.fn();
const mockGetActiveSession = jest.fn<Promise<WorkoutSession | null>, []>();
const mockStartSession = jest.fn<Promise<WorkoutSession>, []>();
const mockAddExerciseToSession = jest.fn();

const mockRepositories = {
  exercise: {
    listAll: mockListAll,
    searchByQuery: jest.fn(),
    listByMuscle: jest.fn(),
    getById: jest.fn(),
    createCustom: mockCreateCustom,
  },
  session: {
    getActiveSession: mockGetActiveSession,
    startSession: mockStartSession,
    addExerciseToSession: mockAddExerciseToSession,
    removeExerciseFromSession: jest.fn(),
    logSet: jest.fn(),
    deleteSet: jest.fn(),
    completeSession: jest.fn(),
    listRecentSessions: jest.fn(),
    getLastSetsForExercise: jest.fn(),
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

describe('ExercisePickerScreen', () => {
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
    ]);
    mockGetActiveSession.mockResolvedValue({
      id: 'session-1',
      startedAt: '2026-01-01T10:00:00.000Z',
      finishedAt: null,
      notes: null,
      exercises: [],
    });
  });

  it('shows empty state with Crear ejercicio button and creates a custom exercise', async () => {
    const createdExercise: Exercise = {
      id: 'ex-custom-1',
      name: 'Remo Pendlay',
      primaryMuscle: 'back',
      equipment: 'dumbbell',
      isCustom: true,
      createdAt: '2026-01-02T00:00:00.000Z',
    };
    mockCreateCustom.mockResolvedValue(createdExercise);
    mockAddExerciseToSession.mockResolvedValue({
      id: 'se-1',
      sessionId: 'session-1',
      exerciseId: createdExercise.id,
      position: 0,
      notes: null,
      sets: [],
    });

    await render(<ExercisePickerScreen />);

    expect(await screen.findByText('Press de banca')).toBeOnTheScreen();

    const searchInput = screen.getByLabelText('Buscar ejercicio');
    await fireEvent.changeText(searchInput, 'Ejercicio inexistente');

    expect(await screen.findByText('Sin ejercicios que coincidan.')).toBeOnTheScreen();

    const createButton = screen.getByRole('button', { name: 'Crear ejercicio' });
    expect(createButton).toHaveProp('testID', 'exercise-picker-create');

    await fireEvent.press(createButton);

    const nameInput = screen.getByLabelText('Nombre del ejercicio');
    expect(nameInput).toHaveProp('testID', 'exercise-create-name');

    await fireEvent.changeText(nameInput, '  Remo Pendlay  ');

    await fireEvent.press(screen.getByRole('button', { name: 'Músculo: Espalda' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Equipamiento: Mancuerna' }));

    const saveButton = screen.getByRole('button', { name: 'Guardar ejercicio' });
    expect(saveButton).toHaveProp('testID', 'exercise-create-save');
    await fireEvent.press(saveButton);

    await waitFor(() => {
      expect(mockCreateCustom).toHaveBeenCalledWith({
        name: 'Remo Pendlay',
        primaryMuscle: 'back',
        equipment: 'dumbbell',
      });
    });

    expect(mockAddExerciseToSession).toHaveBeenCalledWith('session-1', 'ex-custom-1');
    expect(mockBack).toHaveBeenCalledTimes(1);
  });

  it('does not call startSession or write when getActiveSession returns null for pick and create', async () => {
    mockGetActiveSession.mockResolvedValue(null);

    await render(<ExercisePickerScreen />);

    const pickButton = await screen.findByRole('button', { name: 'Agregar Press de banca' });
    await fireEvent.press(pickButton);

    await waitFor(() => {
      expect(mockGetActiveSession).toHaveBeenCalledTimes(1);
    });
    expect(mockStartSession).not.toHaveBeenCalled();
    expect(mockAddExerciseToSession).not.toHaveBeenCalled();
    expect(mockBack).not.toHaveBeenCalled();

    const searchInput = screen.getByLabelText('Buscar ejercicio');
    await fireEvent.changeText(searchInput, 'Sentadilla búlgara');

    const createButton = await screen.findByRole('button', { name: 'Crear ejercicio' });
    await fireEvent.press(createButton);

    const saveButton = screen.getByRole('button', { name: 'Guardar ejercicio' });
    await fireEvent.press(saveButton);

    await waitFor(() => {
      expect(mockGetActiveSession).toHaveBeenCalledTimes(2);
    });
    expect(mockStartSession).not.toHaveBeenCalled();
    expect(mockCreateCustom).not.toHaveBeenCalled();
    expect(mockAddExerciseToSession).not.toHaveBeenCalled();
    expect(mockBack).not.toHaveBeenCalled();
  });

  it('hides Crear ejercicio while the catalogue request is pending and shows it when the settled filter is empty', async () => {
    let resolveCatalogue!: (value: Exercise[]) => void;
    mockListAll.mockReturnValueOnce(
      new Promise<Exercise[]>((resolve) => {
        resolveCatalogue = resolve;
      }),
    );

    await render(<ExercisePickerScreen />);

    expect(screen.queryByRole('button', { name: 'Crear ejercicio' })).not.toBeOnTheScreen();

    resolveCatalogue([
      {
        id: 'ex-bench',
        name: 'Press de banca',
        primaryMuscle: 'chest',
        equipment: 'barbell',
        isCustom: false,
        createdAt: '2026-01-01T00:00:00.000Z',
      },
    ]);

    expect(await screen.findByText('Press de banca')).toBeOnTheScreen();

    await fireEvent.changeText(screen.getByLabelText('Buscar ejercicio'), 'Sin coincidencia');

    expect(await screen.findByRole('button', { name: 'Crear ejercicio' })).toBeOnTheScreen();
  });

  it('filters exercises by muscle pill in one tap and navigates to exercise detail via info button', async () => {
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
        id: 'ex-row',
        name: 'Remo con barra',
        primaryMuscle: 'back',
        equipment: 'barbell',
        isCustom: false,
        createdAt: '2026-01-01T00:00:00.000Z',
      },
    ]);

    await render(<ExercisePickerScreen />);

    expect(await screen.findByText('Press de banca')).toBeOnTheScreen();
    expect(screen.getByText('Remo con barra')).toBeOnTheScreen();

    const todosChip = screen.getByRole('button', { name: 'Filtrar por Todos', selected: true });
    expect(todosChip).toHaveProp('testID', 'exercise-picker-filter-todos');

    const espaldaChip = screen.getByRole('button', {
      name: 'Filtrar por Espalda',
      selected: false,
    });
    expect(espaldaChip).toHaveProp('testID', 'exercise-picker-filter-espalda');

    await fireEvent.press(espaldaChip);

    expect(screen.queryByText('Press de banca')).not.toBeOnTheScreen();
    expect(screen.getByText('Remo con barra')).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole('button', { name: 'Filtrar por Todos' }));
    expect(screen.getByText('Press de banca')).toBeOnTheScreen();

    const detailButton = screen.getByRole('button', { name: 'Ver historial de Press de banca' });
    expect(detailButton).toHaveProp('testID', 'exercise-picker-detail-ex-bench');
    await fireEvent.press(detailButton);

    expect(mockRouter.push).toHaveBeenCalledWith('/exercise/ex-bench');
    expect(mockAddExerciseToSession).not.toHaveBeenCalled();
  });
});
