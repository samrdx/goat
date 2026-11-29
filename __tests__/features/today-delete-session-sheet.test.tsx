import { render, screen, userEvent } from '@testing-library/react-native';
import type { WorkoutSession } from '@/domain/types';
import { DeleteSessionSheet } from '@/features/today/delete-session-sheet';
import { size } from '@/ui/theme';

/** `setsPerExercise` is one count for every exercise, or one count per exercise. */
function session(exerciseCount: number, setsPerExercise: number | number[]): WorkoutSession {
  return {
    id: 'open-1',
    name: null,
    startedAt: '2026-10-24T10:00:00.000Z',
    finishedAt: null,
    notes: null,
    exercises: Array.from({ length: exerciseCount }, (_, exerciseIndex) => ({
      id: `se-${exerciseIndex}`,
      sessionId: 'open-1',
      exerciseId: `ex-${exerciseIndex}`,
      position: exerciseIndex,
      notes: null,
      sets: Array.from(
        {
          length: Array.isArray(setsPerExercise)
            ? (setsPerExercise[exerciseIndex] ?? 0)
            : setsPerExercise,
        },
        (_, setIndex) => ({
          id: `set-${exerciseIndex}-${setIndex}`,
          sessionExerciseId: `se-${exerciseIndex}`,
          setNumber: setIndex + 1,
          weightKg: 100,
          reps: 5,
          rir: null,
          isWarmup: false,
          completedAt: '2026-10-24T10:05:00.000Z',
        }),
      ),
    })),
  };
}

async function openConfirmation(target: WorkoutSession) {
  const user = userEvent.setup();
  const onConfirm = jest.fn();
  const onClose = jest.fn();
  await render(<DeleteSessionSheet session={target} onConfirm={onConfirm} onClose={onClose} />);
  await user.press(screen.getByRole('button', { name: 'Eliminar entrenamiento' }));
  return { user, onConfirm, onClose };
}

describe('DeleteSessionSheet', () => {
  it('renders nothing without a session', async () => {
    await render(<DeleteSessionSheet session={null} onConfirm={jest.fn()} onClose={jest.fn()} />);

    expect(screen.queryByRole('button', { name: 'Eliminar entrenamiento' })).toBeNull();
  });

  it('offers the action first and asks nothing destructive yet', async () => {
    const onConfirm = jest.fn();
    await render(
      <DeleteSessionSheet session={session(5, 2)} onConfirm={onConfirm} onClose={jest.fn()} />,
    );

    expect(screen.getByRole('button', { name: 'Eliminar entrenamiento' })).toBeOnTheScreen();
    expect(screen.queryByText(/No se puede deshacer/)).toBeNull();
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it('confirms with the exact copy and the real numbers', async () => {
    await openConfirmation(session(5, [3, 3, 2, 2, 2]));

    expect(
      screen.getByText('Se borran 5 ejercicios y 12 series. No se puede deshacer.'),
    ).toBeOnTheScreen();
  });

  it('uses the singular when there is one exercise and one set', async () => {
    await openConfirmation(session(1, 1));

    expect(
      screen.getByText('Se borra 1 ejercicio y 1 serie. No se puede deshacer.'),
    ).toBeOnTheScreen();
  });

  it('says so plainly when there is nothing logged', async () => {
    await openConfirmation(session(0, 0));

    expect(
      screen.getByText('Se borran 0 ejercicios y 0 series. No se puede deshacer.'),
    ).toBeOnTheScreen();
  });

  it('calls onConfirm only from the confirmation button', async () => {
    const { user, onConfirm, onClose } = await openConfirmation(session(2, 2));

    expect(onConfirm).not.toHaveBeenCalled();
    await user.press(screen.getByRole('button', { name: 'Confirmar eliminación' }));

    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(onClose).not.toHaveBeenCalled();
  });

  it('cancels back out without confirming', async () => {
    const { user, onConfirm, onClose } = await openConfirmation(session(2, 2));

    await user.press(screen.getByRole('button', { name: 'Cancelar' }));

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it('keeps every control at 56dp or more', async () => {
    await openConfirmation(session(2, 2));

    for (const name of ['Confirmar eliminación', 'Cancelar']) {
      expect(screen.getByRole('button', { name })).toHaveStyle({ minHeight: size.touchMin });
    }
  });
});
