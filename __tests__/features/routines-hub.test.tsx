import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import type { Exercise, WorkoutSession } from '@/domain/types';
import { ExercisePickerScreen } from '@/features/exercises/exercise-picker-screen';
import {
  resetSavedRoutinesForTesting,
  type TrainingProgram,
} from '@/features/routines/routines-data';
import { RoutinesHub } from '@/features/routines/routines-hub';
import { WorkoutScreen } from '@/features/workout/workout-screen';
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

const mockListAll = jest.fn<Promise<Exercise[]>, []>();
const mockGetActiveSession = jest.fn<Promise<WorkoutSession | null>, []>();
const mockStartSession = jest.fn<Promise<WorkoutSession>, []>();
const mockAddExerciseToSession = jest.fn();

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
    startSession: mockStartSession,
    addExerciseToSession: mockAddExerciseToSession,
    removeExerciseFromSession: jest.fn(),
    logSet: jest.fn(),
    deleteSet: jest.fn(),
    completeSession: jest.fn(),
    listRecentSessions: jest.fn(),
    getLastSetsForExercise: jest.fn(() => Promise.resolve([])),
    repeatSession: jest.fn(),
    updateSet: jest.fn(),
  },
  pr: {
    listByExercise: jest.fn(),
    listRecent: jest.fn(),
    recomputeForSession: jest.fn(),
  },
  settings: {
    getDefaultRestSeconds: jest.fn(() => Promise.resolve(90)),
    setDefaultRestSeconds: jest.fn(() => Promise.resolve()),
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

const SEEDED_SUBSET: Exercise[] = [
  {
    id: 'ex-bench',
    name: 'Press banca',
    primaryMuscle: 'chest',
    equipment: 'barbell',
    isCustom: false,
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'ex-incline-db',
    name: 'Press inclinado con mancuernas',
    primaryMuscle: 'chest',
    equipment: 'dumbbell',
    isCustom: false,
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'ex-lat-raise',
    name: 'Elevaciones laterales',
    primaryMuscle: 'shoulders',
    equipment: 'dumbbell',
    isCustom: false,
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'ex-tricep-pushdown',
    name: 'Extensión de tríceps en polea',
    primaryMuscle: 'triceps',
    equipment: 'cable',
    isCustom: false,
    createdAt: '2026-01-01T00:00:00.000Z',
  },
];

describe('RoutinesHub and ExploreProgramsModal', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    resetSavedRoutinesForTesting();
    mockListAll.mockResolvedValue(SEEDED_SUBSET);
    mockGetActiveSession.mockResolvedValue({
      id: 'session-1',
      startedAt: '2026-01-01T10:00:00.000Z',
      finishedAt: null,
      notes: null,
      exercises: [],
    });
  });

  it('renders Hevy-inspired Rutinas / Entrenador hub, creates a custom routine, and opens Cómo empezar', async () => {
    const onStartEmpty = jest.fn();
    const onStartRoutine = jest.fn();

    await render(
      <RoutinesHub onStartEmptyWorkout={onStartEmpty} onStartRoutine={onStartRoutine} />,
    );

    const routinesTab = screen.getByRole('tab', { name: 'Rutinas', selected: true });
    expect(routinesTab).toHaveProp('testID', 'routines-tab-routines');

    const trainerTab = screen.getByRole('tab', { name: 'Entrenador', selected: false });
    expect(trainerTab).toHaveProp('testID', 'routines-tab-trainer');

    const startEmptyBtn = screen.getByRole('button', { name: 'Empezar entrenamiento vacío' });
    expect(startEmptyBtn).toHaveProp('testID', 'routines-start-empty');
    await fireEvent.press(startEmptyBtn);
    expect(onStartEmpty).toHaveBeenCalledTimes(1);

    // Create a custom routine via Nueva rutina
    const newRoutineBtn = screen.getByRole('button', { name: 'Nueva rutina' });
    expect(newRoutineBtn).toHaveProp('testID', 'routines-new-routine');
    await fireEvent.press(newRoutineBtn);

    const nameInput = screen.getByLabelText('Nombre de la rutina');
    await fireEvent.changeText(nameInput, 'Torso Explosivo');
    await fireEvent.press(screen.getByRole('button', { name: 'Guardar nueva rutina' }));

    expect(screen.getByText('Mis rutinas (1)')).toBeOnTheScreen();
    expect(screen.getByText('Torso Explosivo')).toBeOnTheScreen();

    await fireEvent.press(
      screen.getByRole('button', { name: 'Iniciar rutina guardada Torso Explosivo' }),
    );
    expect(onStartRoutine).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'Torso Explosivo',
      }),
    );

    // Cómo empezar onboarding banner
    const howToStartBtn = screen.getByRole('button', { name: 'Cómo empezar' });
    expect(howToStartBtn).toHaveProp('testID', 'routines-how-to-start');
    await fireEvent.press(howToStartBtn);

    expect(screen.getByTestId('how-to-start-modal')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Cerrar guía' }));
  });

  it('opens Explorar Programas modal, filters by Nivel/Objetivo/Equipamiento, expands PUSH PULL LEGS, and starts a routine', async () => {
    const onStartRoutine = jest.fn();

    await render(<RoutinesHub onStartRoutine={onStartRoutine} />);

    const exploreBtn = screen.getByRole('button', { name: 'Explorar rutinas' });
    expect(exploreBtn).toHaveProp('testID', 'routines-explore-routines');
    await fireEvent.press(exploreBtn);

    expect(screen.getByRole('header', { name: 'Explorar' })).toBeOnTheScreen();
    expect(screen.getByRole('header', { name: 'Programas' })).toBeOnTheScreen();

    // Verify PUSH PULL LEGS & FULL BODY cards and tabular-nums routine count
    expect(screen.getByText('Empuje / Tirón / Pierna Principiante (Gimnasio)')).toBeOnTheScreen();
    expect(screen.getByText('Cuerpo Completo Intermedio (Gimnasio)')).toBeOnTheScreen();

    const pplCount = screen.getByTestId('explore-program-count-ppl-beginner-gym');
    expect(pplCount).toHaveTextContent('3 rutinas');
    expect(pplCount).toHaveStyle({
      color: color.inkSecondary,
      fontVariant: ['tabular-nums'],
    });

    // Every program shows who it comes from, so "Explorar" is never anonymous
    expect(screen.getByTestId('explore-program-source-ppl-beginner-gym')).toHaveTextContent(
      'Reparto propio (Goat)',
    );

    // Cycle Nivel filter -> Principiante
    const levelFilter = screen.getByRole('button', { name: 'Filtrar por nivel: Nivel' });
    expect(levelFilter).toHaveProp('testID', 'explore-filter-level');
    await fireEvent.press(levelFilter);

    expect(screen.getByText('Nivel: Principiante ▾')).toBeOnTheScreen();
    expect(screen.queryByText('Cuerpo Completo Intermedio (Gimnasio)')).not.toBeOnTheScreen();
    expect(screen.getByText('Empuje / Tirón / Pierna Principiante (Gimnasio)')).toBeOnTheScreen();

    // Reset filters via Filtros pill
    const resetBtn = screen.getByRole('button', { name: 'Limpiar filtros de programas' });
    expect(resetBtn).toHaveProp('testID', 'explore-filter-reset');
    await fireEvent.press(resetBtn);
    expect(screen.getByText('Cuerpo Completo Intermedio (Gimnasio)')).toBeOnTheScreen();

    // Expand PUSH PULL LEGS Beginner program
    const pplCard = screen.getByTestId('explore-program-card-ppl-beginner-gym');
    await fireEvent.press(pplCard);

    expect(screen.getByText('Día 1: Empuje')).toBeOnTheScreen();
    expect(screen.getByText('Día 2: Tirón')).toBeOnTheScreen();
    expect(screen.getByText('Día 3: Pierna')).toBeOnTheScreen();

    // Save Día 1: Empuje and start it
    await fireEvent.press(screen.getByTestId('explore-save-routine-ppl-beg-push'));
    expect(screen.getByText('Guardada')).toBeOnTheScreen();

    await fireEvent.press(screen.getByTestId('explore-start-routine-ppl-beg-push'));
    expect(onStartRoutine).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 'ppl-beg-push',
        name: 'Día 1: Empuje',
      }),
    );
  });

  it('shows an injected program that is not in the shipped catalogue', async () => {
    const customProgram: TrainingProgram = {
      id: 'custom-program',
      badgeTop: 'FULL',
      badgeBottom: 'BODY',
      title: 'Cuerpo Completo en Casa (Mancuerna)',
      level: 'beginner',
      goal: 'general',
      equipment: 'dumbbell',
      source: { label: 'Programa de prueba' },
      routines: [
        {
          id: 'custom-day-1',
          name: 'Día 1: Casa',
          subtitle: 'Todo el cuerpo',
          exerciseNames: ['Press plano con mancuernas'],
          level: 'beginner',
          goal: 'general',
          equipment: 'dumbbell',
        },
      ],
    };

    await render(<RoutinesHub programs={[customProgram]} onStartRoutine={jest.fn()} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Explorar rutinas' }));

    expect(screen.getByText('Cuerpo Completo en Casa (Mancuerna)')).toBeOnTheScreen();
    expect(
      screen.queryByText('Empuje / Tirón / Pierna Principiante (Gimnasio)'),
    ).not.toBeOnTheScreen();
  });

  it('adds all exercises of a selected routine into the active workout from WorkoutScreen and ExercisePickerScreen', async () => {
    await render(<WorkoutScreen />);

    // Empty session automatically displays RoutinesHub
    expect(await screen.findByTestId('routines-hub')).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole('button', { name: 'Explorar rutinas' }));
    await fireEvent.press(screen.getByTestId('explore-program-card-ppl-beginner-gym'));
    await fireEvent.press(screen.getByTestId('explore-start-routine-ppl-beg-push'));

    await waitFor(() => {
      expect(mockAddExerciseToSession).toHaveBeenCalledTimes(4);
    });
    expect(mockAddExerciseToSession).toHaveBeenNthCalledWith(1, 'session-1', 'ex-bench');
    expect(mockAddExerciseToSession).toHaveBeenNthCalledWith(2, 'session-1', 'ex-incline-db');
    expect(mockAddExerciseToSession).toHaveBeenNthCalledWith(3, 'session-1', 'ex-lat-raise');
    expect(mockAddExerciseToSession).toHaveBeenNthCalledWith(4, 'session-1', 'ex-tricep-pushdown');

    // Also verify switching to Rutinas mode inside ExercisePickerScreen
    await render(<ExercisePickerScreen />);
    const routinesModeTab = await screen.findByRole('tab', {
      name: 'Modo rutinas y programas',
    });
    expect(routinesModeTab).toHaveProp('testID', 'exercise-picker-mode-routines');
    await fireEvent.press(routinesModeTab);

    expect(screen.getByTestId('routines-hub')).toBeOnTheScreen();
  });
});
