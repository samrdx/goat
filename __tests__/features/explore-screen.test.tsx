import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { Alert, StyleSheet } from 'react-native';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';
import type { SavedRoutine } from '@/domain/routine';
import type { Exercise, WorkoutSession } from '@/domain/types';
import { ExploreScreen } from '@/features/routines/explore-screen';
import { TRAINING_PROGRAMS } from '@/features/routines/routines-data';
import { floatingBarMetrics } from '@/ui/floating-bar';
import ExploreRoute from '../../app/(tabs)/explore';

const mockPush = jest.fn();
jest.mock('expo-router', () => ({
  router: { push: (...args: unknown[]) => mockPush(...args) },
}));

const mockStartSession = jest.fn<Promise<WorkoutSession>, []>();
const mockAddExercise = jest.fn<Promise<unknown>, [string, string]>();
const mockSetRoutine = jest.fn<Promise<void>, [string, string | null]>();
const mockListAll = jest.fn<Promise<Exercise[]>, []>();
const mockRoutineList = jest.fn<Promise<SavedRoutine[]>, []>();

const mockRepositories = {
  exercise: { listAll: mockListAll },
  session: {
    startSession: mockStartSession,
    addExerciseToSession: mockAddExercise,
    setRoutine: mockSetRoutine,
    getActiveSession: jest.fn(),
  },
  routine: { list: mockRoutineList, save: jest.fn(), remove: jest.fn() },
};

jest.mock('@/data/provider', () => ({
  useDatabase: () => ({ status: 'ready', error: null, repositories: mockRepositories }),
}));

function exercise(id: string, name: string): Exercise {
  return { id, name } as Exercise;
}

const SAVED: SavedRoutine = {
  id: 'saved-torso',
  name: 'Torso A',
  subtitle: '2 ejercicios',
  exerciseNames: ['Press banca', 'Remo con barra'],
  level: 'intermediate',
  goal: 'hypertrophy',
  equipment: 'gym',
  createdAt: '2026-12-01T10:00:00.000Z',
};

const FIRST_PROGRAM = TRAINING_PROGRAMS[0];
const FIRST_ROUTINE = FIRST_PROGRAM?.routines[0];

describe('ExploreScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockStartSession.mockResolvedValue({ id: 'session-1' } as WorkoutSession);
    mockAddExercise.mockResolvedValue(undefined);
    mockSetRoutine.mockResolvedValue();
    mockRoutineList.mockResolvedValue([SAVED]);
    mockListAll.mockResolvedValue([
      exercise('ex-bench', 'Press banca'),
      exercise('ex-row', 'Remo con barra'),
    ]);
  });

  it('is the Explorar tab route and shows the routines hub under its own title', async () => {
    await render(<ExploreRoute />);

    expect(await screen.findByRole('header', { name: 'Explorar' })).toBeOnTheScreen();
    expect(screen.getByTestId('routines-hub')).toBeOnTheScreen();
  });

  it('starts a saved routine in a new session and opens the workout', async () => {
    await render(<ExploreScreen />);

    await fireEvent.press(
      await screen.findByRole('button', { name: 'Iniciar rutina guardada Torso A' }),
    );

    await waitFor(() => expect(mockPush).toHaveBeenCalledWith('/workout/session-1'));
    expect(mockStartSession).toHaveBeenCalledTimes(1);
    expect(mockAddExercise).toHaveBeenCalledWith('session-1', 'ex-bench');
    expect(mockAddExercise).toHaveBeenCalledWith('session-1', 'ex-row');
    expect(mockSetRoutine).toHaveBeenCalledWith('session-1', 'saved-torso');
  });

  it('starts a catalogue program routine from the programs list', async () => {
    if (!FIRST_PROGRAM || !FIRST_ROUTINE) throw new Error('catalogue is empty');
    await render(<ExploreScreen />);

    await fireEvent.press(screen.getByRole('button', { name: 'Explorar rutinas' }));
    await fireEvent.press(await screen.findByTestId(`explore-program-card-${FIRST_PROGRAM.id}`));
    await fireEvent.press(
      await screen.findByRole('button', { name: `Iniciar rutina ${FIRST_ROUTINE.name}` }),
    );

    await waitFor(() => expect(mockPush).toHaveBeenCalledWith('/workout/session-1'));
    expect(mockSetRoutine).toHaveBeenCalledWith('session-1', FIRST_ROUTINE.id);
  });

  it('tells the lifter which exercises the catalogue lacks and still opens the workout', async () => {
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    mockListAll.mockResolvedValue([exercise('ex-bench', 'Press banca')]);
    await render(<ExploreScreen />);

    await fireEvent.press(
      await screen.findByRole('button', { name: 'Iniciar rutina guardada Torso A' }),
    );

    await waitFor(() => expect(mockPush).toHaveBeenCalledWith('/workout/session-1'));
    expect(alertSpy).toHaveBeenCalledWith(
      'Rutina aplicada parcialmente',
      'No están en tu catálogo: Remo con barra',
    );
    alertSpy.mockRestore();
  });

  it('opens nothing and warns when the session cannot be started', async () => {
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    mockStartSession.mockRejectedValueOnce(new Error('disk full'));
    await render(<ExploreScreen />);

    await fireEvent.press(
      await screen.findByRole('button', { name: 'Iniciar rutina guardada Torso A' }),
    );

    await waitFor(() =>
      expect(alertSpy).toHaveBeenCalledWith('No se pudo iniciar la rutina', 'Volvé a intentarlo.'),
    );
    expect(mockPush).not.toHaveBeenCalled();
    alertSpy.mockRestore();
  });

  it('pads the content above the floating tab bar', async () => {
    await render(
      <SafeAreaInsetsContext.Provider value={{ top: 0, left: 0, right: 0, bottom: 34 }}>
        <ExploreScreen />
      </SafeAreaInsetsContext.Provider>,
    );

    const content = StyleSheet.flatten(
      screen.getByTestId('explore-scroll').props.contentContainerStyle,
    );
    expect(content.paddingBottom).toBeGreaterThanOrEqual(floatingBarMetrics(34).contentInset);
  });
});
