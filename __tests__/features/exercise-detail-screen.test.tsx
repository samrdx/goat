import { render, screen } from '@testing-library/react-native';
import type { Exercise, PersonalRecord, WorkoutSet } from '@/domain/types';
import { ExerciseDetailScreen } from '@/features/exercises/exercise-detail-screen';
import { color } from '@/ui/theme';

let mockSearchParams: { id?: string | string[] } = { id: 'ex-squat' };

jest.mock('expo-router', () => ({
  useLocalSearchParams: () => mockSearchParams,
}));

const mockGetById = jest.fn<Promise<Exercise | null>, [string]>();
const mockListByExercise = jest.fn<Promise<PersonalRecord[]>, [string]>();
const mockGetLastSetsForExercise = jest.fn<Promise<WorkoutSet[]>, [string, number]>();

const mockRepositories = {
  exercise: {
    listAll: jest.fn(),
    searchByQuery: jest.fn(),
    listByMuscle: jest.fn(),
    getById: mockGetById,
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
    listRecentSessions: jest.fn(),
    getLastSetsForExercise: mockGetLastSetsForExercise,
  },
  pr: {
    listByExercise: mockListByExercise,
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

describe('ExerciseDetailScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockSearchParams = { id: 'ex-squat' };
  });

  it('renders exercise metadata, bodymap, MuscleWiki attributes, execution steps, personal records, and recent sets with tabular-nums', async () => {
    mockGetById.mockResolvedValue({
      id: 'ex-squat',
      name: 'Sentadilla trasera',
      primaryMuscle: 'quads',
      equipment: 'barbell',
      isCustom: false,
      createdAt: '2026-01-01T00:00:00.000Z',
    });
    mockListByExercise.mockResolvedValue([
      {
        id: 'pr-1',
        exerciseId: 'ex-squat',
        kind: 'max_weight',
        value: 140,
        setId: 'set-1',
        achievedAt: '2026-03-15T12:00:00.000Z',
      },
    ]);
    mockGetLastSetsForExercise.mockResolvedValue([
      {
        id: 'set-1',
        sessionExerciseId: 'se-1',
        setNumber: 1,
        weightKg: 140,
        reps: 5,
        rir: null,
        isWarmup: false,
        completedAt: '2026-03-15T12:00:00.000Z',
      },
    ]);

    await render(<ExerciseDetailScreen />);

    expect(await screen.findByRole('header', { name: 'Sentadilla trasera' })).toBeOnTheScreen();
    expect(screen.getByText('Cuádriceps · Barra')).toBeOnTheScreen();

    // Studio photography card (free-exercise-db)
    expect(screen.getByTestId('exercise-detail-photos')).toBeOnTheScreen();
    expect(screen.getByText('Técnica en estudio')).toBeOnTheScreen();
    expect(screen.getByText('Fase 1: Posición inicial')).toBeOnTheScreen();

    // Dual anatomical bodymap card
    expect(screen.getByTestId('exercise-detail-bodymap')).toBeOnTheScreen();
    expect(screen.getByText('Mapa muscular y movimiento')).toBeOnTheScreen();
    expect(screen.getByText('Vista frontal')).toBeOnTheScreen();
    expect(screen.getByText('Vista posterior')).toBeOnTheScreen();

    // MuscleWiki technical attributes
    expect(screen.getByTestId('exercise-detail-attributes')).toBeOnTheScreen();
    expect(screen.getByText('Fuerza: Empuje')).toBeOnTheScreen();
    expect(screen.getByText('Mecánica: Compuesto')).toBeOnTheScreen();
    expect(screen.getByText('Nivel: Intermedio')).toBeOnTheScreen();
    expect(screen.getByText('Agarre: Prono')).toBeOnTheScreen();
    expect(
      screen.getByText('Músculos secundarios: Glúteos, Isquiotibiales, Core'),
    ).toBeOnTheScreen();

    // Step-by-step execution cues with tabular-nums step numbers
    expect(screen.getByRole('header', { name: 'Ejecución paso a paso' })).toBeOnTheScreen();
    expect(screen.getByTestId('exercise-detail-steps')).toBeOnTheScreen();
    const firstStepNumber = screen.getByTestId('exercise-detail-step-number-1');
    expect(firstStepNumber).toHaveStyle({
      color: color.ink,
      fontVariant: ['tabular-nums'],
    });
    expect(
      screen.getByText(
        'Apoyá la barra sobre los trapecios, separá los pies al ancho de hombros y activá el core.',
      ),
    ).toBeOnTheScreen();

    expect(screen.getByText('Peso máximo')).toBeOnTheScreen();

    const prValue = screen.getByText('140 kg');
    expect(prValue).toHaveStyle({
      color: color.ink,
      fontVariant: ['tabular-nums'],
    });

    const setMetrics = screen.getByText('140 kg × 5 reps');
    expect(setMetrics).toHaveStyle({
      color: color.ink,
      fontVariant: ['tabular-nums'],
    });

    expect(mockGetLastSetsForExercise).toHaveBeenCalledWith('ex-squat', 20);
  });

  it('provides fallback MuscleWiki metadata and execution steps for custom exercises', async () => {
    mockGetById.mockResolvedValue({
      id: 'ex-custom-row',
      name: 'Remo unilateral Vikingo',
      primaryMuscle: 'back',
      equipment: 'dumbbell',
      isCustom: true,
      createdAt: '2026-01-01T00:00:00.000Z',
    });
    mockListByExercise.mockResolvedValue([]);
    mockGetLastSetsForExercise.mockResolvedValue([]);

    await render(<ExerciseDetailScreen />);

    expect(
      await screen.findByRole('header', { name: 'Remo unilateral Vikingo' }),
    ).toBeOnTheScreen();
    expect(screen.getByText('Fuerza: Tirón')).toBeOnTheScreen();
    expect(screen.getByText('Mecánica: Compuesto')).toBeOnTheScreen();
    expect(screen.getByText('Agarre: Neutro')).toBeOnTheScreen();
    expect(screen.getByText('Músculos secundarios: Bíceps, Antebrazos')).toBeOnTheScreen();
    expect(screen.getByTestId('exercise-detail-step-1')).toBeOnTheScreen();
  });

  it('renders a Spanish message when the exercise id is unknown', async () => {
    mockGetById.mockResolvedValue(null);
    mockListByExercise.mockResolvedValue([]);
    mockGetLastSetsForExercise.mockResolvedValue([]);

    await render(<ExerciseDetailScreen />);

    expect(await screen.findByText('No se encontró el ejercicio solicitado.')).toBeOnTheScreen();
  });

  it('renders a Spanish message when the exercise id is missing', async () => {
    mockSearchParams = {};

    await render(<ExerciseDetailScreen />);

    expect(await screen.findByText('Falta el identificador del ejercicio.')).toBeOnTheScreen();
  });
});
