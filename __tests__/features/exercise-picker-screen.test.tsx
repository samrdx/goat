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
const mockGetById = jest.fn<Promise<WorkoutSession | null>, [string]>();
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
    getById: mockGetById,
    startSession: mockStartSession,
    addExerciseToSession: mockAddExerciseToSession,
    setRoutine: jest.fn(() => Promise.resolve()),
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
      name: null,
      startedAt: '2026-01-01T10:00:00.000Z',
      finishedAt: null,
      notes: null,
      routineId: null,
      targetOverrides: {},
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
    expect(screen.getByTestId('exercise-picker-thumb-ex-bench')).toBeOnTheScreen();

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

  it('renders Hevy-inspired main picker layout, clears search, and navigates to exercise detail via info button', async () => {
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
        id: 'ex-curl',
        name: 'Curl con mancuerna',
        primaryMuscle: 'biceps',
        equipment: 'dumbbell',
        isCustom: false,
        createdAt: '2026-01-01T00:00:00.000Z',
      },
    ]);

    await render(<ExercisePickerScreen />);

    expect(await screen.findByText('Press de banca')).toBeOnTheScreen();
    expect(screen.getByText('Pecho · Barra')).toBeOnTheScreen();
    expect(screen.getByText('Curl con mancuerna')).toBeOnTheScreen();
    expect(screen.getByText('Bíceps · Mancuerna')).toBeOnTheScreen();
    expect(screen.getByText('Ejercicios populares')).toBeOnTheScreen();

    const cancelBtn = screen.getByRole('button', { name: 'Cancelar' });
    expect(cancelBtn).toHaveProp('testID', 'exercise-picker-close');

    const topCreateBtn = screen.getByRole('button', { name: 'Crear ejercicio' });
    expect(topCreateBtn).toHaveProp('testID', 'exercise-picker-open-create');

    const searchInput = screen.getByLabelText('Buscar ejercicio');
    await fireEvent.changeText(searchInput, 'Curl');

    expect(screen.queryByText('Press de banca')).not.toBeOnTheScreen();
    expect(screen.getByText('Curl con mancuerna')).toBeOnTheScreen();
    const resultsHeader = screen.getByText('Resultados (1)');
    expect(resultsHeader).toHaveStyle({ fontVariant: ['tabular-nums'] });

    const clearSearchBtn = screen.getByRole('button', { name: 'Limpiar búsqueda' });
    expect(clearSearchBtn).toHaveProp('testID', 'exercise-picker-search-clear');
    await fireEvent.press(clearSearchBtn);

    expect(screen.getByText('Press de banca')).toBeOnTheScreen();
    expect(screen.getByText('Ejercicios populares')).toBeOnTheScreen();

    const detailButton = screen.getByRole('button', { name: 'Ver historial de Press de banca' });
    expect(detailButton).toHaveProp('testID', 'exercise-picker-detail-ex-bench');
    await fireEvent.press(detailButton);

    expect(mockRouter.push).toHaveBeenCalledWith('/exercise/ex-bench');
    expect(mockAddExerciseToSession).not.toHaveBeenCalled();
  });

  it('opens Equipamiento bottom sheet, filters exercises by equipment card, and supports Limpiar filtros', async () => {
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
        id: 'ex-curl',
        name: 'Curl con mancuerna',
        primaryMuscle: 'biceps',
        equipment: 'dumbbell',
        isCustom: false,
        createdAt: '2026-01-01T00:00:00.000Z',
      },
    ]);

    await render(<ExercisePickerScreen />);
    expect(await screen.findByText('Press de banca')).toBeOnTheScreen();

    const equipmentTrigger = screen.getByRole('button', {
      name: 'Filtrar por equipamiento: Todo el equipamiento',
      selected: false,
    });
    expect(equipmentTrigger).toHaveProp('testID', 'exercise-picker-equipment-trigger');
    await fireEvent.press(equipmentTrigger);

    expect(screen.getByRole('header', { name: 'Equipamiento' })).toBeOnTheScreen();

    const dumbbellCard = screen.getByRole('button', {
      name: 'Filtrar por Mancuerna',
      selected: false,
    });
    expect(dumbbellCard).toHaveProp('testID', 'equipment-filter-card-dumbbell');
    await fireEvent.press(dumbbellCard);

    expect(
      screen.getByRole('button', {
        name: 'Filtrar por Mancuerna',
        selected: true,
      }),
    ).toBeOnTheScreen();

    const applyLabel = screen.getByText('Mostrar 1 resultados');
    expect(applyLabel).toHaveStyle({ fontVariant: ['tabular-nums'] });

    const applyButton = screen.getByRole('button', { name: 'Mostrar 1 resultados' });
    expect(applyButton).toHaveProp('testID', 'equipment-sheet-apply');
    await fireEvent.press(applyButton);

    expect(screen.queryByText('Press de banca')).not.toBeOnTheScreen();
    expect(screen.getByText('Curl con mancuerna')).toBeOnTheScreen();

    const activeEquipmentTrigger = screen.getByRole('button', {
      name: 'Filtrar por equipamiento: Mancuerna',
      selected: true,
    });
    await fireEvent.press(activeEquipmentTrigger);

    const clearFiltersButton = screen.getByRole('button', {
      name: 'Limpiar filtros',
    });
    expect(clearFiltersButton).toHaveProp('testID', 'equipment-sheet-clear');
    await fireEvent.press(clearFiltersButton);

    await fireEvent.press(screen.getByRole('button', { name: 'Mostrar 2 resultados' }));

    expect(screen.getByText('Press de banca')).toBeOnTheScreen();
    expect(screen.getByText('Curl con mancuerna')).toBeOnTheScreen();
  });

  it('opens Grupo muscular bottom sheet with Tren superior and Tren inferior sections and filters by muscle', async () => {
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
      {
        id: 'ex-squat',
        name: 'Sentadilla trasera',
        primaryMuscle: 'quads',
        equipment: 'barbell',
        isCustom: false,
        createdAt: '2026-01-01T00:00:00.000Z',
      },
    ]);

    await render(<ExercisePickerScreen />);
    expect(await screen.findByText('Press de banca')).toBeOnTheScreen();

    const muscleTrigger = screen.getByRole('button', {
      name: 'Filtrar por músculo: Todos los músculos',
      selected: false,
    });
    expect(muscleTrigger).toHaveProp('testID', 'exercise-picker-muscle-trigger');
    await fireEvent.press(muscleTrigger);

    expect(screen.getByRole('header', { name: 'Grupo muscular' })).toBeOnTheScreen();
    expect(screen.getByText('Tren superior')).toBeOnTheScreen();
    expect(screen.getByText('Tren inferior')).toBeOnTheScreen();

    const backCard = screen.getByRole('button', {
      name: 'Filtrar por Espalda',
      selected: false,
    });
    expect(backCard).toHaveProp('testID', 'muscle-filter-card-back');
    await fireEvent.press(backCard);

    expect(
      screen.getByRole('button', {
        name: 'Filtrar por Espalda',
        selected: true,
      }),
    ).toBeOnTheScreen();

    const applyButton = screen.getByRole('button', { name: 'Mostrar 1 resultados' });
    expect(applyButton).toHaveProp('testID', 'muscle-sheet-apply');
    await fireEvent.press(applyButton);

    expect(screen.queryByText('Press de banca')).not.toBeOnTheScreen();
    expect(screen.queryByText('Sentadilla trasera')).not.toBeOnTheScreen();
    expect(screen.getByText('Remo con barra')).toBeOnTheScreen();

    const activeMuscleTrigger = screen.getByRole('button', {
      name: 'Filtrar por músculo: Espalda',
      selected: true,
    });
    await fireEvent.press(activeMuscleTrigger);

    const clearMuscleButton = screen.getByRole('button', {
      name: 'Limpiar filtros',
    });
    expect(clearMuscleButton).toHaveProp('testID', 'muscle-sheet-clear');
    await fireEvent.press(clearMuscleButton);

    await fireEvent.press(screen.getByRole('button', { name: 'Mostrar 3 resultados' }));

    expect(screen.getByText('Press de banca')).toBeOnTheScreen();
    expect(screen.getByText('Remo con barra')).toBeOnTheScreen();
    expect(screen.getByText('Sentadilla trasera')).toBeOnTheScreen();
  });

  it('adds to the session of its id, not the newest open one (S7)', async () => {
    mockGetById.mockResolvedValue({
      id: 'session-2',
      name: null,
      startedAt: '2026-01-01T09:00:00.000Z',
      finishedAt: null,
      notes: null,
      routineId: null,
      targetOverrides: {},
      exercises: [],
    });

    await render(<ExercisePickerScreen sessionId="session-2" />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Agregar Press de banca' }));

    await waitFor(() => {
      expect(mockAddExerciseToSession).toHaveBeenCalledWith('session-2', 'ex-bench');
    });
    expect(mockGetById).toHaveBeenCalledWith('session-2');
    expect(mockGetActiveSession).not.toHaveBeenCalled();
    expect(mockBack).toHaveBeenCalledTimes(1);
  });

  it('writes nothing when its session is finished (S7)', async () => {
    mockGetById.mockResolvedValue({
      id: 'session-2',
      name: null,
      startedAt: '2026-01-01T09:00:00.000Z',
      finishedAt: '2026-01-01T10:00:00.000Z',
      notes: null,
      routineId: null,
      targetOverrides: {},
      exercises: [],
    });

    await render(<ExercisePickerScreen sessionId="session-2" />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Agregar Press de banca' }));

    await waitFor(() => {
      expect(mockGetById).toHaveBeenCalledWith('session-2');
    });
    expect(mockAddExerciseToSession).not.toHaveBeenCalled();
    expect(mockBack).not.toHaveBeenCalled();
  });
});
