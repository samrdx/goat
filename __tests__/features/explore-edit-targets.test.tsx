import { fireEvent, render, screen, waitFor, within } from '@testing-library/react-native';
import { Alert } from 'react-native';
import type { RoutineExerciseTarget, SavedRoutine } from '@/domain/routine';
import { RoutinesHub } from '@/features/routines/routines-hub';

const mockRoutineList = jest.fn<Promise<SavedRoutine[]>, []>();
const mockRoutineSave = jest.fn<Promise<SavedRoutine>, [SavedRoutine]>();

const mockRepositories = {
  routine: { list: mockRoutineList, save: mockRoutineSave, remove: jest.fn() },
  weeklyPlan: { get: jest.fn(() => Promise.resolve({})), set: jest.fn(), clear: jest.fn() },
};

jest.mock('@/data/provider', () => ({
  useDatabase: () => ({ status: 'ready', error: null, repositories: mockRepositories }),
}));

const bench: RoutineExerciseTarget = {
  exerciseName: 'Press banca',
  sets: 4,
  reps: { min: 6, max: 8 },
  seconds: null,
  perLeg: false,
  supersetGroup: null,
  alternatives: ['Press con mancuernas'],
};
const plank: RoutineExerciseTarget = {
  exerciseName: 'Plancha con peso',
  sets: 3,
  reps: null,
  seconds: 45,
  perLeg: false,
  supersetGroup: null,
  alternatives: [],
};

const withTargets: SavedRoutine = {
  id: 'mi-torso-a',
  name: 'Torso A',
  subtitle: 'Empuje y Espalda',
  exerciseNames: ['Press banca', 'Plancha con peso'],
  level: 'intermediate',
  goal: 'hypertrophy',
  equipment: 'gym',
  createdAt: '2026-12-01T10:00:00.000Z',
  targets: [bench, plank],
  timedBlocks: [
    {
      name: 'Finisher HIIT',
      rounds: 4,
      restSeconds: 20,
      intervals: [{ exerciseName: 'Kettlebell swing', workSeconds: 40 }],
    },
  ],
};
const withoutTargets: SavedRoutine = {
  id: 'libre',
  name: 'Libre',
  subtitle: '2 ejercicios',
  exerciseNames: ['Press banca', 'Remo con barra'],
  level: 'intermediate',
  goal: 'hypertrophy',
  equipment: 'gym',
  createdAt: '2026-12-02T10:00:00.000Z',
};

async function openMyRoutines() {
  await render(<RoutinesHub onStartRoutine={jest.fn()} />);
  await fireEvent.press(screen.getByRole('button', { name: 'Explorar rutinas' }));
  await screen.findByTestId('explore-mine');
}

const sheet = () => within(screen.getByTestId('target-sheet'));

