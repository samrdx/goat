import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { Alert } from 'react-native';
import type { SavedRoutine } from '@/domain/routine';
import type { WeeklyPlan } from '@/domain/weekly-plan';
import { TRAINING_PROGRAMS } from '@/features/routines/routines-data';
import { RoutinesHub } from '@/features/routines/routines-hub';

const mockPlanGet = jest.fn<Promise<WeeklyPlan>, []>();
const mockPlanSet = jest.fn<Promise<void>, [number, string]>();
const mockPlanClear = jest.fn<Promise<void>, [number]>();

const mockRepositories = {
  routine: {
    list: jest.fn<Promise<SavedRoutine[]>, []>(() => Promise.resolve([])),
    save: jest.fn(),
    remove: jest.fn(),
  },
  weeklyPlan: { get: mockPlanGet, set: mockPlanSet, clear: mockPlanClear },
};

jest.mock('@/data/provider', () => ({
  useDatabase: () => ({ status: 'ready', error: null, repositories: mockRepositories }),
}));

const PLAN_PROGRAM = TRAINING_PROGRAMS.find((program) => program.id === 'mi-plan-lv');
const PLAN = PLAN_PROGRAM?.weeklyPlan ?? {};

async function openPlanProgram() {
  await render(<RoutinesHub onStartRoutine={jest.fn()} />);
  await fireEvent.press(screen.getByRole('button', { name: 'Explorar rutinas' }));
  await fireEvent.press(screen.getByTestId('explore-program-card-mi-plan-lv'));
}

describe('«Usar como plan semanal» in Explorar (S3, S7)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockPlanGet.mockResolvedValue({});
    mockPlanSet.mockResolvedValue();
    mockPlanClear.mockResolvedValue();
    jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('offers the button on the program with fixed days and plans Lunes to Viernes', async () => {
    await openPlanProgram();

    await fireEvent.press(
      screen.getByRole('button', { name: 'Usar Mi plan L–V como plan semanal' }),
    );

    await waitFor(() => expect(mockPlanSet).toHaveBeenCalledTimes(5));
    expect(mockPlanSet.mock.calls).toEqual([
      [1, 'plan-lv-torso-a'],
      [2, 'plan-lv-pierna-a'],
      [3, 'plan-lv-hiit-brazos'],
      [4, 'plan-lv-torso-b'],
      [5, 'plan-lv-pierna-b'],
    ]);
    expect(Object.fromEntries(mockPlanSet.mock.calls)).toEqual(PLAN);
    // Sábado and Domingo lose whatever an earlier plan put there.
    expect(mockPlanClear.mock.calls).toEqual([[6], [7]]);
    expect(await screen.findByText('Plan semanal activo')).toBeOnTheScreen();
  });

  it('shows the plan as active when the stored plan already is the program', async () => {
    mockPlanGet.mockResolvedValue(PLAN);
    await openPlanProgram();

    expect(await screen.findByText('Plan semanal activo')).toBeOnTheScreen();
    expect(screen.queryByText('Usar como plan semanal')).toBeNull();
  });

  it('reports a failed save and keeps the button', async () => {
    mockPlanSet.mockRejectedValue(new Error('disk'));
    await openPlanProgram();

    await fireEvent.press(
      screen.getByRole('button', { name: 'Usar Mi plan L–V como plan semanal' }),
    );

    await waitFor(() =>
      expect(Alert.alert).toHaveBeenCalledWith(
        'No se pudo guardar el plan semanal',
        'Volvé a intentarlo.',
      ),
    );
    expect(screen.queryByText('Plan semanal activo')).toBeNull();
    expect(screen.getByText('Usar como plan semanal')).toBeOnTheScreen();
  });

  it('does not offer the button on programs without fixed days', async () => {
    await render(<RoutinesHub onStartRoutine={jest.fn()} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Explorar rutinas' }));
    await fireEvent.press(screen.getByTestId('explore-program-card-ppl-beginner-gym'));

    expect(screen.queryByText('Usar como plan semanal')).toBeNull();
  });
});
