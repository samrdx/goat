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
    save: jest.fn((routine: SavedRoutine) => Promise.resolve(routine)),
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
    mockRepositories.routine.list.mockResolvedValue([]);
    mockRepositories.routine.save.mockImplementation((routine: SavedRoutine) =>
      Promise.resolve(routine),
    );
    mockPlanGet.mockResolvedValue({});
    mockPlanSet.mockResolvedValue();
    mockPlanClear.mockResolvedValue();
    jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("copies the five days into the lifter's routines and plans the copies Lunes to Viernes", async () => {
    await openPlanProgram();

    await fireEvent.press(
      screen.getByRole('button', { name: 'Usar Mi plan L–V como plan semanal' }),
    );

    await waitFor(() => expect(mockPlanSet).toHaveBeenCalledTimes(5));
    const copies = mockRepositories.routine.save.mock.calls.map(([routine]) => routine);
    expect(copies.map((copy) => copy.name)).toEqual([
      'Torso A',
      'Pierna A',
      'HIIT y brazos',
      'Torso B',
      'Pierna B',
    ]);
    const originals = PLAN_PROGRAM?.routines ?? [];
    const catalogueIds = new Set(originals.map((routine) => routine.id));
    expect(new Set(copies.map((copy) => copy.id)).size).toBe(5);
    copies.forEach((copy, index) => {
      const original = originals[index];
      expect(catalogueIds.has(copy.id)).toBe(false);
      expect(copy).toMatchObject({
        name: original?.name,
        subtitle: original?.subtitle,
        exerciseNames: original?.exerciseNames,
        targets: original?.targets,
        level: original?.level,
        goal: original?.goal,
        equipment: original?.equipment,
      });
      expect(copy.timedBlocks).toEqual(original?.timedBlocks);
      // A real copy: editing it must never reach the catalogue.
      expect(copy.targets).not.toBe(original?.targets);
    });
    // Supersets and alternatives come along with the targets.
    expect(copies[0]?.targets?.some((target) => target.supersetGroup !== null)).toBe(true);
    expect(copies[0]?.targets?.some((target) => target.alternatives.length > 0)).toBe(true);
    expect(copies[0]?.timedBlocks?.length).toBeGreaterThan(0);

    expect(mockPlanSet.mock.calls).toEqual(copies.map((copy, index) => [index + 1, copy.id]));
    // Sábado and Domingo lose whatever an earlier plan put there.
    expect(mockPlanClear.mock.calls).toEqual([[6], [7]]);
    expect(await screen.findByText('Plan semanal activo')).toBeOnTheScreen();
  });

  it('reuses the copies the lifter already has instead of copying again', async () => {
    await openPlanProgram();
    await fireEvent.press(
      screen.getByRole('button', { name: 'Usar Mi plan L–V como plan semanal' }),
    );
    await waitFor(() => expect(mockPlanSet).toHaveBeenCalledTimes(5));
    const copies = mockRepositories.routine.save.mock.calls.map(([routine]) => routine);
    const firstPlan = mockPlanSet.mock.calls.map(([weekday, id]) => [weekday, id]);

    jest.clearAllMocks();
    mockRepositories.routine.list.mockResolvedValue(copies);
    mockPlanGet.mockResolvedValue({});
    mockPlanSet.mockResolvedValue();
    mockPlanClear.mockResolvedValue();
    await screen.unmount();
    await openPlanProgram();
    await fireEvent.press(
      screen.getByRole('button', { name: 'Usar Mi plan L–V como plan semanal' }),
    );

    await waitFor(() => expect(mockPlanSet).toHaveBeenCalledTimes(5));
    expect(mockRepositories.routine.save).not.toHaveBeenCalled();
    expect(mockPlanSet.mock.calls.map(([weekday, id]) => [weekday, id])).toEqual(firstPlan);
  });

  it("shows the plan as active when the stored plan points at the lifter's copies", async () => {
    await openPlanProgram();
    await fireEvent.press(
      screen.getByRole('button', { name: 'Usar Mi plan L–V como plan semanal' }),
    );
    await waitFor(() => expect(mockPlanSet).toHaveBeenCalledTimes(5));
    const copies = mockRepositories.routine.save.mock.calls.map(([routine]) => routine);
    const stored = Object.fromEntries(mockPlanSet.mock.calls) as WeeklyPlan;

    await screen.unmount();
    mockRepositories.routine.list.mockResolvedValue(copies);
    mockPlanGet.mockResolvedValue(stored);
    await openPlanProgram();

    expect(await screen.findByText('Plan semanal activo')).toBeOnTheScreen();
    expect(screen.queryByText('Usar como plan semanal')).toBeNull();
  });

  it('does not touch the weekly plan when a copy cannot be saved', async () => {
    mockRepositories.routine.save.mockRejectedValue(new Error('disk'));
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
    expect(mockPlanSet).not.toHaveBeenCalled();
    expect(screen.queryByText('Plan semanal activo')).toBeNull();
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