describe("editing a saved routine's targets in Explorar (S10, S12)", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockRoutineList.mockResolvedValue([withTargets, withoutTargets]);
    mockRoutineSave.mockImplementation((routine) => Promise.resolve(routine));
    jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('lists the saved routines that have targets and not the ones without', async () => {
    await openMyRoutines();

    expect(screen.getByTestId('explore-mine-card-mi-torso-a')).toBeOnTheScreen();
    expect(screen.queryByTestId('explore-mine-card-libre')).toBeNull();
  });

  it('shows no section when no saved routine has targets', async () => {
    mockRoutineList.mockResolvedValue([withoutTargets]);
    await render(<RoutinesHub onStartRoutine={jest.fn()} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Explorar rutinas' }));

    await waitFor(() => expect(mockRoutineList).toHaveBeenCalled());
    expect(screen.queryByTestId('explore-mine')).toBeNull();
  });

  it('opens the sheet from an exercise, changes sets and reps and saves the routine', async () => {
    await openMyRoutines();
    await fireEvent.press(screen.getByRole('button', { name: 'Rutina Torso A, 2 ejercicios' }));

    await fireEvent.press(
      screen.getByRole('button', { name: 'Editar Press banca de Torso A: 4 × 6–8 reps' }),
    );
    expect(screen.getByRole('header', { name: 'Objetivo de Press banca' })).toBeOnTheScreen();
    await fireEvent.press(sheet().getByRole('button', { name: 'Aumentar series' }));
    for (let tap = 0; tap < 4; tap += 1) {
      await fireEvent.press(sheet().getByRole('button', { name: 'Aumentar repeticiones máximas' }));
    }
    await fireEvent.press(sheet().getByRole('button', { name: 'Guardar objetivo' }));

    await waitFor(() => expect(mockRoutineSave).toHaveBeenCalledTimes(1));
    expect(mockRoutineSave).toHaveBeenCalledWith({
      ...withTargets,
      targets: [{ ...bench, sets: 5, reps: { min: 6, max: 12 } }, plank],
    });
    expect(screen.queryByTestId('target-sheet')).toBeNull();
  });

  it('edits seconds for a timed target', async () => {
    await openMyRoutines();
    await fireEvent.press(screen.getByRole('button', { name: 'Rutina Torso A, 2 ejercicios' }));

    await fireEvent.press(
      screen.getByRole('button', { name: 'Editar Plancha con peso de Torso A: 3 × 45 s' }),
    );
    await fireEvent.press(sheet().getByRole('button', { name: 'Aumentar segundos' }));
    await fireEvent.press(sheet().getByRole('button', { name: 'Guardar objetivo' }));

    await waitFor(() => expect(mockRoutineSave).toHaveBeenCalledTimes(1));
    expect(mockRoutineSave.mock.calls[0]?.[0].targets).toEqual([bench, { ...plank, seconds: 50 }]);
  });

  it('refreshes the shown target after saving', async () => {
    await openMyRoutines();
    await fireEvent.press(screen.getByRole('button', { name: 'Rutina Torso A, 2 ejercicios' }));
    mockRoutineList.mockResolvedValue([
      { ...withTargets, targets: [{ ...bench, sets: 3 }, plank] },
      withoutTargets,
    ]);

    await fireEvent.press(
      screen.getByRole('button', { name: 'Editar Press banca de Torso A: 4 × 6–8 reps' }),
    );
    await fireEvent.press(sheet().getByRole('button', { name: 'Disminuir series' }));
    await fireEvent.press(sheet().getByRole('button', { name: 'Guardar objetivo' }));

    expect(
      await screen.findByRole('button', { name: 'Editar Press banca de Torso A: 3 × 6–8 reps' }),
    ).toBeOnTheScreen();
  });

  it('closing the sheet saves nothing', async () => {
    await openMyRoutines();
    await fireEvent.press(screen.getByRole('button', { name: 'Rutina Torso A, 2 ejercicios' }));
    await fireEvent.press(
      screen.getByRole('button', { name: 'Editar Press banca de Torso A: 4 × 6–8 reps' }),
    );
    await fireEvent.press(sheet().getByRole('button', { name: 'Aumentar series' }));

    await fireEvent.press(sheet().getByRole('button', { name: 'Cancelar' }));

    expect(mockRoutineSave).not.toHaveBeenCalled();
    expect(screen.queryByTestId('target-sheet')).toBeNull();
  });

  it('reports a rejected save and keeps what was stored', async () => {
    mockRoutineSave.mockRejectedValue(new Error('invalid'));
    await openMyRoutines();
    await fireEvent.press(screen.getByRole('button', { name: 'Rutina Torso A, 2 ejercicios' }));
    await fireEvent.press(
      screen.getByRole('button', { name: 'Editar Press banca de Torso A: 4 × 6–8 reps' }),
    );
    await fireEvent.press(sheet().getByRole('button', { name: 'Aumentar series' }));
    await fireEvent.press(sheet().getByRole('button', { name: 'Guardar objetivo' }));

    await waitFor(() =>
      expect(Alert.alert).toHaveBeenCalledWith(
        'No se pudo guardar la rutina',
        'Volvé a intentarlo.',
      ),
    );
    expect(
      screen.getByRole('button', { name: 'Editar Press banca de Torso A: 4 × 6–8 reps' }),
    ).toBeOnTheScreen();
  });
});
